import { EXERCISE_CATALOG_SOURCE_URL, resolveCatalogExercise } from "./exerciseCatalog.js";

const CURRENT_YEAR = new Date().getFullYear();

export const CURRENT_WORKOUT_PARSER_VERSION = 2;

function stableHash(value) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}

function isValidDateParts(month, day, year = CURRENT_YEAR) {
  if (!Number.isInteger(month) || !Number.isInteger(day) || !Number.isInteger(year)) return false;
  const candidate = new Date(year, month - 1, day);
  return candidate.getFullYear() === year && candidate.getMonth() === month - 1 && candidate.getDate() === day;
}

function getDateParts(value) {
  const trimmed = String(value ?? "").trim();
  if (!trimmed) return null;

  const isoMatch = trimmed.match(/\b(\d{4})-(\d{1,2})-(\d{1,2})\b/);
  if (isoMatch) {
    const [, yearText, monthText, dayText] = isoMatch;
    const parts = { year: Number(yearText), month: Number(monthText), day: Number(dayText) };
    return isValidDateParts(parts.month, parts.day, parts.year) ? parts : null;
  }

  const numericMatch = trimmed.match(/\b(\d{1,2})[\/.\-](\d{1,2})(?:[\/.\-](\d{2,4}))?\b/);
  if (numericMatch) {
    const rawYear = numericMatch[3] ? Number(numericMatch[3]) : CURRENT_YEAR;
    const year = rawYear < 100 ? 2000 + rawYear : rawYear;
    const parts = { year, month: Number(numericMatch[1]), day: Number(numericMatch[2]) };
    return isValidDateParts(parts.month, parts.day, parts.year) ? parts : null;
  }

  const monthNames = {
    jan: 1, january: 1, feb: 2, february: 2, mar: 3, march: 3, apr: 4, april: 4, may: 5,
    jun: 6, june: 6, jul: 7, july: 7, aug: 8, august: 8, sep: 9, sept: 9, september: 9,
    oct: 10, october: 10, nov: 11, november: 11, dec: 12, december: 12,
  };
  const monthFirstMatches = [...trimmed.matchAll(/\b([A-Za-z]{3,9})\s+(\d{1,2})(?:,?\s+(\d{4}))?\b/g)];
  for (const match of monthFirstMatches) {
    const month = monthNames[match[1].toLowerCase()];
    const year = match[3] ? Number(match[3]) : CURRENT_YEAR;
    const day = Number(match[2]);
    if (month && isValidDateParts(month, day, year)) return { year, month, day };
  }

  const dayFirstMatches = [...trimmed.matchAll(/\b(\d{1,2})\s+([A-Za-z]{3,9})(?:,?\s+(\d{4}))?\b/g)];
  for (const match of dayFirstMatches) {
    const month = monthNames[match[2].toLowerCase()];
    const year = match[3] ? Number(match[3]) : CURRENT_YEAR;
    const day = Number(match[1]);
    if (month && isValidDateParts(month, day, year)) return { year, month, day };
  }

  return null;
}

function toIsoDate(parts) {
  if (!parts) return "";
  return `${parts.year}-${String(parts.month).padStart(2, "0")}-${String(parts.day).padStart(2, "0")}`;
}

export function createWorkoutId(workout = {}, rawSource = "") {
  if (workout?.id) return String(workout.id);
  const date = String(workout?.performedOn || workout?.date || "").trim();
  const number = Number(workout?.workout ?? workout?.workoutNumber) || 0;
  const title = normalizeText(workout?.title || "");
  const sourceFingerprint = normalizeText(rawSource).slice(0, 500);
  return `workout-${stableHash(`${date}|${number}|${title}|${sourceFingerprint}`)}`;
}

