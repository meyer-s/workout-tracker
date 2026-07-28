# Workout Tracker

A Vite + React training dashboard for tracking workouts, weekly targets, movement taxonomy, growth trends, and coach-entered workout notes.

## Features

- Overview cards for logged sessions and training distribution
- Workout history with movement parsing and trend signals
- Weekly calorie and intensity charts
- Taxonomy views grouped by family and movement pattern
- Growth summaries for high-signal exercises
- Flexible trainer intake that accepts less rigid note formatting

## Getting Started

```bash
cd workout-tracker
npm install
npm run dev
```

Open the local URL Vite prints, typically `http://127.0.0.1:5173/`.

## Build

```bash
npm run build
```

## GitHub Pages

This repository is configured to deploy to GitHub Pages from `main` using GitHub Actions.

- Expected URL: `https://meyer-s.github.io/workout-tracker/`
- Local development still runs at the normal Vite root path.

## Key Files

- `src/workouttracker.jsx` — main dashboard UI and seed archive
- `src/exerciseCatalog.js` — normalized Courage Corner catalog snapshot and trainer-note aliases
- `src/workoutParser.js` — trainer-note recognition and workout normalization
- `src/clientStore.js` — versioned client storage, legacy migration, and import conflict handling
- `src/workoutAnalytics.js` — derived workout, exercise, taxonomy, and growth data
- `test/` — parser and storage regression tests
- `src/App.jsx` — renders the dashboard component
- `src/main.jsx` — React entry point

## Trainer Intake Notes

The trainer intake parser is tolerant of common real-world note styles, including:

- `Workout 12 - 4/19`
- `Session 13 Apr 20`
- bulleted or unbulleted exercise lines
- shorthand like `3x10`, `25 lbs 4x8`, `bodyweight`, and band colors
- loose section headers like `Warm Up`, `Circuit`, `Finisher`, or `Upper`

Parsed workouts are stored in a versioned local browser store so imported sessions persist between reloads. Older import/edit overlays are migrated into one canonical workout list per client. Imports with the same workout number and date are reported as duplicates or conflicts instead of silently overwriting existing data.

When the parser version changes, saved trainer-note imports with retained source text are reparsed once on load. The app preserves manual edits, keeps the prior parsed structure in revision history, retains an existing year when the note only included month/day, and refuses any reparse that would collide with another workout. **Reprocess imports** in the client header can run the same safe backfill again and reports imports whose original notes are unavailable.

The canonical workout record keeps:

- a stable workout ID and ISO performance date
- the original trainer note
- normalized sections and exercise lines
- source and parser-confidence metadata
- the parser version and latest backfill timestamp
- edit revision history for restoring the previous version

## Tests

```bash
npm test
```

The regression suite covers date recognition, set shorthand, timed exercises, section/exercise classification, client isolation, legacy storage migration, and import conflict behavior.

## Exercise Catalog Reference

Exercise recognition cross-references the [Courage Corner exercise catalog](https://www.couragecornerny.com/exercise-catalog). The local snapshot normalizes capitalization, pluralization, common shorthand, and known spelling variants while retaining:

- the trainer’s original exercise wording
- the catalog’s canonical movement name
- every equipment/category context where the movement appears
- match type and confidence

Catalog misses are allowed because trainer notes can contain client-specific variations that are not published on the site.
