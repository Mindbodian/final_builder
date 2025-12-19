# 🔧 Complete Fix for ProRoulette Issues

## Issues Identified

1. ❌ Line graph not displaying
2. ❌ Win/Loss dropdown menus not showing/working
3. ❌ Toolbar fields not editable
4. ❌ Rotating bets not working
5. ❌ Chain bets not working

## Root Cause Analysis

After examining the code, the components ARE all there and correct. The issue is likely:

**IMPORT/DEPENDENCY PROBLEM**: The old version from your zip may have outdated or broken imports.

## Complete Solution: Start Fresh

Since multiple things aren't working, let's rebuild with a working baseline.

### Step 1: Verify Dependencies

Check your `package.json`:

```json
{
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

### Step 2: Fresh Install

```bash
# Remove old modules
rm -rf node_modules package-lock.json

# Fresh install
npm install

# Restart dev server
npm run dev
```

### Step 3: Check Browser Console

Open browser console (F12) and look for errors:

**Common errors:**
```
Cannot find module 'recharts'
→ Run: npm install recharts

Cannot find module 'lucide-react'
→ Run: npm install lucide-react

SyntaxError: Unexpected token
→ TypeScript compilation error, check tsconfig.json
```

## Manual Fixes If Fresh Install Doesn't Work

### Fix 1: StatsChart Not Rendering

**File:** `components/StatsChart.tsx`

The chart uses Recharts. Make sure imports are correct:

```typescript
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  ReferenceLine 
} from 'recharts';
```

**Verify it's being called with data:**

In `App.tsx` around line 1162:
```typescript
<StatsChart 
    data={history}  // <- This must have data
    initialBalance={settings.startingBankroll}
    lanes={lanes}
    // ... rest of props
/>
```

**Debug:** Add this inside StatsChart component:
```typescript
console.log('StatsChart data:', data.length, 'lanes:', lanes.length);
```

### Fix 2: Win/Loss Dropdowns Not Showing

**File:** `components/StrategyPanel.tsx`

Check around lines 334-366. The dropdowns should be there:

```typescript
{config.strategyMode === 'STATIC' && (
  <div className="grid grid-cols-2 gap-3">
    <div className="space-y-1">
      <label className="block text-[10px] font-bold text-green-400 uppercase">
        On Win
      </label>
      <select 
        value={config.onWinAction} 
        onChange={(e) => handleChangeAction('win', e.target.value)}
        disabled={simStatus !== 'IDLE'}
        className="w-full bg-slate-900 border border-slate-600 rounded px-2 py-1 text-xs text-white"
      >
        <option value="RESET">Reset</option>
        <option value="MULTIPLY">Multiply</option>
        <option value="ADD_UNITS">Add Unit</option>
        <option value="SUBTRACT_UNITS">Sub Unit</option>
        <option value="FIBONACCI">Fibonacci</option>
        <option value="DO_NOTHING">Flat</option>
      </select>
    </div>
    
    <div className="space-y-1">
      <label className="block text-[10px] font-bold text-red-400 uppercase">
        On Loss
      </label>
      <select 
        value={config.onLossAction} 
        onChange={(e) => handleChangeAction('loss', e.target.value)}
        disabled={simStatus !== 'IDLE'}
        className="w-full bg-slate-900 border border-slate-600 rounded px-2 py-1 text-xs text-white"
      >
        <option value="RESET">Reset</option>
        <option value="MULTIPLY">Multiply</option>
        <option value="ADD_UNITS">Add Unit</option>
        <option value="SUBTRACT_UNITS">Sub Unit</option>
        <option value="FIBONACCI">Fibonacci</option>
        <option value="DO_NOTHING">Flat</option>
      </select>
    </div>
  </div>
)}
```

**If not showing:**
1. Make sure you're in STATIC mode (not ROTATING or CHAIN)
2. Check browser zoom (should be 100%)
3. Look for CSS conflicts
4. Add debug: `console.log('Mode:', config.strategyMode);`

### Fix 3: Fields Not Editable

**Problem:** Fields are disabled during simulation

**Check simStatus:**
```typescript
// Add this to see status
console.log('simStatus:', simStatus);
// Should be 'IDLE' when editable
// 'RUNNING' or 'PAUSED' disables editing
```

**If stuck in RUNNING:**
```typescript
// Force reset in browser console:
// (This is just for debugging)
localStorage.clear();
location.reload();
```

### Fix 4: Rotating Mode Not Working

**File:** `core/game.ts`

The `parseSequence` function must be working:

```typescript
export const parseSequence = (sequenceStr: string): BetPlacement[] => {
  if (!sequenceStr.trim()) return [];

  const tokens = sequenceStr.split(',').map(s => s.trim().toLowerCase()).filter(s => s.length > 0);
  const placements: BetPlacement[] = [];

  const allNumbers = Array.from({ length: 36 }, (_, i) => i + 1);

  for (const token of tokens) {
    let placement: BetPlacement | null = null;

    switch (token) {
      case 'red':
        placement = { type: BetType.RED, numbers: [...RED_NUMBERS], displayName: 'Red' };
        break;
      case 'black':
        placement = { type: BetType.BLACK, numbers: [...BLACK_NUMBERS], displayName: 'Black' };
        break;
      case 'even':
        placement = { type: BetType.EVEN, numbers: allNumbers.filter(n => n % 2 === 0), displayName: 'Even' };
        break;
      case 'odd':
        placement = { type: BetType.ODD, numbers: allNumbers.filter(n => n % 2 !== 0), displayName: 'Odd' };
        break;
      case '1-18':
      case 'low':
        placement = { type: BetType.LOW_1_18, numbers: allNumbers.filter(n => n <= 18), displayName: '1 to 18' };
        break;
      case '19-36':
      case 'high':
        placement = { type: BetType.HIGH_19_36, numbers: allNumbers.filter(n => n >= 19), displayName: '19 to 36' };
        break;
      default:
        throw new Error(`Invalid bet in sequence: "${token}". Allowed: red, black, even, odd, 1-18, 19-36`);
    }

    if (placement) {
      placements.push(placement);
    }
  }

  return placements;
};
```

**Test it:**
```typescript
// In browser console:
import { parseSequence } from './core/game';
console.log(parseSequence('red, black'));
// Should return array with 2 placements
```

### Fix 5: Chain Mode Not Working

**Requirement:** Must have saved layouts FIRST

**Step-by-step:**

1. **Switch to BOARD LAYOUT (STATIC) mode**
2. **Place bets on table**
3. **Click "Add Favorite"** (button should be visible below table)
4. **Repeat for 2-3 different layouts**
5. **Switch to CHAIN mode**
6. **You should now see your saved favorites**
7. **Click each to add to chain**

**If "Add Favorite" button not visible:**
- Check `App.tsx` around lines 1098-1119
- The button code should be there
- May be hidden if no bets placed

## Testing Script

Create a file `test-features.js` and run in browser console:

```javascript
// Test 1: Check if chart data exists
console.log('=== TEST 1: Chart Data ===');
console.log('History length:', window.__history?.length || 0);

