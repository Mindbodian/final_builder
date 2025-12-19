# 🚀 ProRoulette Startup & Troubleshooting

## Quick Start (Should Just Work™)

```bash
cd proroulette
npm install
npm run dev
```

Open `http://localhost:5173`

---

## If Nothing Shows Up / Blank Screen

### Step 1: Check Console (MOST IMPORTANT)

1. Press `F12` (or right-click → Inspect)
2. Click "Console" tab
3. Look for RED errors

### Common Errors & Solutions:

#### Error: "Failed to resolve module specifier"
```
✗ Failed to resolve module specifier "react"
```
**Solution:**
```bash
npm install
# or
npm install react react-dom
```

#### Error: "Cannot find module 'recharts'"
```
Module not found: Can't resolve 'recharts'
```
**Solution:**
```bash
npm install recharts
```

#### Error: "Cannot find module 'lucide-react'"
```
Module not found: Can't resolve 'lucide-react'
```
**Solution:**
```bash
npm install lucide-react
```

#### Error: TypeScript errors
```
TS2307: Cannot find module './core/types'
```
**Solution:**
1. Check file structure matches:
```
src/
├── core/
│   ├── types.ts
│   ├── constants.ts
│   ├── game.ts
│   └── simulation.ts
```
2. If files are in wrong place, they need to be in `core/` folder

---

## If Graph Doesn't Show

### Check 1: Is there data?

Open console and type:
```javascript
// Check if simulation has run
console.log('History length:', document.querySelector('[data-history]'));
```

### Check 2: Did simulation run?

1. Look at top-right stats
2. Should show: "Balance: $1000, Profit: $0, Spins: 0"
3. Click green "Run" button
4. Numbers should change
5. Graph should appear

### Check 3: Is Recharts loaded?

In console:
```javascript
console.log('Recharts:', typeof window.Recharts !== 'undefined');
```

If returns `false`:
```bash
npm install recharts --force
```

---

## If Win/Loss Dropdowns Don't Show

### Check 1: Are you in STATIC mode?

Dropdowns ONLY show in "BOARD LAYOUT" (STATIC) mode.

1. Look for three mode buttons at top of Strategy panel
2. Click "BOARD LAYOUT"
3. Dropdowns should appear below

### Check 2: Is panel scrolled?

The dropdowns are below the mode selector. Try scrolling down in the panel.

### Check 3: Browser zoom

Set browser zoom to 100% (Ctrl+0 or Cmd+0)

### Visual Test:

You should see:
```
┌─────────────────────────────┐
│ BOARD LAYOUT | ROTATING | CHAIN │  ← Mode buttons
├─────────────────────────────┤
│ On Win:        | On Loss:    │  ← Labels (GREEN/RED)
│ [  Dropdown  ] | [ Dropdown ]│  ← Dropdowns
│                |             │
```

If you don't see this layout, screenshot and share.

---

## If Fields Are Not Editable

### Check: Simulation Status

Fields are READ-ONLY when simulation is running.

**Look for:**
- Green "Run" button = IDLE (editable) ✅
- Yellow "Pause" button = RUNNING (locked) 🔒
- Red "Stop" button visible = RUNNING (locked) 🔒

**Solution:** Click "Stop" button to enable editing

---

## If Rotating Mode Doesn't Work

### Test Pattern:

1. Switch to ROTATING mode
2. In "Sequence" field, type EXACTLY: `red, black`
3. Set Base Unit: `5`
4. Leave other settings default
5. Click Run
6. Watch Spin Log (left side)
7. Should see alternating RED and BLACK bets

### If no bets show:

Check console for:
```
Lane Lane 1: mode=ROTATING, sequence="red, black", parsed= []
```

If `parsed= []` (empty), the sequence didn't parse.

**Try these exact formats:**
```
red, black       ✅ Works
red,black        ✅ Works  
red , black      ✅ Works
Red, Black       ❌ Must be lowercase
red;black        ❌ Must use commas
red black        ❌ Must have commas
```

**Valid bet names:**
- `red`
- `black`
- `even`
- `odd`
- `1-18` or `low`
- `19-36` or `high`

---

