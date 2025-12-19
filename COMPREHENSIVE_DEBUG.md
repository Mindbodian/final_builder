# 🔍 Complete Diagnostic Guide

## Your Issues:
1. ❌ Graph doesn't go fullscreen
2. ❌ No line chart showing

Let me walk through both issues step by step.

---

## Issue 1: No Line Chart Showing

### Check #1: Did the simulation actually run?

Open browser console (F12) and look for:
```
[StatsChart] isFullScreen: false data.length: X chartData.length: X
```

**If you see `data.length: 0`:**
- The simulation hasn't run yet OR
- The simulation ran but produced no data OR  
- The data isn't being passed to StatsChart

### Check #2: Try running a simple test

1. **Place a bet:**
   - Click the number "5" on the table
   - You should see a chip appear
   - Bottom should show "Total Bet: $5"

2. **Click "Run" button:**
   - Look for green "RUN" button in the chart area
   - OR look in the header for simulation controls
   - Click it

3. **Watch console:**
```
Lane Lane 1: mode=STATIC, sequence=...
[Spin 1] Lane "Lane 1": ...
[Spin 2] Lane "Lane 1": ...
...
```

4. **Check for chart update:**
```
[StatsChart] isFullScreen: false data.length: 100 chartData.length: 101
```

**If data.length stays at 0:**
- Simulation isn't running
- Check console for errors (red text)
- Share the error message

### Check #3: Is the chart container visible?

In browser console:
```javascript
// Check if chart exists
const chart = document.querySelector('[class*="StatsChart"]') || 
              document.querySelector('.recharts-wrapper');
console.log('Chart element:', chart);

// Check dimensions
if (chart) {
  const rect = chart.getBoundingClientRect();
  console.log('Chart size:', rect.width, 'x', rect.height);
}
```

**Expected:**
```
Chart element: <div...>
Chart size: 800 x 280  (or similar)
```

**If Chart size is 0 x 0 or negative:**
- This is the height bug
- Package should be fixed now
- Try hard refresh: Ctrl+Shift+R

---

## Issue 2: Fullscreen Not Working

### Check #1: Can you click the maximize button?

Look for the **maximize icon** (⛶) in the chart area:
- Should be in top-right corner of the chart
- Might be overlaid on the chart itself
- OR in a controls bar

**Try clicking it:**
```javascript
// In console, find and click it:
const maxButton = Array.from(document.querySelectorAll('button'))
  .find(b => b.innerHTML.includes('Maximize'));
console.log('Maximize button:', maxButton);
if (maxButton) maxButton.click();
```

### Check #2: Is fullscreen state changing?

Watch the console log:
```
[StatsChart] isFullScreen: false ...  ← Before clicking
[StatsChart] isFullScreen: true ...   ← After clicking
```

**If it stays `false`:**
- The button click isn't working
- Check if button has `disabled` attribute
- Check if `onToggleFullScreen` prop is passed

**If it changes to `true` but nothing happens:**
- Portal might not be rendering
- Check console for React errors

### Check #3: Is the portal rendering?

When isFullScreen is true:
```javascript
// Check document.body for portal
console.log('Body children:', document.body.children.length);
console.log('Has fullscreen div:', 
  Array.from(document.body.children).some(el => 
    el.className.includes('fixed') && el.className.includes('inset-0')
  )
);
```

**Expected when fullscreen is active:**
```
Body children: 2 (or more)
Has fullscreen div: true
```

**If false:**
- Portal isn't rendering
- React 19 Portal might not be working
- Check React version: `npm list react`

---

## Quick Fixes to Try

### Fix 1: Hard Refresh
```bash
# In browser:
Ctrl+Shift+R (Windows/Linux)
Cmd+Shift+R (Mac)

# This clears cache and reloads
```

### Fix 2: Rebuild
```bash
# Stop server (Ctrl+C)
rm -rf node_modules dist .vite
npm install
npm run dev
```

### Fix 3: Check React Version
```bash
npm list react react-dom
```

**Should show:**
```
react@19.2.3
react-dom@19.2.3
```

**If different version:**
```bash
npm install react@19.2.3 react-dom@19.2.3
```

### Fix 4: Manual State Toggle Test
```javascript
// In browser console:
// Find the StatsChart component's toggle function
const buttons = document.querySelectorAll('button');
const maxBtn = Array.from(buttons).find(b => 
  b.textContent?.includes('Maximize') || 
  b.querySelector('[class*="Maximize"]')
);

if (maxBtn) {
  console.log('Found button, clicking...');
  maxBtn.click();
  
  // Check if fullscreen div appeared
  setTimeout(() => {
    const fullscreen = document.querySelector('[class*="fixed inset-0"]');
    console.log('Fullscreen appeared:', !!fullscreen);
  }, 100);
}
```

---

## Common Scenarios

### Scenario A: "I click Run but nothing happens"

**Symptoms:**
- Click Run button
- Nothing changes
- No console logs
- No errors

