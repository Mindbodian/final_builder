# 🎰 ProRoulette - Advanced American Roulette Simulator

A comprehensive roulette simulation platform featuring multi-lane betting strategies, chain progressions, trigger systems, and real-time statistical analysis.

## 🚀 Quick Start

### Prerequisites
- Node.js 16+ and npm

### Installation & Running

```bash
# 1. Install dependencies
npm install

# 2. Start development server
npm run dev

# 3. Open browser to http://localhost:5173
```

### Build for Production
```bash
npm run build
npm run preview
```

## 📋 Project Structure

```
.
├── index.html              # Entry HTML
├── index.tsx              # React entry point
├── App.tsx                # Main simulator application
├── MainApp.tsx            # Mode toggle wrapper (Simulator/Practice)
├── PracticeMode.tsx       # Practice mode with animated wheel
├── package.json           # Dependencies & scripts
├── vite.config.ts         # Vite configuration
├── tsconfig.json          # TypeScript configuration
│
├── core/                  # Core game logic
│   ├── types.ts          # TypeScript interfaces
│   ├── constants.ts      # Game constants & payouts
│   ├── game.ts           # Wheel spinning & parsing
│   └── simulation.ts     # Bet resolution & progressions
│
├── components/           # React components
│   ├── StatsChart.tsx   # Chart visualization & controls
│   ├── SpinLog.tsx      # Detailed spin history
│   ├── RouletteBoard.tsx # Interactive betting table
│   ├── ChipSelector.tsx  # Chip selection UI
│   ├── StrategyPanel.tsx # Strategy configuration
│   ├── TriggerSetupModal.tsx # Trigger bet setup
│   └── LogicFlowModal.tsx    # Visual logic flow
│
├── services/            # External services
│   ├── geminiService.ts # AI analysis (optional)
│   └── rouletteLogic.ts # Additional logic helpers
│
└── utils/              # Utility functions
    └── placements.ts   # Bet placement helpers
```

## 🎮 Features

### 🔬 Multi-Lane Simulator

**Advanced Strategy Testing Engine**

- **Multiple Concurrent Lanes**
  - Test up to 8 strategies simultaneously
  - Independent bankroll tracking per lane
  - Color-coded visualization
  - Enable/disable lanes individually

- **Three Strategy Modes:**

  1. **STATIC Mode** - Fixed betting layout with progressions
     - Martingale system (2x on loss)
     - Fibonacci progression
     - Custom multipliers
     - Add/subtract units
     - Session profit resets

  2. **ROTATING Mode** - Cycle through bet sequences
     - Define comma-separated sequence: "red, black, even"
     - Adjust units on win/loss
     - Configurable rotation triggers
     - Minimum unit protection

  3. **CHAIN Mode** - Sequential betting patterns
     - Step-by-step strategy execution
     - Different layouts per step
     - Loop or stop at final step
     - Win/loss navigation controls

- **Trigger Bet System**
  - **Miss Streak Triggers** - Bet after X consecutive misses
  - **Hit Streak Triggers** - Bet after X consecutive hits
  - Independent bet amounts
  - Multiple triggers per lane
  - Visual indicators when active

- **Comprehensive Analytics**
  - Real-time balance charts (Recharts)
  - Per-lane balance tracking
  - Win/loss ratio statistics
  - Highest/lowest balance markers
  - Average bet calculations

- **Batch Simulations**
  - Run 1-10,000 simulations
  - Statistical aggregation
  - Best/worst run analysis
  - Win rate percentages
  - Standard deviation tracking

### 🎯 Practice Mode

**Realistic Casino Experience**

- **Animated Spinning Wheel**
  - 3D-style roulette wheel visualization
  - Realistic ball physics and timing
  - Smooth CSS animations (3-5 second spins)
  - Visual number segments

- **Interactive Betting Table**
  - Click to place bets anywhere
  - Visual chip stacking
  - Color-coded numbers (red/black/green)
  - All inside and outside bets

- **Sound System**
  - Chip placement clicks
  - Wheel spinning audio
  - Win/lose feedback sounds
  - Toggle sound on/off

- **Live Statistics**
  - Real-time balance updates
  - Recent spin history (last 20)
  - Win amount animations
  - Starting bankroll: $1000

- **Complete Bet Coverage**
  - Straight up, splits, streets, corners
  - Red/Black, Odd/Even, High/Low
  - Dozens (1st, 2nd, 3rd)
  - Columns (1st, 2nd, 3rd)

## 🎲 Game Rules & Payouts

### American Roulette
- **38 pockets:** 0, 00, 1-36
- **House edge:** 5.26%
- **Critical Rule:** Outside bets lose on 0 or 00

