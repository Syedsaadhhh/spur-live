import React from 'react';
import { TrendingUp, Clock, AlertCircle } from 'lucide-react';

interface CadenceChartProps {
  wpmHistory: { time: number; wpm: number }[];
  currentWpm: number;
}

export const CadenceChart: React.FC<CadenceChartProps> = ({
  wpmHistory,
  currentWpm,
}) => {
  // SVG points calculation
  const maxWpm = 220;
  const minWpm = 80;
  const height = 64;
  const width = 280;

  // Use history or default realistic baseline curve
  const points = wpmHistory.length > 2 
    ? wpmHistory.slice(-14)
    : [
        { time: 0, wpm: 120 },
        { time: 5, wpm: 135 },
        { time: 10, wpm: 142 },
        { time: 15, wpm: 138 },
        { time: 20, wpm: 145 },
        { time: 25, wpm: 150 },
        { time: 30, wpm: currentWpm || 142 },
      ];

  const svgPoints = points
    .map((p, idx) => {
      const x = (idx / (points.length - 1)) * width;
      const normalizedY = Math.max(0, Math.min(1, (p.wpm - minWpm) / (maxWpm - minWpm)));
      const y = height - normalizedY * height;
      return `${x},${y}`;
    })
    .join(' ');

  return (
    <div className="flex flex-col p-3 rounded-xl border border-slate-800/80 bg-slate-950/50 light:border-slate-200 light:bg-slate-50">
      <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 mb-2">
        <span className="flex items-center gap-1 text-slate-300 light:text-slate-700">
          <TrendingUp className="w-3.5 h-3.5 text-amber-400" />
          <span>Cadence Velocity Stream</span>
        </span>
        <span className="text-emerald-400 font-bold">{currentWpm || 142} WPM</span>
      </div>

      <div className="relative w-full overflow-hidden">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-14 overflow-visible">
          <defs>
            <linearGradient id="wpmGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.0" />
            </linearGradient>
          </defs>
          
          {/* Target Zone Box (130-165 WPM) */}
          <rect 
            x="0" 
            y={height - ((165 - minWpm) / (maxWpm - minWpm)) * height} 
            width={width} 
            height={((165 - 130) / (maxWpm - minWpm)) * height} 
            fill="#10b981" 
            fillOpacity="0.08" 
          />

          {/* Sparkline curve */}
          <polyline
            fill="none"
            stroke="#f59e0b"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={svgPoints}
          />

          {/* Current position pulse circle */}
          {points.length > 0 && (
            <circle
              cx={width}
              cy={height - Math.max(0, Math.min(1, ((currentWpm || 142) - minWpm) / (maxWpm - minWpm))) * height}
              r="4"
              className="fill-amber-400 animate-ping"
            />
          )}
          {points.length > 0 && (
            <circle
              cx={width}
              cy={height - Math.max(0, Math.min(1, ((currentWpm || 142) - minWpm) / (maxWpm - minWpm))) * height}
              r="3.5"
              className="fill-amber-400"
            />
          )}
        </svg>
      </div>

      <div className="flex items-center justify-between text-[10px] text-slate-500 font-mono mt-1">
        <span>Optimal Target: 130–165 WPM</span>
        <span>Real-time Window</span>
      </div>
    </div>
  );
};
