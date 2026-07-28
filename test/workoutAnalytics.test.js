import assert from "node:assert/strict";
import test from "node:test";

import { buildDashboardData } from "../src/workoutAnalytics.js";

function workout(number, date, items) {
  return {
    workout: number,
    date,
    title: `Workout ${number}`,
    circuits: [{ name: "Main", items }],
  };
}

test("builds progression histories by exercise identity, not only movement pattern", () => {
  const dashboard = buildDashboardData([
    workout(1, "4/1", ["DB Zotman Curls 20 lbs 3x10", "Preacher Curl 20 lbs 3x10"]),
    workout(2, "4/3", ["Zotman Curl 25 lbs 3x8"]),
  ]);

  const zotman = dashboard.exerciseHistories.find((history) => history.name.includes("Zotman"));
  const preacher = dashboard.exerciseHistories.find((history) => history.name.includes("Preacher"));

  assert.equal(dashboard.exerciseHistories.length, 2);
  assert.equal(zotman.sessionCount, 2);
  assert.equal(preacher.sessionCount, 1);
  assert.equal(dashboard.repeatedExercises.length, 1);
});

test("continues to honor impact overrides saved under legacy pattern keys", () => {
  const dashboard = buildDashboardData(
    [workout(1, "4/1", ["Preacher Curl 20 lbs 3x10"])],
    {
      exerciseImpactOverrides: {
        "Biceps::curl": {
          primary: ["Lower Body::Glutes"],
          secondary: [],
        },
      },
    },
  );

  assert.equal(dashboard.exerciseHistories[0].taxonomy.family, "Lower Body");
  assert.equal(dashboard.exerciseHistories[0].taxonomy.group, "Glutes");
});