### Payout Table
```
Straight Up (1 number):        35:1
Split (2 numbers):             17:1
Street (3 numbers):            11:1
Corner (4 numbers):             8:1
Six Line (6 numbers):           5:1
Top Line (0,00,1,2,3):          6:1
Basket (0,1,2 or 0,00,2):      11:1
Dozen (12 numbers):             2:1
Column (12 numbers):            2:1
Red/Black:                      1:1
Odd/Even:                       1:1
High/Low (1-18 or 19-36):       1:1
```

## 🔧 Configuration

### Global Simulation Settings

Access via the Settings button in StatsChart:

```typescript
{
  startingBankroll: 1000,      // Starting balance
  tableMin: 1,                  // Minimum bet allowed
  tableMax: 1000,               // Maximum bet allowed
  spinsPerSimulation: 100,      // Spins before auto-stop
  numberOfSimulations: 1,       // Batch size (1-10,000)
  totalProfitGoal: 500,         // Target profit
  useTotalProfitGoal: false,    // Enable profit goal stop
  fixedOutcomeSequence: ''      // Test mode sequence
}
```

### Lane Progression Configuration

#### Static Mode Example (Martingale)
```typescript
{
  strategyMode: 'STATIC',
  baseUnit: 5,
  onWinAction: 'RESET',         // Reset to base on win
  onWinValue: 0,
  onLossAction: 'MULTIPLY',     // Double on loss
  onLossValue: 2,
  resetOnSessionProfit: 150,    // Reset after $150 profit
  useResetOnSessionProfit: true,
  bets: [
    { placement: RED, amount: 5 }
  ]
}
```

#### Rotating Mode Example
```typescript
{
  strategyMode: 'ROTATING',
  sequence: "red, black, even, odd",
  baseUnit: 5,
  onWinUnits: -1,               // Decrease 1 unit on win
  onLossUnits: 1,               // Increase 1 unit on loss
  minUnits: 1,                  // Never go below 1 unit
  rotateOnWin: true,            // Move to next on win
  rotateOnLoss: true            // Move to next on loss
}
```

#### Chain Mode Example
```typescript
{
  strategyMode: 'CHAIN',
  chainSteps: [
    { bets: [{ placement: RED, amount: 5 }] },
    { bets: [{ placement: RED, amount: 10 }] },
    { bets: [{ placement: RED, amount: 20 }] }
  ],
  chainOnWin: 'RESTART_CHAIN',  // Back to step 1 on win
  chainOnLoss: 'NEXT_CHAIN_STEP', // Advance on loss
  chainLoop: false               // Stop at last step
}
```

### Trigger Bet Setup

```typescript
{
  id: 'trigger-1',
  active: true,
  triggerPlacement: RED,         // Watch for red
  rule: 'MISS_STREAK',           // Trigger on misses
  threshold: 5,                  // After 5 misses
  betAmount: 25,                 // Bet $25
  betPlacement: RED              // Bet on red
}
```

## 💡 Strategy Examples

### 1. Classic Martingale
**Strategy:** Double bet after each loss, reset on win

```typescript
Lane 1: {
  mode: 'STATIC',
  bets: [RED $5],
  onLoss: MULTIPLY × 2,
  onWin: RESET
}
```

### 2. Reverse Martingale (Paroli)
**Strategy:** Double bet after each win, reset on loss

```typescript
Lane 1: {
  mode: 'STATIC',
  bets: [BLACK $5],
  onWin: MULTIPLY × 2,
  onLoss: RESET
}
```

### 3. Fibonacci Progression
**Strategy:** Follow Fibonacci sequence

```typescript
Lane 1: {
  mode: 'STATIC',
  bets: [RED $5],
  onLoss: FIBONACCI +1,
  onWin: FIBONACCI -2
}
```

### 4. D'Alembert System
**Strategy:** Add 1 unit on loss, subtract 1 on win

```typescript
Lane 1: {
  mode: 'STATIC',
  bets: [EVEN $5],
  onLoss: ADD_UNITS +1,
  onWin: SUBTRACT_UNITS -1
}
```

### 5. Color Rotation Strategy
**Strategy:** Alternate between red and black

```typescript
Lane 1: {
  mode: 'ROTATING',
  sequence: "red, black",
  baseUnit: 5,
  onLossUnits: +1,
  rotateOnLoss: true
}
```

### 6. Trigger-Based Martingale
**Strategy:** Start Martingale after 5 red misses

```typescript
Lane 1: {
  bets: [],
  triggers: [{
    watch: RED,
    rule: MISS_STREAK,
    threshold: 5,
    bet: RED $10
  }]
}
```

### 7. Three-Step Parlay
**Strategy:** Win 3 times in a row, then reset

```typescript
Lane 1: {
  mode: 'CHAIN',
  steps: [
    [BLACK $10],
    [BLACK $20],
    [BLACK $40]
  ],
  onWin: NEXT_STEP,
  onLoss: RESTART
}
```

