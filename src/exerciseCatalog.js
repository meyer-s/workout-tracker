export const EXERCISE_CATALOG_SOURCE_URL = "https://www.couragecornerny.com/exercise-catalog";
export const EXERCISE_CATALOG_REVIEWED_AT = "2026-07-28";

const catalogGroups = [
  {
    equipment: "Body Weight",
    category: "Strength",
    subcategory: "Squat",
    taxonomy: { family: "Lower Body", group: "Quads" },
    exercises: [
      "Air Squat", "Overhead Squat", "Prisoner Squat", "Pulsing Squat", "Squat Hold",
      "Duck-Under Squat", "Side-Stepping Iso Squat", "Pistol Squat", "Paratrooper Squat",
    ],
  },
  {
    equipment: "Body Weight",
    category: "Strength",
    subcategory: "Push-Up",
    taxonomy: { family: "Upper Body", group: "Chest" },
    exercises: [
      "Wide-Grip Push-Up", "Close-Grip Push-Up", "Shoulder-Width Push-Up", "Incline Push-Up",
      "Decline Push-Up", "Offset Push-Up", "Push-Up Triceps Extension", "T Push-Up",
      "Step-and-T-Raise Push-Up",
    ],
  },
  {
    equipment: "Body Weight",
    category: "Strength",
    subcategory: "Lunge / Posterior Chain",
    exercises: [
      "Walking Lunge", "Side Lunge", "Reverse Lunge", "Clock Lunge", "Split Squat",
      "One-Leg Romanian Deadlift", "Curtsy Squat", "Reverse Lunge to High Knee",
      "Overhead Lunge", "Prisoner Lunge", "Forward Lunge with Rotation", "Reverse Lunge with Rotation",
    ],
  },
  {
    equipment: "Body Weight",
    category: "Plyometrics / Anaerobic Power",
    taxonomy: { family: "Athletic", group: "Power & Skill" },
    exercises: [
      "Squat Jump", "Lunge Jump", "Split-Squat Jump", "Clap Push-Up", "Skier Jump",
      "Bell Jump", "Skater Jump", "Twister Jump", "Starting-Block Power-Up", "High Skip",
      "Lateral Bound", "One-Leg Squat Jump", "One-Leg Skater", "One-Leg Bell Jump",
      "One-Leg Bunny Hop", "Bunny Hop", "Tuck Jump", "High Knees", "Star Jump",
    ],
  },
  {
    equipment: "Body Weight",
    category: "Core",
    subcategory: "Slow Core Strength",
    taxonomy: { family: "Core", group: "Core" },
    exercises: [
      "Janda Sit-Up", "Laputin Straight-Leg Sit-Up", "Russian Ballet Leg Thrust",
      "Spetsnaz Plank", "Bend the Fire Breathing", "Vacuum", "Hard-Style Plank",
    ],
  },
  {
    equipment: "Body Weight",
    category: "Core",
    subcategory: "Lower Abs",
    taxonomy: { family: "Core", group: "Core" },
    exercises: [
      "Leg Lift", "Flutter Kick", "Big Flutter Kick", "Scissor Kick", "Figure Eight",
      "Bike Crunch", "Knee Tuck", "Six Inches Up", "Cross-Legged Press-Up", "Cross-Legged Pull-Back",
    ],
  },
  {
    equipment: "Body Weight",
    category: "Core",
    subcategory: "Upper Abs",
    taxonomy: { family: "Core", group: "Core" },
    exercises: ["Sit-Up", "Crunch", "Diamond", "Toe Touch", "Short Curl-Up"],
  },
  {
    equipment: "Body Weight",
    category: "Core",
    subcategory: "Obliques",
    taxonomy: { family: "Core", group: "Core" },
    exercises: [
      "Oblique Sit-Up", "Killer", "Russian Twist", "Plank Twist", "Side-Plank Hip Raise",
      "Windshield Wiper",
    ],
  },
  {
    equipment: "Body Weight",
    category: "Core",
    subcategory: "Stability and Other",
    taxonomy: { family: "Core", group: "Core" },
    exercises: [
      "Plank", "Leg-Raise Plank", "Arm-Raise Plank", "Alternate-Arm Plank", "Body Saw",
      "Pike", "Push-Up Plank", "Shoulder Tap", "Slow Climber", "Superman",
    ],
  },
  {
    equipment: "Body Weight",
    category: "Cardio",
    taxonomy: { family: "Athletic", group: "Conditioning" },
    exercises: [
      "Fake Jump", "Sprinter", "Mountain Climber", "Butt Kicker", "Burpee", "Squat Punch",
      "Jumping Jack", "Seal Jack", "Lunge Jack", "Gate Swing",
    ],
  },
  {
    equipment: "Body Weight",
    category: "Complex / Functional",
    taxonomy: { family: "Athletic", group: "Conditioning" },
    exercises: [
      "Squat to Scapular Retraction", "Four Jacks to Inchworm", "Triple Burpee",
      "Four Climbers to One Push-Up",
    ],
  },
  {
    equipment: "Flexibility",
    category: "Mobility",
    taxonomy: { family: "Athletic", group: "Mobility" },
    exercises: [
      "Neck Flexion / Extension", "Neck Lateral Flexion", "Neck Rotation", "Shoulder Circle",
      "Elbow Circle", "Wrist Circle", "Wrist Push-Pull", "Arm Circle", "Retraction Circle",
      "Tea Cup", "Egyptian", "Back Lateral Flexion", "Back Rotation", "Back Flexion",
      "Back Extension", "Ankle Circle", "Ankle Push-Pull", "Knee Circle", "Hip Circle",
      "Pelvis Circle", "Amosov Squat",
    ],
  },
  {
    equipment: "Flexibility",
    category: "Dynamics",
    taxonomy: { family: "Athletic", group: "Mobility" },
    exercises: [
      "Vertical Arm Pull", "Horizontal Arm Pull", "Scarecrow", "Archer Stretch", "Front Kick",
      "Side Kick", "Outside Crescent Kick", "Inside Crescent Kick", "Butt-Kicker Stretch",
      "Lunge-Jump Stretch",
    ],
  },
  {
    equipment: "Flexibility",
    category: "Loose Drills",
    taxonomy: { family: "Athletic", group: "Mobility" },
    exercises: [
      "Neck Lateral Drop", "Shoulder Shrug", "Arm-Raise Drop", "Body Drop", "Jump in Place",
      "Manual Arm and Lat Jiggle", "Arm Jiggle", "Seated Hand Drop", "Manual Leg Jiggle",
      "Seated Leg Jiggle", "Lying Leg Drop", "Lying Leg Jiggle", "Step Manual Jiggle",
      "Step Jiggle", "Weight Shift", "Standing Leg Jiggle", "Twist and Arms Ride",
      "Drop-to-Rise Circle", "Jog-in-Place Arm Shakeout",
    ],
  },
  {
    equipment: "Flexibility",
    category: "Fast",
    taxonomy: { family: "Athletic", group: "Mobility" },
    exercises: [
      "High-Speed Arm Circle", "Horizontal Hug", "Front Kick", "Side Kick",
      "Front-to-Back Leg Swing", "Side-to-Side Leg Swing", "Lunge Drop", "Butt Kicker",
    ],
  },
  {
    equipment: "Flexibility",
    category: "FMS / Resilience",
    taxonomy: { family: "Athletic", group: "Mobility" },
    exercises: [
      "Crocodile Breathing", "Shoulder Packing", "Windshield Wiper", "Reach, Roll and Lift",
      "Boxer's Jaw Opener", "Wrist Pronation / Supination", "Shoulder Roll", "Pump-Handle Stretch",
      "First Baseman's Stretch", "Frogger", "Fire Hydrant", "Step and Reach", "Roll-Back to V-Sit",
    ],
  },
  {
    equipment: "BOSU Ball",
    category: "Equipment Exercise",
    exercises: [
      "Blue-Side Squat", "Black-Side Squat", "Blue-Side Skier Hop", "Black-Side Skier Hop",
      "Side-Shuffle Squat", "Soccer Shuffle", "Myotatic Crunch", "Slow Climber", "Fast Climber",
      "Four Climbers to One Push-Up", "BOSU Burpee", "Push-Up", "Terminator",
      "Overhead Hold with High Knees",
    ],
  },
  {
    equipment: "Slam Ball",
    category: "Equipment Exercise",
    taxonomy: { family: "Athletic", group: "Power & Skill" },
    exercises: [
      "Slam", "Slam to Burpee", "Thruster Toss to Sprint", "Behind-the-Back Toss",
      "Twist Toss", "Rotational Slam", "Russian-Twist Slam", "Gate Swing", "Soccer Shuffle",
      "Overhead Hold with High Knees",
    ],
  },
  {
    equipment: "Kettlebell",
    category: "Equipment Exercise",
    exercises: [
      "Double-Arm Swing", "Single-Arm Swing", "Alternating-Arm Swing", "Double-Kettlebell Swing",
      "Goblet Squat", "Sumo Deadlift High Pull", "Sumo Deadlift", "Halo", "Kettlebell Press",
      "Double Kettlebell Press", "Kettlebell Clean", "Double Kettlebell Clean", "High Pull",
      "Double Kettlebell High Pull", "Kettlebell Snatch", "Double Kettlebell Snatch",
      "Kettlebell Overhead Squat", "Double Kettlebell Overhead Squat", "Kettlebell Row",
      "Double Kettlebell Row", "Bottoms-Up Squat", "Double Bottoms-Up Squat", "Bottoms-Up Press",
      "Double Bottoms-Up Press", "Suitcase Deadlift", "Tame the Arc", "Kettlebell Figure Eight",
      "Around the World", "Through-the-Legs High Five", "Hot Potato", "Juggle Swing",
      "Sots Press", "Double Sots Press", "Turkish Get-Up", "Arm-Bar Stretch", "Kettlebell Thruster",
      "Double Kettlebell Thruster", "Circular Clean", "Windmill", "Double Switch-Off Windmill",
      "Double-Kettlebell Get-Up",
    ],
  },
  {
    equipment: "Battle Rope",
    category: "Equipment Exercise",
    taxonomy: { family: "Athletic", group: "Conditioning" },
    exercises: [
      "Drum Roll", "Double Slam", "Snake", "High Knees", "Jumping Jack", "Hip Toss",
      "Three Slams to One Burpee", "Skier with Three Slams", "Plank Drum Roll",
      "Russian-Twist Slam", "Side-Shuffle Drum Roll", "Drum-Roll Sprint", "Rope Fly",
    ],
  },
  {
    equipment: "Jump Rope",
    category: "Equipment Exercise",
    taxonomy: { family: "Athletic", group: "Conditioning" },
    exercises: [
      "Bounce Step", "Alternate Foot", "High Knees", "Forward Shuffle", "Backward Shuffle",
      "Forward Straddle", "Side Straddle", "Side-Straddle Cross", "Bell Jump", "Skier Jump",
      "Twister Jump", "Backward Jump", "Boxer Heel-Toe", "Cross Arms", "Side Swing to Jump",
      "Power Jump", "Sprinter",
    ],
  },
  {
    equipment: "Dumbbell",
    category: "Equipment Exercise",
    exercises: [
      "Dumbbell Press", "Dumbbell Curl", "Dumbbell Row", "Dumbbell Reverse Fly",
      "Dumbbell Fly or Press with Glute Activation", "French Press", "Dumbbell Thruster",
      "Dumbbell Snatch", "Lateral / Front Raise", "Renegade Row", "Dumbbell Lunge",
      "Dumbbell Squat", "Sots Press", "Light-Dumbbell Boxing", "High Knees to Alternating Press",
    ],
  },
  {
    equipment: "Handled Resistance Band",
    category: "Equipment Exercise",
    exercises: [
      "Band Lateral Raise", "Band Row", "Band Lat Pulldown", "Band Straight-Arm Pulldown",
      "Plank Row", "Trunk Rotation", "Pallof Press", "Pallof Walk", "Circular Pallof",
      "Lunge and Rotate", "Staggered-Stance Band Press",
    ],
  },
  {
    equipment: "Mini Band",
    category: "Equipment Exercise",
    exercises: [
      "Side Walk", "Monster Walk", "Side Raise", "Front Raise", "Clock Step", "Clamshell",
    ],
  },
  {
    equipment: "Stepper",
    category: "Equipment Exercise",
    exercises: [
      "Step to High Knee", "Regular Step-Up", "Box Squat", "Russian-Twist Stack",
      "Incline / Decline Push-Up", "Dip", "Box Jump", "Sideways Step-Up", "Hip Bridge",
    ],
  },
];

