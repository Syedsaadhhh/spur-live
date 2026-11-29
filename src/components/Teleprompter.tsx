import React from 'react';
import { Mic, MicOff, Volume2, Radio } from 'lucide-react';
import { AudioWaveform } from './AudioWaveform';
import { CadenceChart } from './CadenceChart';

interface TeleprompterProps {
  transcript: string;
  interimText: string;
  isListening: boolean;
  onClear: () => void;
  currentWpm: number;
  audioData: Uint8Array;
  volume: number;
}

export const Teleprompter: React.FC<TeleprompterProps> = ({
  transcript,
  interimText,
  isListening,
  onClear,
  currentWpm,
  audioData,
  volume
}) => {
  return (
    <div className="flex flex-col h-full rounded-2xl border border-slate-800 bg-slate-900/60 light:border-slate-200 light:bg-white p-5 shadow-sm">
      
      {/* Cockpit Status Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-800 light:border-slate-200 mb-3">
        <div className="flex items-center gap-2.5">
          <div className={`p-2 rounded-xl transition ${isListening ? 'bg-rose-500/10 text-rose-400 border border-rose-500/30 animate-pulse' : 'bg-slate-800 text-slate-400'}`}>
            {isListening ? <Radio className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
          </div>
          <div>
            <h2 className="text-sm font-bold text-white light:text-slate-900 tracking-tight">
              Live Speech Stream
            </h2>
            <p className="text-[11px] text-slate-400 light:text-slate-500">
              {isListening ? `Listening with live audio input (${volume}% mic level)` : 'Microphone idle'}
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

      {/* Dynamic Real Microphone Waveform Strip */}
      <div className="mb-3 py-1.5 px-2 rounded-xl border border-slate-800/60 bg-slate-950/40 light:bg-slate-100/60 light:border-slate-200 flex items-center justify-between gap-3">
        <div className="flex-1">
          <AudioWaveform isActive={isListening} audioData={audioData} />
        </div>
        <div className="shrink-0 flex items-center gap-1.5 text-[10px] font-mono text-emerald-400 px-2 py-1 rounded bg-emerald-500/10 border border-emerald-500/20">
          <span className={`w-2 h-2 rounded-full ${isListening ? 'bg-emerald-400 animate-ping' : 'bg-slate-600'}`} />
          <span>{isListening ? 'LIVE AUDIO' : 'IDLE'}</span>
        </div>
      </div>

      {/* Real-Time Transcript Teleprompter Display */}
      <div className="flex-1 overflow-y-auto min-h-[170px] max-h-[260px] p-4 rounded-xl border border-slate-800/80 bg-slate-950/70 light:bg-slate-50 light:border-slate-200 text-slate-200 light:text-slate-800 leading-relaxed font-medium text-base mb-3">
        {transcript || interimText ? (
          <div>
            <span>{transcript}</span>
            {interimText && (
              <span className="text-amber-400/90 italic ml-1">
                {interimText}
              </span>
            )}
          </div>
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-center text-slate-500 py-8">
            <Volume2 className="w-8 h-8 mb-2 stroke-[1.5]" />
            <p className="text-sm">Click "Start Pitch" to speak</p>
            <p className="text-xs text-slate-600 mt-1">Real-time speech recognition streams continuously without dropping words</p>
          </div>
        )}
      </div>

      {/* Real-time Cadence Velocity Sparkline */}
      <CadenceChart wpmHistory={[]} currentWpm={currentWpm} />

    </div>
  );
};
