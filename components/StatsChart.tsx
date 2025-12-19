
import React, { useState, useMemo, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine, ReferenceDot, Label } from 'recharts';
import { SimulationStep, SimulationStatus, SimulationSpeed, SimulationSettings, ProgressionConfig, Lane } from '../core/types';
import { PlayCircle, Maximize2, Minimize2, Pause, Play, Square, Zap, Clock, MousePointerClick, Settings, Target, ShieldAlert, RotateCcw, Layers, X, ChevronDown, ArrowUp, ArrowDown, Minus, Download, ArrowLeft } from 'lucide-react';
import { getNumberColor } from '../core/constants';

interface StatsChartProps {
  data: SimulationStep[];
  initialBalance: number;
  lanes?: Lane[]; 
  className?: string;
  
  // Simulation Controls
  onRunSimulation?: () => void;
  simStatus?: SimulationStatus;
  onPause?: () => void;
  onResume?: () => void;
  onStop?: () => void;
  
  speed?: SimulationSpeed;
  onSpeedChange?: (speed: SimulationSpeed) => void;

  // View Controls
  isFullScreen?: boolean;
  onToggleFullScreen?: () => void;

  // Config Inputs for Full Screen
  settings?: SimulationSettings;
  onUpdateSettings?: (settings: SimulationSettings) => void;
  strategyConfig?: ProgressionConfig;
}