const aliasesByCanonicalName = {
  "Alternating-Arm Swing": ["alt arm swing", "alternating swing"],
  "Band Lat Pulldown": ["lat pull down", "lat pulldown", "banded lat pull down"],
  "Band Straight-Arm Pulldown": ["straight arm pull down", "straight arm lat pull", "banded straight arm lat pull"],
  "Bike Crunch": ["bike crunches"],
  "Clamshell": ["clam shell", "clam shells", "clamshells"],
  "Close-Grip Push-Up": ["close grip p up", "close grip push up"],
  "Double-Arm Swing": ["swings double arm", "double arm swing"],
  "Dumbbell Reverse Fly": ["db reverse fly", "db rev fly", "reverse db fly"],
  "Flutter Kick": ["flutter kicks"],
  "Four Climbers to One Push-Up": ["4 climbers 1 push up", "four climbers one push up"],
  "Frogger": ["froggers"],
  "Goblet Squat": ["goblet squats"],
  "Hard-Style Plank": ["hard style plank"],
  "Janda Sit-Up": ["janda sit up", "janda sit ups"],
  "Kettlebell Clean": ["kb clean"],
  "Kettlebell Figure Eight": ["kb figure eight"],
  "Kettlebell Overhead Squat": ["kb oh squat"],
  "Kettlebell Press": ["kb press"],
  "Kettlebell Row": ["kb row"],
  "Kettlebell Snatch": ["kb snatch"],
  "Kettlebell Thruster": ["kb thruster"],
  "Knee Tuck": ["knee tucks"],
  "Lateral / Front Raise": ["lateral front raise", "lateral and front raise"],
  "Leg Lift": ["leg lifts"],
  "One-Leg Romanian Deadlift": ["one legged romanian dead lift", "one leg rdl"],
  "Overhead Squat": ["oh squat", "oh squats"],
  "Pallof Press": ["palof press", "palloff press"],
  "Pistol Squat": ["pistol", "pistols", "pistol squats"],
  "Plank Twist": ["plank twister", "plank twisters", "plank twists"],
  "Pulsing Squat": ["pulsing squats"],
  "Regular Step-Up": ["step up", "step ups", "regular step up"],
  "Reverse Lunge with Rotation": ["reverse lunge with a rotation"],
  "Russian Twist": ["russian twists"],
  "Russian-Twist Slam": ["russian twist slam", "russian twist slams", "russian twist smash"],
  "Shoulder Tap": ["shoulder taps"],
  "Side-Plank Hip Raise": ["side plank raise", "side plank raises", "side plank hip raises"],
  "Single-Arm Swing": ["single arm swing"],
  "Sit-Up": ["sit up", "sit ups"],
  "Slow Climber": ["slow climbers"],
  "Split Squat": ["split squats"],
  "Sumo Deadlift High Pull": ["sdhp"],
  "Suitcase Deadlift": ["suit case deadlift"],
  "Superman": ["supermen"],
  "Toe Touch": ["toe touches"],
  "Turkish Get-Up": ["turkish get up"],
  "Walking Lunge": ["walking lunges"],
  "Wide-Grip Push-Up": ["wide grip p up", "wide grip push up"],
  "Windshield Wiper": ["windshield wipers"],
};