**Diagnosis:**
```javascript
// Check simulation status
console.log('Sim running:', 
  document.body.textContent.includes('STOP') ||
  document.body.textContent.includes('Spinning')
);

// Check for bets
const betText = document.body.textContent;
console.log('Has bets:', betText.includes('Total Bet:'));
```

**Solutions:**
1. Make sure you placed bets first
2. Check that lane is enabled (checkbox)
3. Look for errors in console
4. Try refreshing page

### Scenario B: "Chart shows but is tiny/broken"

**Symptoms:**
- Chart exists but looks wrong
- Very small or distorted
- Lines not visible

**Diagnosis:**
```javascript
const container = document.querySelector('.recharts-wrapper');
if (container) {
  const rect = container.getBoundingClientRect();
  console.log('Container size:', rect);
  console.log('Parent size:', container.parentElement.getBoundingClientRect());
}
```

**Solutions:**
1. Check browser zoom (should be 100%)
2. Check window size (minimum 1024px width recommended)
3. Try fullscreen mode
4. Check for CSS conflicts

### Scenario C: "Fullscreen shows black screen"

**Symptoms:**
- Click maximize
- Screen goes dark
- But no chart/controls visible

**Diagnosis:**
```javascript
// When fullscreen is active:
const fullscreenDiv = document.querySelector('[class*="fixed"][class*="inset-0"]');
console.log('Fullscreen div:', fullscreenDiv);
console.log('Has content:', fullscreenDiv?.children.length);
console.log('Visible:', window.getComputedStyle(fullscreenDiv).display);
```

**Solutions:**
1. Check z-index isn't being overridden
2. Make sure data exists (run simulation first)
3. Check React warnings in console
4. Try exiting and re-entering

---

## Data Flow Check

The complete flow should be:

```
1. User places bets
   ↓
2. Bets stored in App.tsx state
   ↓
3. User clicks "Run"
   ↓
4. handleStartSimulation() runs
   ↓
5. Simulation loops through spins
   ↓
6. Each spin creates a SimulationStep
   ↓
7. Steps pushed to history array
   ↓  
8. history passed to StatsChart as 'data' prop
   ↓
9. StatsChart computes chartData
   ↓
10. Recharts renders the chart
```

**To debug, check each step:**

```javascript
// Step 1-2: Check bets
console.log('Bets:', window.__bets);

// Step 7: Check history
console.log('History length:', window.__history?.length);

// Step 8: Check if StatsChart receives data
// (Look for console log from component)

// Step 9-10: Check if Recharts renders
console.log('Recharts exists:', !!document.querySelector('.recharts-wrapper'));
```

---

## Nuclear Option: Start Fresh

If nothing works, try this minimal test:

1. **Create a test bet manually:**
```javascript
// In browser console:
localStorage.setItem('test-bet', JSON.stringify({
  id: 'test',
  placement: { 
    type: 'RED', 
    numbers: [1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36],
    displayName: 'Red'
  },
  amount: 5
}));

location.reload();
```

2. **Force a simulation programmatically:**
```javascript
// This is a hack to test if simulation logic works
// Click the Run button via code:
const runBtn = Array.from(document.querySelectorAll('button'))
  .find(b => b.textContent?.includes('RUN') || b.textContent?.includes('Run'));

if (runBtn) {
  runBtn.click();
  console.log('Simulation started...');
}
```

3. **Watch for data:**
```javascript
// Check every second if data appears
const interval = setInterval(() => {
  const hasData = document.body.textContent.includes('Spins:') &&
                  !document.body.textContent.includes('Spins: 0');
  console.log('Has simulation data:', hasData);
  if (hasData) {
    console.log('✅ Data is flowing!');
    clearInterval(interval);
  }
}, 1000);
```

---

## What To Share

If none of this works, please share:

### 1. Browser Console Output
Copy everything from console including:
- All `[StatsChart]` log lines
- All `Lane Lane 1` log lines  
- Any RED error messages
- The output of this diagnostic script:

```javascript
console.log('=== DIAGNOSTIC REPORT ===');
console.log('React version:', React.version);
console.log('Data length:', document.querySelector('[class*="StatsChart"]')?.dataset.dataLength || 'unknown');
console.log('Fullscreen active:', document.body.children.length > 2);
console.log('Chart exists:', !!document.querySelector('.recharts-wrapper'));
console.log('Simulation status:', 
  document.body.textContent.includes('STOP') ? 'RUNNING' :
  document.body.textContent.includes('PAUSED') ? 'PAUSED' : 'IDLE'
);
console.log('Has bets:', document.body.textContent.match(/Total Bet: \$(\d+)/)?.[1] || '0');
console.log('======================');
```

### 2. Screenshot
- Full browser window
- With console open showing logs
- Pointing to where chart should be

### 3. Steps Taken
- Exact sequence of what you clicked
- What you expected vs what happened

---

**Let's get this working!** The code is all there, we just need to find where the disconnect is. 🔧