export const taxonomyRules = [
  { family: "Core", group: "Core", keywords: ["plank", "crunch", "deadbug", "hollow", "sit up", "russian twist", "twister", "leg lift", "l sit", "log roll", "reverse crunch", "toe touch", "flutter", "v up", "tornado", "stir the pot", "evil wheel", "bike crunch", "supermen", "knee tuck", "starfish", "core hackey", "swiss ball roll out"] },
  { family: "Athletic", group: "Mobility", keywords: ["mobility", "stretch", "circle", "flexion", "rotation", "breathing", "leg swing", "arm swing", "wrist push pull", "shoulder packing"] },
  { family: "Athletic", group: "Conditioning", keywords: ["mountain climber", "high knee", "butt kicker", "burpee", "jumping jack", "seal jack", "lunge jack", "soccer shuffle", "battle rope", "drum roll", "jump rope", "sprinter"] },
  { family: "Arms", group: "Forearms & Grip", keywords: ["forearm", "pronation", "suitcase carr", "bottoms up hold", "palof", "pallof"] },
  { family: "Arms", group: "Biceps", keywords: ["curl", "preacher", "zotman", "spider", "gunslinger", "swimmer"] },
  { family: "Arms", group: "Triceps", keywords: ["french press", "kickback", "diamond p up", "close grip press", "skull crusher", "tricep", "blast off"] },
  { family: "Upper Body", group: "Back", keywords: ["row", "lat pull", "pulldown", "pull down", "pull up", "chin up", "pull over", "face pull", "dead hang", "high row", "shrug"] },
  { family: "Upper Body", group: "Shoulders", keywords: ["thruster", "halo", "z press", "waiter press", "oh press", "overhead press", "shoulder press", "military press", "arnold press", "lateral raise", "front raise", "iron cross", "scaption", "saxon", "shins shoulders sky", "at raises"] },
  { family: "Upper Body", group: "Chest", keywords: ["press", "fly", "p up", "push up", "decline", "dragon press", "chest press"] },
  { family: "Lower Body", group: "Glutes", keywords: ["glute", "hip thrust", "donkey", "clamshell", "jane fonda", "bridge", "kick back", "kickbacks"] },
  { family: "Lower Body", group: "Hamstrings", keywords: ["rdl", "deadlift", "hamstring", "good morning", "rev hyper", "back extension"] },
  { family: "Lower Body", group: "Quads", keywords: ["squat", "thruster", "stand up", "pistol", "cossack", "lunge", "split squat", "bulgarian", "step up", "vargas", "spanish squat", "wall squat"] },
  { family: "Lower Body", group: "Calves", keywords: ["calve", "calf", "donkey raise", "bounce"] },
  { family: "Athletic", group: "Power & Skill", keywords: ["clean", "snatch", "jerk", "swing", "sdhp"] },
];