export function normalizeCatalogExerciseName(value = "") {
  const singularWords = {
    squats: "squat",
    lunges: "lunge",
    jumps: "jump",
    hops: "hop",
    swings: "swing",
    cleans: "clean",
    snatches: "snatch",
    rows: "row",
    curls: "curl",
    presses: "press",
    raises: "raise",
    twists: "twist",
    slams: "slam",
    circles: "circle",
    kicks: "kick",
    climbers: "climber",
    burpees: "burpee",
    jacks: "jack",
    taps: "tap",
    lifts: "lift",
    pulls: "pull",
    walks: "walk",
    steps: "step",
    knees: "knee",
    flies: "fly",
    crunches: "crunch",
    inches: "inch",
    smashes: "smash",
  };
  return String(value)
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/\boh\b/g, " overhead ")
    .replace(/\bp[\s-]*ups?\b/g, " push up ")
    .replace(/\bpushups?\b/g, " push up ")
    .replace(/\bsitups?\b/g, " sit up ")
    .replace(/\bpall?off?\b/g, " pallof ")
    .replace(/\b1\b/g, " one ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\b(squats|lunges|jumps|hops|swings|cleans|snatches|rows|curls|presses|raises|twists|slams|circles|kicks|climbers|burpees|jacks|taps|lifts|pulls|walks|steps|knees|flies|crunches|inches|smashes)\b/g, (word) => singularWords[word] ?? word);
}

