import React, { useEffect, useRef, useState } from 'react';

interface FancyRouletteWheelProps {
  spinning: boolean;
  result: number | string | null;
  onSpinComplete?: () => void;
  size?: number;
}

const NUMBERS: (number | string)[] = [
  0, 28, 9, 26, 30, 11, 7, 20, 32, 17, 5, 22, 34, 15, 3, 24, 36, 13, 1,
  '00', 27, 10, 25, 29, 12, 8, 19, 31, 18, 6, 21, 33, 16, 4, 23, 35, 14, 2,
];

const RED_SET = new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]);
const getColor = (n: number | string) => {
  if (n === 0 || n === '00') return 'green';
  return RED_SET.has(Number(n)) ? 'red' : 'black';
};

const DEFAULT_DURATION = 4000; // ms

const FancyRouletteWheel: React.FC<FancyRouletteWheelProps> = ({ spinning, result, onSpinComplete, size = 500 }) => {
  const [rotation, setRotation] = useState(0);
  const rotatingRef = useRef(false);
  const timeoutRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
    };
  }, []);

  useEffect(() => {
    if (!spinning) return;

    // Determine target pocket index
    const findIndexForResult = (r: number | string | null) => {
      if (r === null) return Math.floor(Math.random() * NUMBERS.length);
      const str = String(r);
      const idx = NUMBERS.findIndex(n => String(n) === str);
      return idx >= 0 ? idx : Math.floor(Math.random() * NUMBERS.length);
    };

    const targetIdx = findIndexForResult(result);
    const pocketAngle = 360 / NUMBERS.length;

    // Choose random full spins and small jitter
    const fullSpins = 5 + Math.floor(Math.random() * 4); // 5-8 spins
    const jitter = (Math.random() - 0.5) * pocketAngle * 0.6; // +/- 30% pocket

    // Compute final rotation so that target pocket lands under pointer at top (0deg)
    const targetAngle = (targetIdx * pocketAngle);
    const final = fullSpins * 360 + (360 - targetAngle) + jitter;

    rotatingRef.current = true;
    // Apply transform
    setRotation(prev => prev + final);

    // Call onSpinComplete after duration
    timeoutRef.current = window.setTimeout(() => {
      rotatingRef.current = false;
      if (onSpinComplete) onSpinComplete();
    }, DEFAULT_DURATION + 120);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spinning, result]);

  const radius = size / 2;
  const innerR = radius * 0.6;

  const wheelStyle: React.CSSProperties = {
    transform: `rotate(${rotation}deg)`,
    transition: rotatingRef.current ? `transform ${DEFAULT_DURATION}ms cubic-bezier(0.17, 0.67, 0.12, 0.99)` : 'none',
    transformOrigin: '50% 50%'
  };

  return (
    <div style={{ width: size, height: size, position: 'relative', pointerEvents: 'none', fontFamily: 'Georgia, serif' }}>
      {/* Outer / inner ring decorative layers (behind svg) */}
      <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: 'linear-gradient(135deg, #d97706 0%, #fbbf24 50%, #d97706 100%)', boxShadow: '0 20px 60px rgba(0,0,0,0.5)', zIndex: 0 }} />
      <div style={{ position: 'absolute', inset: '8px', borderRadius: '50%', background: 'linear-gradient(135deg, #f59e0b 0%, #fbbf24 50%, #f59e0b 100%)', boxShadow: 'inset 0 4px 10px rgba(0,0,0,0.3)', zIndex: 1 }} />

      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={wheelStyle}>
        <defs>
          <radialGradient id="rimGrad" cx="50%" cy="50%">
            <stop offset="0%" stopColor="#fbbf24" />
            <stop offset="100%" stopColor="#d97706" />
          </radialGradient>
          <linearGradient id="redGrad" x1="0%" x2="0%">
            <stop offset="0%" stopColor="#ef4444" />
            <stop offset="100%" stopColor="#dc2626" />
          </linearGradient>
          <linearGradient id="blackGrad" x1="0%" x2="0%">
            <stop offset="0%" stopColor="#374151" />
            <stop offset="100%" stopColor="#1f2937" />
          </linearGradient>
          <linearGradient id="greenGrad" x1="0%" x2="0%">
            <stop offset="0%" stopColor="#10b981" />
            <stop offset="100%" stopColor="#059669" />
          </linearGradient>
        </defs>

        {/* Outer rim */}
        <circle cx={radius} cy={radius} r={radius - 2} fill="url(#rimGrad)" stroke="#b87b2b" strokeWidth={4} />

        {/* Pockets */}
        {NUMBERS.map((n, i) => {
          const pocketAngle = 360 / NUMBERS.length;
          const startAngle = i * pocketAngle - pocketAngle / 2 - 90;
          const largeR = radius - 20;
          const smallR = innerR + 6;

          const color = getColor(n);
          const fill = color === 'red' ? 'url(#redGrad)' : color === 'black' ? 'url(#blackGrad)' : 'url(#greenGrad)';

          // draw a wedge path
          const a1 = (startAngle * Math.PI) / 180;
          const a2 = ((startAngle + pocketAngle) * Math.PI) / 180;
          const x1 = radius + Math.cos(a1) * largeR;
          const y1 = radius + Math.sin(a1) * largeR;
          const x2 = radius + Math.cos(a2) * largeR;
          const y2 = radius + Math.sin(a2) * largeR;
          const x3 = radius + Math.cos(a2) * smallR;
          const y3 = radius + Math.sin(a2) * smallR;
          const x4 = radius + Math.cos(a1) * smallR;
          const y4 = radius + Math.sin(a1) * smallR;

          const path = `M ${x1} ${y1} A ${largeR} ${largeR} 0 0 1 ${x2} ${y2} L ${x3} ${y3} A ${smallR} ${smallR} 0 0 0 ${x4} ${y4} Z`;

          // label position
          const mid = ((startAngle + startAngle + pocketAngle) / 2) * (Math.PI / 180);
          const lx = radius + Math.cos(mid) * (radius - (largeR - smallR) / 2 - 14);
          const ly = radius + Math.sin(mid) * (radius - (largeR - smallR) / 2 - 14);

          return (
            <g key={i}>
              <path d={path} fill={fill} stroke="#000" strokeWidth={0.5} />
              <text x={lx} y={ly} fill="#fff" fontSize={size * 0.04} fontWeight={700} textAnchor="middle" dominantBaseline="middle" style={{ textShadow: '0 2px 4px rgba(0,0,0,0.6)' }}>
                {n}
              </text>
            </g>
          );
        })}

        {/* Center hub */}
        <circle cx={radius} cy={radius} r={innerR} fill="#0f172a" />
        <circle cx={radius} cy={radius} r={innerR * 0.45} fill="#fbbf24" />
      </svg>

      {/* Pointer (diamond + ball) */}
      <div style={{ position: 'absolute', left: '50%', top: -12, transform: 'translateX(-50%)', pointerEvents: 'none', zIndex: 30 }}>
        <div style={{ width: 0, height: 0, borderLeft: `${Math.max(10, size * 0.02)}px solid transparent`, borderRight: `${Math.max(10, size * 0.02)}px solid transparent`, borderTop: `${Math.max(18, size * 0.036)}px solid #fbbf24`, filter: 'drop-shadow(0 4px 6px rgba(0,0,0,0.3))', margin: '0 auto' }} />
        <div style={{ width: Math.max(16, size * 0.032), height: Math.max(16, size * 0.032), borderRadius: '50%', background: 'radial-gradient(circle at 30% 30%, #f8fafc, #cbd5e1, #94a3b8)', boxShadow: '0 2px 8px rgba(0,0,0,0.4)', margin: '4px auto 0', border: '2px solid #e2e8f0' }} />
      </div>
    </div>
  );
};

export default FancyRouletteWheel;
