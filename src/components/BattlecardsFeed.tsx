import React from 'react';
import { 
  ShieldAlert, 
  HelpCircle, 
  Cpu, 
  Cloud, 
  Quote, 
  CheckCircle2,
  Clock,
  ExternalLink,
  Flame
} from 'lucide-react';
import { Battlecard, ArgumentDebtItem } from '../types/pitch';

interface BattlecardsFeedProps {
  battlecards: Battlecard[];
  debtItems: ArgumentDebtItem[];
  isAnalyzing: boolean;
  onResolveDebt: (id: string) => void;
}

export const BattlecardsFeed: React.FC<BattlecardsFeedProps> = ({
  battlecards,
  debtItems,
  isAnalyzing,
  onResolveDebt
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
      {/* Header with Live Engine Indicator */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-800 light:border-slate-200 mb-4">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/30">
            <ShieldAlert className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-white light:text-slate-900 tracking-tight">
              Live Battlecards & Argument Radar
            </h2>
            <p className="text-[11px] text-slate-400 light:text-slate-500">
              Real-time judge counter-objections & unanswered debt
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

      <div className="flex-1 space-y-4 overflow-y-auto pr-1">
        
        {/* Feature: Live Argument & Question Debt Radar */}
        {debtItems.length > 0 && (
          <div className="p-3.5 rounded-xl border border-rose-500/30 bg-rose-950/20 light:bg-rose-50">
            <div className="flex items-center justify-between mb-2">
              <span className="flex items-center gap-1.5 text-xs font-bold text-rose-400 uppercase tracking-wider font-mono">
                <Flame className="w-3.5 h-3.5" />
                Active Argument Debt ({debtItems.filter(d => !d.resolved).length})
              </span>
              <span className="text-[10px] text-slate-400">Questions left hanging</span>
            </div>

            <div className="space-y-2">
              {debtItems.map((item) => (
                <div 
                  key={item.id}
                  className={`p-2.5 rounded-lg border text-xs transition-all ${
                    item.resolved 
                      ? 'border-emerald-500/20 bg-emerald-950/10 text-slate-400 line-through' 
                      : 'border-rose-500/20 bg-slate-900/60 text-slate-200 light:bg-white'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-semibold text-rose-300 light:text-rose-600">
                      "{item.detectedQuestion}"
                    </p>
                    {!item.resolved && (
                      <button
                        onClick={() => onResolveDebt(item.id)}
                        className="shrink-0 text-[10px] px-2 py-0.5 rounded border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/10"
                        title="Mark answered in pitch"
                      >
                        Answered
                      </button>
                    )}
                  </div>
                  <p className="text-[10px] text-slate-400 mt-1 font-mono">
                    Raised: "{item.phrase}..."
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Real-time Adversarial Battlecards List */}
        {battlecards.length === 0 ? (
          <div className="h-60 flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 light:border-slate-200 text-center p-6 bg-slate-900/20 light:bg-slate-50">
            <HelpCircle className="w-9 h-9 text-slate-600 mb-2 stroke-[1.5]" />
            <h3 className="text-sm font-semibold text-slate-300 light:text-slate-700">
              Awaiting Live Speech
            </h3>
            <p className="text-xs text-slate-500 max-w-xs mt-1">
              Speak into your microphone. Spur will parse claims in real-time and stream adversarial judge questions here.
            </p>
          </div>
        ) : (
          battlecards.map((card) => (
            <div
              key={card.id}
              className="p-4 rounded-xl border transition-all duration-200 border-slate-800 hover:border-slate-700 bg-slate-900/60 light:border-slate-200 light:bg-white shadow-sm"
            >
              {/* Card Meta Badges */}
              <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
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
              <div className="flex items-start gap-1.5 text-xs text-slate-400 light:text-slate-500 italic mb-2.5">
                <Quote className="w-3.5 h-3.5 shrink-0 text-slate-500" />
                <span>"{card.triggerQuote}"</span>
              </div>

              {/* Tough Judge Question */}
              <div className="mb-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-amber-400 mb-1">
                  Adversarial Judge Question:
                </h4>
                <p className="text-sm font-semibold text-slate-100 light:text-slate-900 leading-snug">
                  {card.question}
                </p>
              </div>

              {/* Recommended Defense */}
              <div className="p-3 rounded-lg bg-slate-950/60 light:bg-slate-50 border border-slate-800/80 light:border-slate-200">
                <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-400 mb-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Immediate Winning Defense:</span>
                </div>
                <p className="text-xs text-slate-300 light:text-slate-700 leading-relaxed">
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
