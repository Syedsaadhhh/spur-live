import React from 'react';
import { Activity, Gauge, AlertCircle, CheckCircle, Hash } from 'lucide-react';
import { LiveMetrics } from '../types/pitch';

interface MetricsBarProps {
  metrics: LiveMetrics;
}

export const MetricsBar: React.FC<MetricsBarProps> = ({ metrics }) => {
  const getPacingColor = (state: string) => {
    switch (state) {
      case 'TOO_FAST':
        return 'text-rose-400 bg-rose-500/10 border-rose-500/30';
      case 'TOO_SLOW':
        return 'text-amber-400 bg-amber-500/10 border-amber-500/30';
      default:
        return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30';
    }
  };

  const getPacingLabel = (state: string) => {
    switch (state) {
      case 'TOO_FAST':
        return 'Too Rapid (Breathe)';
      case 'TOO_SLOW':
        return 'Pacing Slow';
      default:
        return 'Optimal Cadence';
    }
  };

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5 mb-6">
      
      {/* 1. Words Per Minute (Cadence) */}
      <div className="p-4 rounded-xl border transition-all duration-200 border-slate-800 bg-slate-900/60 light:border-slate-200 light:bg-white shadow-sm">
        <div className="flex items-center justify-between text-slate-400 light:text-slate-500 mb-2">
          <span className="text-xs font-semibold uppercase tracking-wider">Pacing (WPM)</span>
          <Gauge className="w-4 h-4 text-slate-400" />
        </div>
        <div className="flex items-baseline gap-2">
          <span className="text-3xl font-extrabold font-mono tracking-tight text-white light:text-slate-900">
            {metrics.wpm}
          </span>
          <span className="text-xs text-slate-400 light:text-slate-500">wpm</span>
        </div>
        <div className="mt-2.5">
          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium border ${getPacingColor(metrics.pacingState)}`}>
            {metrics.pacingState === 'OPTIMAL' ? (
              <CheckCircle className="w-3 h-3 text-emerald-400" />
            ) : (
              <AlertCircle className="w-3 h-3 text-amber-400" />
            )}
            {getPacingLabel(metrics.pacingState)}
          </span>
        </div>
      </div>

      {/* 2. Filler Word Density */}
      <div className="p-4 rounded-xl border transition-all duration-200 border-slate-800 bg-slate-900/60 light:border-slate-200 light:bg-white shadow-sm">
        <div className="flex items-center justify-between text-slate-400 light:text-slate-500 mb-2">
          <span className="text-xs font-semibold uppercase tracking-wider">Filler Words</span>
          <Activity className="w-4 h-4 text-slate-400" />
        </div>
        <div className="flex items-baseline gap-2">
          <span className={`text-3xl font-extrabold font-mono tracking-tight ${metrics.fillerWordCount > 5 ? 'text-amber-400' : 'text-white light:text-slate-900'}`}>
            {metrics.fillerWordCount}
          </span>
          <span className="text-xs text-slate-400 light:text-slate-500">detected</span>
        </div>
        <div className="mt-2.5 flex items-center gap-1.5 flex-wrap">
          {Object.entries(metrics.fillerBreakdown).length > 0 ? (
            Object.entries(metrics.fillerBreakdown).slice(0, 3).map(([word, count]) => (
              <span key={word} className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-slate-800 text-slate-300 border border-slate-700 light:bg-slate-100 light:text-slate-700 light:border-slate-300">
                "{word}": {count}
              </span>
            ))
          ) : (
            <span className="text-[11px] text-emerald-400 font-medium">Clean delivery so far</span>
          )}
        </div>
      </div>

      {/* 3. Delivery Clarity Score */}
      <div className="p-4 rounded-xl border transition-all duration-200 border-slate-800 bg-slate-900/60 light:border-slate-200 light:bg-white shadow-sm">
        <div className="flex items-center justify-between text-slate-400 light:text-slate-500 mb-2">
          <span className="text-xs font-semibold uppercase tracking-wider">Clarity Index</span>
          <Activity className="w-4 h-4 text-slate-400" />
        </div>
        <div className="flex items-baseline gap-2">
          <span className="text-3xl font-extrabold font-mono tracking-tight text-white light:text-slate-900">
            {metrics.clarityScore}
          </span>
          <span className="text-xs text-slate-400 light:text-slate-500">/ 100</span>
        </div>
        <div className="mt-2.5 w-full bg-slate-800 rounded-full h-1.5 light:bg-slate-200 overflow-hidden">
          <div 
            className="bg-gradient-to-r from-amber-500 to-emerald-400 h-1.5 rounded-full transition-all duration-300"
            style={{ width: `${metrics.clarityScore}%` }}
          />
        </div>
      </div>

      {/* 4. Total Volume / Words Spoken */}
      <div className="p-4 rounded-xl border transition-all duration-200 border-slate-800 bg-slate-900/60 light:border-slate-200 light:bg-white shadow-sm">
        <div className="flex items-center justify-between text-slate-400 light:text-slate-500 mb-2">
          <span className="text-xs font-semibold uppercase tracking-wider">Total Words</span>
          <Hash className="w-4 h-4 text-slate-400" />
        </div>
        <div className="flex items-baseline gap-2">
          <span className="text-3xl font-extrabold font-mono tracking-tight text-white light:text-slate-900">
            {metrics.totalWords}
          </span>
          <span className="text-xs text-slate-400 light:text-slate-500">tokens</span>
        </div>
        <div className="mt-2.5 text-[11px] text-slate-400 light:text-slate-500 font-mono">
          Avg target: 140 wpm
        </div>
      </div>

    </div>
  );
};
