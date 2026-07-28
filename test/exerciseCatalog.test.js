import assert from "node:assert/strict";
import test from "node:test";

import {
  EXERCISE_CATALOG_SOURCE_URL,
  exerciseCatalog,
  resolveCatalogExercise,
} from "../src/exerciseCatalog.js";
import { parseExerciseItem } from "../src/workoutParser.js";

function parseExercise(line) {
  return parseExerciseItem(line, {
    workoutNumber: 1,
    workoutTitle: "Catalog test",
    date: "4/1",
    dateLabel: "Apr 1",
    timestamp: 0,
    workoutIndex: 0,
    circuitName: "General",
    circuitIndex: 0,
    itemIndex: 0,
  });
}

test("contains a normalized snapshot of the official catalog", () => {
  assert.ok(exerciseCatalog.length >= 280);
  assert.equal(EXERCISE_CATALOG_SOURCE_URL, "https://www.couragecornerny.com/exercise-catalog");
});

test("resolves catalog spelling, shorthand, and trainer-note aliases", () => {
  assert.equal(resolveCatalogExercise("Pulsing Squats").canonicalName, "Pulsing Squat");
  assert.equal(resolveCatalogExercise("SDHP").canonicalName, "Sumo Deadlift High Pull");
  assert.equal(resolveCatalogExercise("Palof Press").canonicalName, "Pallof Press");
  assert.equal(resolveCatalogExercise("Russian twist smashes").canonicalName, "Russian-Twist Slam");
});

test("does not turn a broad name into a more specific catalog movement", () => {
  assert.equal(resolveCatalogExercise("Side Plank"), null);
  assert.equal(resolveCatalogExercise("Side Plank Raises").canonicalName, "Side-Plank Hip Raise");
});

test("retains multiple equipment contexts for repeated catalog movements", () => {
  const highKnees = resolveCatalogExercise("High Knees");
  const equipment = highKnees.contexts.map((context) => context.equipment);

  assert.ok(equipment.includes("Body Weight"));
  assert.ok(equipment.includes("Battle Rope"));
  assert.ok(equipment.includes("Jump Rope"));
});

test("enriches parsed exercises without replacing the raw trainer wording", () => {
  const exercise = parseExercise("Janda Sit Ups — Yellow support @ 4");

  assert.equal(exercise.name, "Janda Sit Ups");
  assert.equal(exercise.movementLabel, "Janda Sit-Up");
  assert.equal(exercise.catalogMatch.canonicalName, "Janda Sit-Up");
  assert.equal(exercise.catalogMatch.sourceUrl, EXERCISE_CATALOG_SOURCE_URL);
  assert.deepEqual(exercise.taxonomy, { family: "Core", group: "Core" });
});
