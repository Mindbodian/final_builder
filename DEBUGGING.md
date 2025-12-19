# 🔍 ProRoulette Debugging Guide

## Quick Diagnostics

### Open Browser Console
Press `F12` or right-click → Inspect → Console tab

### Check for Errors
Look for red error messages. Common ones:

```
TypeError: Cannot read property 'X' of undefined
→ Data structure issue

SyntaxError: Unexpected token
→ Code syntax error  

Failed to fetch
→ Network/import issue
```

## Testing Each Feature

### 1. Testing STATIC Mode (Basic Progression)

**Setup:**
```
1. Open app
2. Should see "Lane 1" active by default
3. Mode should be "BOARD LAYOUT" (STATIC)
4. Place a $5 bet on RED
```

**Test Win/Loss Dropdowns:**
```
5. Look for "On Win" dropdown (GREEN label)
6. Look for "On Loss" dropdown (RED label)
7. Try changing values:
   - On Win: Reset
   - On Loss: Multiply
   - Value: 2
```

**If dropdowns NOT visible:**
- Check if you're in CHAIN or ROTATING mode (switch back to BOARD LAYOUT)
- Check browser zoom (try 100%)
- Check if panel is scrolled
- Take screenshot and share

**Run Test:**
```
8. Click "Run" button
9. Watch balance change
10. Check console for: "Lane Lane 1: mode=STATIC..."
```

---

### 2. Testing ROTATING Mode

**Setup:**
```
1. Switch mode to "ROTATING"
2. Enter in sequence field: red, black
3. Set baseUnit: 5
4. Set onLossUnits: 1
5. Check "rotateOnLoss": true
```

**Console Check:**
```
6. Click Run
7. In console, look for:
   "Lane Lane 1: mode=ROTATING, sequence="red, black", parsed= [...]"
8. The parsed array should show two bet placements
```

**If parsed array is empty:**
- Sequence format is wrong
- Try exactly: `red, black` (lowercase, comma-space)
- Valid options: red, black, even, odd, 1-18, 19-36, low, high

**Expected Behavior:**
```
Spin 1: Bet $5 on RED → Win/Loss
Spin 2: Bet on BLACK (rotated)
Spin 3: Bet on RED (rotated back)
```

**If not rotating:**
- Check rotateOnWin/rotateOnLoss checkboxes
- Check console for errors
- Verify sequence parsed correctly

---

### 3. Testing CHAIN Mode

**Setup (This mode requires preparation):**

**Step A - Create Favorites:**
```
1. Make sure you're in BOARD LAYOUT mode
2. Place bets: $5 on RED
3. Click "Add Favorite" (should see button below table)
4. Name it "Step 1"
5. Clear bets (trash icon)
6. Place bets: $10 on BLACK
7. Click "Add Favorite" again
8. Name it "Step 2"
9. Repeat for "Step 3" with $20 on EVEN
```

**Step B - Build Chain:**
```
10. Switch mode to "CHAIN"
11. You should see your 3 saved favorites as chips
12. Click each favorite to add to chain sequence
13. Order should show: Step 1 → Step 2 → Step 3
```

**Step C - Configure:**
```
14. Set "On Win": RESTART_CHAIN
15. Set "On Loss": NEXT_CHAIN_STEP
16. Leave "Loop Chain" checked
```

**Run Test:**
```
17. Click Run
18. Watch which step executes
19. On loss: should advance to next step
20. On win: should restart from step 1
21. At step 3 loss: loops back to step 1
```

**If chain not working:**
- Verify favorites exist (check list)
- Verify steps are selected (show numbers/arrows)
- Check console: "Lane Lane 1: mode=CHAIN..."
- Screenshot the chain setup panel

---

### 4. Testing Lane Toggle

**Setup:**
```
1. Click "+ Lane" to create Lane 2
2. Place different bets on each lane
3. Both should have checkboxes enabled (checked)
```

**Test:**
```
4. Click checkbox on Lane 2 (NOT the active lane)
5. Lane 2 should become unchecked/disabled
6. Lane 2's color dot should dim
7. Active lane should NOT change
```

**If wrong lane toggles:**
- Bug confirmed - apply fix from BUGFIXES.md
- Lane toggle is now fixed in the outputs folder

---

### 5. Testing Editing Features

**Lane Name Edit:**
```
1. Click on lane name (e.g., "Lane 1")
2. Should become editable text input
3. Type new name
4. Press Enter or click outside
5. Name should update
```

**Strategy Name Edit:**
```
1. Look at top of panel (shows "My Strategy")
2. Click the strategy name
3. Should become editable
4. Type new name
5. Press Enter
6. Name should update
```

**Settings Panel:**
```
1. Look at StatsChart component (bottom section)
2. Click gear/settings icon
3. Panel should expand showing:
   - Starting Bankroll
   - Table Min/Max
   - Spins Per Simulation
   - Number of Simulations
   - Profit Goal checkbox
4. All should be editable when sim is IDLE
```

**If fields not editable:**
- Check if simulation is running (Stop it)
- Check simStatus (should be "IDLE")
- Fields are disabled during simulation for safety

---

## Common Issues & Solutions

### "Nothing happens when I click Run"

Check:
1. Are there any bets placed? (need bets in STATIC or CHAIN)
2. Is sequence filled in ROTATING mode?
3. Are any lanes enabled? (checkbox checked)
4. Console errors?

### "Bets don't show on table"

Depends on mode:
- **STATIC:** Place bets by clicking table
- **ROTATING:** Bets generated from sequence, won't show on table
- **CHAIN:** Bets come from selected favorites, board is "locked"

### "Chart is empty"

- Need to run simulation first
- Click "Run" button in StatsChart controls
- Chart updates in real-time as simulation runs

### "Can't edit progression values"

- Values only editable in STATIC mode
- ROTATING mode uses: baseUnit, onWinUnits, onLossUnits
- CHAIN mode uses: chainOnWin, chainOnLoss actions

---

## Collecting Debug Info

If something's not working, gather this info:

1. **Mode:** STATIC / ROTATING / CHAIN
2. **Steps taken:** Exact sequence of clicks
3. **Expected:** What should happen
4. **Actual:** What actually happened
5. **Console:** Any red errors (copy/paste)
6. **Screenshot:** Of the problem area

Example Report:
```
MODE: ROTATING
STEPS:
  1. Clicked ROTATING button
  2. Entered "red, black" in sequence
  3. Set baseUnit to 5
  4. Clicked Run
EXPECTED: Should alternate betting red then black
ACTUAL: No bets placed at all
CONSOLE: 
  "Lane Lane 1: mode=ROTATING, sequence="red, black", parsed= []"
  ^^ parsed array is empty!
SCREENSHOT: [attach image]
```

---

## Quick Fixes

### Clear and Restart
```bash
# Clear browser cache
Ctrl+Shift+R (hard refresh)

# Or rebuild
npm run build
npm run dev
```

### Reset All Data
```javascript
// In browser console:
localStorage.clear();
location.reload();
```

### Check Versions
```bash
npm list react recharts lucide-react
# Should show versions from package.json
```

---

## Files to Check

If you found a bug:

1. **App.tsx** (line 955) - Lane toggle fix applied
2. **StrategyPanel.tsx** (lines 320-366) - Mode controls
3. **simulation.ts** (lines 122-160) - Bet execution logic
4. **game.ts** (parseSequence function) - Rotating sequence parsing

---

**Need More Help?**

Share:
1. Full console log output
2. Screenshots of the issue
3. Your config/setup (mode, sequence, etc.)
4. Steps to reproduce

This will help identify the exact issue!
