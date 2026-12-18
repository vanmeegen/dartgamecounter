# Dart Game Counter - Implementation Plan

## Current Status

### Completed

- [x] **E0 - Foundation**: Types, stores, theme, app shell
- [x] **E1 - Player Setup**: S11 (add/edit/remove), S12 (drag & drop), S13 (navigation)
- [x] **E2 - Game Setup**: S21 (variant selection), S22 (start game)
- [x] **E3 - Core Gameplay**: S33 (score display), S341 (button input), S35 (game loop), S36 (visit display), S37 (bust), S38 (winner)
- [x] **E4 - Checkout**: E41 (checkout calculator & display)
- [x] **E5 - Presets**: S14 (IndexedDB persistence), S15 (preset list), S23 (full game presets)
- [x] **E6 - PWA**: manifest.json, service worker, iOS meta tags

### Missing / Future (ordered by priority)

1. [ ] **E7/S71 - Undo/Redo**: Undo/redo each dart throw in a visit, across all players turn by turn
2. [ ] **S16 - Multi-leg support**: Play multiple legs with player rotation
3. [ ] **S342 - SVG Dartboard**: Clickable dartboard with enlarged double/triple zones
4. [ ] **S24 - Other game modes**: Cricket, Around the Clock, etc.
5. [ ] **S32 - Game-specific presets**: Different preset types per game mode

---

## E8 - Finishes, readability and detailed statistics

- [x] ✅ **S81 - Optimal finishes**: double out follows the usual checkout chart and adapts to the
      darts left in the visit (e.g. 110 with two darts: T20 Bull, 50 with the last dart: Bull);
      single out is computed (fewest darts, biggest targets, plain singles when a dart is to spare)
      and covers finishes up to 180
- [x] ✅ **S82 - Readable score display**: average, player names and leg counters at least twice
      as large; finish suggestion next to the score; opponent cards and keypad adapt to the space
      available (checked from 320x568 up to tablet size, 2 to 8 players)
- [x] ✅ **S83 - Match history**: every X01 match is stored with all legs and visits
      (IndexedDB store `matchHistory`, schema v5, shared `openAppDatabase`)
- [x] ✅ **S84 - Statistics screens**: per-player overview (last 10 / last 20 / all) with key
      figures, average trend, score and hit distribution; match list; match detail with player
      comparison and leg-by-leg, visit-by-visit breakdown. Logic lives in `StatisticsViewModel`
      and `matchHistory.ts`, the views only render.

Notes:

- Matches played before S83 exist only as all-time totals; they are shown under
  "Gesamt seit Beginn" and are not part of the detailed evaluation.
- Detailed statistics cover X01 only; the other game modes do not record statistics yet.

## E9 - Fresh light design and display checks

- [x] ✅ **S91 - Light design**: new light, fresh theme as the default with a softer dark theme that
      can be switched on the start screen and in the game menu (stored on the device); browser
      auto-dark is switched off so colours stay as designed
- [x] ✅ **S92 - Shared play layout**: all games use one play screen (status bar, scores, current
      visit, input); the keypad takes all remaining height, wide displays (unfolded foldables,
      tablets) show scores and input side by side, very short phones tighten everything above the
      keypad
- [x] ✅ **S93 - Review fixes**: larger labels on the play screen, player selection and trend chart
      easier to hit, keypad label fallback for older browsers, lifetime totals show darts per leg,
      saving a match no longer depends on `crypto.randomUUID`
- [x] ✅ **S94 - Display check**: `bun run test:responsive` opens the app in Chromium at the sizes of
      a small phone, Galaxy S24, iPhone SE, iPhone 16, OnePlus Open (folded and unfolded) and iPad
      (portrait and landscape), in both designs with 2, 4 and 8 players, and checks overflow, key
      sizes, minimum text size and contrast
- [x] ✅ **S95 - Unit tests for the new screens**: component tests render the play screen, game
      menu, keypad, current visit and X01 score display with the app's stores and theme (no extra
      test library); theme tests check the contrast of both colour themes and that index.html,
      manifest and index.css follow the light theme

## E10 - Presets and statistics on small displays

- [x] ✅ **S101 - Game presets work again**: presets with game settings were never stored because
      the database cannot copy MobX observables; they are saved as plain data now. The save
      dialog includes the game settings by default, shows what will be saved and reports when
      saving fails
