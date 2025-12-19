# 🧪 Quick Functionality Test

Based on your console output, here's what's happening:

## ✅ Working:
- Vite is connected
- React is loaded
- Simulation is trying to run

## ❌ Issues Found:

### 1. Chart Height Warning (Minor)
```
width(-1) and height(-1) of chart should be greater than 0
```

**Status:** FIXED in StatsChart.tsx (changed 99% to 100%)

---

### 2. Bankroll Issue (CRITICAL)
```
Bet ($800) exceeds bankroll ($400). Stopping simulation.
```

This is showing that:
- You're trying to bet $800
- But only have $400 left
- Simulation stops (correct behavior to prevent bankruptcy)

**Why This Happens:**

Martingale progression (2x on loss):
```
Spin 1: Bet $100 → LOSE → Balance: $900
Spin 2: Bet $200 → LOSE → Balance: $700  
Spin 3: Bet $400 → LOSE → Balance: $300
Spin 4: Wants to bet $800 → STOP (not enough money)
```

**This is CORRECT behavior!** Martingale will bust you quickly.

---

### 3. No Bets Placed?

If you can't place bets on the table, here's the test:

## 🧪 Test 1: Can You Click the Table?

1. Look for the green felt table with numbers
2. Click on the number "5"
3. You should see a chip appear on that number
4. Look at bottom: "Total Bet" should update

**If clicking does nothing:**
- Check console for errors when clicking
- Try clicking different areas
- Check if table is visible at all

---

## 🧪 Test 2: Check Current State

Open browser console (F12) and run:

```javascript
// Check if bets exist
console.log('Current bets:', document.querySelectorAll('[data-bet]').length);

// Check active lane
console.log('Active lane has bets:', 
  document.querySelector('[data-lane-active]')?.dataset.betCount || 0
);
```

---

## 🧪 Test 3: Manual Bet Test

In console, try to manually trigger a bet:

```javascript
// This simulates clicking on RED
const redButton = Array.from(document.querySelectorAll('button'))
  .find(btn => btn.textContent?.includes('RED'));

if (redButton) {
  console.log('Found RED button, clicking...');
  redButton.click();
} else {
  console.log('RED button not found - UI issue');
}
```

---

## 🔧 Quick Fixes to Try:

### Fix 1: Reset Everything
```javascript
// In browser console:
localStorage.clear();
location.reload();
```

### Fix 2: Set a Simple Bet Manually
```javascript
// Force a simple $5 bet on RED for testing
// (This is just to test if simulation works)
localStorage.setItem('roulette_test_bet', JSON.stringify([
  {
    id: 'test-1',
    placement: {
      type: 'RED',
      numbers: [1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36],
      displayName: 'Red'
    },
    amount: 5
  }
]));

location.reload();
```

### Fix 3: Lower Starting Bankroll & Bet

The issue is your bet is too high for the bankroll. Try:

1. Click Settings (gear icon)
2. Change Starting Bankroll to: **10000** (ten thousand)
3. OR change your bet amount to: **5** instead of **100**

---

## 📊 Understanding the Console Output

```
App.tsx:521 Lane Lane 1: mode=STATIC, sequence="red, black", parsed= Array(0)
```

This shows:
- ✅ Lane 1 is running
- ✅ Mode is STATIC (correct)
- ⚠️ Sequence shows "red, black" but parsed=[] (empty)
  - This is fine in STATIC mode (sequences are only for ROTATING mode)

```
App.tsx:606 [Spin 1] Lane "Lane 1": Object
```
- ✅ Simulation started
- ✅ Lane 1 is active

```
App.tsx:630 Bet ($800) exceeds bankroll ($400)
```
- ⚠️ Progression doubled too fast
- ✅ Protection system working (stops before bankruptcy)

---

## 🎯 Most Likely Problem:

**You're using Martingale (2x on loss) with too high a base bet.**

### Solution Options:

#### Option A: Lower Base Bet
1. Clear bets
2. Place a $5 bet (not $100)
3. Set progression: Multiply x2 on loss
4. Run simulation

#### Option B: Increase Bankroll
1. Settings → Starting Bankroll: 10000
2. Keep your current bets
3. Run simulation

#### Option C: Use Safer Progression
1. On Loss: Add Units (+1 instead of Multiply x2)
2. Value: 1
3. This increases slowly: $5 → $6 → $7 → $8...

---

## 🚨 If Table is Completely Non-Interactive:

Try this diagnostic:

```javascript
// Check if RouletteBoard rendered
console.log('RouletteBoard exists:', 
  !!document.querySelector('[class*="roulette"]')
);

// Check for bet buttons
const buttons = document.querySelectorAll('button');
console.log('Total buttons:', buttons.length);

// Check for number buttons
const numberButtons = Array.from(buttons).filter(b => 
  /^\d+$/.test(b.textContent?.trim() || '')
);
console.log('Number buttons:', numberButtons.length);
```

Should show:
- RouletteBoard exists: true
- Total buttons: 50+ 
- Number buttons: 38 (for 0, 00, 1-36)

If any are 0 or false, the UI didn't render properly.

---

## 📸 What Should You See:

### The Table:
```
┌─────────────────────────────┐
│  0  │ 1 │ 2 │ 3 │ ...│ 36 │ │
│     │ 4 │ 5 │ 6 │ ...│    │ │
│     │ 7 │ 8 │ 9 │ ...│    │ │
├─────────────────────────────┤
│ RED │BLACK│ EVEN │ ODD │etc│
└─────────────────────────────┘
```

### When You Click "5":
```
┌─────────────────────────────┐
│  0  │ 1 │ 2 │ 3 │ ...│ 36 │ │
│     │ 4 │[💰5]│ 6 │ ...│   │ │  ← Chip appears
│     │ 7 │ 8 │ 9 │ ...│    │ │
└─────────────────────────────┘

Total Bet: $5  ← Updates here
```

---

## ✅ Next Steps:

1. **Try Fix 3 above** (increase bankroll or lower bet)
2. **Run Test 3** (manual bet test)
3. **Share screenshot** if table looks wrong
4. **Share console output** from the diagnostic scripts

The simulation IS working - it's just stopping because of aggressive Martingale progression hitting the bankroll limit!
