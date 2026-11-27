import React from 'react';
import { 
  ShieldAlert, 
  HelpCircle, 
  ShieldCheck, 
  Cpu, 
  Cloud, 
  Quote, 
  ChevronRight,
  TrendingUp
} from 'lucide-react';
import { Battlecard } from '../types/pitch';

interface BattlecardsFeedProps {
  battlecards: Battlecard[];
  isAnalyzing: boolean;
}

export const BattlecardsFeed: React.FC<BattlecardsFeedProps> = ({
  battlecards,
  isAnalyzing
}) => {
  const getCategoryBadge = (cat: string) => {
    switch (cat) {
      case 'DEFENSIBILITY':
        return 'bg-purple-500/10 text-purple-400 border-purple-500/30';
      case 'MARKET_SIZE':
        return 'bg-blue-500/10 text-blue-400 border-blue-500/30';
      case 'UNIT_ECONOMICS':
        return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30';
      case 'COMPETITION':
        return 'bg-rose-500/10 text-rose-400 border-rose-500/30';
      default:
        return 'bg-amber-500/10 text-amber-400 border-amber-500/30';
    }
  };

  const getSeverityBadge = (sev: string) => {
    switch (sev) {
      case 'CRITICAL':
        return 'bg-rose-500/20 text-rose-400 border-rose-500/40 animate-pulse';
      case 'ELEVATED':
        return 'bg-amber-500/20 text-amber-400 border-amber-500/40';
      default:
        return 'bg-slate-800 text-slate-300 border-slate-700';
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-800 light:border-slate-200 mb-4">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/30">
            <ShieldAlert className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-white light:text-slate-900 tracking-tight">
              Adversarial Judge Battlecards
            </h2>
            <p className="text-[11px] text-slate-400 light:text-slate-500">
              Anticipated objections & immediate rebuttal defenses
            </p>
          </div>
        </div>

        {isAnalyzing && (
          <div className="flex items-center gap-2 px-2.5 py-1 rounded-full text-[11px] font-mono bg-cyan-500/10 text-cyan-400 border border-cyan-500/30">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
            <span>Hybrid reasoning...</span>
          </div>
        )}
      </div>

      {/* Battlecards List */}
      <div className="flex-1 space-y-3.5 overflow-y-auto pr-1">
        {battlecards.length === 0 ? (
          <div className="h-64 flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 light:border-slate-200 text-center p-6 bg-slate-900/20 light:bg-slate-50">
            <HelpCircle className="w-10 h-10 text-slate-600 mb-3 stroke-[1.5]" />
            <h3 className="text-sm font-semibold text-slate-300 light:text-slate-700">
              Awaiting Speech Input
            </h3>
            <p className="text-xs text-slate-500 max-w-xs mt-1">
              Start speaking into your mic or click <span className="font-semibold text-amber-400">"Simulate Pitch"</span> to see live judge counter-questions generated.
            </p>
          </div>
        ) : (
          battlecards.map((card) => (
            <div
              key={card.id}
              className="p-4 rounded-xl border transition-all duration-300 hover:shadow-md border-slate-800 hover:border-slate-700 bg-slate-900/60 light:border-slate-200 light:bg-white"
            >
              {/* Card Meta Badges */}
              <div className="flex items-center justify-between gap-2 mb-2.5 flex-wrap">
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold border tracking-wider uppercase font-mono ${getCategoryBadge(card.category)}`}>
                    {card.category.replace('_', ' ')}
                  </span>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold border tracking-wider uppercase font-mono ${getSeverityBadge(card.severity)}`}>
                    {card.severity}
                  </span>
                </div>

                {/* Routing & Latency Stamp */}
                <div className="flex items-center gap-1.5 text-[10px] font-mono text-slate-400">
                  {card.inferenceSource === 'ON_DEVICE' ? (
                    <span className="flex items-center gap-1 text-emerald-400">
                      <Cpu className="w-3 h-3" />
                      Nano (Edge)
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 text-cyan-400">
                      <Cloud className="w-3 h-3" />
                      Gemini 2.5
                    </span>
                  )}
                  <span>•</span>
                  <span>{card.latencyMs}ms</span>
                </div>
              </div>

              {/* Trigger quote */}
              <div className="flex items-start gap-2 p-2 rounded-lg text-xs italic mb-2.5 bg-slate-950/60 text-slate-400 border border-slate-800/80 light:bg-slate-50 light:border-slate-200 light:text-slate-600">
                <Quote className="w-3.5 h-3.5 shrink-0 text-amber-400 mt-0.5" />
                <span className="line-clamp-2">"{card.triggerQuote}"</span>
              </div>

              {/* Anticipated Question */}
              <div className="mb-3">
                <div className="text-[11px] font-bold uppercase tracking-wider text-rose-400 mb-1 flex items-center gap-1">
                  <span>Anticipated Judge Question</span>
                </div>
                <p className="text-sm font-bold text-slate-100 light:text-slate-900 leading-snug">
                  "{card.question}"
                </p>
              </div>

              {/* Suggested Defense */}
              <div className="p-3 rounded-lg border border-emerald-500/20 bg-emerald-950/20 light:bg-emerald-50/50 light:border-emerald-200">
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-400 mb-1">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Immediate Battlecard Defense</span>
                </div>
                <p className="text-xs text-slate-300 light:text-slate-700 leading-relaxed font-medium">
                  {card.suggestedDefense}
                </p>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