export function normalizeText(value = "") {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

export function groupBy(items, getKey) {
  return items.reduce((map, item) => {
    const key = getKey(item);
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(item);
    return map;
  }, new Map());
}

export function formatDateLabel(dateText) {
  const parts = getDateParts(dateText);
  if (!parts) return String(dateText ?? "").trim() || "Date missing";
  return new Date(parts.year, parts.month - 1, parts.day).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function getDateTimestamp(dateText) {
  const parts = getDateParts(dateText);
  return parts ? new Date(parts.year, parts.month - 1, parts.day).getTime() : 0;
}

export function parseLoadValue(loadText) {
  if (!loadText) return null;
  const poundsMatch = loadText.match(/(\d+(?:\.\d+)?)\s*(?:lb[s]?|lns)\b/i);
  if (poundsMatch) return Number(poundsMatch[1]);
  const levelMatch = loadText.match(/lvl\s*(\d+(?:\.\d+)?)/i);
  return levelMatch ? Number(levelMatch[1]) : null;
}

export function parseMeasurement(token) {
  const trimmed = token.trim();
  const timeMatch = trimmed.match(/^(\d+):(\d+)$/);
  if (timeMatch) return { label: trimmed, type: "time", value: Number(timeMatch[1]) * 60 + Number(timeMatch[2]) };
  const durationMatch = trimmed.match(/^(\d+(?:\.\d+)?)\s*(seconds?|secs?|s|minutes?|mins?|m)\b/i);
  if (durationMatch) {
    const multiplier = /^m/i.test(durationMatch[2]) ? 60 : 1;
    return { label: trimmed, type: "time", value: Number(durationMatch[1]) * multiplier };
  }
  const numberMatch = trimmed.match(/-?\d+(?:\.\d+)?/);
  if (numberMatch) return { label: trimmed, type: "count", value: Number(numberMatch[0]) };
  return null;
}

export function parseSetFragment(fragment, index) {
  const label = fragment.trim();
  if (!label || label === "—") return null;
  const parts = label.split("/").map((part) => part.trim()).filter(Boolean);
  const measurements = parts.map(parseMeasurement).filter(Boolean);
  return {
    id: `${label}-${index}`,
    label,
    measurements,
    total: measurements.reduce((sum, measurement) => sum + measurement.value, 0),
    totalCount: measurements.filter((measurement) => measurement.type === "count").reduce((sum, measurement) => sum + measurement.value, 0),
    totalTime: measurements.filter((measurement) => measurement.type === "time").reduce((sum, measurement) => sum + measurement.value, 0),
  };
}

export function parseVariation(rawVariation, index) {
  const variationText = rawVariation.trim();
  if (!variationText) return null;
  const atIndex = variationText.indexOf("@");
  if (atIndex === -1) {
    return {
      id: `${variationText}-${index}`,
      raw: variationText,
      loadText: variationText,
      loadValue: parseLoadValue(variationText),
      sets: [],
      setCount: 0,
      volumeScore: 0,
      countVolume: 0,
      timeVolume: 0,
      bestSet: 0,
      bestCountSet: 0,
      bestTimeSet: 0,
      summary: variationText,
    };
  }
  const loadText = variationText.slice(0, atIndex).trim() || "Mixed / bodyweight";
  const repText = variationText.slice(atIndex + 1).trim();
  const sets = repText.split(",").map((part, setIndex) => parseSetFragment(part, setIndex)).filter(Boolean);
  return {
    id: `${loadText}-${index}`,
    raw: variationText,
    loadText,
    loadValue: parseLoadValue(loadText),
    sets,
    setCount: sets.length,
    volumeScore: sets.reduce((sum, set) => sum + set.total, 0),
    countVolume: sets.reduce((sum, set) => sum + set.totalCount, 0),
    timeVolume: sets.reduce((sum, set) => sum + set.totalTime, 0),
    bestSet: sets.reduce((max, set) => Math.max(max, set.total), 0),
    bestCountSet: sets.reduce((max, set) => Math.max(max, set.totalCount), 0),
    bestTimeSet: sets.reduce((max, set) => Math.max(max, set.totalTime), 0),
    summary: `${loadText} · ${sets.length ? sets.map((set) => set.label).join(", ") : repText || "notes"}`,
  };
}

export function inferTaxonomy(exerciseName, catalogMatch = null) {
  if (catalogMatch?.taxonomy) return catalogMatch.taxonomy;
  const normalized = normalizeText(exerciseName);
  const match = taxonomyRules.find((rule) => rule.keywords.some((keyword) => normalized.includes(normalizeText(keyword))));
  return match ?? { family: "Mixed", group: "Accessory / Skill" };
}

export function deriveMovementPattern(exerciseName, taxonomy) {
  const normalized = normalizeText(exerciseName);
  const patternMatchers = [
    ["Curl", /(curl|preacher|zotman|spider|gunslinger|swimmer)/],
    ["Press", /(press|p up|push up|fly|flies)/],
    ["Row", /(row|high row|pull down|lat pull|face pull|pull over)/],
    ["Squat", /(squat|thruster|stand up|pistol|cossack)/],
    ["Lunge", /(lunge|split squat|bulgarian|step up)/],
    ["Hip Thrust", /(hip thrust|bridge|glute medius hip thrust)/],
    ["Hinge", /(rdl|good morning|hamstring curl|rev hyper|back extension)/],
    ["Calf Raise", /(calve|calf|bounce|donkey raise)/],
    ["Shoulder Raise", /(scaption|iron cross|at raises|halo|waiter press|z press|oh press)/],
    ["Core Hold", /(plank|hollow hold|l sit|side plank|log roll|stir the pot)/],
    ["Crunch / Sit Up", /(crunch|sit up|v ups|v up|toe touch|russian twist|deadbug|leg lift|knee tuck|reverse crunch)/],
    ["Carry / Grip", /(carry|bottoms up hold|pronation|forearm|palof)/],
    ["Olympic / Power", /(clean|snatch|jerk|swing|sdhp)/],
  ];
  const match = patternMatchers.find(([, matcher]) => matcher.test(normalized));
  const compactLabel = exerciseName
    .replace(/\([^)]*\)/g, " ")
    .replace(/\b(uni|unilateral|bilateral|bi|alt|alternating|banded|db|dumbbell|kb|kettlebell|bb|barbell|swiss ball|machine|flat|incline|decline|reverse grip|close grip|wide grip|hr|bw|iso)\b/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
  const identityLabel = compactLabel || exerciseName;
  const identityKey = normalizeText(identityLabel)
    .replace(/\b(rows|curls|squats|lunges|presses|raises|crunches|pulls|pushups)\b/g, (word) => ({
      rows: "row",
      curls: "curl",
      squats: "squat",
      lunges: "lunge",
      presses: "press",
      raises: "raise",
      crunches: "crunch",
      pulls: "pull",
      pushups: "push up",
    })[word] ?? word);
  return {
    key: `${taxonomy.group}::${identityKey || normalized}`,
    label: identityLabel,
    pattern: match?.[0] ?? "Accessory / Skill",
    legacyKey: match ? `${taxonomy.group}::${normalizeText(match[0])}` : null,
  };
}

export function stripBulletPrefix(value) {
  return value.replace(/^[-*•]\s*/, "").replace(/^\d+[.)]\s+/, "").trim();
}

export function normalizeDateInput(value) {
  const parts = getDateParts(value);
  return parts ? `${parts.month}/${parts.day}` : "";
}

export function normalizePerformedOn(value) {
  return toIsoDate(getDateParts(value));
}

export function isLikelyCircuitHeader(value) {
  const trimmed = value.trim().replace(/:$/, "");
  const normalized = normalizeText(trimmed);
  if (!trimmed) return false;
  const catalogMatch = resolveCatalogExercise(trimmed);
  if (catalogMatch?.matchType === "exact" || catalogMatch?.matchType === "alias") return false;
  if (/^(?:block|circuit|section|series|pairing|tri set|giant set|warm up|warmup|cool down|cooldown|core|super set|superset|drop set|accessory|bonus|abdominal|abs\b|progressive overload|finisher|strength|mobility|conditioning|upper\b|lower\b)/.test(normalized)) return true;
  if (/^\d+\s+round(?:s|\b)/.test(normalized)) return true;
  if (looksLikeExerciseDetail(trimmed)) return false;
  const words = trimmed.split(/\s+/).filter(Boolean);
  if (trimmed === trimmed.toUpperCase() && words.length >= 2 && /[A-Z]{3}/.test(trimmed) && !trimmed.includes("@")) return true;
  return false;
}

export function extractDateFromLine(value) {
  return normalizeDateInput(value);
}

export function looksLikeExerciseDetail(value) {
  return /(\d+(?:\.\d+)?\s*(?:lb[s]?|kg)\b|\bbw\b|bodyweight|lvl\s*\d+|@|\d+\s*[xX]\s*\d+|\d+:\d+|\d+\/\d+|\b(?:red|blue|green|purple|black|yellow|orange|pink)\b|\breps?\b|\bsets?\b|\bseconds?\b|\bsecs?\b|\bmins?\b|\bminutes?\b)/i.test(value);
}

export function isLikelyExerciseLine(value) {
  const trimmed = stripBulletPrefix(value.trim());
  if (!trimmed) return false;
  if (isLikelyCircuitHeader(trimmed)) return false;
  if (/^(date|title|notes?)\s*:/i.test(trimmed)) return false;
  if (/^(workout|session|day)\s*#?\s*\d+/i.test(trimmed)) return false;
  if (looksLikeExerciseDetail(trimmed)) return true;
  if (!/[A-Za-z]/.test(trimmed) || trimmed.length > 140) return false;
  if (trimmed.split(/\s+/).length >= 2) return true;
  return /^(?:rdl|squat|squats|lunge|lunges|plank|deadbug|deadbugs|curl|curls|thruster|thrusters|pushups?|pullups?|burpees?|snatch|clean|jerk|rows?)$/i.test(trimmed);
}

export function isLikelyContinuationLine(value) {
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (isLikelyCircuitHeader(trimmed) || /^(date|title|workout|session|day)\b/i.test(trimmed)) return false;
  return /^[|/+,&()]/.test(trimmed) || /^(notes?|focus|cue|tempo|rest|alt\b|alternate\b|same\b|then\b)/i.test(trimmed) || (!isLikelyExerciseLine(trimmed) && trimmed.length <= 120);
}

export function deriveWorkoutTitle(circuits) {
  const names = circuits
    .flatMap((circuit) => circuit.items)
    .slice(0, 2)
    .map((item) => stripBulletPrefix(item).split(/—|:|@/)[0].trim())
    .filter(Boolean);
  return names.length > 0 ? names.join(" + ") : "Trainer intake workout";
}

export function normalizeTrainerExerciseLine(value) {
  let normalized = stripBulletPrefix(value)
    .replace(/[–−]/g, "—")
    .replace(/\s+-\s+/g, " — ")
    .replace(/\s*[|;•]\s*/g, " | ")
    .replace(/\s+/g, " ")
    .trim();

  if (!normalized.includes("—") && normalized.includes(":")) {
    const [left, ...rest] = normalized.split(":");
    const right = rest.join(":").trim();
    if (right && looksLikeExerciseDetail(right)) normalized = `${left.trim()} — ${right}`;
  }

  normalized = normalized.replace(/\bbody ?weight\b/gi, "BW");
  normalized = normalized.replace(/(\d+)\s*lns\b/gi, "$1lbs"); // fix common typo
  const measurementSeries = String.raw`\d+(?::\d+|(?:\.\d+)?(?:\/\d+)?)(?:\s*(?:seconds?|secs?|s|minutes?|mins?|m))?(?:\s*,\s*\d+(?::\d+|(?:\.\d+)?(?:\/\d+)?)(?:\s*(?:seconds?|secs?|s|minutes?|mins?|m))?)*`;
  if (new RegExp(`^${measurementSeries}$`, "i").test(normalized)) {
    normalized = `BW @ ${normalized}`;
  } else {
    normalized = normalized.replace(new RegExp(`(—\\s*)(${measurementSeries})$`, "i"), "$1BW @ $2");
  }
  normalized = normalized.replace(/\b(\d+)\s+sets?\s*(?:of|x)?\s*(\d+(?:\/\d+)?)(\s*(?:seconds?|secs?|s|minutes?|mins?|m)\b)?/gi, (_, sets, reps, unit = "") => {
    const safeSetCount = Math.min(Number(sets), 12);
    const measurement = `${reps}${unit}`.trim();
    return `BW @ ${Array.from({ length: safeSetCount }, () => measurement).join(", ")}`;
  });
  normalized = normalized.replace(/(\b(?:\d+(?:\.\d+)?\s*(?:lb[s]?|kg)|BW|lvl\s*\d+|Red|Blue|Green|Purple|Black|Yellow|Orange|Pink(?:\/[A-Za-z]+)?)\b(?:\s*(?:&|\/)\s*[A-Za-z0-9]+)?)\s+(\d+)\s*[xX]\s*(\d+(?:\/\d+)?)(\s*(?:seconds?|secs?|s|minutes?|mins?|m)\b)?/gi, (_, load, sets, reps, unit = "") => {
    const safeSetCount = Math.min(Number(sets), 8);
    const measurement = `${reps}${unit}`.trim();
    return `${load} @ ${Array.from({ length: safeSetCount }, () => measurement).join(", ")}`;
  });
  normalized = normalized.replace(/(\b(?:\d+(?:\.\d+)?\s*(?:lb[s]?|kg)|BW|lvl\s*\d+|Red|Blue|Green|Purple|Black|Yellow|Orange|Pink(?:\/[A-Za-z]+)?)\b(?:\s*(?:&|\/)\s*[A-Za-z0-9]+)?)\s*[xX]\s*(\d+(?:\/\d+)?)(\s*(?:seconds?|secs?|s|minutes?|mins?|m)\b)?/gi, (_, load, reps, unit = "") => {
    return `${load} @ ${reps}${unit}`.trim();
  });
  normalized = normalized.replace(/\b(\d+)\s*[xX]\s*(\d+(?:\/\d+)?)(\s*(?:seconds?|secs?|s|minutes?|mins?|m)\b)?/gi, (_, sets, reps, unit = "") => {
    const safeSetCount = Math.min(Number(sets), 12);
    const measurement = `${reps}${unit}`.trim();
    return `BW @ ${Array.from({ length: safeSetCount }, () => measurement).join(", ")}`;
  });
  normalized = normalized.replace(/\b(reps?|rep)\b/gi, "").replace(/\s+/g, " ").trim();

  const leadingCount = normalized.match(/^(\d+(?:\/\d+)?)\s+([A-Za-z][A-Za-z0-9 /'()-]{2,})$/);
  if (leadingCount && !/\b(?:lb[s]?|kg|sets?|seconds?|secs?|minutes?|mins?)\b/i.test(normalized)) {
    normalized = `${leadingCount[2].trim()} — BW @ ${leadingCount[1]}`;
  }

  return normalized;
}

export function extractWorkoutMetadataFromLine(value) {
  const line = value.trim();
  const date = extractDateFromLine(line);
  const workoutMatch = line.match(/^(?:workout|session|day)\s*#?\s*(\d+)\b/i) || line.match(/\b(?:workout|session|day)\s*#?\s*(\d+)\b/i);
  const titleMatch = line.match(/^title\s*:?\s*(.+)$/i);
  let inferredTitle = "";

  if (titleMatch) {
    inferredTitle = titleMatch[1].trim();
  } else if (/^(?:workout|session|day)\s*#?\s*\d+/i.test(line)) {
    inferredTitle = line
      .replace(/^(?:workout|session|day)\s*#?\s*\d+\b/i, "")
      .replace(/[·\-|]/g, " ")
      .replace(/\b(?:\d{4}-\d{1,2}-\d{1,2}|\d{1,2}[\/.\-]\d{1,2}(?:[\/.\-]\d{2,4})?|[A-Za-z]{3,9}\s+\d{1,2}(?:,?\s+\d{4})?|\d{1,2}\s+[A-Za-z]{3,9}(?:,?\s+\d{4})?)\b/i, "")
      .replace(/\(\s*\)/g, "") // remove empty parens left after stripping date
      .trim();
  }

  return {
    workoutNumber: workoutMatch ? Number(workoutMatch[1]) : null,
    date,
    title: inferredTitle,
    hasMetadata: Boolean(workoutMatch || date || titleMatch),
  };
}

export function parseExerciseItem(item, context) {
  const normalizedItem = normalizeTrainerExerciseLine(item);
  const explicitSeparatorMatch = normalizedItem.match(/\s+—\s+|:\s+(?=\D*\d|\b(?:BW|Red|Blue|Green|Purple|Black|Yellow|Orange|Pink)\b)/i);
  let endOfName = explicitSeparatorMatch?.index ?? normalizedItem.length;
  let detailStart = explicitSeparatorMatch ? endOfName + explicitSeparatorMatch[0].length : normalizedItem.length;

  if (!explicitSeparatorMatch) {
    const detailCandidates = [];
    const firstLoadMatch = normalizedItem.match(/\b(?:\d+(?:\.\d+)?\s*(?:lb[s]?|kg)|bw|bodyweight|lvl\s*\d+|red|blue|green|purple|black|yellow|orange|pink)\b/i);
    const firstAtIndex = normalizedItem.indexOf("@");
    const firstSetNotationMatch = normalizedItem.match(/\b\d+\s*[xX]\s*\d+(?:\/\d+)?\b/);
    if (firstLoadMatch?.index !== undefined) detailCandidates.push(firstLoadMatch.index);
    if (firstAtIndex >= 0) detailCandidates.push(firstAtIndex);
    if (firstSetNotationMatch?.index !== undefined) detailCandidates.push(firstSetNotationMatch.index);
    if (detailCandidates.length > 0) {
      endOfName = Math.min(...detailCandidates);
      detailStart = endOfName;
    }
  }

  const name = normalizedItem.slice(0, endOfName).replace(/[-:]\s*$/, "").trim() || "Unrecognized exercise";
  let detailText = normalizedItem.slice(detailStart).trim();
  if (detailText.startsWith("@")) detailText = `BW ${detailText}`;
  const variationSource = (detailText || "Notes logged")
    .split("|")
    .map((part) => part.trim())
    .filter(Boolean);
  const variations = variationSource.map((part, index) => parseVariation(part, index)).filter(Boolean);
  const catalogMatch = resolveCatalogExercise(name);
  const identityName = catalogMatch?.canonicalName ?? name;
  const taxonomy = inferTaxonomy(identityName, catalogMatch);
  const movementPattern = deriveMovementPattern(identityName, taxonomy);
  return {
    id: `${context.workoutNumber}-${context.date}-${context.circuitIndex}-${context.itemIndex}`,
    raw: normalizedItem,
    name,
    movementLabel: movementPattern.label,
    movementKey: movementPattern.key,
    movementPattern: movementPattern.pattern,
    legacyMovementKey: movementPattern.legacyKey,
    taxonomy,
    catalogMatch: catalogMatch ? {
      canonicalName: catalogMatch.canonicalName,
      matchType: catalogMatch.matchType,
      confidence: catalogMatch.confidence,
      contexts: catalogMatch.contexts,
      sourceUrl: EXERCISE_CATALOG_SOURCE_URL,
    } : null,
    variations,
    totalSets: variations.reduce((sum, variation) => sum + variation.setCount, 0),
    totalVolume: variations.reduce((sum, variation) => sum + variation.volumeScore, 0),
    totalCountVolume: variations.reduce((sum, variation) => sum + variation.countVolume, 0),
    totalTimeVolume: variations.reduce((sum, variation) => sum + variation.timeVolume, 0),
    bestCountSet: variations.reduce((max, variation) => Math.max(max, variation.bestCountSet ?? 0), 0),
    bestTimeSet: variations.reduce((max, variation) => Math.max(max, variation.bestTimeSet ?? 0), 0),
    bestLoad: variations.reduce((max, variation) => variation.loadValue === null ? max : max === null ? variation.loadValue : Math.max(max, variation.loadValue), null),
    performanceScore: variations.reduce((sum, variation) => sum + variation.volumeScore, 0) + variations.reduce((sum, variation) => sum + variation.setCount, 0) * 4,
    searchText: normalizeText([
      name,
      movementPattern.label,
      movementPattern.pattern,
      taxonomy.family,
      taxonomy.group,
      catalogMatch?.contexts?.flatMap((catalogContext) => [catalogContext.equipment, catalogContext.category, catalogContext.subcategory]).join(" "),
      detailText,
      context.circuitName,
      context.workoutTitle,
    ].join(" ")),
    ...context,
  };
}

export function sortWorkouts(workoutList) {
  return [...workoutList].sort((a, b) => {
    const timestampDelta = getDateTimestamp(a.performedOn || a.date) - getDateTimestamp(b.performedOn || b.date);
    return timestampDelta || (Number(a.workout) || 0) - (Number(b.workout) || 0);
  });
}

export function sanitizeWorkout(workout, fallbackNumber) {
  const dateSource = workout?.performedOn || workout?.date || "";
  const date = normalizeDateInput(dateSource);
  const performedOn = normalizePerformedOn(dateSource);
  const rawNote = String(workout?.rawNote ?? "");
  const revisionHistory = Array.isArray(workout?.revisionHistory)
    ? workout.revisionHistory
      .filter((revision) => revision?.workout)
      .map((revision) => ({
        updatedAt: String(revision.updatedAt || ""),
        workout: sanitizeWorkout({ ...revision.workout, revisionHistory: [] }, fallbackNumber),
      }))
    : [];
  const sanitizedBase = {
    workout: Number(workout?.workout ?? workout?.workoutNumber) || fallbackNumber,
    date,
    performedOn,
    title: String(workout?.title ?? "Untitled workout").trim() || "Untitled workout",
    circuits: (Array.isArray(workout?.circuits) ? workout.circuits : []).map((circuit, index) => ({
      id: String(circuit?.id || `section-${index + 1}`),
      name: String(circuit?.name ?? `Circuit ${index + 1}`).trim(),
      items: (Array.isArray(circuit?.items) ? circuit.items : []).map((item) => String(item).trim()).filter(Boolean),
    })).filter((circuit) => circuit.name && circuit.items.length > 0),
    source: String(workout?.source || "manual"),
    sourceConfidence: workout?.sourceConfidence === null || workout?.sourceConfidence === undefined || workout?.sourceConfidence === ""
      ? null
      : Number.isFinite(Number(workout.sourceConfidence)) ? Number(workout.sourceConfidence) : null,
    rawNote,
    parseWarnings: Array.isArray(workout?.parseWarnings) ? workout.parseWarnings.map(String).filter(Boolean) : [],
    parserVersion: workout?.parserVersion === null || workout?.parserVersion === undefined || workout?.parserVersion === ""
      ? null
      : Number.isFinite(Number(workout.parserVersion)) ? Math.max(0, Math.floor(Number(workout.parserVersion))) : null,
    backfilledAt: String(workout?.backfilledAt || ""),
    createdAt: String(workout?.createdAt || ""),
    updatedAt: String(workout?.updatedAt || ""),
    revisionHistory,
  };
  return {
    id: createWorkoutId({ ...sanitizedBase, id: workout?.id }, rawNote),
    ...sanitizedBase,
  };
}

export function getWorkoutNaturalKey(workout) {
  const date = normalizePerformedOn(workout?.performedOn || workout?.date) || normalizeDateInput(workout?.date);
  return `${Number(workout?.workout) || 0}::${date}`;
}

export function dedupeWorkouts(workoutList) {
  const byKey = new Map();
  workoutList.forEach((workout, index) => {
    const sanitized = sanitizeWorkout(workout, index + 1);
    byKey.set(getWorkoutNaturalKey(sanitized) || sanitized.id, sanitized);
  });
  return sortWorkouts([...byKey.values()]);
}

export function isVariationLine(line) {
  const trimmed = line.trim();
  if (!trimmed) return false;
  const loadPrefix = /^(?:\d+(?:\.\d+)?\s*(?:lb[s]?|lns|kg)\b|(?:bi|uni|alt|single|double)?\s*BW\b|Lvl\s*\d+|Red\b|Blue\b|Green\b|Purple\b|Black\b|Yellow\b|Orange\b|Pink\b)/i;
  const repOrTimeSeries = /^\d+(?::\d+|(?:\.\d+)?(?:\/\d+)?)(?:\s*(?:seconds?|secs?|s|minutes?|mins?|m))?(?:\s*,\s*\d+(?::\d+|(?:\.\d+)?(?:\/\d+)?)(?:\s*(?:seconds?|secs?|s|minutes?|mins?|m))?)*$/i;
  const setShorthand = /^\d+\s*[xX]\s*\d+(?:\/\d+)?(?:\s*(?:seconds?|secs?|s|minutes?|mins?|m))?$/i;
  if (trimmed.includes("@")) {
    const beforeAt = trimmed.slice(0, trimmed.indexOf("@")).trim();
    return !beforeAt || loadPrefix.test(beforeAt);
  }
  if (loadPrefix.test(trimmed)) return true;
  if (repOrTimeSeries.test(trimmed) || setShorthand.test(trimmed)) return true;
  return false;
}

export function parseTrainerWorkoutBlock(blockText, fallbackWorkoutNumber) {
  const rawLines = blockText.split(/\r?\n/).map((line) => line.trimEnd());
  const lines = rawLines.map((l) => l.trim()).filter(Boolean);

  let workoutNumber = fallbackWorkoutNumber;
  let date = "";
  let title = "";
  const circuits = [];
  let currentCircuit = null;
  let pendingExerciseName = null;
  let pendingVariations = [];
  const parseWarnings = [];

  const ensureCircuit = (name = "General") => {
    if (!currentCircuit || currentCircuit.name !== name) {
      currentCircuit = { name, items: [] };
      circuits.push(currentCircuit);
    }
  };

  const flushPendingExercise = () => {
    if (pendingExerciseName === null) return;
    if (!currentCircuit) ensureCircuit();
    const exerciseName = pendingVariations.length > 0
      ? pendingExerciseName.replace(/\s*@\s*$/, "").trim()
      : pendingExerciseName;
    const combined =
      pendingVariations.length > 0
        ? `${exerciseName} — ${pendingVariations.join(" | ")}`
        : exerciseName;
    currentCircuit.items.push(combined);
    pendingExerciseName = null;
    pendingVariations = [];
  };

  for (let lineIndex = 0; lineIndex < lines.length; lineIndex += 1) {
    const line = lines[lineIndex];
    const nextLine = lines[lineIndex + 1] ?? "";
    if (/^[_\-=]{3,}$/.test(line)) continue;

    const metadata = extractWorkoutMetadataFromLine(line);
    if (metadata.workoutNumber !== null) workoutNumber = metadata.workoutNumber;
    if (metadata.date && !date) date = metadata.date;
    if (metadata.title && !title) title = metadata.title;
    const isDateOnlyLine = Boolean(metadata.date) && (
      /^\s*(?:date\s*:?\s*)?(?:\d{4}-\d{1,2}-\d{1,2}|\d{1,2}[\/.\-]\d{1,2}(?:[\/.\-]\d{2,4})?|[A-Za-z]{3,9}\s+\d{1,2}(?:,?\s+\d{4})?|\d{1,2}\s+[A-Za-z]{3,9}(?:,?\s+\d{4})?)\s*$/i.test(line)
    );
    if (metadata.hasMetadata && (/^(?:workout|session|day|title|date)\b/i.test(line) || isDateOnlyLine)) continue;

    const explicitDateMatch = line.match(/^Date\s*:?\s*(.+)$/i);
    if (explicitDateMatch) { date = normalizeDateInput(explicitDateMatch[1]); continue; }
    const explicitTitleMatch = line.match(/^Title\s*:?\s*(.+)$/i);
    if (explicitTitleMatch) { title = explicitTitleMatch[1].trim(); continue; }

    if (isLikelyCircuitHeader(line)) {
      flushPendingExercise();
      ensureCircuit(line.replace(/:$/, "").trim());
      continue;
    }

    if (/^[-*•]/.test(line)) {
      const name = stripBulletPrefix(line);
      if (isVariationLine(name)) {
        if (pendingExerciseName !== null) {
          pendingVariations.push(name);
        } else {
          if (!currentCircuit) ensureCircuit();
          currentCircuit.items.push(name);
        }
        continue;
      }
      flushPendingExercise();
      pendingExerciseName = name;
      pendingVariations = [];
      continue;
    }

    if (isVariationLine(line)) {
      if (pendingExerciseName !== null) {
        pendingVariations.push(line);
      } else {
        ensureCircuit();
        currentCircuit.items.push(line);
        parseWarnings.push(`A set line had no exercise name: "${line}"`);
      }
      continue;
    }

    const looksLikeStandaloneTitle = !currentCircuit
      && pendingExerciseName === null
      && !title
      && !looksLikeExerciseDetail(line)
      && isLikelyCircuitHeader(nextLine);
    if (looksLikeStandaloneTitle) {
      title = line;
      continue;
    }

    if (pendingExerciseName !== null && isLikelyContinuationLine(line)) {
      pendingExerciseName = `${pendingExerciseName} ${stripBulletPrefix(line)}`.replace(/\s+/g, " ").trim();
      continue;
    }

    flushPendingExercise();
    if (isLikelyExerciseLine(line) && !isVariationLine(line)) {
      pendingExerciseName = line;
      pendingVariations = [];
      continue;
    }
    if (!title) { title = line; continue; }
    if (currentCircuit?.items.length) {
      const lastItemIndex = currentCircuit.items.length - 1;
      currentCircuit.items[lastItemIndex] = `${currentCircuit.items[lastItemIndex]} ${line}`.replace(/\s+/g, " ").trim();
      continue;
    }
    ensureCircuit();
    currentCircuit.items.push(line);
  }

  flushPendingExercise();
  const derivedTitle = title || deriveWorkoutTitle(circuits);
  const detailedExerciseCount = circuits.flatMap((circuit) => circuit.items).filter(looksLikeExerciseDetail).length;
  const totalExerciseCount = circuits.reduce((sum, circuit) => sum + circuit.items.length, 0);
  const sourceConfidence = totalExerciseCount > 0 ? Math.round((detailedExerciseCount / totalExerciseCount) * 100) : 0;
  const workout = sanitizeWorkout({
    workout: workoutNumber,
    date,
    title: derivedTitle,
    circuits,
    source: "trainer_note_import",
    sourceConfidence,
    rawNote: blockText.trim(),
    parseWarnings,
    parserVersion: CURRENT_WORKOUT_PARSER_VERSION,
  }, fallbackWorkoutNumber);
  const errors = [];
  if (!workout.date) errors.push("Missing date. Use `4/12` or `Date: 4/12`.");
  if (workout.circuits.length === 0) errors.push("Missing circuit blocks and exercise lines.");
  return { workout, errors };
}

export function parseTrainerWorkoutNotes(rawText, existingWorkouts = []) {
  const trimmed = rawText.trim();
  if (!trimmed) return { workouts: [], errors: ["Paste a workout note block first."] };
  const existingMax = existingWorkouts.reduce((max, workout) => Math.max(max, Number(workout.workout) || 0), 0);
  const normalized = trimmed.replace(/\r\n/g, "\n");
  const headerMatches = [...normalized.matchAll(/^(?:workout|session|day)\s*#?\s*\d+/gim)];
  const blocks = [];
  if (headerMatches.length > 1) {
    headerMatches.forEach((match, index) => {
      const start = match.index ?? 0;
      const end = index + 1 < headerMatches.length ? headerMatches[index + 1].index ?? normalized.length : normalized.length;
      blocks.push(normalized.slice(start, end).trim());
    });
  } else {
    blocks.push(normalized);
  }
  const errors = [];
  const parsedWorkouts = blocks.map((block, index) => {
    const result = parseTrainerWorkoutBlock(block, existingMax + index + 1);
    if (result.errors.length > 0) errors.push(`Workout block ${index + 1}: ${result.errors.join(" ")}`);
    return result.workout;
  });
  return { workouts: dedupeWorkouts(parsedWorkouts), errors };
}