## 🎯 Advanced Features

### Test Mode with Fixed Sequences

Test strategies with predetermined outcomes:

```typescript
settings.fixedOutcomeSequence = "0,5,12,18,00,7,32,15"
```

Perfect for:
- Debugging progression logic
- Validating calculations
- Testing edge cases
- Reproducible results

### Saved Layouts (Favorites)

- Save up to 10 betting layouts per strategy
- Quick-load common bet patterns
- Visual chip amounts displayed
- Delete or overwrite anytime

### Strategy Management

- **Save Strategies** - Complete lane configurations
- **Load Strategies** - Restore saved setups
- **Export/Import** - Share strategies (via localStorage)
- **Strategy Library** - Build a collection

### Visual Logic Flow

Click "View Logic" to see:
- Current progression state
- Next action on win/loss
- Multiplier/unit calculations
- Chain step indicators

## 🛠️ Development

### Adding Custom Bet Types

1. Add to `BetType` enum:
```typescript
export enum BetType {
  // ... existing types
  MY_CUSTOM_BET = 'MY_CUSTOM_BET'
}
```

2. Add payout:
```typescript
export const PAYOUTS: Record<BetType, number> = {
  // ... existing payouts
  [BetType.MY_CUSTOM_BET]: 8
}
```

3. Add UI in `RouletteBoard.tsx`

### Creating Custom Progressions

Extend `ProgressionAction`:
```typescript
export enum ProgressionAction {
  // ... existing actions
  MY_CUSTOM_PROGRESSION = 'MY_CUSTOM_PROGRESSION'
}
```

Add logic in `simulation.ts` → `getNextProgressionState()`

## 📊 Data Analysis

### Export Simulation Data

All simulation data is stored in `SimulationStep[]`:

```typescript
interface SimulationStep {
  spinIndex: number,
  result: SpinResult,
  startingBankroll: number,
  betAmount: number,
  outcome: number,
  bankroll: number,
  laneBankrolls: Record<string, number>,
  bets: EvaluatedBet[],
  laneDetails: LaneDetail[]
}
```

### Statistical Metrics

The simulator tracks:
- Win rate percentage
- Average bet size
- Total wagered
- Net profit/loss
- Highest/lowest balance
- Standard deviation
- Expected value

## 🐛 Troubleshooting

### Common Issues

**Vite fails to start:**
```bash
rm -rf node_modules package-lock.json
npm install
npm run dev
```

**TypeScript errors:**
```bash
npm install --save-dev typescript@~5.8.2
```

**Charts not rendering:**
- Ensure Recharts is installed: `npm install recharts`
- Check browser console for errors

**Audio not working in Practice Mode:**
- Click page to enable audio context
- Check browser autoplay policies
- Toggle sound button

## 🎓 Understanding the Math

### Why the House Always Wins

American Roulette has a **5.26% house edge** because:
- 38 total pockets (0, 00, 1-36)
- Red/Black pays 1:1 but only covers 18/38 pockets
- Expected value: (18/38 × $1) - (20/38 × $1) = -$0.0526

### No System Can Beat This

- **Martingale:** Eventually hits table limit or goes broke
- **Fibonacci:** Same long-term expectation
- **Trigger Bets:** Past spins don't affect future outcomes
- **Any Progression:** Can't overcome negative EV

### What This Simulator Shows

Use ProRoulette to:
- ✅ Understand variance and luck
- ✅ See how progressions affect bankroll
- ✅ Learn why betting systems fail
- ✅ Practice bankroll management
- ❌ Find a "winning system" (doesn't exist)

## ⚠️ Important Disclaimers

**For Educational & Entertainment Purposes Only**

- This software simulates American Roulette mathematically
- Results are statistically accurate
- House edge is always 5.26%
- No betting system can overcome the house edge
- Past results don't predict future outcomes
- Never gamble more than you can afford to lose

### Responsible Gambling

If you or someone you know has a gambling problem:
- **National Council on Problem Gambling:** 1-800-522-4700
- **Website:** www.ncpgambling.org

## 📝 Technical Stack

- **React 19** - UI framework
- **TypeScript** - Type safety
- **Vite** - Build tool & dev server
- **Tailwind CSS** - Styling
- **Recharts** - Data visualization
- **Lucide React** - Icons

## 🤝 Contributing

This is a personal educational project. Feel free to:
- Fork and modify
- Submit bug reports
- Suggest improvements
- Share interesting strategies (for educational discussion)

## 📄 License

MIT License - Free to use and modify for educational purposes.

---

**Remember: The house always wins in the long run. This simulator proves it!** 🎰

Built with ❤️ for understanding probability and game theory.
