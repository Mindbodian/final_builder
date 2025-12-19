# 📁 ProRoulette - Complete File Inventory

## 🎯 Quick Summary
**Total Files: 30+**
- Root level: 12 files
- Components: 8 files
- Core: 4 files
- Services: 2 files
- Utils: 1 file
- Config: 3 files

---

## 📂 Root Directory (12 files)

### Main Application Files
1. **index.html** - Entry HTML with Tailwind CDN and import maps
2. **index.tsx** - React entry point, renders MainApp
3. **MainApp.tsx** - Mode toggle wrapper (Simulator ↔ Practice)
4. **App.tsx** - Main simulator with multi-lane strategy testing (56KB)
5. **PracticeMode.tsx** - Practice mode with animated wheel (24KB)

### Legacy/Duplicate Files (can be removed)
6. **constants.ts** - Older constants (use core/constants.ts instead)
7. **types.ts** - Older types (use core/types.ts instead)
8. **game.ts** - Older game logic (use core/game.ts instead)
9. **simulation.ts** - Older simulation (use core/simulation.ts instead)

### Configuration Files
10. **package.json** - NPM dependencies and scripts
11. **tsconfig.json** - TypeScript compiler configuration
12. **vite.config.ts** - Vite bundler configuration

### Environment & Docs
13. **.env.local** - Environment variables (GEMINI_API_KEY)
14. **.gitignore** - Git ignore rules
15. **README.md** - Comprehensive documentation (13KB)

---

## 🧩 /components (8 files)

### UI Components
1. **ChipSelector.tsx** (1.7KB)
   - Chip value selection UI
   - Displays $1, $5, $25, $100, $500, $1000 chips
   - Visual selection indicator

2. **RouletteBoard.tsx** (49KB) ⭐
   - Interactive betting table
   - All inside and outside bets
   - Visual bet placement system
   - Chip stacking visualization
   - Click-to-bet interface

3. **StatsChart.tsx** (34KB) ⭐
   - Recharts line chart visualization
   - Real-time balance tracking
   - Multi-lane graph lines
   - Play/Pause/Stop controls
   - Speed selection (Fast/Medium/Slow)
   - Settings panel
   - Statistics footer

4. **SpinLog.tsx** (13KB)
   - Detailed spin history table
   - Color-coded results
   - Bet breakdown per spin
   - Lane-specific outcomes
   - Win/loss indicators

5. **StrategyPanel.tsx** (38KB) ⭐
   - Lane management interface
   - Strategy mode selection (Static/Rotating/Chain)
   - Progression configuration
   - Trigger bet setup
   - Saved layouts management
   - Export/import functionality

6. **TriggerSetupModal.tsx** (8KB)
   - Modal for configuring trigger bets
   - Miss/Hit streak settings
   - Threshold configuration
   - Bet placement selection

7. **LogicFlowModal.tsx** (9KB)
   - Visual representation of strategy logic
   - Current state display
   - Next action preview
   - Chain step visualization

8. **index.ts** (small)
   - Component barrel export file

---

## 🎯 /core (4 files)

### Core Game Logic

1. **types.ts** (5KB) ⭐
   - All TypeScript interfaces
   - BetType enum (all bet types)
   - BetPlacement, Bet, EvaluatedBet interfaces
   - SimulationStep, SimulationSettings
   - ProgressionConfig, ProgressionAction
   - Lane, RuntimeLane interfaces
   - SavedStrategy, SavedLayout
   - TriggerBet types

2. **constants.ts** (2KB) ⭐
   - NUMBERS array (wheel order)
   - RED_NUMBERS, BLACK_NUMBERS arrays
   - FIB_SEQUENCE (Fibonacci numbers)
   - OUTSIDE_BET_TYPES set
   - getNumberColor() function
   - CHIP_VALUES array
   - CHIP_COLORS mapping
   - PAYOUTS record (all bet payouts)

3. **game.ts** (3KB) ⭐
   - spinWheel() - Random number generation
   - getSpinResult() - Parse spin value to SpinResult
   - parseSequence() - Parse "red, black, even" strings
   - Wheel physics and probability

