# 🔍 No Chart/Log Showing - Diagnostic Test

## Let's figure out exactly what's wrong:

### Step 1: Open Browser Console (F12)

Look at the Console tab.

### Step 2: Check Initial Logs

You should see:
```
[vite] connected.
[App] History updated. Length: 0
[StatsChart] isFullScreen: false data.length: 0 chartData.length: 1
```

This is NORMAL on page load (no data yet).

---

## Step 3: Try to Run a Simulation

### A. Place a bet:
1. Look for the green roulette table
2. Click on number "5"
3. You should see a chip appear

**Console should show:**
```
(nothing - placing bets doesn't log)
```

### B. Click RUN button:

Look for green "Run Simulation" button.

**Where is it?**
- If you see NO chart → Button is in the chart area (says "Run Simulation")
- If you DO see a chart → Button is probably in fullscreen or elsewhere

Click it.

---

## Step 4: Watch Console Logs

**You SHOULD see:**
```
Lane Lane 1: mode=STATIC, sequence="red, black", parsed= []
[Spin 1] Lane "Lane 1": {mode: 'STATIC', ...}
[Spin 2] Lane "Lane 1": {mode: 'STATIC', ...}
...
[App] History updated. Length: 1
[App] Latest spin: {spinIndex: 1, ...}
[App] History updated. Length: 2
...
[StatsChart] isFullScreen: false data.length: 100 chartData.length: 101
[StatsChart] First data point: {spinIndex: 1, ...}
[StatsChart] Last data point: {spinIndex: 100, ...}
```

---

## Diagnostic Results:

### Scenario A: "No logs at all after clicking Run"

**Means:** Simulation didn't start

**Possible causes:**
1. No bets placed
2. Lane is disabled (unchecked)
3. Button click not working
4. JavaScript error blocking execution

**Check:**
```javascript
// In console:
console.log('Has bets:', document.body.textContent.includes('Total Bet:'));
console.log('Lane enabled:', document.querySelector('input[type="checkbox"]')?.checked);
```

**Fix:**
- Make sure you placed a bet (click table)
- Make sure lane checkbox is checked
- Look for RED errors in console

---

### Scenario B: "Logs show spins but no chart"

**You see:**
```
[Spin 1] Lane "Lane 1": ...
[Spin 2] Lane "Lane 1": ...
```

**But DON'T see:**
```
[App] History updated. Length: 1
[StatsChart] isFullScreen: false data.length: 100
```

**Means:** History is not being populated

**This is the actual bug!** The simulation is running but not updating the history state.

**Check:**
```javascript
// In console:
console.log('App element:', document.querySelector('#root'));
console.log('Has StatsChart:', document.querySelector('.recharts-wrapper'));
```

---

### Scenario C: "History logs show data but no chart renders"

**You see:**
```
[App] History updated. Length: 100
[StatsChart] isFullScreen: false data.length: 100 chartData.length: 101
```

**But still no chart visible.**

**Means:** Chart component is receiving data but ResponsiveContainer has height issue

**Check:**
```javascript
// In console:
const chart = document.querySelector('.recharts-wrapper');
if (chart) {
  console.log('Chart exists:', true);
  console.log('Chart dimensions:', chart.getBoundingClientRect());
} else {
  console.log('Chart exists:', false);
}
```

**Expected:**
```
Chart exists: true
Chart dimensions: {width: 800, height: 280, ...}
```

**If you see:**
```
Chart dimensions: {width: -1, height: -1, ...}
```

Then the height fix didn't apply. Try hard refresh: `Ctrl+Shift+R`

---

## Quick Tests in Console:

### Test 1: Check if App is mounted
```javascript
console.log('React root:', document.getElementById('root')?.innerHTML.length);
// Should show a large number (app is loaded)
```

### Test 2: Check current state
```javascript
// This won't work directly, but check the logs for history length
// Look for: [App] History updated. Length: X
```

### Test 3: Force check chart container
```javascript
const chartContainer = document.querySelector('[class*="col-span-8"]');
console.log('Chart container:', chartContainer);
console.log('Container size:', chartContainer?.getBoundingClientRect());
```

### Test 4: Check for StatsChart errors
```javascript
// Look for any React errors in console (red text)
// Common: "Cannot read property of undefined"
```

---

## Common Issues & Solutions:

### Issue: "Run button does nothing"

**Try:**
1. Hard refresh (Ctrl+Shift+R)
2. Check for console errors
3. Make sure bet is placed
4. Check lane is enabled

### Issue: "Spins run but no history updates"

**This means:** `setHistory` is not being called or state updates are blocked

**Try:**
```javascript
// Check if React is in StrictMode (double-rendering)
// This can cause issues with state updates
```

### Issue: "Chart container exists but empty"

**Try:**
1. Check `data.length === 0` is not blocking render
2. Verify ResponsiveContainer has dimensions
3. Check for CSS `display: none` or `visibility: hidden`

---

## What to Share:

After running the test, please share:

### 1. Full Console Output
```
Copy everything from console including:
- [vite] messages
- [App] messages  
- [StatsChart] messages
- [Spin X] messages
- Any RED errors
```

### 2. Screenshot
- Full browser window
- With DevTools/Console open
- Showing where chart SHOULD be

### 3. Test Results
```javascript
// Run these and share output:
console.log('=== DIAGNOSTIC ===');
console.log('History length:', document.body.textContent.match(/Spins?: (\d+)/)?.[1] || 'unknown');
console.log('Chart exists:', !!document.querySelector('.recharts-wrapper'));
console.log('Chart container:', document.querySelector('[class*="col-span-8"]')?.getBoundingClientRect());
console.log('Has bets:', document.body.textContent.includes('Total Bet:'));
console.log('==================');
```

---

## Expected Working Flow:

1. **Page Load:**
   - Chart area shows "No simulation data available"
   - Green "Run Simulation" button visible
   - Spin log area shows empty state

2. **Place Bet:**
   - Click number on table
   - Chip appears
   - "Total Bet: $5" shows at bottom

3. **Click Run:**
   - Console shows spin logs
   - History updates (see [App] logs)
   - Chart appears with green line
   - Spin log fills with data
   - Both visible simultaneously

4. **After Complete:**
   - Chart shows full balance line
   - Spin log has 100 entries
   - Can scroll through log
   - Can click maximize for fullscreen

---

## Emergency Debug Mode:

If nothing works, try this:

```javascript
// In console - force minimal test:
localStorage.clear();
location.reload();

// Then place ONE bet and run for 10 spins only
// Change settings: Spins → 10
// This makes logs easier to read
```

---

**Run the diagnostic and share the console output!** That will tell us exactly where it's failing. 🔍