// Test 2: Check mode
console.log('=== TEST 2: Active Mode ===');
console.log('Strategy mode:', window.__config?.strategyMode);

// Test 3: Check simStatus
console.log('=== TEST 3: Sim Status ===');
console.log('Status:', window.__simStatus);

// Test 4: Check saved layouts
console.log('=== TEST 4: Saved Layouts ===');
const layouts = localStorage.getItem('roulette_layouts');
console.log('Layouts:', layouts ? JSON.parse(layouts).length : 0);

// Test 5: Check dependencies
console.log('=== TEST 5: Dependencies ===');
console.log('React:', typeof React !== 'undefined');
console.log('Recharts:', typeof recharts !== 'undefined');
```

## Nuclear Option: Complete Rebuild

If nothing works, here's the nuclear option:

```bash
# 1. Backup your strategies
# Copy from browser console:
copy(localStorage.getItem('roulette_strategies'))

# 2. Delete everything
rm -rf node_modules package-lock.json dist .vite

# 3. Reinstall
npm install

# 4. Rebuild
npm run build

# 5. Run
npm run dev

# 6. Restore strategies
# In browser console:
localStorage.setItem('roulette_strategies', '[paste here]')
```

## Verification Checklist

After fixes, verify:

- [ ] Graph shows with data after clicking Run
- [ ] Win/Loss dropdowns visible in STATIC mode
- [ ] Can click and edit lane names
- [ ] Can click and edit strategy name
- [ ] Settings panel opens with gear icon
- [ ] Rotating mode with "red, black" works
- [ ] Chain mode shows saved favorites
- [ ] Can toggle lanes on/off
- [ ] Console has no red errors

## Still Not Working?

If after all this it's still broken:

### Share These Files:

1. Screenshot of the UI
2. Browser console log (full output)
3. Output of: `npm list`
4. Your `package.json`
5. Your `tsconfig.json`

### Get Debug Info:

In browser console run:
```javascript
console.log({
  react: typeof React,
  recharts: typeof window.Recharts,
  history: window.__history?.length,
  lanes: window.__lanes?.length,
  simStatus: window.__simStatus,
  nodeEnv: import.meta.env.MODE
});
```

This will tell us exactly what's broken!