const catalogByCanonicalKey = new Map();

catalogGroups.forEach((group) => {
  group.exercises.forEach((canonicalName) => {
    const canonicalKey = normalizeCatalogExerciseName(canonicalName);
    const existing = catalogByCanonicalKey.get(canonicalKey);
    const context = {
      equipment: group.equipment,
      category: group.category,
      subcategory: group.subcategory ?? null,
    };
    if (existing) {
      existing.contexts.push(context);
      if (!existing.taxonomy && group.taxonomy) existing.taxonomy = group.taxonomy;
      return;
    }
    catalogByCanonicalKey.set(canonicalKey, {
      canonicalName,
      canonicalKey,
      contexts: [context],
      taxonomy: group.taxonomy ?? null,
    });
  });
});

const aliasToCanonicalKey = new Map();
Object.entries(aliasesByCanonicalName).forEach(([canonicalName, aliases]) => {
  const canonicalKey = normalizeCatalogExerciseName(canonicalName);
  aliases.forEach((alias) => aliasToCanonicalKey.set(normalizeCatalogExerciseName(alias), canonicalKey));
});

const genericPartialKeys = new Set([
  "plank", "crunch", "press", "curl", "row", "squat", "lunge", "push up", "high knee",
  "jumping jack", "front kick", "side kick", "butt kicker", "figure eight",
]);

