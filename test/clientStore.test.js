import assert from "node:assert/strict";
import test from "node:test";

import {
  CLIENT_STORE_VERSION,
  createBlankClient,
  createSeedClient,
  mergeImportedWorkouts,
  normalizeClientStore,
  serializeClientStore,
  updateClientRecord,
} from "../src/clientStore.js";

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
