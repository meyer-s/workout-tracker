import assert from "node:assert/strict";
import test from "node:test";

import {
  CLIENT_STORE_VERSION,
  backfillImportedWorkouts,
  createBlankClient,
  createSeedClient,
  mergeImportedWorkouts,
  normalizeClientStore,
  serializeClientStore,
  updateClientRecord,
} from "../src/clientStore.js";
import { CURRENT_WORKOUT_PARSER_VERSION } from "../src/workoutParser.js";

function workout(overrides = {}) {
  return {
    workout: 1,
    date: "4/1",
    title: "Strength",
    circuits: [{ name: "Main", items: ["Squat 3x10"] }],
    ...overrides,
  };
}

test("migrates legacy import and edit overlays into canonical workouts", () => {
  const seed = createSeedClient({ seedWorkouts: [workout()] });
  const legacyStore = [{
    ...seed,
    usesSeedData: true,
    importedWorkouts: [workout({ workout: 2, date: "4/3", title: "Imported" })],
    editedWorkoutRecords: [{
      originalKey: "1-4/1",
      workout: workout({ title: "Corrected strength" }),
    }],
  }];

  const normalized = normalizeClientStore(legacyStore, seed);
  const client = normalized.clients[0];

  assert.equal(normalized.version, CLIENT_STORE_VERSION);
  assert.equal(client.workouts.length, 2);
  assert.equal(client.workouts[0].title, "Corrected strength");
  assert.equal(client.workouts[0].source, "manual_edit");
  assert.equal(client.workouts[0].revisionHistory.length, 1);
  assert.equal(client.workouts[1].source, "trainer_note_import");
  assert.equal("importedWorkouts" in client, false);
  assert.equal("editedWorkoutRecords" in client, false);
});

test("imports new workouts but never silently overwrites a natural-key conflict", () => {
  const existing = [workout()];
  const result = mergeImportedWorkouts(existing, [
    workout(),
    workout({ title: "Different data" }),
    workout({ workout: 2, date: "4/3", title: "New workout" }),
  ]);

  assert.equal(result.added.length, 1);
  assert.equal(result.duplicates.length, 1);
  assert.equal(result.conflicts.length, 1);
  assert.equal(result.workouts.length, 2);
  assert.equal(result.workouts[0].title, "Strength");
});

test("keeps client note updates isolated", () => {
  const first = createBlankClient("First");
  const second = createBlankClient("Second");
  const updated = updateClientRecord([first, second], second.id, (client) => ({
    ...client,
    trainerNotes: "Second client only",
  }));

  assert.equal(updated[0].trainerNotes, "");
  assert.equal(updated[1].trainerNotes, "Second client only");
});

test("serializes an explicit versioned envelope and active client", () => {
  const client = createBlankClient("Test");
  const parsed = JSON.parse(serializeClientStore([client], client.id));

  assert.equal(parsed.version, CLIENT_STORE_VERSION);
  assert.equal(parsed.activeClientId, client.id);
  assert.equal(parsed.clients.length, 1);
  assert.ok(parsed.savedAt);
});

test("backfills retained trainer notes with the current parser and keeps the previous structure", () => {
  const rawNote = `Workout 22 (4/26)
Superset A
RDL
10, 10, 8
Shoulder Press
3x12`;
  const imported = workout({
    id: "saved-import",
    workout: 22,
    date: "4/26",
    performedOn: "2025-04-26",
    source: "trainer_note_import",
    rawNote,
    parserVersion: 1,
    title: "Incorrect old parse",
    circuits: [{ name: "General", items: ["RDL Shoulder Press — 20lbs @ 12, 10"] }],
  });

  const result = backfillImportedWorkouts([imported], { now: "2026-07-28T12:00:00.000Z" });
  const backfilled = result.workouts[0];

  assert.equal(result.report.processed, 1);
  assert.equal(result.report.updated, 1);
  assert.equal(backfilled.id, "saved-import");
  assert.equal(backfilled.performedOn, "2025-04-26");
  assert.equal(backfilled.parserVersion, CURRENT_WORKOUT_PARSER_VERSION);
  assert.deepEqual(backfilled.circuits[0].items, [
    "RDL — 10, 10, 8",
    "Shoulder Press — 3x12",
  ]);
  assert.equal(backfilled.revisionHistory.length, 1);
  assert.equal(backfilled.revisionHistory[0].workout.title, "Incorrect old parse");
});

test("automatic store normalization backfills old imported records only once", () => {
  const seed = createSeedClient();
  const rawNote = `Session 8 - 4/12
Core
Plank 3x45 sec`;
  const stored = {
    version: 2,
    activeClientId: seed.id,
    clients: [{
      ...seed,
      workouts: [workout({
        workout: 8,
        date: "4/12",
        source: "trainer_note_import",
        rawNote,
        parserVersion: 1,
        circuits: [{ name: "General", items: ["Plank"] }],
      })],
    }],
  };

  const first = normalizeClientStore(stored, seed);
  const second = normalizeClientStore(first, seed);

  assert.equal(first.backfillReport.processed, 1);
  assert.equal(first.backfillReport.updated, 1);
  assert.equal(second.backfillReport.processed, 0);
  assert.equal(second.backfillReport.alreadyCurrent, 1);
});

test("backfill preserves manual edits and refuses natural-key collisions", () => {
  const edited = workout({
    id: "manual-edit",
    source: "manual_edit",
    rawNote: "Workout 1 - 4/1\nMain\nSquat 3x10",
    title: "Coach corrected title",
  });
  const colliding = workout({
    id: "collision-source",
    workout: 3,
    date: "4/3",
    source: "trainer_note_import",
    parserVersion: 1,
    rawNote: "Workout 2 - 4/2\nMain\nRow 3x10",
  });
  const occupied = workout({
    id: "collision-target",
    workout: 2,
    date: "4/2",
    source: "manual",
  });

  const result = backfillImportedWorkouts([edited, colliding, occupied], {
    now: "2026-07-28T12:00:00.000Z",
  });

  assert.equal(result.report.skippedManualEdits, 1);
  assert.equal(result.report.failures.length, 1);
  assert.match(result.report.failures[0].reason, /collide/i);
  assert.equal(result.workouts.find((item) => item.id === "manual-edit").title, "Coach corrected title");
  assert.equal(result.workouts.find((item) => item.id === "collision-source").workout, 3);
});

test("backfill reports old imports whose original note is unavailable", () => {
  const result = backfillImportedWorkouts([
    workout({ source: "trainer_note_import", parserVersion: 1, rawNote: "" }),
  ]);

  assert.equal(result.report.processed, 0);
  assert.equal(result.report.missingSourceNotes, 1);
});