- [x] ✅ **S102 - Quick start**: presets are the first thing on the start screen, as large cards
      with players and game settings; one tap starts the game
- [x] ✅ **S103 - Winner statistics without scrolling**: compact winner banner, one table with a
      column per player, switchable between the running game and all-time figures; the average
      comes first and is highlighted
- [x] ✅ **S104 - Statistics overview without scrolling**: the averages lead in the accent colour,
      all other key figures follow compactly
- [x] ✅ **S105 - Checks**: unit and component tests for the above; the display check also saves
      and starts a preset, wins a leg and verifies that the statistics need no scrolling

---

## Epics & Stories Overview

| Epic | Description  | Status  |
| ---- | ------------ | ------- |
| E0   | Foundation   | Done    |
| E1   | Player Setup | Done    |
| E2   | Game Setup   | Done    |
| E3   | Play X01     | Done    |
| E4   | Checkout     | Done    |
| E5   | Presets      | Done    |
| E6   | PWA          | Done    |
| E7   | Undo/Redo    | Pending |

---

## Completed Increments

### E0 - Foundation

- [x] TypeScript types (`src/types/`)
- [x] Game interface (`src/games/Game.ts`)
- [x] RootStore with React context
- [x] MUI dark theme provider
- [x] App shell with view routing

### E1 - Player Setup

- [x] S11: Add/remove/edit players
- [x] S12: Drag & drop reordering with @dnd-kit
- [x] S13: Navigation to game config

### E2 - Game Setup

- [x] S21: Select game variant (301/501, single/double out)
- [x] S22: Start game (creates X01Game instance)

### E3 - Core Gameplay

- [x] S33: Player score display (current large, others small)
- [x] S341: Button input (S/D/T/M modifiers, 1-20, 25, Bull)
- [x] S35: Game loop (modifier applies, subtract score)
- [x] S36: Visit display (3 darts with D/T/Bull prefixes)
- [x] S37: Bust detection (revert score, next player)
- [x] S38: Winner detection (dialog on checkout)

### E4 - Checkout Suggestions

- [x] E41: Checkout calculator (common table + brute force)
- [x] E41: CheckoutDisplay component (shows when score ≤ 170)

### E5 - Presets & Persistence

- [x] S14: PresetStore with IndexedDB (idb library)
- [x] S15: PresetList with one-click game start
- [x] S23: Full game presets (players + config)
- [x] SavePresetDialog for saving current setup

### E6 - PWA

- [x] manifest.json with app metadata
- [x] Service worker with cache-first strategy
- [x] iOS/Safari PWA meta tags
- [x] Build script copies PWA files to dist

---

## Pending Increments

### E7 - Undo/Redo

- [ ] S71: Undo/redo each dart throw in a visit, across all players turn by turn

---

## Architecture

### MobX Store Structure

```
RootStore
├── PlayerSetupStore    # Player list management
├── GameStore           # Game config + currentGame instance
├── PresetStore         # IndexedDB persistence
└── UIStore             # Current view, dialogs
```

### Folder Structure

```
src/
├── types/              # Type definitions
├── stores/             # MobX stores
├── games/              # X01Game implementation
├── components/
│   ├── player-setup/   # PlayerSetupView, PlayerList, etc.
│   ├── game-config/    # GameConfigView
│   ├── game-play/      # GamePlayView, PlayerScoreDisplay, etc.
│   ├── input/          # ButtonInput
│   ├── presets/        # PresetList, SavePresetDialog
│   └── dialogs/        # WinnerDialog
├── utils/              # Checkout calculator
├── hooks/              # useStores
└── theme/              # MUI theme
```

---

## Commits

1. `45d8adc` - Initial commit
2. `732222c` - Development tooling and React setup
3. `1b014d5` - MUI and dnd-kit dependencies
4. `50c2d4e` - E0: Foundation
5. `ee70701` - S11: Player setup
6. `3a9220e` - S12: Drag & drop
7. `3fc9dde` - S13: Navigation
8. `e27d9fd` - Fix: MobX reactivity
9. `16b2cae` - UX: Auto-focus
10. `c7119fa` - E2: Game Setup
11. `6267070` - E3: Core Gameplay
12. `4a05df8` - E4: Checkout calculator
13. `9866cde` - E5: Presets & Persistence
14. `a8309b3` - E6: PWA
15. `1c45f74` - Fix: Preset loading, S/D/T modifiers
