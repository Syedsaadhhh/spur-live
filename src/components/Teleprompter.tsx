import React from 'react';
import { Mic, MicOff, Volume2, Radio } from 'lucide-react';

interface TeleprompterProps {
  transcript: string;
  interimText: string;
  isListening: boolean;
  onClear: () => void;
}

export const Teleprompter: React.FC<TeleprompterProps> = ({
  transcript,
  interimText,
  isListening,
  onClear,
}) => {
  return (
    <div className="flex flex-col h-full rounded-2xl border border-slate-800 bg-slate-900/60 light:border-slate-200 light:bg-white p-5 shadow-sm">
      
      {/* Cockpit Status Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-800 light:border-slate-200 mb-4">
        <div className="flex items-center gap-2.5">
          <div className={`p-2 rounded-xl transition ${isListening ? 'bg-rose-500/10 text-rose-400 border border-rose-500/30 animate-pulse' : 'bg-slate-800 text-slate-400'}`}>
            {isListening ? <Radio className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
          </div>
          <div>
            <h2 className="text-sm font-bold text-white light:text-slate-900 tracking-tight">
              Live Speech Stream
            </h2>
            <p className="text-[11px] text-slate-400 light:text-slate-500">
              {isListening ? 'Streaming audio & evaluating speech cadence' : 'Microphone idle'}
            </p>
          </div>
        </div>

        {transcript && (
          <button
            onClick={onClear}
            className="text-[11px] font-mono px-2.5 py-1 rounded text-slate-400 hover:text-white border border-slate-800 hover:border-slate-700 bg-slate-800/40 light:border-slate-200 light:hover:text-slate-900"
          >
            Clear Stream
          </button>
        )}
      </div>

      {/* Real-Time Transcript Teleprompter Display */}
      <div className="flex-1 overflow-y-auto min-h-[220px] max-h-[380px] p-4 rounded-xl border border-slate-800/80 bg-slate-950/70 light:bg-slate-50 light:border-slate-200 text-slate-200 light:text-slate-800 leading-relaxed font-medium text-base">
        {transcript || interimText ? (
          <div>
            <span>{transcript}</span>
            {interimText && (
              <span className="text-amber-400/80 italic animate-pulse">
                {" " + interimText}
              </span>
            )}
          </div>
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-center text-slate-500 py-12">
            <Volume2 className="w-8 h-8 mb-2 stroke-[1.5]" />
            <p className="text-sm">Click "Start Pitch" or "Simulate Pitch" to begin</p>
            <p className="text-xs text-slate-600 mt-1">Spur will transcribe speech and stream real-time objections</p>
          </div>
        )}
      </div>

      {/* Bottom Pacing Guide */}
      <div className="mt-3 flex items-center justify-between text-xs text-slate-400 light:text-slate-500 font-mono">
        <span>Target: 130–165 WPM</span>
        <span className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-emerald-400" />
          <span>Edge Audio Analyzer Active</span>
        </span>
      </div>

    </div>
  );
};