const StatsChart: React.FC<StatsChartProps> = ({ 
  data, 
  initialBalance,
  lanes = [], 
  className, 
  onRunSimulation,
  simStatus = 'IDLE',
  onPause,
  onResume,
  onStop,
  speed = 'FAST',
  onSpeedChange,
  isFullScreen: propIsFullScreen, 
  onToggleFullScreen,
  settings,
  onUpdateSettings,
  strategyConfig
}) => {
  const [localIsFullScreen, setLocalIsFullScreen] = useState(false);
  const isFullScreen = propIsFullScreen !== undefined ? propIsFullScreen : localIsFullScreen;
  const toggleFullScreen = onToggleFullScreen || (() => setLocalIsFullScreen(prev => !prev));
  
  // Debug
  useEffect(() => {
    console.log('[StatsChart] isFullScreen:', isFullScreen, 'data.length:', data.length, 'chartData.length:', chartData?.length);
    if (data.length > 0) {
      console.log('[StatsChart] First data point:', data[0]);
      console.log('[StatsChart] Last data point:', data[data.length - 1]);
    }
  }, [isFullScreen, data.length]);
  
  const scrollRef = useRef<HTMLDivElement>(null);

  // Auto-scroll spin log in fullscreen
  useEffect(() => {
    if (isFullScreen && scrollRef.current) {
        scrollRef.current.scrollTop = 0; // Keep top (newest) visible
    }
  }, [data.length, isFullScreen]);

  const activeLanes = lanes.filter(l => l.enabled);

  // --- STATS CALCULATION ---
  const { chartData, minVal, maxVal, minStep, maxStep, stats } = useMemo(() => {
    const initialLaneBankrolls: Record<string, number> = {};
    // Start all lanes at the full initial balance for direct comparison
    const startPerLane = initialBalance; 
    activeLanes.forEach(l => { initialLaneBankrolls[l.id] = startPerLane; });

    const cData = [
      { spinIndex: 0, bankroll: initialBalance, outcome: 0, laneBankrolls: initialLaneBankrolls },
      ...data
    ];

    let min = initialBalance;
    let max = initialBalance;
    let minS = cData[0];
    let maxS = cData[0];

    let wins = 0;
    let losses = 0;
    let currentWinStreak = 0;
    let maxWinStreak = 0;
    let currentLossStreak = 0;
    let maxLossStreak = 0;
    let peak = initialBalance;
    let maxDrawdown = 0;
    let maxUpside = 0;

    for (let i = 0; i < cData.length; i++) {
        const step = cData[i];
        
        // Min/Max for Graph - Include individual lanes to ensure they fit in view
        if (step.bankroll < min) { min = step.bankroll; minS = step; }
        if (step.bankroll > max) { max = step.bankroll; maxS = step; }

        if (step.laneBankrolls) {
            Object.values(step.laneBankrolls).forEach(val => {
                if (val < min) min = val;
                if (val > max) max = val;
            });
        }

        // Stats Logic (Skip index 0 which is seed)
        if (i > 0) {
            if (step.outcome > 0) {
                wins++;
                currentWinStreak++;
                currentLossStreak = 0;
                maxWinStreak = Math.max(maxWinStreak, currentWinStreak);
            } else if (step.outcome < 0) {
                losses++;
                currentLossStreak++;
                currentWinStreak = 0;
                maxLossStreak = Math.max(maxLossStreak, currentLossStreak);
            } else {
                // Push/Zero
                currentWinStreak = 0;
                currentLossStreak = 0;
            }

            if (step.bankroll > peak) peak = step.bankroll;
            const dd = peak - step.bankroll;
            if (dd > maxDrawdown) maxDrawdown = dd;

            const up = step.bankroll - initialBalance;
            if (up > maxUpside) maxUpside = up;
        }
    }

    return { 
        chartData: cData, 
        minVal: min, 
        maxVal: max, 
        minStep: minS, 
        maxStep: maxS,
        stats: { wins, losses, maxWinStreak, maxLossStreak, maxDrawdown, maxUpside }
    };
  }, [data, initialBalance, activeLanes]);

  const range = maxVal - minVal;
  // Use very tight padding (1% or 2%) to maximize dynamics - ensures graph zooms in on small ranges
  const padding = range === 0 ? (initialBalance || 100) * 0.05 : range * 0.02;
  
  // Disable animation during active simulation for instant updates
  const isAnimating = simStatus === 'RUNNING' || data.length > 100;

  // --- CUSTOM AXIS TICKS ---
  const renderCustomYTick = (props: any) => {
      const { x, y, payload } = props;
      const val = payload.value;
      const color = val >= initialBalance ? '#4ade80' : '#f87171'; // green-400 : red-400
      return (
          <text x={x} y={y} dy={4} textAnchor="end" fill={color} fontSize={10} fontWeight="bold">
              ${Math.round(val)}
          </text>
      );
  };
  
  const renderCustomXTick = (props: any) => {
      const { x, y, payload } = props;
      return (
          <text x={x} y={y} dy={12} textAnchor="middle" fill="#facc15" fontSize={10} fontWeight="bold">
              {payload.value}
          </text>
      );
  };
  
  const renderResetDot = (props: any) => {
      const { cx, cy, payload } = props;
      const step = payload as SimulationStep;
      // Detect a progression reset (legacy flag `wasReset` on laneDetails)
      const isReset = !!step.laneDetails?.some((d: any) => d.wasReset);
      if (isReset) {
          const isAbove = (step.bankroll ?? 0) >= initialBalance;
          const innerColor = isAbove ? '#10b981' : '#ef4444';
          return (
              <g>
                  {/* Outer purple ring indicating a progression reset */}
                  <circle cx={cx} cy={cy} r={6} fill="#a855f7" opacity={0.9} />
                  {/* Inner colored dot: green if above starting bankroll, red if below */}
                  <circle cx={cx} cy={cy} r={3.2} fill={innerColor} stroke="#111827" strokeWidth={0.8} />
              </g>
          );
      }
      return null;
  };

  // Custom tooltip that outlines green/red depending on bankroll vs initialBalance
  const CustomTooltip = ({ active, payload, label }: any) => {
      if (!active || !payload || payload.length === 0) return null;
      // payload may contain multiple series; prefer the payload entry that has bankroll
      const entry = payload.find((p: any) => p && p.payload && typeof p.payload.bankroll !== 'undefined') || payload[0];
      const point = entry.payload || entry;
      const bank = typeof point.bankroll === 'number' ? point.bankroll : undefined;
      const isAbove = (bank ?? initialBalance) >= initialBalance;
      const border = isAbove ? '#10b981' : '#ef4444';

      return (
          <div style={{ backgroundColor: '#0f172a', color: '#f8fafc', padding: 8, borderRadius: 8, border: `2px solid ${border}`, minWidth: 140 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#f1f5f9' }}>{`Spin ${label}`}</div>
              {typeof bank === 'number' && (
                  <div style={{ marginTop: 6, fontFamily: 'monospace', fontSize: 13 }}>${bank}</div>
              )}
              {point.outcome !== undefined && (
                  <div style={{ marginTop: 4, color: point.outcome >= 0 ? '#34d399' : '#f97316', fontSize: 12 }}>
                      {point.outcome >= 0 ? `Win +$${point.outcome}` : `Loss $${Math.abs(point.outcome)}`}
                  </div>
              )}
          </div>
      );
  };
  
  // --- MINI VIEW (DEFAULT) ---
  if (!isFullScreen) {
      if (data.length === 0) return (
        <div className={`flex flex-col items-center justify-center gap-3 text-slate-500 border border-dashed border-slate-700 rounded-xl bg-slate-800/50 ${className || 'h-72'}`}>
          <span className="italic">No simulation data available.</span>
          <div className="flex gap-4 items-center mt-2">
            {onSpeedChange && (
                <div className="flex items-center bg-slate-800 rounded border border-slate-700 shadow-sm">
                    <button onClick={(e) => { e.stopPropagation(); onSpeedChange('SLOW'); }} className={`p-1.5 rounded-l transition-colors ${speed === 'SLOW' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}><MousePointerClick size={14} /></button>
                    <button onClick={(e) => { e.stopPropagation(); onSpeedChange('MEDIUM'); }} className={`p-1.5 border-l border-r border-slate-700 transition-colors ${speed === 'MEDIUM' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}><Clock size={14} /></button>
                    <button onClick={(e) => { e.stopPropagation(); onSpeedChange('FAST'); }} className={`p-1.5 rounded-r transition-colors ${speed === 'FAST' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}><Zap size={14} /></button>
                </div>
            )}
            {/* Run Simulation control intentionally removed to avoid duplicate controls */}
          </div>
        </div>
      );

      return (
        <div className={`w-full bg-slate-800 rounded-xl border border-slate-700 flex flex-col ${className || 'h-72'} transition-all duration-300 relative overflow-hidden group`}>
          
          {/* Header Overlays */}
          <div className="absolute top-0 left-0 right-0 p-3 flex items-start justify-between z-20 pointer-events-none">
             
             {/* Title with backdrop */}
             <div className="bg-slate-900/40 backdrop-blur-sm px-2 py-1 rounded border border-slate-700/50 pointer-events-auto">
                 <h3 className="font-semibold text-slate-300 text-xs uppercase tracking-wider">Progression Lines</h3>
             </div>
             
             {/* Controls Group - Always Visible in Top Right */}
             <div className="flex items-center gap-2 pointer-events-auto">
                 {/* Run/Stop control removed to avoid duplicate simulation controls on top of the table */}
                 
                 {/* Pause/Resume */}
                 {simStatus === 'RUNNING' && onPause && (
                     <button onClick={onPause} className="p-1.5 bg-slate-800/80 hover:bg-slate-700 text-amber-400 border border-slate-600 rounded backdrop-blur transition-colors"><Pause size={14}/></button>
                 )}
                 {simStatus === 'PAUSED' && onResume && (
                     <button onClick={onResume} className="p-1.5 bg-slate-800/80 hover:bg-slate-700 text-green-400 border border-slate-600 rounded backdrop-blur transition-colors"><Play size={14}/></button>
                 )}
                 
                 {/* Fullscreen */}
                 <button onClick={toggleFullScreen} className="p-1.5 bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-600 rounded backdrop-blur transition-colors">
                    <Maximize2 size={14} />
                 </button>
             </div>
          </div>
          
          <div className="flex-1 w-full h-full flex flex-col" style={{ minHeight: '200px', minWidth: '200px' }}>
            <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }} baseValue="dataMin">
                    <defs>
                        {activeLanes.map(lane => (
                            <linearGradient key={lane.id} id={`color-${lane.id}`} x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor={lane.color} stopOpacity={0.15}/>
                                <stop offset="95%" stopColor={lane.color} stopOpacity={0.05}/>
                            </linearGradient>
                        ))}
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                    <YAxis domain={[minVal - padding, maxVal + padding]} hide />
                    <Tooltip content={<CustomTooltip />} />
                    <ReferenceLine y={initialBalance} stroke="#64748b" strokeDasharray="3 3" />
                    {/* Independent Lanes - No StackId */}
                    {activeLanes.map(lane => (
                        <Area 
                            key={lane.id} 
                            type="monotone" 
                            dataKey={`laneBankrolls.${lane.id}`} 
                            stroke={lane.color} 
                            fill={`url(#color-${lane.id})`} 
                            fillOpacity={1} 
                            strokeWidth={2} 
                            isAnimationActive={!isAnimating} 
                            animationDuration={0}
                        />
                    ))}
                    <Area 
                        type="monotone" 
                        dataKey="bankroll" 
                        stroke="#e2e8f0" 
                        fill="none" 
                        strokeWidth={2} 
                        strokeDasharray="5 5" 
                        isAnimationActive={!isAnimating}
                        animationDuration={0}
                        dot={renderResetDot}
                    />
                </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      );
  }

  // --- FULLSCREEN DASHBOARD VIEW ---
  const fullscreenContent = (
    <div className="fixed inset-0 z-[99999] bg-slate-950 flex flex-col text-slate-200 font-sans animate-in fade-in duration-300" style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0 }}>
      
      {/* 1. DASHBOARD HEADER */}
    <div className="h-3 shrink-0 bg-slate-900 border-b border-slate-800 flex items-center justify-between px-2 relative z-50 overflow-visible">
         
         <div className="flex items-center gap-4">
             {/* LEFT EXIT BUTTON */}
             <button 
                onClick={toggleFullScreen}
                className="flex items-center gap-2 px-3 py-1.5 bg-slate-800 hover:bg-red-900/40 text-slate-300 hover:text-red-100 border border-slate-700 hover:border-red-500 rounded-lg transition-all text-xs font-bold group"
                title="Back to Dashboard"
             >
                 <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform" />
                 BACK
             </button>

             <div className="h-6 w-px bg-slate-800 mx-2 hidden sm:block"></div>

             <div className="flex items-center gap-2 relative" style={{ transform: 'translateY(6px)' }}>
                 {/* Shimmering Title - slightly overlaps the chart area */}
                 <div style={{ position: 'absolute', left: '72px', top: '100%', transform: 'translateY(-26%)', zIndex: 60, pointerEvents: 'none' }}>
                     <style>{`
                         @keyframes shimmerMove { 0% { background-position: -200% 0 } 100% { background-position: 200% 0 } }
                         @keyframes shimmerColor { 0% { fill: #bfdbfe } 50% { fill: #60a5fa } 100% { fill: #bfdbfe } }
                         .soulmans-title { background: linear-gradient(90deg, #dbeafe 10%, #8b5cf6 45%, #dbeafe 80%); background-size: 200% 100%; -webkit-background-clip: text; background-clip: text; color: transparent; animation: shimmerMove 2.8s linear infinite; text-shadow: 0 1px 0 rgba(0,0,0,0.35); }
                         .soulmans-title svg path { animation: shimmerColor 2.8s linear infinite; }
                     `}</style>
                     <div className="soulmans-title font-semibold whitespace-nowrap" style={{ fontSize: 14, lineHeight: 1, transform: 'translateY(-45%)' }}>
                        <span className="text-[14px]">SoulmanStrategyBuilder</span>
                     </div>
                 </div>
             </div>

             {/* Batch Tabs (Visual Only) */}
             <div className="hidden lg:flex items-center gap-1 bg-slate-800 p-1 rounded-lg ml-4">
                 <button className="px-3 py-1 bg-slate-700 text-white text-xs font-bold rounded shadow-sm border border-slate-600">Current Run</button>
                 <button className="px-3 py-1 text-slate-500 text-xs font-bold hover:text-slate-300 transition-colors">History</button>
             </div>
         </div>

         {/* Center Inputs - compact toolbar visible in fullscreen (always) */}
         {settings && onUpdateSettings && (
             <div className="flex items-center gap-2 text-[9px] text-slate-300" style={{height: '100%'}}>
                 {/* Sim Speed (compact) */}
                 <div className="flex items-center gap-2">
                     <span className="text-[9px] uppercase font-bold text-slate-400">Speed</span>
                            <div className="flex items-center gap-1 text-[9px]" style={{lineHeight: '1'}}>
                                <button onClick={() => onSpeedChange?.('SLOW')} style={{padding: '2px 4px', fontSize: 11}} className={`${speed === 'SLOW' ? 'text-indigo-400' : 'text-slate-400 hover:text-slate-200'}`} aria-label="Slow">S</button>
                                <button onClick={() => onSpeedChange?.('MEDIUM')} style={{padding: '2px 4px', fontSize: 11}} className={`${speed === 'MEDIUM' ? 'text-indigo-400' : 'text-slate-400 hover:text-slate-200'}`} aria-label="Medium">M</button>
                                <button onClick={() => onSpeedChange?.('FAST')} style={{padding: '2px 4px', fontSize: 11}} className={`${speed === 'FAST' ? 'text-indigo-400' : 'text-slate-400 hover:text-slate-200'}`} aria-label="Fast">F</button>
                            </div>
                 </div>

                 {/* Bankroll (compact editable) */}
                 <div className="flex items-center gap-2">
                    <span className="text-[9px] uppercase font-bold text-emerald-400">Bankroll</span>
                    <div className="relative">
                        <span className="absolute left-1 top-1/2 -translate-y-1/2 text-slate-500 text-[10px]">$</span>
                        <input type="number" style={{width: 80}} className="bg-transparent border-b border-slate-700 px-1 py-0.5 pl-5 text-white font-mono text-xs focus:border-indigo-500 outline-none" 
                            value={settings.startingBankroll} onChange={e => onUpdateSettings({...settings, startingBankroll: +e.target.value})} disabled={simStatus !== 'IDLE'} />
                    </div>
                 </div>

                 {/* Table Min/Max */}
                 <div className="flex items-center gap-2">
                    <span className="text-[9px] uppercase font-bold text-slate-500">Min</span>
                    <input type="number" style={{width:56}} className="bg-transparent border-b border-slate-700 px-1 py-0.5 text-white font-mono text-xs focus:border-indigo-500 outline-none" 
                        value={settings.tableMin} onChange={e => onUpdateSettings({...settings, tableMin: +e.target.value})} disabled={simStatus !== 'IDLE'} />
                 </div>
                 <div className="flex items-center gap-2">
                    <span className="text-[9px] uppercase font-bold text-slate-500">Max</span>
                    <input type="number" style={{width:56}} className="bg-transparent border-b border-slate-700 px-1 py-0.5 text-white font-mono text-xs focus:border-indigo-500 outline-none" 
                        value={settings.tableMax} onChange={e => onUpdateSettings({...settings, tableMax: +e.target.value})} disabled={simStatus !== 'IDLE'} />
                 </div>

                 {/* # Sims / Spins compact */}
                 <div className="flex items-center gap-2">
                    <span className="text-[9px] uppercase font-bold text-orange-400">#</span>
                    <input type="number" style={{width:46}} className="bg-transparent border-b border-slate-700 px-1 py-0.5 text-white font-mono text-xs focus:border-indigo-500 outline-none" 
                         value={settings.numberOfSimulations} onChange={e => onUpdateSettings({...settings, numberOfSimulations: +e.target.value})} disabled={simStatus !== 'IDLE'} />
                 </div>
                 <div className="flex items-center gap-2">
                    <span className="text-[9px] uppercase font-bold text-slate-500">Spins</span>
                    <input type="number" style={{width:56}} className="bg-transparent border-b border-slate-700 px-1 py-0.5 text-white font-mono text-xs focus:border-indigo-500 outline-none" 
                         value={settings.spinsPerSimulation} onChange={e => onUpdateSettings({...settings, spinsPerSimulation: +e.target.value})} disabled={simStatus !== 'IDLE'} />
                 </div>
             </div>
         )}

         {/* Right Actions: (removed large exit button; close X moved to chart area) */}
         <div className="flex items-center gap-2 ml-auto flex-shrink-0" />
      </div>

      {/* 2. MAIN CONTENT GRID */}
      <div className="flex-1 overflow-hidden flex relative" style={{ minHeight: 0 }}>
          
          {/* close button moved into stats panel (renders there) */}

          {/* LEFT: CHART AREA */}
          <div className="flex-1 relative bg-slate-950 p-4 flex flex-col" style={{ minHeight: 0 }}>
              {/* Chart Legend / Info Overlay could go here */}
              <div className="absolute top-6 left-6 z-10 text-xs font-mono text-slate-500">
                   <div className="flex items-center gap-2 mb-1">
                       <div className="w-3 h-3 bg-emerald-500/20 border border-emerald-500 rounded-sm"></div>
                       <span>Bankroll Performance</span>
                   </div>
                   <div className="flex items-center gap-2">
                       <div className="w-3 h-0 border-t border-dashed border-slate-500"></div>
                       <span>Breakeven (${initialBalance})</span>
                   </div>
              </div>

              <div className="flex-1 w-full flex flex-col" style={{ minHeight: '300px', minWidth: '300px', height: '100%' }}>
                <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData} margin={{ top: 20, right: 30, left: 10, bottom: 0 }} baseValue="dataMin">
                        <defs>
                            {/* Lane Gradients */}
                            {activeLanes.map(lane => (
                                <linearGradient key={lane.id} id={`fs-gradient-${lane.id}`} x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor={lane.color} stopOpacity={0.3}/>
                                    <stop offset="95%" stopColor={lane.color} stopOpacity={0.05}/>
                                </linearGradient>
                            ))}
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={true} horizontal={true} />
                        <XAxis 
                            dataKey="spinIndex" 
                            type="number" 
                            domain={['dataMin', 'dataMax']} 
                            stroke="#475569" 
                            fontSize={10}
                            tickCount={20}
                            tick={renderCustomXTick}
                        />
                        <YAxis 
                            domain={[minVal - padding, maxVal + padding]} 
                            stroke="#475569" 
                            fontSize={10}
                            width={40}
                            tick={renderCustomYTick}
                        />
                        <Tooltip content={<CustomTooltip />} />
                        <ReferenceLine y={initialBalance} stroke="#64748b" strokeDasharray="3 3" />
                        
                        {/* Stacked Lanes - No StackId */}
                        {activeLanes.map(lane => (
                            <Area 
                                key={lane.id}
                                name={lane.name}
                                type="monotone" 
                                dataKey={`laneBankrolls.${lane.id}`} 
                                stroke={lane.color} 
                                fill={`url(#fs-gradient-${lane.id})`}
                                strokeWidth={2}
                                fillOpacity={1}
                                isAnimationActive={!isAnimating}
                                animationDuration={0}
                            />
                        ))}

                        {/* Total Bankroll Line Overlay */}
                        <Area 
                            name="Total Bankroll"
                            type="monotone" 
                            dataKey="bankroll" 
                            stroke="#10b981" 
                            strokeWidth={3}
                            fill="none" 
                            isAnimationActive={!isAnimating}
                            animationDuration={0}
                            dot={renderResetDot}
                        />
                        
                        {/* High/Low Markers */}
                        <ReferenceDot x={maxStep.spinIndex} y={maxStep.bankroll} r={4} fill="#10b981" stroke="#064e3b" strokeWidth={2}>
                           <Label value={`$${maxStep.bankroll}`} position="top" fill="#10b981" fontSize={12} fontWeight="bold" dy={-10} />
                        </ReferenceDot>
                        <ReferenceDot x={minStep.spinIndex} y={minStep.bankroll} r={4} fill="#ef4444" stroke="#450a0a" strokeWidth={2}>
                           <Label value={`$${minStep.bankroll}`} position="bottom" fill="#ef4444" fontSize={12} fontWeight="bold" dy={10} />
                        </ReferenceDot>

                    </AreaChart>
                </ResponsiveContainer>
              </div>
              
              {/* Bottom Info Bar for Chart */}
              <div className="h-8 mt-2 border-t border-slate-800 flex items-center justify-between text-xs text-slate-500 font-mono px-2">
                  <div className="flex items-center gap-4">
                      <button className="flex items-center gap-1 hover:text-white"><ChevronDown size={14} /> PREV</button>
                  </div>
                  <div className="flex items-center gap-2 bg-slate-900 px-3 py-1 rounded-full border border-slate-800">
                      <span>BATCH 1 - RUN 1</span>
                      <X size={12} className="cursor-pointer hover:text-white" />
                  </div>
                  <div className="flex items-center gap-4">
                      {data.length > 0 && <span className="text-emerald-400 font-bold">${data[data.length-1].bankroll} ({( (data[data.length-1].bankroll - initialBalance)/initialBalance * 100 ).toFixed(1)}% ROI)</span>}
                      <button className="flex items-center gap-1 hover:text-white">NEXT <ChevronDown size={14} className="-rotate-90" /></button>
                  </div>
              </div>
          </div>

          {/* RIGHT: STATS & LOG SIDEBAR (narrowed for fullscreen) */}
          <div className="w-32 bg-transparent border-l border-slate-800 flex flex-col relative z-40 text-[12px]">
              {/* Rounded-square close button placed to the left of the stats list */}
              <button onClick={toggleFullScreen} aria-label="Close fullscreen" title="Close fullscreen"
                  className="absolute -left-8 top-3 w-8 h-8 bg-slate-800/70 hover:bg-slate-800 text-slate-200 hover:text-white rounded-md border border-slate-700 flex items-center justify-center z-50">
                  <X size={12} />
              </button>

              {/* 1. Stats Grid (compact) */}
              <div className="p-1 border-b border-slate-800">
                  <ul className="space-y-1 text-[11px] text-slate-300">
                      <li className="flex justify-between"><span className="text-slate-400 text-[10px]">Spins</span><span className="font-mono">{data.length}</span></li>
                      <li className="flex justify-between"><span className="text-slate-400 text-[10px]">W / L</span><span className="font-mono"><span className="text-emerald-400">{stats.wins}</span>/<span className="text-red-400">{stats.losses}</span></span></li>
                      <li className="flex justify-between"><span className="text-slate-400 text-[10px]">Drawdown</span><span className="font-mono text-red-400">-${stats.maxDrawdown}</span></li>
                      <li className="flex justify-between"><span className="text-slate-400 text-[10px]">Upside</span><span className="font-mono text-emerald-400">${stats.maxUpside}</span></li>
                      <li className="flex justify-between"><span className="text-slate-400 text-[10px]">W Stk</span><span className="font-mono">{stats.maxWinStreak}</span></li>
                      <li className="flex justify-between"><span className="text-slate-400 text-[10px]">L Stk</span><span className="font-mono">{stats.maxLossStreak}</span></li>
                  </ul>
              </div>

              {/* 2. Compact Spin Log */}
              <div className="flex items-center justify-between px-3 py-2 bg-slate-800 border-b border-slate-700">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Spin Log</span>
                  <span className="text-[10px] bg-slate-900 px-2 py-0.5 rounded text-slate-500">FULL SCREEN</span>
              </div>
              <div className="flex-1 overflow-auto custom-scrollbar bg-slate-950 relative text-sm" ref={scrollRef}>
                 <table className="w-full text-left border-collapse">
                     <thead className="sticky top-0 bg-slate-900 text-[10px] uppercase text-slate-500 font-bold shadow-sm z-10">
                         <tr>
                             <th className="px-3 py-2 w-10">#</th>
                             <th className="px-3 py-2 w-12 text-center">Result</th>
                             <th className="px-3 py-2 text-right">Bet</th>
                             <th className="px-3 py-2 text-right">Bank</th>
                         </tr>
                     </thead>
                     <tbody className="text-xs font-mono divide-y divide-slate-800">
                         {/* Render reversed copy so newest is top */}
                         {[...data].reverse().map(step => {
                             const color = getNumberColor(step.result.value);
                             const bg = color === 'red' ? 'bg-red-600' : color === 'black' ? 'bg-slate-800' : 'bg-green-600';
                             const isWin = step.outcome > 0;
                             return (
                                 <tr key={step.spinIndex} className="hover:bg-slate-900/50">
                                     <td className="px-3 py-2 text-slate-500">{step.spinIndex}</td>
                                     <td className="px-3 py-2 text-center">
                                         <div className={`w-6 h-6 rounded flex items-center justify-center text-white font-bold mx-auto shadow-sm ${bg}`}>
                                             {step.result.display}
                                         </div>
                                     </td>
                                     <td className="px-3 py-2 text-right text-slate-400">
                                         ${step.betAmount}
                                     </td>
                                     <td className="px-3 py-2 text-right font-bold text-slate-200">
                                         ${step.bankroll}
                                     </td>
                                 </tr>
                             )
                         })}
                         {data.length === 0 && (
                             <tr><td colSpan={4} className="text-center py-8 text-slate-600 italic">No spins yet</td></tr>
                         )}
                     </tbody>
                 </table>
              </div>

              {/* Sidebar Footer */}
              <div className="p-2 bg-slate-900 border-t border-slate-700 flex gap-2">
                  {onRunSimulation && (
                      <button onClick={() => { if(simStatus === 'RUNNING' && onStop) onStop(); else onRunSimulation(); }} 
                        className={`flex-1 py-2 ${simStatus === 'RUNNING' ? 'bg-red-600 hover:bg-red-500' : 'bg-emerald-600 hover:bg-emerald-500'} text-white text-xs font-bold rounded shadow transition-colors uppercase flex items-center justify-center gap-2`}>
                          {simStatus === 'RUNNING' ? <Square size={12} /> : <RotateCcw size={12} />}
                          {simStatus === 'RUNNING' ? 'Stop' : 'Rerun'}
                      </button>
                  )}
                  <button className="flex-1 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded shadow transition-colors uppercase flex items-center justify-center gap-2">
                      <Download size={12} /> CSV
                  </button>
              </div>

          </div>
      </div>

    </div>
  );

  // Render fullscreen via portal to escape parent containers
  return createPortal(fullscreenContent, document.body);
};

export default StatsChart;
