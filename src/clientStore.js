import {
  CURRENT_WORKOUT_PARSER_VERSION,
  dedupeWorkouts,
  getWorkoutNaturalKey,
  normalizeDateInput,
  parseTrainerWorkoutBlock,
  sanitizeWorkout,
} from "./workoutParser.js";

const DEFAULT_CLIENT_ID = "client-steven";
const DEFAULT_CALORIE_THRESHOLD_PERCENT = 40;
const DEFAULT_ZONE_THRESHOLD_PERCENT = 90;

export const CLIENT_STORE_VERSION = 3;
export const CLIENT_STORE_STORAGE_KEY = "workout-tracker-store-v2";
export const LEGACY_CLIENT_STORE_STORAGE_KEY = "workout-tracker-clients-v1";
export const LEGACY_TRAINER_IMPORT_STORAGE_KEY = "workout-tracker-imported-workouts-v1";
export const LEGACY_EDITED_WORKOUT_STORAGE_KEY = "workout-tracker-edited-workouts-v1";

function createId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `client-${crypto.randomUUID()}`;
  }
  return `client-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function toFiniteNumber(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function normalizeWeeklyTarget(target = {}, index = 0) {
  const rawZoneMinutes = target?.zoneMinutes ?? target?.intensity ?? null;
  const zoneMinutes = rawZoneMinutes === null || rawZoneMinutes === undefined || rawZoneMinutes === ""
    ? null
    : Math.max(0, toFiniteNumber(rawZoneMinutes));
  const rawCalorieThresholdPercent = target?.calorieThresholdPercent ?? null;
  const calorieThresholdPercent = rawCalorieThresholdPercent === null || rawCalorieThresholdPercent === undefined || rawCalorieThresholdPercent === ""
    ? DEFAULT_CALORIE_THRESHOLD_PERCENT
    : Math.max(0, toFiniteNumber(rawCalorieThresholdPercent, DEFAULT_CALORIE_THRESHOLD_PERCENT));
  const rawZonePercent = target?.zonePercent ?? null;
  const zonePercent = rawZonePercent === null || rawZonePercent === undefined || rawZonePercent === ""
    ? zoneMinutes === null ? null : DEFAULT_ZONE_THRESHOLD_PERCENT
    : Math.max(0, toFiniteNumber(rawZonePercent, DEFAULT_ZONE_THRESHOLD_PERCENT));
  const calories = Math.max(0, toFiniteNumber(target?.calories ?? target?.calorieGoal));
  const reportedCalories = target?.reportedCalories === null || target?.reportedCalories === undefined || target?.reportedCalories === ""
    ? calories
    : Math.max(0, toFiniteNumber(target.reportedCalories));
  const reportedZoneMinutes = target?.reportedZoneMinutes === null || target?.reportedZoneMinutes === undefined || target?.reportedZoneMinutes === ""
    ? null
    : Math.max(0, toFiniteNumber(target.reportedZoneMinutes));
  const unsupervisedCalories = Math.max(0, toFiniteNumber(target?.unsupervisedCalories));
  const unsupervisedZoneMinutes = Math.max(0, toFiniteNumber(target?.unsupervisedZoneMinutes));

  return {
    week: Math.max(1, toFiniteNumber(target?.week, index + 1)),
    calories,
    reportedCalories,
    calorieThresholdPercent,
    zoneMinutes,
    zonePercent,
    reportedZoneMinutes,
    unsupervisedCalories,
    unsupervisedZoneMinutes,
    unsupervisedNotes: String(target?.unsupervisedNotes ?? ""),
  };
}

function normalizeWeeklyTargets(targets = []) {
  if (!Array.isArray(targets)) return [];
  const byWeek = new Map();
  targets.forEach((target, index) => {
    const normalized = normalizeWeeklyTarget(target, index);
    byWeek.set(normalized.week, normalized);
  });
  return [...byWeek.values()].sort((left, right) => left.week - right.week);
}

function normalizeImpactGroupKeys(groupKeys) {
  if (!Array.isArray(groupKeys)) return [];
  return [...new Set(groupKeys
    .map((groupKey) => String(groupKey ?? "").trim())
    .filter((groupKey) => groupKey && groupKey.includes("::")))];
}

function normalizeExerciseImpactOverrides(overrides = {}) {
  if (!overrides || typeof overrides !== "object" || Array.isArray(overrides)) return {};
  const normalized = {};
  Object.entries(overrides).forEach(([movementKey, impact]) => {
    const normalizedMovementKey = String(movementKey ?? "").trim();
    if (!normalizedMovementKey) return;
    const primary = normalizeImpactGroupKeys(impact?.primary);
    const secondary = normalizeImpactGroupKeys(impact?.secondary).filter((groupKey) => !primary.includes(groupKey));
    if (primary.length > 0 || secondary.length > 0) {
      normalized[normalizedMovementKey] = { primary, secondary };
    }
  });
  return normalized;
}

function legacyWorkoutKey(workout) {
  return `${Number(workout?.workout) || 0}-${String(workout?.date || "").trim()}`;
}

function workoutSnapshot(workout) {
  const sanitized = sanitizeWorkout({ ...workout, revisionHistory: [] }, Number(workout?.workout) || 1);
  return { ...sanitized, revisionHistory: [] };
}

function canonicalWorkoutValue(workout) {
  return JSON.stringify({
    workout: workout.workout,
    performedOn: workout.performedOn,
    title: workout.title,
    circuits: workout.circuits.map((circuit) => ({
      name: circuit.name,
      items: circuit.items,
    })),
    sourceConfidence: workout.sourceConfidence,
    parseWarnings: workout.parseWarnings,
  });
}

function hasExplicitWorkoutNumber(rawNote) {
  return /\b(?:workout|session|day)\s*#?\s*\d+\b/i.test(rawNote);
}

function hasExplicitYear(rawNote) {
  return /\b(?:19|20)\d{2}\b/.test(rawNote);
}

function createBackfillReport() {
  return {
    eligible: 0,
    processed: 0,
    updated: 0,
    unchanged: 0,
    alreadyCurrent: 0,
    skippedManualEdits: 0,
    missingSourceNotes: 0,
    failures: [],
  };
}

function combineBackfillReports(reports) {
  return reports.reduce((combined, report) => ({
    eligible: combined.eligible + report.eligible,
    processed: combined.processed + report.processed,
    updated: combined.updated + report.updated,
    unchanged: combined.unchanged + report.unchanged,
    alreadyCurrent: combined.alreadyCurrent + report.alreadyCurrent,
    skippedManualEdits: combined.skippedManualEdits + report.skippedManualEdits,
    missingSourceNotes: combined.missingSourceNotes + report.missingSourceNotes,
    failures: [...combined.failures, ...report.failures],
  }), createBackfillReport());
}

export function backfillImportedWorkouts(workoutList = [], options = {}) {
  const force = Boolean(options.force);
  const now = String(options.now || new Date().toISOString());
  const workouts = dedupeWorkouts(workoutList);
  const report = createBackfillReport();
  const occupiedNaturalKeys = new Map(
    workouts.map((workout) => [getWorkoutNaturalKey(workout), workout.id]),
  );

  const backfilledWorkouts = workouts.map((workout) => {
    if (workout.source === "manual_edit") {
      if (workout.rawNote) report.skippedManualEdits += 1;
      return workout;
    }
    if (workout.source !== "trainer_note_import") return workout;

    report.eligible += 1;
    if (!force && Number(workout.parserVersion) >= CURRENT_WORKOUT_PARSER_VERSION) {
      report.alreadyCurrent += 1;
      return workout;
    }

    const rawNote = String(workout.rawNote || "").trim();
    if (!rawNote) {
      report.missingSourceNotes += 1;
      return workout;
    }

    const parsed = parseTrainerWorkoutBlock(rawNote, Number(workout.workout) || 1);
    if (parsed.errors.length > 0) {
      report.failures.push({
        workoutId: workout.id,
        workout: workout.workout,
        date: workout.date,
        reason: parsed.errors.join(" "),
      });
      return workout;
    }

    const reparsed = parsed.workout;
    const preserveStoredYear = !hasExplicitYear(rawNote)
      && normalizeDateInput(reparsed.performedOn || reparsed.date) === normalizeDateInput(workout.performedOn || workout.date);
    const candidateBase = {
      ...reparsed,
      id: workout.id,
      workout: hasExplicitWorkoutNumber(rawNote) ? reparsed.workout : workout.workout,
      performedOn: preserveStoredYear ? workout.performedOn : reparsed.performedOn,
      source: "trainer_note_import",
      rawNote: workout.rawNote,
      parserVersion: CURRENT_WORKOUT_PARSER_VERSION,
      backfilledAt: now,
      createdAt: workout.createdAt,
    };
    const candidateNaturalKey = getWorkoutNaturalKey(candidateBase);
    const existingOwnerId = occupiedNaturalKeys.get(candidateNaturalKey);
    if (existingOwnerId && existingOwnerId !== workout.id) {
      report.failures.push({
        workoutId: workout.id,
        workout: workout.workout,
        date: workout.date,
        reason: "The reparsed workout number and date collide with another saved workout.",
      });
      return workout;
    }

    const structureChanged = canonicalWorkoutValue(workout) !== canonicalWorkoutValue(candidateBase);
    const revisionHistory = structureChanged
      ? [
        ...(workout.revisionHistory ?? []),
        { updatedAt: now, workout: workoutSnapshot(workout) },
      ]
      : workout.revisionHistory;
    const candidate = sanitizeWorkout({
      ...candidateBase,
      updatedAt: structureChanged ? now : workout.updatedAt,
      revisionHistory,
    }, Number(workout.workout) || 1);

    const previousNaturalKey = getWorkoutNaturalKey(workout);
    if (previousNaturalKey !== candidateNaturalKey) {
      occupiedNaturalKeys.delete(previousNaturalKey);
      occupiedNaturalKeys.set(candidateNaturalKey, workout.id);
    }
    report.processed += 1;
    if (structureChanged) report.updated += 1;
    else report.unchanged += 1;
    return candidate;
  });

  return {
    workouts: dedupeWorkouts(backfilledWorkouts),
    report,
  };
}

function migrateWorkoutLayers(client, fallback) {
  const fallbackWorkouts = Array.isArray(fallback?.workouts) ? fallback.workouts : [];
  const storedWorkouts = Array.isArray(client?.workouts) ? client.workouts : fallbackWorkouts;
  const defaultSource = client?.usesSeedData || fallback?.usesSeedData ? "seed" : "manual";
  let workouts = dedupeWorkouts(storedWorkouts.map((workout) => ({
    ...workout,
    source: workout?.source || defaultSource,
  })));

  const legacyImports = Array.isArray(client?.importedWorkouts) ? client.importedWorkouts : [];
  workouts = dedupeWorkouts([
    ...workouts,
    ...legacyImports.map((workout) => ({
      ...workout,
      source: workout?.source || "trainer_note_import",
    })),
  ]);

  const legacyEdits = Array.isArray(client?.editedWorkoutRecords) ? client.editedWorkoutRecords : [];
  legacyEdits.forEach((record) => {
    if (!record?.workout || !record?.originalKey) return;
    const existingIndex = workouts.findIndex((workout) => (
      workout.id === record.originalKey
      || legacyWorkoutKey(workout) === String(record.originalKey)
      || getWorkoutNaturalKey(workout) === String(record.originalKey)
    ));
    const existing = existingIndex >= 0 ? workouts[existingIndex] : null;
    const edited = sanitizeWorkout({
      ...record.workout,
      id: existing?.id || record.workout.id,
      source: "manual_edit",
      revisionHistory: existing ? [{
        updatedAt: "",
        workout: workoutSnapshot(existing),
      }] : [],
    }, Number(record.workout.workout) || workouts.length + 1);
    if (existingIndex >= 0) workouts.splice(existingIndex, 1, edited);
    else workouts.push(edited);
  });

  return backfillImportedWorkouts(workouts);
}

export function mergeImportedWorkouts(existingWorkouts = [], incomingWorkouts = []) {
  const workouts = dedupeWorkouts(existingWorkouts);
  const added = [];
  const duplicates = [];
  const conflicts = [];
  const now = new Date().toISOString();

  incomingWorkouts.forEach((incoming, index) => {
    const normalized = sanitizeWorkout({
      ...incoming,
      source: "trainer_note_import",
      createdAt: incoming?.createdAt || now,
      updatedAt: now,
    }, workouts.length + index + 1);
    const existing = workouts.find((workout) => getWorkoutNaturalKey(workout) === getWorkoutNaturalKey(normalized));
    if (!existing) {
      workouts.push(normalized);
      added.push(normalized);
      return;
    }
    if (canonicalWorkoutValue(existing) === canonicalWorkoutValue(normalized)) {
      duplicates.push(normalized);
      return;
    }
    conflicts.push({ incoming: normalized, existing });
  });

  return {
    workouts: dedupeWorkouts(workouts),
    added,
    duplicates,
    conflicts,
  };
}

export function createSeedClient({ seedWorkouts = [], seedWeeklyTargets = [], seedYear = 2026 } = {}) {
  return {
    schemaVersion: CLIENT_STORE_VERSION,
    id: DEFAULT_CLIENT_ID,
    name: "Steven Meyer",
    notes: "Seed client with the restored workout archive.",
    workouts: dedupeWorkouts(seedWorkouts.map((workout) => {
      const [month, day] = String(workout?.date || "").split("/").map(Number);
      const performedOn = workout?.performedOn || (
        Number.isInteger(month) && Number.isInteger(day)
          ? `${seedYear}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`
          : ""
      );
      return {
        ...workout,
        performedOn,
        source: "seed",
      };
    })),
    weeklyTargets: normalizeWeeklyTargets(seedWeeklyTargets),
    exerciseImpactOverrides: {},
    trainerNotes: "",
  };
}

export function createBlankClient(name) {
  return {
    schemaVersion: CLIENT_STORE_VERSION,
    id: createId(),
    name: String(name || "New client").trim() || "New client",
    notes: "",
    workouts: [],
    weeklyTargets: [],
    exerciseImpactOverrides: {},
    trainerNotes: "",
  };
}

function normalizeClientRecordWithReport(client, fallback) {
  const migration = migrateWorkoutLayers(client, fallback);
  return {
    client: {
      schemaVersion: CLIENT_STORE_VERSION,
      id: String(client?.id || fallback?.id || createId()),
      name: String(client?.name || fallback?.name || "Untitled client").trim() || "Untitled client",
      notes: String(client?.notes ?? fallback?.notes ?? "").trim(),
      workouts: migration.workouts,
      weeklyTargets: normalizeWeeklyTargets(
        Array.isArray(client?.weeklyTargets)
          ? client.weeklyTargets
          : Array.isArray(fallback?.weeklyTargets) ? fallback.weeklyTargets : [],
      ),
      exerciseImpactOverrides: normalizeExerciseImpactOverrides(client?.exerciseImpactOverrides ?? fallback?.exerciseImpactOverrides),
      trainerNotes: String(client?.trainerNotes ?? ""),
    },
    backfillReport: migration.report,
  };
}

export function normalizeClientRecord(client, fallback) {
  return normalizeClientRecordWithReport(client, fallback).client;
}

export function normalizeClientStore(storedStore, seedClient) {
  const fallbackSeedResult = normalizeClientRecordWithReport(seedClient, seedClient);
  const fallbackSeed = fallbackSeedResult.client;
  const storedClients = Array.isArray(storedStore)
    ? storedStore
    : Array.isArray(storedStore?.clients) ? storedStore.clients : [];
  const normalizedResults = storedClients.length > 0
    ? storedClients.map((client) => normalizeClientRecordWithReport(
      client,
      client?.id === fallbackSeed.id ? fallbackSeed : undefined,
    ))
    : [fallbackSeedResult];
  const normalizedClients = normalizedResults.map((result) => result.client);

  if (!normalizedClients.some((client) => client.id === fallbackSeed.id)) {
    normalizedClients.unshift(fallbackSeed);
    normalizedResults.unshift(fallbackSeedResult);
  }

  const requestedActiveClientId = !Array.isArray(storedStore) ? String(storedStore?.activeClientId || "") : "";
  const activeClientId = normalizedClients.some((client) => client.id === requestedActiveClientId)
    ? requestedActiveClientId
    : normalizedClients[0].id;

  return {
    version: CLIENT_STORE_VERSION,
    activeClientId,
    clients: normalizedClients,
    backfillReport: combineBackfillReports(normalizedResults.map((result) => result.backfillReport)),
  };
}

export function serializeClientStore(clients, activeClientId) {
  return JSON.stringify({
    version: CLIENT_STORE_VERSION,
    activeClientId,
    savedAt: new Date().toISOString(),
    clients,
  });
}

export function updateClientRecord(clients, clientId, updater) {
  return clients.map((client) => {
    if (client.id !== clientId) return client;
    return {
      ...updater(client),
      schemaVersion: CLIENT_STORE_VERSION,
    };
  });
}
