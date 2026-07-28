import assert from "node:assert/strict";
import test from "node:test";

import {
  normalizeDateInput,
  parseExerciseItem,
  parseTrainerWorkoutNotes,
} from "../src/workoutParser.js";

function parseExercise(line) {
  return parseExerciseItem(line, {
    workoutNumber: 1,
    workoutTitle: "Test",
    date: "4/1",
    dateLabel: "Apr 1",
    timestamp: 0,
    workoutIndex: 0,
    circuitName: "General",
    circuitIndex: 0,
    itemIndex: 0,
  });
}

test("normalizes numeric and named dates found inside headers", () => {
  assert.equal(normalizeDateInput("Workout 12 - 4/19"), "4/19");
  assert.equal(normalizeDateInput("Session 13 Apr 20"), "4/20");
  assert.equal(normalizeDateInput("Day 8 21 April 2025"), "4/21");
  assert.equal(normalizeDateInput("not a date"), "");
});

test("parses load plus set shorthand without dropping the load", () => {
  const exercise = parseExercise("Goblet Squat 25 lbs 3x10");

  assert.equal(exercise.name, "Goblet Squat");
  assert.equal(exercise.bestLoad, 25);
  assert.equal(exercise.totalSets, 3);
  assert.equal(exercise.totalCountVolume, 30);
  assert.equal(exercise.variations[0].summary, "25 lbs · 10, 10, 10");
});

test("parses bodyweight shorthand and timed sets", () => {
  const pushups = parseExercise("Push-ups 3x12");
  const plank = parseExercise("Plank 3x45 sec");

  assert.equal(pushups.totalSets, 3);
  assert.equal(pushups.totalCountVolume, 36);
  assert.equal(plank.totalSets, 3);
  assert.equal(plank.totalCountVolume, 0);
  assert.equal(plank.totalTimeVolume, 135);
});

test("keeps distinct exercises separate even when they share a movement pattern", () => {
  const zotman = parseExercise("DB Zotman Curls 20 lbs 3x10");
  const preacher = parseExercise("Preacher Curl 20 lbs 3x10");
  const repeatedZotman = parseExercise("Zotman Curl 25 lbs 3x8");

  assert.equal(zotman.movementPattern, "Curl");
  assert.equal(preacher.movementPattern, "Curl");
  assert.notEqual(zotman.movementKey, preacher.movementKey);
  assert.equal(zotman.movementKey, repeatedZotman.movementKey);
});

test("keeps date-only rows out of exercise sections", () => {
  const result = parseTrainerWorkoutNotes(`4/21
Upper
Bench Press: 135 lb 4x8
One-arm Row 50lbs 10/10, 10/10`);

  assert.deepEqual(result.errors, []);
  assert.equal(result.workouts[0].date, "4/21");
  assert.deepEqual(result.workouts[0].circuits[0].items, [
    "Bench Press: 135 lb 4x8",
    "One-arm Row 50lbs 10/10, 10/10",
  ]);
});

test("recognizes acronyms as exercises rather than section headings", () => {
  const result = parseTrainerWorkoutNotes(`Workout 15 (4/22)
Superset A
RDL
- 40lbs @ 10
- 50lbs @ 8
Shoulder Press
- 20lbs @ 12, 10`);

  assert.deepEqual(result.errors, []);
  assert.equal(result.workouts[0].circuits[0].name, "Superset A");
  assert.deepEqual(result.workouts[0].circuits[0].items, [
    "RDL — 40lbs @ 10 | 50lbs @ 8",
    "Shoulder Press — 20lbs @ 12, 10",
  ]);
});

test("recognizes unbulleted exercise rows with @ and attaches following load rows", () => {
  const result = parseTrainerWorkoutNotes(`Workout 16 (4/24)
Core
Janda Sit Ups @
Yellow support @ 4
Green
Plank @ 1:15`);

  assert.deepEqual(result.errors, []);
  assert.deepEqual(result.workouts[0].parseWarnings, []);
  assert.deepEqual(result.workouts[0].circuits[0].items, [
    "Janda Sit Ups — Yellow support @ 4 | Green",
    "Plank @ 1:15",
  ]);
});

test("attaches rep-only and time-only set rows to the preceding exercise", () => {
  const result = parseTrainerWorkoutNotes(`Workout 17 (4/27)
Main
Goblet Squat
3x10
RDL
10, 10, 8
Plank
45 sec, 40 sec`);

  assert.deepEqual(result.errors, []);
  assert.deepEqual(result.workouts[0].circuits[0].items, [
    "Goblet Squat — 3x10",
    "RDL — 10, 10, 8",
    "Plank — 45 sec, 40 sec",
  ]);

  const exercises = result.workouts[0].circuits[0].items.map(parseExercise);
  assert.equal(exercises[0].totalCountVolume, 30);
  assert.equal(exercises[1].totalCountVolume, 28);
  assert.equal(exercises[2].totalTimeVolume, 85);
});

test("preserves the source note and a stable identity", () => {
  const note = `Session 13 Apr 20
Circuit 1
- Lat Pulldown
90 lbs x 10`;
  const first = parseTrainerWorkoutNotes(note).workouts[0];
  const second = parseTrainerWorkoutNotes(note).workouts[0];

  assert.equal(first.title, "Lat Pulldown");
  assert.equal(first.performedOn, `${new Date().getFullYear()}-04-20`);
  assert.equal(first.rawNote, note);
  assert.equal(first.id, second.id);
});