export const exerciseCatalog = [...catalogByCanonicalKey.values()].map((entry) => ({
  ...entry,
  contexts: entry.contexts.map((context) => ({ ...context })),
  taxonomy: entry.taxonomy ? { ...entry.taxonomy } : null,
}));

export function resolveCatalogExercise(exerciseName) {
  const normalizedName = normalizeCatalogExerciseName(exerciseName);
  if (!normalizedName) return null;

  const aliasCanonicalKey = aliasToCanonicalKey.get(normalizedName);
  const direct = catalogByCanonicalKey.get(aliasCanonicalKey || normalizedName);
  if (direct) {
    return {
      ...direct,
      matchType: aliasCanonicalKey ? "alias" : "exact",
      confidence: aliasCanonicalKey ? 95 : 100,
    };
  }

  const partialCandidates = exerciseCatalog
    .filter((entry) => !genericPartialKeys.has(entry.canonicalKey))
    .filter((entry) => {
      const tokenCount = entry.canonicalKey.split(" ").length;
      return tokenCount >= 2 && normalizedName.includes(entry.canonicalKey);
    })
    .sort((left, right) => right.canonicalKey.length - left.canonicalKey.length);

  if (partialCandidates.length === 0) return null;
  const best = partialCandidates[0];
  const tied = partialCandidates.filter((candidate) => candidate.canonicalKey.length === best.canonicalKey.length);
  if (tied.length > 1) return null;
  return {
    ...best,
    matchType: "partial",
    confidence: 80,
  };
}