## If Chain Mode Doesn't Work

### Requirement: MUST create favorites first!

Chain mode is a 2-step process:

#### Step 1: Create Favorites (in BOARD LAYOUT mode)

1. Click "BOARD LAYOUT" mode
2. Place some bets on table (click numbers/colors)
3. Look for "Add Favorite" button below table
4. Click it
5. Repeat 2-3 times with different bets

#### Step 2: Use Chain Mode

6. Click "CHAIN" mode button
7. Should now see your saved favorites as clickable chips
8. Click each favorite to add to sequence
9. Configure win/loss actions
10. Click Run

### If you don't see favorites:

**Check localStorage:**
```javascript
// In console:
console.log(JSON.parse(localStorage.getItem('roulette_layouts')));
```

Should show array of saved layouts.

**If null or empty:**
- You haven't saved any favorites yet
- Go back to Step 1 above

---

## Nuclear Reset (Last Resort)

If NOTHING works:

### Option A: Clear Everything
```bash
# Stop the server (Ctrl+C)
rm -rf node_modules package-lock.json
npm install
npm run dev
```

### Option B: Clear Browser Data
```javascript
// In browser console:
localStorage.clear();
sessionStorage.clear();
location.reload();
```

### Option C: Try Different Browser

Sometimes it's just browser cache:
1. Try Chrome (if using Firefox)
2. Try Firefox (if using Chrome)
3. Try Incognito/Private mode

---

## System Requirements

### Minimum:
- Node.js 16+
- npm 7+
- Modern browser (Chrome 90+, Firefox 88+, Safari 14+)
- 2GB RAM
- JavaScript enabled

### Check Node Version:
```bash
node --version
# Should show v16.0.0 or higher

npm --version  
# Should show 7.0.0 or higher
```

### If Node is too old:
```bash
# Install latest Node
# Visit: https://nodejs.org/
# Or use nvm:
nvm install --lts
nvm use --lts
```

---

## Collect Diagnostic Info

If you need to report a bug, run this in browser console:

```javascript
console.log('=== DIAGNOSTIC INFO ===');
console.log('User Agent:', navigator.userAgent);
console.log('Screen:', screen.width + 'x' + screen.height);
console.log('Window:', window.innerWidth + 'x' + window.innerHeight);
console.log('React:', typeof React !== 'undefined');
console.log('LocalStorage:', !!window.localStorage);
console.log('Node Env:', import.meta.env.MODE);

// Check modules
const modules = {
  react: typeof React !== 'undefined',
  recharts: typeof window.Recharts !== 'undefined', 
  lucide: typeof window.lucide !== 'undefined'
};
console.log('Modules:', modules);

// Check localStorage
console.log('Strategies:', localStorage.getItem('roulette_strategies')?.length);
console.log('Layouts:', localStorage.getItem('roulette_layouts')?.length);

// Check for errors
console.log('Console Errors:', performance.getEntriesByType?.('measure'));
```

Copy all output and share when reporting issues.

---

## Still Broken?

### What to Share:

1. **Console screenshot** (F12 → Console tab)
2. **UI screenshot** (what you see vs what's expected)
3. **Steps taken** (exact clicks/inputs)
4. **npm list output:**
```bash
npm list react react-dom recharts lucide-react
```
5. **Browser & OS** (Chrome/Firefox/Safari, Windows/Mac/Linux)

### Where to Get Help:

Include all the above info in your bug report. The more detail, the faster we can fix it!

---

## Success Checklist ✅

After fixing, you should see:

- ✅ App loads without console errors
- ✅ Can place bets on table by clicking
- ✅ Can see three mode buttons (BOARD/ROTATING/CHAIN)
- ✅ In STATIC mode, see Win/Loss dropdowns
- ✅ Can edit lane names by clicking them
- ✅ Click Run → Graph animates with data
- ✅ Spin Log shows results
- ✅ Balance updates in real-time
- ✅ Can pause/resume/stop simulation
- ✅ Settings panel opens (gear icon)

If ALL checkboxes are ✅, everything works!

---

**Pro Tip:** Keep browser console open while using the app. Any errors will show immediately in red text.
