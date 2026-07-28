import { dedupeWorkouts, getWorkoutNaturalKey, sanitizeWorkout } from "./workoutParser.js";

const DEFAULT_CLIENT_ID = "client-steven";
const DEFAULT_CALORIE_THRESHOLD_PERCENT = 40;
const DEFAULT_ZONE_THRESHOLD_PERCENT = 90;

export const CLIENT_STORE_VERSION = 2;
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

  return dedupeWorkouts(workouts);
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
  });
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

export function normalizeClientRecord(client, fallback) {
  return {
    schemaVersion: CLIENT_STORE_VERSION,
    id: String(client?.id || fallback?.id || createId()),
    name: String(client?.name || fallback?.name || "Untitled client").trim() || "Untitled client",
    notes: String(client?.notes ?? fallback?.notes ?? "").trim(),
    workouts: migrateWorkoutLayers(client, fallback),
    weeklyTargets: normalizeWeeklyTargets(
      Array.isArray(client?.weeklyTargets)
        ? client.weeklyTargets
        : Array.isArray(fallback?.weeklyTargets) ? fallback.weeklyTargets : [],
    ),
    exerciseImpactOverrides: normalizeExerciseImpactOverrides(client?.exerciseImpactOverrides ?? fallback?.exerciseImpactOverrides),
    trainerNotes: String(client?.trainerNotes ?? ""),
  };
}

export function normalizeClientStore(storedStore, seedClient) {
  const fallbackSeed = normalizeClientRecord(seedClient, seedClient);
  const storedClients = Array.isArray(storedStore)
    ? storedStore
    : Array.isArray(storedStore?.clients) ? storedStore.clients : [];
  const normalizedClients = storedClients.length > 0
    ? storedClients.map((client) => normalizeClientRecord(
      client,
      client?.id === fallbackSeed.id ? fallbackSeed : undefined,
    ))
    : [fallbackSeed];

  if (!normalizedClients.some((client) => client.id === fallbackSeed.id)) {
    normalizedClients.unshift(fallbackSeed);
  }

  const requestedActiveClientId = !Array.isArray(storedStore) ? String(storedStore?.activeClientId || "") : "";
  const activeClientId = normalizedClients.some((client) => client.id === requestedActiveClientId)
    ? requestedActiveClientId
    : normalizedClients[0].id;

  return {
    version: CLIENT_STORE_VERSION,
    activeClientId,
    clients: normalizedClients,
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