4. **simulation.ts** (10KB) ⭐⭐⭐
   - resolveSpin() - THE CANONICAL PAYOUT FUNCTION
   - prepareLaneForSpin() - Pre-spin bet preparation
   - updateLaneAfterSpin() - Post-spin state updates
   - getNextProgressionState() - Progression calculations
   - Session profit resets
   - Trigger bet evaluation
   - Chain mode logic
   - Rotating mode logic

---

## 🔧 /services (2 files)

1. **geminiService.ts** (1KB)
   - analyzeSimulationResults() - AI analysis integration
   - analyzeBatchResults() - Batch analysis
   - Optional Gemini API integration

2. **rouletteLogic.ts** (3KB)
   - Additional helper functions
   - Logic flow generation
   - Strategy validation

---

## 🛠️ /utils (1 file)

1. **placements.ts** (310 bytes)
   - getPlacementIdentifier() - Generate unique bet IDs
   - Helper for bet tracking

---

## ⚙️ Configuration Files

1. **package.json**
   ```json
   {
     "name": "proroulette-sim",
     "dependencies": {
       "react": "^19.2.3",
       "react-dom": "^19.2.3",
       "lucide-react": "^0.561.0",
       "recharts": "^3.5.1"
     },
     "devDependencies": {
       "@types/node": "^22.14.0",
       "@vitejs/plugin-react": "^5.0.0",
       "typescript": "~5.8.2",
       "vite": "^6.2.0"
     }
   }
   ```

2. **tsconfig.json**
   - TypeScript compiler options
   - Module resolution settings
   - JSX configuration

3. **vite.config.ts**
   - Vite bundler configuration
   - React plugin setup
   - Build optimization

4. **.env.local**
   ```
   VITE_GEMINI_API_KEY=your_api_key_here
   ```

5. **.gitignore**
   - node_modules/
   - dist/
   - .env.local
   - etc.

---

## 🗑️ Files That Can Be Removed

These duplicate files exist at root but should use the /core versions:

- ❌ **constants.ts** (root) → Use `core/constants.ts`
- ❌ **types.ts** (root) → Use `core/types.ts`
- ❌ **game.ts** (root) → Use `core/game.ts`
- ❌ **simulation.ts** (root) → Use `core/simulation.ts`

**Why they exist:** Likely from an earlier refactoring where files were moved into /core

**Safe to delete:** Yes, if all imports reference the /core versions

---

## 📊 File Size Summary

**Largest Files:**
1. App.tsx (56KB) - Main simulator
2. RouletteBoard.tsx (49KB) - Betting table
3. StrategyPanel.tsx (38KB) - Strategy config
4. StatsChart.tsx (34KB) - Chart visualization
5. PracticeMode.tsx (24KB) - Practice mode

**Total Project Size:** ~300KB of source code (excluding node_modules)

---

## 🎯 Core Dependencies

**Runtime:**
- react + react-dom (19.2.3)
- lucide-react (icons)
- recharts (charts)

**Development:**
- vite (bundler)
- typescript (compiler)
- @vitejs/plugin-react

**External CDN (in index.html):**
- Tailwind CSS (via CDN)
- React + React-DOM (importmap fallback)

---

## 🚀 Quick Start Checklist

✅ All files present
✅ package.json configured
✅ vite.config.ts ready
✅ TypeScript configured
✅ Components organized
✅ Core logic separated
✅ README documentation complete

**To run:**
```bash
npm install
npm run dev
```

---

## 📦 Archive Files Available

1. **proroulette-complete.zip** - All files in ZIP format
2. **proroulette-complete.tar.gz** - All files in TAR.GZ format

Both exclude:
- node_modules/
- .git/
- Build artifacts

---

## 🎓 File Dependencies Map

```
index.html
  └── index.tsx
       └── MainApp.tsx
            ├── App.tsx (Simulator Mode)
            │    ├── components/*
            │    ├── core/*
            │    ├── services/*
            │    └── utils/*
            └── PracticeMode.tsx (Practice Mode)
                 └── core/*
```

---

**All 30+ files are present and ready to use!** 🎰
