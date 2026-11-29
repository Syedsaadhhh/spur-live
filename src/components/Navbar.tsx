import React from 'react';
import { 
  Zap, 
  Sun, 
  Moon, 
  ShieldCheck, 
  Cpu, 
  Cloud, 
  Play, 
  Square, 
  FileText,
  BarChart3
} from 'lucide-react';
import { InferenceSourceType } from '../types/pitch';

interface NavbarProps {
  theme: 'dark' | 'light';
  setTheme: (t: 'dark' | 'light') => void;
  isLive: boolean;
  onToggleLive: () => void;
  onRunDemo?: () => void;
  onGenerateMemo: () => void;
  onOpenBenchmark: () => void;
  inferenceSource: InferenceSourceType;
  durationSeconds: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  theme,
  setTheme,
  isLive,
  onToggleLive,
  onGenerateMemo,
  onOpenBenchmark,
  inferenceSource,
  durationSeconds,
}) => {
  const formatTime = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b backdrop-blur-md transition-colors duration-200 border-slate-800 bg-slate-950/80 light:border-slate-200 light:bg-white/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        
        {/* Brand Logo & Name */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-500 to-amber-300 flex items-center justify-center shadow-lg shadow-amber-500/20 text-slate-950">
            <Zap className="w-6 h-6 fill-slate-950" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-xl tracking-tight text-white light:text-slate-900">
                Spur
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full border font-semibold border-amber-500/30 text-amber-400 bg-amber-500/10">
                HYBRID AI
              </span>
            </div>
            <p className="text-xs font-medium text-slate-400 light:text-slate-500 hidden sm:block">
              Real-Time Live Pitch & Presentation Co-Pilot
            </p>
          </div>
        </div>

        {/* Live Timer & Engine Status Indicators */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-mono font-medium border-slate-800 bg-slate-900/60 light:border-slate-200 light:bg-slate-100">
            <div className={`w-2.5 h-2.5 rounded-full ${isLive ? 'bg-emerald-500 animate-pulse' : 'bg-slate-500'}`} />
            <span className="text-slate-300 light:text-slate-700">{formatTime(durationSeconds)}</span>
          </div>

          {/* Active Hybrid Routing Indicator */}
          <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-mono border-slate-800 bg-slate-900/60 light:border-slate-200 light:bg-slate-100">
            {inferenceSource === 'ON_DEVICE' ? (
              <>
                <Cpu className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-emerald-400 font-semibold">Gemini Nano (Edge)</span>
              </>
            ) : (
              <>
                <Cloud className="w-3.5 h-3.5 text-cyan-400" />
                <span className="text-cyan-400 font-semibold">Gemini 2.5 (Cloud Fallback)</span>
              </>
            )}
          </div>

          <div className="hidden lg:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-mono border-emerald-950/40 bg-emerald-950/20 text-emerald-400 light:border-emerald-200 light:bg-emerald-50">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>App Check Enforced</span>
          </div>
        </div>

        {/* Actions & Controls */}
        <div className="flex items-center gap-2.5">
          {/* Benchmark / Telemetry Inspector */}
          <button
            onClick={onOpenBenchmark}
            className="p-2 rounded-lg border text-slate-300 hover:text-white transition border-slate-800 hover:border-slate-700 bg-slate-900/50 light:border-slate-200 light:text-slate-600 light:hover:text-slate-900 light:bg-slate-100"
            title="Inspect Hybrid AI Benchmarks"
          >
            <BarChart3 className="w-4 h-4" />
          </button>

          {/* Toggle Live Mic */}
          <button
            onClick={onToggleLive}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition shadow-lg ${
              isLive
                ? 'bg-rose-500 hover:bg-rose-600 text-white shadow-rose-500/20 animate-pulse'
                : 'bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-extrabold shadow-emerald-500/20'
            }`}
          >
            {isLive ? (
              <>
                <Square className="w-3.5 h-3.5 fill-current" />
                <span>Stop Pitch</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Start Pitch</span>
              </>
            )}
          </button>

          {/* Generate Executive Memo Button */}
          <button
            onClick={onGenerateMemo}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold transition border border-slate-700 bg-slate-800/80 hover:bg-slate-700 text-slate-200 light:border-slate-300 light:bg-white light:text-slate-800 light:hover:bg-slate-50"
            title="Generate Post-Pitch Investment Committee Memo"
          >
            <FileText className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden sm:inline">Executive Memo</span>
          </button>

          {/* Dark / Light Mode Toggle */}
          <button
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            className="p-2 rounded-lg border text-slate-400 hover:text-white transition border-slate-800 hover:border-slate-700 bg-slate-900/50 light:border-slate-200 light:hover:text-slate-900 light:bg-slate-100"
            title="Toggle theme"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>

      </div>
    </header>
  );
};
