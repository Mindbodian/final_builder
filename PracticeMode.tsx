import React, { useState, useRef, useEffect } from 'react';
import { Volume2, VolumeX, RotateCcw, Info, Undo2, Trash2 } from 'lucide-react';
import { BetType, SpinResult, Bet, BetPlacement } from './core/types';
import { spinWheel, getSpinResult } from './core/game';
import { resolveSpin } from './core/simulation';
import { CHIP_VALUES, CHIP_COLORS, getNumberColor, NUMBERS } from './core/constants';
import RouletteTable from './components/RouletteBoard';
import ChipSelector from './components/ChipSelector';
import SpinLog from './components/SpinLog';

interface ChipStack {
  x: number;
  y: number;
  chips: number[]; // chip values in the stack
  placement: string; // identifier for the bet spot
}

interface SpinHistoryEntry {
  spinNumber: number;
  result: SpinResult;
  bets: Bet[];
  totalWager: number;
  totalPayout: number;
  netProfit: number;
  balanceBefore: number;
  balanceAfter: number;
}

const PracticeMode: React.FC = () => {
  const PRACTICE_BALANCE_KEY = 'practice.balance.v1';
  const PRACTICE_HISTORY_KEY = 'practice.history.v1';

  const [balance, setBalance] = useState<number>(() => {
    try {
      const raw = localStorage.getItem(PRACTICE_BALANCE_KEY);
      if (raw) return Number(raw);
    } catch (e) { /* ignore */ }
    return 1000;
  });
  const [selectedChip, setSelectedChip] = useState(5);
  const [bets, setBets] = useState<Bet[]>([]);
  const [chipStacks, setChipStacks] = useState<ChipStack[]>([]);
  const [undoStack, setUndoStack] = useState<Array<{ bets: Bet[]; balance: number }>>([]);
  const [isSpinning, setIsSpinning] = useState(false);
  const [result, setResult] = useState<SpinResult | null>(null);
  const [history, setHistory] = useState<SpinResult[]>([]);
  const [detailedHistory, setDetailedHistory] = useState<SpinHistoryEntry[]>(() => {
    try {
      const raw = localStorage.getItem(PRACTICE_HISTORY_KEY);
      if (raw) return JSON.parse(raw) as SpinHistoryEntry[];
    } catch (e) { /* ignore */ }
    return [];
  });
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [showWinAnimation, setShowWinAnimation] = useState(false);
  const [winAmount, setWinAmount] = useState(0);
  const [showResultOverlay, setShowResultOverlay] = useState(false);
  const [overlayPhase, setOverlayPhase] = useState<'hidden' | 'enter' | 'visible' | 'exit'>('hidden');
  const overlayContainerRef = useRef<HTMLDivElement | null>(null);
  const overlayWheelRef = useRef<HTMLDivElement | null>(null);
  const overlayBallRef = useRef<HTMLDivElement | null>(null);
  const [overlayStyle, setOverlayStyle] = useState<React.CSSProperties>({ display: 'none' });
  
  const wheelRef = useRef<HTMLDivElement>(null);
  const ballRef = useRef<HTMLDivElement>(null);
  const rotationRef = useRef<number>(0); // cumulative rotation degrees
  const SPIN_DURATION = 9000; // ms — longer spin so rotation slows gradually
  const BALL_LAND_OFFSET = 2000; // ms — ball will finish this much earlier than wheel
  const WHEEL_DROP_DURATION = 1200; // ms — slower, smoother in/out
  const audioContextRef = useRef<AudioContext | null>(null);
  const [FancyWheel, setFancyWheel] = useState<any | null>(null);

  // Initialize Audio Context
  useEffect(() => {
    if (typeof window !== 'undefined' && window.AudioContext) {
      audioContextRef.current = new AudioContext();
    }
  }, []);

  // Sound Effects
  const playSound = (type: 'chip' | 'spin' | 'win' | 'lose') => {
    if (!soundEnabled || !audioContextRef.current) return;
    
    const ctx = audioContextRef.current;
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);
    
    if (type === 'chip') {
      oscillator.frequency.value = 800;
      gainNode.gain.setValueAtTime(0.1, ctx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.1);
      oscillator.start(ctx.currentTime);
      oscillator.stop(ctx.currentTime + 0.1);
    } else if (type === 'spin') {
      oscillator.frequency.value = 200;
      gainNode.gain.setValueAtTime(0.05, ctx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);
      oscillator.start(ctx.currentTime);
      oscillator.stop(ctx.currentTime + 0.3);
    } else if (type === 'win') {
      oscillator.frequency.value = 600;
      gainNode.gain.setValueAtTime(0.15, ctx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);
      oscillator.start(ctx.currentTime);
      oscillator.stop(ctx.currentTime + 0.5);
    } else if (type === 'lose') {
      oscillator.frequency.value = 150;
      gainNode.gain.setValueAtTime(0.1, ctx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);
      oscillator.start(ctx.currentTime);
      oscillator.stop(ctx.currentTime + 0.3);
    }
  };

  // Try to dynamically load an optional FancyRouletteWheel component if present
  useEffect(() => {
    let mounted = true;
    import('./components/FancyRouletteWheel')
      .then(mod => {
        if (mounted && mod && mod.default) setFancyWheel(() => mod.default);
      })
      .catch(() => {
        // ignore if not present
      });
    return () => { mounted = false; };
  }, []);

  const handleBetClick = (placement: any, position: { x: number; y: number }) => {
    if (isSpinning || balance < selectedChip) return;
    
    playSound('chip');
    
    // Add or update bet
    const existingBetIndex = bets.findIndex(b => 
      JSON.stringify(b.placement.numbers.sort()) === JSON.stringify(placement.numbers.sort())
    );
    
    if (existingBetIndex >= 0) {
      const updatedBets = [...bets];
      updatedBets[existingBetIndex].amount += selectedChip;
      setBets(updatedBets);
    } else {
      setBets([...bets, {
        id: `bet-${Date.now()}`,
        placement,
        amount: selectedChip
      }]);
    }
    
    // Add visual chip stack
    const stackId = `${placement.type}-${placement.numbers.join(',')}`;
    const existingStack = chipStacks.find(s => s.placement === stackId);
    
    if (existingStack) {
      setChipStacks(chipStacks.map(s => 
        s.placement === stackId 
          ? { ...s, chips: [...s.chips, selectedChip] }
          : s
      ));
    } else {
      setChipStacks([...chipStacks, {
        x: position.x,
        y: position.y,
        chips: [selectedChip],
        placement: stackId
      }]);
    }
    
    setBalance(balance - selectedChip);
  };

  // Wrapper to accept BetPlacement from RouletteBoard
  const handleBoardBetSelect = (placement: BetPlacement) => {
    if (isSpinning || balance < selectedChip) return;
    playSound('chip');

    // push undo state
    setUndoStack(prev => [...prev, { bets: bets.map(b => ({ ...b })), balance }]);

    const existingIndex = bets.findIndex(b => JSON.stringify(b.placement.numbers.sort()) === JSON.stringify(placement.numbers.sort()));
    if (existingIndex >= 0) {
      const updated = [...bets];
      updated[existingIndex] = { ...updated[existingIndex], amount: updated[existingIndex].amount + selectedChip };
      setBets(updated);
    } else {
      setBets(prev => [...prev, { id: `bet-${Date.now()}`, placement, amount: selectedChip }]);
    }
    setBalance(prev => prev - selectedChip);
  };

  const handleSpin = async () => {
    if (isSpinning) return;

    const balanceBefore = balance;
    setIsSpinning(true);
    setResult(null);
    setShowWinAnimation(false);
    playSound('spin');

    // Prepare overlay position (drop the wheel into view while it spins)
    try {
      const table = document.getElementById('practice-roulette-wrapper');
      const overlaySize = 260; // px
      if (table) {
        const rect = table.getBoundingClientRect();
        const left = rect.left + rect.width / 2;
        // position fixed near the top of the viewport, horizontally centered over the table
        const topFixed = 80; // px from top of viewport
        setOverlayStyle({
          position: 'fixed',
          top: `${topFixed}px`,
          left: `${left}px`,
          width: `${overlaySize}px`,
          height: `${overlaySize}px`,
          zIndex: 80,
          display: 'block',
          pointerEvents: 'none',
        });
      } else {
        setOverlayStyle({ display: 'block' });
      }

      // start enter animation
      await new Promise(res => setTimeout(res, 20));
      setOverlayPhase('enter');
      // wait for enter animation to complete
      await new Promise(res => setTimeout(res, WHEEL_DROP_DURATION + 20));
      setOverlayPhase('visible');
    } catch (e) { /* ignore */ }

    // Allow spin with no bets
    const spinResult = spinWheel();
    // Scroll smoothly to wheel
    try {
      if (wheelRef.current) {
        const rect = wheelRef.current.getBoundingClientRect();
        const top = window.scrollY + rect.top - 80; // 80px offset for header
        window.scrollTo({ top, behavior: 'smooth' });
      }
    } catch (e) { /* ignore */ }

    // Animate wheel rotation so the result lands roughly at top
    try {
      const idx = NUMBERS.findIndex(n => n === spinResult.display);
      const segmentAngle = 360 / NUMBERS.length; // 360/38
      const targetAngle = idx >= 0 ? (idx * segmentAngle) : 0;

      // Compute final rotation: several full spins plus offset so that target segment aligns at 0deg
      const fullSpins = 6;
      const finalRotation = fullSpins * 360 + (360 - targetAngle);
      rotationRef.current += finalRotation;

      // apply rotation to overlay wheel if present, otherwise to normal wheel
      const targetWheel = overlayWheelRef.current ?? wheelRef.current;
      const targetBall = overlayBallRef.current ?? ballRef.current;
      if (targetWheel) {
        targetWheel.style.transition = `transform ${SPIN_DURATION}ms cubic-bezier(.2,.6,.3,1)`;
        targetWheel.style.transform = `rotate(${rotationRef.current}deg)`;
      }
      if (targetBall) {
        const ballDuration = Math.max(0, SPIN_DURATION - BALL_LAND_OFFSET);
        targetBall.style.transition = `transform ${ballDuration}ms linear`;
        targetBall.style.transform = `rotate(${rotationRef.current * -1}deg)`;
      }

      // Wait for animation to finish
      await new Promise(res => setTimeout(res, SPIN_DURATION + 120));
    } catch (e) {
      // animation fallback: immediate
      await new Promise(res => setTimeout(res, 400));
    }

    // After animation, reveal result and show it over the table while wheel rises
    setResult(spinResult);
    setHistory([spinResult, ...history.slice(0, 19)]);

    // Show the result overlay centered, hold, then pop and slide into recent-spins
    try {
      setShowResultOverlay(true);
      // small delay so overlay appears
      await new Promise(res => setTimeout(res, 80));
      // ensure overlay is centered
      setOverlayPhase('visible');

      // let the number sit for a couple seconds before animating to history
      await new Promise(res => setTimeout(res, 2000));

      // pop (grow) briefly
      if (overlayContainerRef.current) {
        overlayContainerRef.current.style.transition = `transform 420ms cubic-bezier(.22,.9,.2,1)`;
        overlayContainerRef.current.style.transform = `translate(-50%, -50%) scale(1.5)`;
        await new Promise(res => setTimeout(res, 420));
      }

      // slide to recent-spins badges
      const targetEl = document.getElementById('recent-spins-badges');
      if (overlayContainerRef.current && targetEl) {
        const overlayRect = overlayContainerRef.current.getBoundingClientRect();
        const targetRect = targetEl.getBoundingClientRect();
        const overlayCenterX = overlayRect.left + overlayRect.width / 2;
        const overlayCenterY = overlayRect.top + overlayRect.height / 2;
        const targetCenterX = targetRect.left + targetRect.width / 2;
        const targetCenterY = targetRect.top + targetRect.height / 2;
        const dx = Math.round(targetCenterX - overlayCenterX);
        const dy = Math.round(targetCenterY - overlayCenterY);

        overlayContainerRef.current.style.transition = `transform 800ms cubic-bezier(.22,.8,.2,1), opacity 300ms`;
        overlayContainerRef.current.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(0.6)`;
        overlayContainerRef.current.style.opacity = '0.0';
        await new Promise(res => setTimeout(res, 800));
        overlayContainerRef.current.style.display = 'none';
        overlayContainerRef.current.style.opacity = '1';
      } else {
        // fallback: use exit animation
        setOverlayPhase('exit');
        await new Promise(res => setTimeout(res, WHEEL_DROP_DURATION + 40));
        setOverlayStyle({ display: 'none' });
        setOverlayPhase('hidden');
      }

      // ensure overlay phase hidden if we animated to badges
      setOverlayPhase('hidden');
    } catch (e) { /* ignore */ }

    const resolution = resolveSpin(balance, bets, spinResult);
    const profit = resolution.netProfit;

    const newEntry: SpinHistoryEntry = {
      spinNumber: detailedHistory.length + 1,
      result: spinResult,
      bets: [...bets],
      totalWager: resolution.totalWager,
      totalPayout: resolution.totalPayout,
      netProfit: profit,
      balanceBefore,
      balanceAfter: resolution.finalBalance
    };

    const updatedHistory = [newEntry, ...detailedHistory.slice(0, 99)];
    setDetailedHistory(updatedHistory);
    try { localStorage.setItem(PRACTICE_HISTORY_KEY, JSON.stringify(updatedHistory)); } catch(e) {}

    setBalance(resolution.finalBalance);
    try { localStorage.setItem(PRACTICE_BALANCE_KEY, String(resolution.finalBalance)); } catch(e) {}

    if (profit > 0) {
      playSound('win');
      setWinAmount(profit);
      setShowWinAnimation(true);
      setTimeout(() => setShowWinAnimation(false), 2000);
    } else if (profit < 0) {
      playSound('lose');
    }

    // Clear bets visual stacks but keep history
    setBets([]);
    setChipStacks([]);

    // hide the result overlay after a short pause
    setTimeout(() => setShowResultOverlay(false), 1200);

    // Scroll back to the table area
    try {
      const table = document.getElementById('practice-roulette-wrapper');
      if (table) {
        const rect = table.getBoundingClientRect();
        const top = window.scrollY + rect.top - 100;
        window.scrollTo({ top, behavior: 'smooth' });
      }
    } catch (e) { /* ignore */ }

    setIsSpinning(false);
  };

  // Listen for external spin requests (from the table spin button)
  useEffect(() => {
    const listener = () => { handleSpin(); };
    window.addEventListener('practice-spin', listener as EventListener);
    return () => { window.removeEventListener('practice-spin', listener as EventListener); };
  }, [bets, balance, isSpinning]);

  const handleClear = () => {
    if (isSpinning) return;
    // push undo state
    setUndoStack(prev => [...prev, { bets: bets.map(b => ({ ...b })), balance }]);

    const totalBets = bets.reduce((sum, bet) => sum + bet.amount, 0);
    setBalance(prev => prev + totalBets);
    setBets([]);
    setChipStacks([]);
    try { localStorage.setItem(PRACTICE_HISTORY_KEY, JSON.stringify(detailedHistory)); } catch(e) {}
  };

  const handleRebet = () => {
    if (isSpinning) return;
    const last = detailedHistory[0];
    if (!last || !last.bets || last.bets.length === 0) return;
    const total = last.bets.reduce((s, b) => s + b.amount, 0);
    if (balance < total) return;

    setUndoStack(prev => [...prev, { bets: bets.map(b => ({ ...b })), balance }]);
    const newBets = last.bets.map((b, i) => ({ ...b, id: `bet-${Date.now()}-${i}` }));
    setBets(newBets);
    setBalance(prev => prev - total);
    playSound('chip');
  };

  const handleDoubleBet = () => {
    if (isSpinning) return;
    if (bets.length === 0) return;
    const extra = bets.reduce((s, b) => s + b.amount, 0);
    if (balance < extra) return;

    setUndoStack(prev => [...prev, { bets: bets.map(b => ({ ...b })), balance }]);
    setBets(prev => prev.map(b => ({ ...b, amount: b.amount * 2 })));
    setBalance(prev => prev - extra);
    playSound('chip');
  };

  const handleReset = () => {
    setBalance(1000);
    setBets([]);
    setChipStacks([]);
    setHistory([]);
    setDetailedHistory([]);
    setResult(null);
    try { localStorage.removeItem(PRACTICE_BALANCE_KEY); localStorage.removeItem(PRACTICE_HISTORY_KEY); } catch(e) {}
  };

  const totalBet = bets.reduce((sum, bet) => sum + bet.amount, 0);
  const lastRebetTotal = (detailedHistory[0]?.bets || []).reduce((s: number, b: Bet) => s + b.amount, 0);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white p-4">
      <style>{`
        @keyframes wheelIn {
          0% { transform: translate(-50%, -220vh) scale(0.95); }
          25% { transform: translate(-50%, -140vh) scale(0.98); }
          60% { transform: translate(-50%, -70%) scale(1.02); }
          90% { transform: translate(-50%, -52%) scale(1.0); }
          100% { transform: translate(-50%, -50%) scale(1); }
        }
        @keyframes wheelOut {
          0% { transform: translate(-50%, -50%) scale(1); }
          20% { transform: translate(-50%, -48%) scale(1.02); }
          70% { transform: translate(-50%, -120vh) scale(0.98); }
          95% { transform: translate(-50%, -200vh) scale(0.96); }
          100% { transform: translate(-50%, -220vh) scale(0.95); }
        }
        .wheel-in {
          animation: wheelIn ${WHEEL_DROP_DURATION}ms cubic-bezier(.22,.8,.2,1) forwards;
        }
        .wheel-out {
          animation: wheelOut ${WHEEL_DROP_DURATION}ms cubic-bezier(.22,.8,.2,1) forwards;
        }
        .wheel-center { transform: translate(-50%, -50%) scale(1); }
      `}</style>
      {/* Header */}
      <div className="max-w-7xl mx-auto mb-4">
        <div className="flex items-center justify-between bg-slate-800/50 backdrop-blur border border-slate-700 rounded-lg p-4">
          <div>
            <h1 className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-orange-500">
              American Roulette Practice
            </h1>
            <p className="text-sm text-slate-400 mt-1">Place your bets and spin the wheel</p>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="text-right">
              <div className="text-xs text-slate-400 uppercase tracking-wider">Balance</div>
              <div className="text-2xl font-bold text-emerald-400">${balance}</div>
            </div>
            
            
            <button
              onClick={() => setSoundEnabled(!soundEnabled)}
              className="p-2 bg-slate-700 hover:bg-slate-600 rounded-lg transition-colors"
            >
              {soundEnabled ? <Volume2 size={20} /> : <VolumeX size={20} />}
            </button>
            
            <button
              onClick={handleReset}
              className="flex items-center gap-2 px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg transition-colors"
            >
              <RotateCcw size={16} />
              <span className="text-sm font-medium">Reset</span>
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Table Section (left, larger) */}
        <div className="lg:col-span-2">
          <div id="practice-roulette-wrapper" className="relative overflow-visible pb-4 flex justify-center p-2 rounded transition-all duration-300">
            <div className="relative w-full max-w-5xl mx-auto flex justify-center">
              <RouletteTable
                bets={bets}
                onBetSelect={handleBoardBetSelect}
                onStackDelete={(placement: BetPlacement, removeAll: boolean) => {
                  // Remove matching bets
                  setBets(prev => prev.filter(b => JSON.stringify(b.placement.numbers.sort()) !== JSON.stringify(placement.numbers.sort())));
                }}
                triggerMode={false}
              />

              {showResultOverlay && result && (
                <div className="absolute inset-0 flex items-start justify-center pointer-events-none z-40">
                  <div className={`mt-8 px-5 py-3 rounded-full text-4xl font-bold ${
                    result.color === 'red' ? 'bg-red-600 text-white' : result.color === 'black' ? 'bg-slate-900 text-white border border-white' : 'bg-green-600 text-white'
                  }`}>
                    {result.display}
                  </div>
                </div>
              )}

              {/* Wheel overlay that drops to table center and spins */}
              <div
                ref={overlayContainerRef}
                style={{ position: overlayStyle.position, top: overlayStyle.top, left: overlayStyle.left, width: overlayStyle.width, height: overlayStyle.height, display: overlayStyle.display, pointerEvents: 'none', zIndex: 80 }}
                className={`pointer-events-none absolute wheel-overlay ${overlayPhase === 'enter' ? 'wheel-in' : overlayPhase === 'visible' ? 'wheel-center' : overlayPhase === 'exit' ? 'wheel-out' : ''}`}
              >
                <div className="absolute inset-0 bg-gradient-to-br from-amber-900 to-amber-950 rounded-full shadow-2xl flex items-center justify-center">
                  <div className="absolute inset-2 border-4 border-amber-600 rounded-full"></div>
                  <div
                    ref={overlayWheelRef}
                    className="absolute inset-6 bg-slate-900 rounded-full shadow-inner"
                    style={{ transformOrigin: 'center' }}
                  >
                    <div className="absolute inset-0">
                      {[0, 28, 9, 26, 30, 11, 7, 20, 32, 17, 5, 22, 34, 15, 3, 24, 36, 13, 1, -1, 27, 10, 25, 29, 12, 8, 19, 31, 18, 6, 21, 33, 16, 4, 23, 35, 14, 2].map((num, i) => {
                        const angle = (i * 360) / 38;
                        const color = getNumberColor(num);
                        return (
                          <div
                            key={i}
                            className="absolute w-full h-full"
                            style={{
                              transform: `rotate(${angle}deg)`,
                              transformOrigin: 'center'
                            }}
                          >
                            {
                              (() => {
                                const rad = (angle * Math.PI) / 180;
                                const radiusPercent = 42; // distance from center in %
                                const left = 50 + Math.sin(rad) * radiusPercent;
                                const top = 50 - Math.cos(rad) * radiusPercent;
                                return (
                                  <div
                                    style={{ left: `${left}%`, top: `${top}%`, position: 'absolute', transform: 'translate(-50%, -50%)', zIndex: 40 }}
                                    className={`w-6 h-6 rounded-sm flex items-center justify-center text-[9px] font-bold text-white ${
                                      color === 'red' ? 'bg-red-600' : color === 'black' ? 'bg-slate-900 border border-white' : 'bg-green-600'
                                    }`}
                                  >
                                    {num === -1 ? '00' : num}
                                  </div>
                                );
                              })()
                            }
                          </div>
                        );
                      })}
                    </div>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="w-12 h-12 bg-gradient-to-br from-amber-400 to-amber-600 rounded-full shadow-lg"></div>
                    </div>
                  </div>
                  <div
                    ref={overlayBallRef}
                    className="absolute inset-0 pointer-events-none"
                    style={{ transformOrigin: 'center' }}
                  >
                    <div className="absolute top-4 left-1/2 -translate-x-1/2 w-3 h-3 bg-white rounded-full shadow-lg"></div>
                  </div>
                </div>
              </div>

              {/* Optional FancyRouletteWheel: dynamically loaded if present, otherwise render mini static wheel */}
              {FancyWheel ? (
                <div className={`absolute left-1/2 -translate-x-1/2 z-10 pointer-events-none transition-opacity duration-300`} style={{ top: -28, opacity: overlayPhase === 'hidden' ? 1 : 0 }}>
                  <div className="pointer-events-none">
                    <FancyWheel spinning={false} result={null} onSpinComplete={() => {}} size={220} />
                  </div>
                </div>
              ) : (
                <div
                  className={`absolute left-1/2 -translate-x-1/2 z-10 pointer-events-none transition-opacity duration-300`}
                  style={{ top: -28, opacity: overlayPhase === 'hidden' ? 1 : 0, overflow: 'visible' }}
                >
                  <div className="w-56 h-56 relative">
                    <div className="absolute inset-0 bg-gradient-to-br from-amber-900 to-amber-950 rounded-full shadow-2xl flex items-center justify-center">
                      <div className="absolute inset-1 border-2 border-amber-600 rounded-full"></div>
                      <div
                        ref={wheelRef}
                        className="absolute inset-6 bg-slate-900 rounded-full shadow-inner"
                        style={{ transformOrigin: 'center' }}
                      >
                        <div className="absolute inset-0">
                          {[0, 28, 9, 26, 30, 11, 7, 20, 32, 17, 5, 22, 34, 15, 3, 24, 36, 13, 1, -1, 27, 10, 25, 29, 12, 8, 19, 31, 18, 6, 21, 33, 16, 4, 23, 35, 14, 2].map((num, i) => {
                            const angle = (i * 360) / 38;
                            const color = getNumberColor(num);
                            return (
                              <div
                                key={i}
                                className="absolute w-full h-full"
                                style={{
                                  transform: `rotate(${angle}deg)`,
                                  transformOrigin: 'center'
                                }}
                              >
                                {(() => {
                                  const rad = (angle * Math.PI) / 180;
                                  const radiusPercentMini = 52;
                                  const left = 50 + Math.sin(rad) * radiusPercentMini;
                                  const top = 50 - Math.cos(rad) * radiusPercentMini;
                                  return (
                                    <div
                                      style={{ left: `${left}%`, top: `${top}%`, position: 'absolute', transform: 'translate(-50%, -50%)', zIndex: 40 }}
                                      className={`w-5 h-5 rounded-sm flex items-center justify-center text-[9px] font-bold text-white ${
                                        color === 'red' ? 'bg-red-600' : color === 'black' ? 'bg-slate-900 border border-white' : 'bg-green-600'
                                      }`}
                                    >
                                      {num === -1 ? '00' : num}
                                    </div>
                                  );
                                })()}
                              </div>
                            );
                          })}
                        </div>
                        {/* Center hub for mini wheel (behind labels) */}
                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none" style={{ zIndex: 10 }}>
                          <div className="w-12 h-12 bg-gradient-to-br from-amber-400 to-amber-600 rounded-full shadow-lg"></div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Centered chips directly under red/black bets (flush to table) */}
              <div className="absolute left-1/2 -translate-x-1/2 bottom-0 translate-y-3 z-40">
                <div className="transform scale-[0.535] origin-center bg-transparent">
                  <ChipSelector selectedChip={selectedChip} onSelectChip={setSelectedChip} />
                </div>
              </div>

              {/* Compact recent spins badges (top-right of table) */}
              <div id="recent-spins-badges" className="absolute top-4 right-4 z-30 flex flex-wrap gap-1">
                {history.map((h, i) => (
                  <div
                    key={i}
                    className={`w-8 h-8 rounded flex items-center justify-center text-xs font-bold ${
                      h.color === 'red' ? 'bg-red-600/20 text-red-400 border border-red-600' : 
                      h.color === 'black' ? 'bg-slate-900 text-white border border-slate-600' : 
                      'bg-green-600/20 text-green-400 border border-green-600'
                    }`}
                  >
                    {h.display}
                  </div>
                ))}
              </div>

              {/* Right-side compact action group (Rebet, 2x, Undo, Clear) with Spin below */}
              <div className="absolute right-0 top-1/2 transform -translate-y-1/2 z-40 flex flex-col items-center gap-2">
                <div className="flex flex-col gap-2 items-center bg-transparent p-1 rounded">
                  <button
                    onClick={handleRebet}
                    disabled={detailedHistory.length === 0 || isSpinning || balance < lastRebetTotal}
                    className="w-10 h-6 flex items-center justify-center rounded-md bg-slate-700 text-white hover:bg-slate-600 disabled:opacity-40 font-medium text-xs tracking-wider uppercase"
                    title="Rebet last spin"
                  >
                    <RotateCcw size={12} />
                  </button>

                  <button
                    onClick={handleDoubleBet}
                    disabled={bets.length === 0 || isSpinning || balance < totalBet}
                    className="w-12 h-6 flex items-center justify-center rounded-md bg-slate-700 text-white hover:bg-slate-600 disabled:opacity-40 font-medium text-xs tracking-wider"
                    title="Double current bets"
                  >
                    <span className="text-xs font-semibold">2x</span>
                  </button>

                  <button
                    onClick={() => {
                      if (undoStack.length === 0) return;
                      const prevState = undoStack[undoStack.length - 1];
                      setUndoStack(prev => prev.slice(0, -1));
                      setBets(prevState.bets.map(b => ({ ...b })));
                      setBalance(prevState.balance);
                    }}
                    disabled={undoStack.length === 0}
                    className="w-10 h-6 flex items-center justify-center rounded-md bg-slate-700 text-white hover:bg-slate-600 disabled:opacity-40 font-medium text-xs"
                    title="Undo last change"
                  >
                    <Undo2 size={12} />
                  </button>

                  <button
                    onClick={handleClear}
                    disabled={bets.length === 0 || isSpinning}
                    className="w-10 h-6 flex items-center justify-center rounded-md bg-slate-700 text-white hover:bg-slate-600 disabled:opacity-40 font-medium text-xs"
                    title="Clear all bets"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>

                <button
                  onClick={handleSpin}
                  disabled={isSpinning}
                  className="mt-2 w-10 h-10 flex items-center justify-center rounded-md bg-emerald-400 text-white hover:bg-emerald-300 disabled:opacity-40 font-semibold text-sm"
                  title="Spin Practice Wheel"
                >
                  <span className="text-sm font-semibold">Spin</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* right column removed - wheel moved above table */}
      </div>

      {/* Balance Graph and Spin Log */}
      {detailedHistory.length > 0 && (
        <div className="max-w-7xl mx-auto mt-4 grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Balance Graph */}
          <div className="lg:col-span-2 bg-slate-800/50 backdrop-blur border border-slate-700 rounded-lg p-4">
            <h3 className="text-sm font-bold text-slate-300 uppercase tracking-wider mb-3">Balance History</h3>
            <div className="h-64 relative">
              <svg className="w-full h-full" viewBox="0 0 800 250" preserveAspectRatio="none">
                {/* Grid lines */}
                <line x1="0" y1="125" x2="800" y2="125" stroke="#475569" strokeDasharray="5,5" strokeWidth="1" />
                <line x1="0" y1="62.5" x2="800" y2="62.5" stroke="#334155" strokeDasharray="3,3" strokeWidth="0.5" />
                <line x1="0" y1="187.5" x2="800" y2="187.5" stroke="#334155" strokeDasharray="3,3" strokeWidth="0.5" />
                
                {/* Balance line */}
                <polyline
                  points={detailedHistory.slice().reverse().map((entry, i) => {
                    const x = (i / Math.max(1, detailedHistory.length - 1)) * 800;
                    const maxBalance = Math.max(...detailedHistory.map(e => e.balanceAfter), 1000);
                    const minBalance = Math.min(...detailedHistory.map(e => e.balanceAfter), 1000);
                    const range = maxBalance - minBalance || 100;
                    const y = 250 - ((entry.balanceAfter - minBalance) / range) * 200 - 25;
                    return `${x},${y}`;
                  }).join(' ')}
                  fill="none"
                  stroke="#10b981"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                
                {/* Starting balance reference line */}
                <line x1="0" y1="125" x2="800" y2="125" stroke="#64748b" strokeDasharray="5,5" strokeWidth="1.5" />
                <text x="10" y="120" fill="#94a3b8" fontSize="12">$1000</text>
              </svg>
              
              {/* Current balance indicator */}
              <div className="absolute top-2 right-2 bg-slate-900/90 px-3 py-1 rounded border border-slate-700">
                <div className="text-xs text-slate-400">Current</div>
                <div className={`text-lg font-bold text-emerald-400`}>
                  ${balance.toFixed(2)}
                </div>
                <div className="text-xs text-slate-400">
                  {balance >= 1000 ? '+' : ''}{(balance - 1000).toFixed(2)}
                </div>
              </div>
            </div>
          </div>

          {/* Spin Log */}
          <div className="lg:col-span-1 bg-slate-800/50 backdrop-blur border border-slate-700 rounded-lg p-4">
            <h3 className="text-sm font-bold text-slate-300 uppercase tracking-wider mb-3">Recent Spins</h3>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {detailedHistory.map((entry, idx) => (
                <div key={idx} className={`p-2 rounded border ${
                  entry.netProfit > 0 ? 'bg-emerald-900/20 border-emerald-700/30' : 
                  entry.netProfit < 0 ? 'bg-red-900/20 border-red-700/30' : 
                  'bg-slate-900/20 border-slate-700/30'
                }`}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs text-slate-500">#{entry.spinNumber}</span>
                    <div className={`px-2 py-0.5 rounded text-xs font-bold ${
                      entry.result.color === 'red' ? 'bg-red-600 text-white' : 
                      entry.result.color === 'black' ? 'bg-slate-900 text-white border border-white' : 
                      'bg-green-600 text-white'
                    }`}>
                      {entry.result.display}
                    </div>
                  </div>
                  <div className="text-xs text-slate-400 mb-1">
                    Bet: ${entry.totalWager} | Win: ${entry.totalPayout}
                  </div>
                  <div className={`text-sm font-bold ${
                    entry.netProfit > 0 ? 'text-emerald-400' : 
                    entry.netProfit < 0 ? 'text-red-400' : 
                    'text-slate-400'
                  }`}>
                    {entry.netProfit > 0 ? '+' : ''}{entry.netProfit.toFixed(2)}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">
                    Balance: ${entry.balanceBefore.toFixed(0)} → ${entry.balanceAfter.toFixed(0)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Simplified Roulette Table Visual Component
const RouletteTableVisual: React.FC<{
  onBetClick: (placement: any, position: { x: number; y: number }) => void;
  chipStacks: ChipStack[];
  disabled: boolean;
}> = ({ onBetClick, chipStacks, disabled }) => {
  const tableRef = useRef<HTMLDivElement>(null);
  
  const RED_NUMBERS = [1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36];
  
  const createPlacement = (type: BetType, numbers: number[], displayName: string) => ({
    type,
    numbers,
    displayName
  });
  
  const handleNumberClick = (num: number, e: React.MouseEvent) => {
    if (disabled) return;
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    onBetClick(
      createPlacement(BetType.STRAIGHT_UP, [num], num.toString()),
      { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
    );
  };
  
  const handleOutsideBet = (type: BetType, numbers: number[], displayName: string, e: React.MouseEvent) => {
    if (disabled) return;
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    onBetClick(
      createPlacement(type, numbers, displayName),
      { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
    );
  };

  const getChipColor = (value: number) => {
    const colors: Record<number, string> = {
      1: 'bg-gray-200 text-gray-900',
      5: 'bg-red-600 text-white',
      25: 'bg-green-600 text-white',
      100: 'bg-slate-900 text-white border-2 border-white',
      500: 'bg-purple-600 text-white',
      1000: 'bg-yellow-400 text-black'
    };
    return colors[value] || 'bg-gray-400 text-white';
  };

  return (
    <div ref={tableRef} className="bg-gradient-to-br from-green-800 to-green-900 border-8 border-amber-700 rounded-xl p-6 shadow-2xl relative">
      {/* Main Number Grid */}
      <div className="grid grid-cols-13 gap-1 mb-2">
        {/* 0 */}
        <button
          onClick={(e) => handleNumberClick(0, e)}
          disabled={disabled}
          className="col-span-1 row-span-3 bg-green-600 hover:bg-green-500 text-white font-bold text-2xl rounded border-2 border-amber-600 transition-colors disabled:opacity-50 relative"
        >
          0
        </button>
        
        {/* Numbers 1-36 */}
        {Array.from({ length: 36 }, (_, i) => i + 1).map((num) => {
          const row = Math.floor((num - 1) / 3);
          const col = (num - 1) % 3;
          const isRed = RED_NUMBERS.includes(num);
          
          return (
            <button
              key={num}
              onClick={(e) => handleNumberClick(num, e)}
              disabled={disabled}
              className={`col-start-${2 + row} row-start-${col + 1} aspect-square ${
                isRed ? 'bg-red-600 hover:bg-red-500' : 'bg-slate-900 hover:bg-slate-800'
              } text-white font-bold text-lg rounded border-2 border-amber-600 transition-colors disabled:opacity-50 relative`}
              style={{
                gridColumnStart: 2 + row,
                gridRowStart: col + 1
              }}
            >
              {num}
            </button>
          );
        })}
        
        {/* Column Bets */}
        <button
          onClick={(e) => handleOutsideBet(BetType.COLUMN_3RD, [3, 6, 9, 12, 15, 18, 21, 24, 27, 30, 33, 36], '3rd Column', e)}
          disabled={disabled}
          className="col-start-14 row-start-1 bg-amber-700 hover:bg-amber-600 text-white font-bold text-xs rounded border-2 border-amber-600 transition-colors disabled:opacity-50"
        >
          2:1
        </button>
        <button
          onClick={(e) => handleOutsideBet(BetType.COLUMN_2ND, [2, 5, 8, 11, 14, 17, 20, 23, 26, 29, 32, 35], '2nd Column', e)}
          disabled={disabled}
          className="col-start-14 row-start-2 bg-amber-700 hover:bg-amber-600 text-white font-bold text-xs rounded border-2 border-amber-600 transition-colors disabled:opacity-50"
        >
          2:1
        </button>
        <button
          onClick={(e) => handleOutsideBet(BetType.COLUMN_1ST, [1, 4, 7, 10, 13, 16, 19, 22, 25, 28, 31, 34], '1st Column', e)}
          disabled={disabled}
          className="col-start-14 row-start-3 bg-amber-700 hover:bg-amber-600 text-white font-bold text-xs rounded border-2 border-amber-600 transition-colors disabled:opacity-50"
        >
          2:1
        </button>
      </div>
      
      {/* Outside Bets */}
      <div className="grid grid-cols-6 gap-1 mt-4">
        <button
          onClick={(e) => handleOutsideBet(BetType.LOW_1_18, Array.from({length: 18}, (_, i) => i + 1), '1-18', e)}
          disabled={disabled}
          className="bg-amber-700 hover:bg-amber-600 text-white font-bold py-4 rounded border-2 border-amber-600 transition-colors disabled:opacity-50"
        >
          1-18
        </button>
        <button
          onClick={(e) => handleOutsideBet(BetType.EVEN, Array.from({length: 36}, (_, i) => i + 1).filter(n => n % 2 === 0), 'EVEN', e)}
          disabled={disabled}
          className="bg-amber-700 hover:bg-amber-600 text-white font-bold py-4 rounded border-2 border-amber-600 transition-colors disabled:opacity-50"
        >
          EVEN
        </button>
        <button
          onClick={(e) => handleOutsideBet(BetType.RED, RED_NUMBERS, 'RED', e)}
          disabled={disabled}
          className="bg-red-600 hover:bg-red-500 text-white font-bold py-4 rounded border-2 border-amber-600 transition-colors disabled:opacity-50"
        >
          RED
        </button>
        <button
          onClick={(e) => handleOutsideBet(BetType.BLACK, [2, 4, 6, 8, 10, 11, 13, 15, 17, 20, 22, 24, 26, 28, 29, 31, 33, 35], 'BLACK', e)}
          disabled={disabled}
          className="bg-slate-900 hover:bg-slate-800 text-white font-bold py-4 rounded border-2 border-amber-600 transition-colors disabled:opacity-50"
        >
          BLACK
        </button>
        <button
          onClick={(e) => handleOutsideBet(BetType.ODD, Array.from({length: 36}, (_, i) => i + 1).filter(n => n % 2 !== 0), 'ODD', e)}
          disabled={disabled}
          className="bg-amber-700 hover:bg-amber-600 text-white font-bold py-4 rounded border-2 border-amber-600 transition-colors disabled:opacity-50"
        >
          ODD
        </button>
        <button
          onClick={(e) => handleOutsideBet(BetType.HIGH_19_36, Array.from({length: 18}, (_, i) => i + 19), '19-36', e)}
          disabled={disabled}
          className="bg-amber-700 hover:bg-amber-600 text-white font-bold py-4 rounded border-2 border-amber-600 transition-colors disabled:opacity-50"
        >
          19-36
        </button>
      </div>
      
      {/* Dozen Bets */}
      <div className="grid grid-cols-3 gap-1 mt-2">
        <button
          onClick={(e) => handleOutsideBet(BetType.DOZEN_1ST, Array.from({length: 12}, (_, i) => i + 1), '1st 12', e)}
          disabled={disabled}
          className="bg-amber-700 hover:bg-amber-600 text-white font-bold py-3 rounded border-2 border-amber-600 transition-colors disabled:opacity-50"
        >
          1st 12
        </button>
        <button
          onClick={(e) => handleOutsideBet(BetType.DOZEN_2ND, Array.from({length: 12}, (_, i) => i + 13), '2nd 12', e)}
          disabled={disabled}
          className="bg-amber-700 hover:bg-amber-600 text-white font-bold py-3 rounded border-2 border-amber-600 transition-colors disabled:opacity-50"
        >
          2nd 12
        </button>
        <button
          onClick={(e) => handleOutsideBet(BetType.DOZEN_3RD, Array.from({length: 12}, (_, i) => i + 25), '3rd 12', e)}
          disabled={disabled}
          className="bg-amber-700 hover:bg-amber-600 text-white font-bold py-3 rounded border-2 border-amber-600 transition-colors disabled:opacity-50"
        >
          3rd 12
        </button>
      </div>
      
      {/* Chip Stacks Overlay */}
      {chipStacks.map((stack, i) => (
        <div
          key={i}
          className="absolute pointer-events-none"
          style={{
            left: `${stack.x}px`,
            top: `${stack.y}px`,
            transform: 'translate(-50%, -50%)'
          }}
        >
          <div className="relative">
            {stack.chips.map((chipValue, j) => (
              <div
                key={j}
                className={`absolute w-8 h-8 rounded-full border-2 border-white shadow-lg flex items-center justify-center text-xs font-bold ${getChipColor(chipValue)}`}
                style={{
                  bottom: `${j * 4}px`,
                  left: '50%',
                  transform: 'translateX(-50%)'
                }}
              >
                ${chipValue}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
};

export default PracticeMode;
