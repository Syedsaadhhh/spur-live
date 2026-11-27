import React from 'react';
import { 
  X, 
  Award, 
  CheckCircle2, 
  AlertTriangle, 
  HelpCircle, 
  Clock, 
  Share2, 
  Copy, 
  Check,
  Download
} from 'lucide-react';
import { PitchMemo } from '../types/pitch';

interface PitchMemoModalProps {
  isOpen: boolean;
  onClose: () => void;
  memo: PitchMemo | null;
  isLoading: boolean;
}

export const PitchMemoModal: React.FC<PitchMemoModalProps> = ({
  isOpen,
  onClose,
  memo,
  isLoading
}) => {
  const [copied, setCopied] = React.useState(false);

  if (!isOpen) return null;

  const copyToClipboard = () => {
    if (!memo) return;
    const text = `
# ${memo.pitchTitle} - Executive Pitch Memo (Spur Hybrid AI)
Overall Readiness Score: ${memo.overallScore}/100

## Executive Summary
${memo.executiveSummary}

## Delivery Pacing
- Average Pace: ${memo.pacingSummary.averageWpm} WPM
- Filler Words Count: ${memo.pacingSummary.fillerWordsTotal}
- Pitch Duration: ${memo.pacingSummary.durationMinutes}

## Key Strengths
${memo.keyStrengths.map(s => `- ${s}`).join('\n')}

## Vulnerabilities & Blind Spots
${memo.vulnerabilities.map(v => `- ${v}`).join('\n')}

## Toughest Anticipated Judge Questions
${memo.toughJudgeQuestions.map((q, i) => `${i + 1}. "${q.question}"\n   Defense: ${q.suggestedAnswer}`).join('\n\n')}
    `.trim();

    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="w-full max-w-3xl rounded-2xl border border-slate-800 bg-slate-900 light:border-slate-200 light:bg-white shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="p-6 border-b border-slate-800 light:border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/30 flex items-center justify-center">
              <Award className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white light:text-slate-900">
                Executive Post-Pitch Memo
              </h2>
              <p className="text-xs text-slate-400 light:text-slate-500">
                Investment committee synthesis generated via Cloud Gemini 2.5 Flash
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white border border-transparent hover:border-slate-700 light:hover:text-slate-900"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 flex-1 overflow-y-auto space-y-6">
          {isLoading ? (
            <div className="py-20 flex flex-col items-center justify-center text-center">
              <div className="w-12 h-12 rounded-full border-4 border-amber-500/20 border-t-amber-500 animate-spin mb-4" />
              <h3 className="text-sm font-bold text-white light:text-slate-900">
                Synthesizing Executive Investment Memo...
              </h3>
              <p className="text-xs text-slate-400 max-w-sm mt-1">
                Evaluating argumentative coherence, defensibility gaps, and delivery cadence across the full pitch transcript.
              </p>
            </div>
          ) : !memo ? (
            <div className="py-16 text-center text-slate-500 text-sm">
              No pitch memo available. Complete a pitch session first.
            </div>
          ) : (
            <>
              {/* Score & Title Banner */}
              <div className="p-5 rounded-xl border border-slate-800 bg-slate-950/60 light:bg-slate-50 light:border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-amber-400 font-mono">
                    Investment Readiness Score
                  </span>
                  <h3 className="text-xl font-extrabold text-white light:text-slate-900 mt-0.5">
                    {memo.pitchTitle}
                  </h3>
                </div>
                <div className="flex items-center gap-3">
                  <div className="px-4 py-2 rounded-xl bg-gradient-to-tr from-amber-500 to-amber-400 text-slate-950 font-mono font-extrabold text-2xl shadow-lg shadow-amber-500/20">
                    {memo.overallScore}<span className="text-sm font-semibold opacity-80">/100</span>
                  </div>
                </div>
              </div>

              {/* Executive Summary */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Executive Committee Summary
                </h4>
                <p className="text-sm text-slate-200 light:text-slate-700 leading-relaxed p-4 rounded-xl border border-slate-800/80 bg-slate-900/60 light:bg-slate-100/50 light:border-slate-200">
                  {memo.executiveSummary}
                </p>
              </div>

              {/* Strengths & Vulnerabilities Split */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Strengths */}
                <div className="p-4 rounded-xl border border-emerald-500/20 bg-emerald-950/10 light:bg-emerald-50/50 light:border-emerald-200">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-400 mb-3">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Compelling Highlights</span>
                  </div>
                  <ul className="space-y-2 text-xs text-slate-300 light:text-slate-700">
                    {memo.keyStrengths.map((s, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="text-emerald-400 mt-0.5">•</span>
                        <span>{s}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Vulnerabilities */}
                <div className="p-4 rounded-xl border border-rose-500/20 bg-rose-950/10 light:bg-rose-50/50 light:border-rose-200">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-rose-400 mb-3">
                    <AlertTriangle className="w-4 h-4" />
                    <span>Critical Blind Spots</span>
                  </div>
                  <ul className="space-y-2 text-xs text-slate-300 light:text-slate-700">
                    {memo.vulnerabilities.map((v, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="text-rose-400 mt-0.5">•</span>
                        <span>{v}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Toughest Q&A Prep */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                  Toughest Anticipated Judge Questions & Suggested Defense
                </h4>
                <div className="space-y-3">
                  {memo.toughJudgeQuestions.map((item, idx) => (
                    <div key={idx} className="p-4 rounded-xl border border-slate-800 bg-slate-900/60 light:bg-slate-50 light:border-slate-200">
                      <p className="text-xs font-bold text-rose-400 mb-1.5">
                        Q{idx + 1}: "{item.question}"
                      </p>
                      <p className="text-xs text-slate-300 light:text-slate-700 font-medium leading-relaxed">
                        <span className="text-emerald-400 font-semibold uppercase text-[10px] tracking-wider block mb-0.5">Recommended Defense:</span>
                        {item.suggestedAnswer}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Delivery Stats Grid */}
              <div className="p-4 rounded-xl border border-slate-800 bg-slate-950/40 light:bg-slate-100 flex items-center justify-around text-center text-xs font-mono">
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase">Duration</span>
                  <span className="font-bold text-white light:text-slate-900">{memo.pacingSummary.durationMinutes}</span>
                </div>
                <div className="w-px h-8 bg-slate-800 light:bg-slate-300" />
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase">Average Cadence</span>
                  <span className="font-bold text-white light:text-slate-900">{memo.pacingSummary.averageWpm} WPM</span>
                </div>
                <div className="w-px h-8 bg-slate-800 light:bg-slate-300" />
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase">Filler Words</span>
                  <span className="font-bold text-amber-400">{memo.pacingSummary.fillerWordsTotal}</span>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-slate-800 light:border-slate-200 bg-slate-950/60 light:bg-slate-100 flex items-center justify-between">
          <button
            onClick={copyToClipboard}
            disabled={!memo || isLoading}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold border transition border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200 disabled:opacity-50"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? 'Copied Memo' : 'Copy Memo to Clipboard'}</span>
          </button>
          
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 transition"
          >
            Done
          </button>
        </div>

      </div>
    </div>
  );
};
