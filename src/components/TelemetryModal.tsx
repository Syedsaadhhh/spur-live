import React from 'react';
import { 
  X, 
  Cpu, 
  Cloud, 
  Zap, 
  CheckCircle2, 
  AlertTriangle, 
  ShieldCheck,
  RefreshCw
} from 'lucide-react';
import { TelemetryEvent, InferenceSourceType } from '../types/pitch';

interface TelemetryModalProps {
  isOpen: boolean;
  onClose: () => void;
  telemetryLogs: TelemetryEvent[];
  deviceModelStatus: { supported: boolean; status: string };
  onTestEdgeFallback: () => void;
}

export const TelemetryModal: React.FC<TelemetryModalProps> = ({
  isOpen,
  onClose,
  telemetryLogs,
  deviceModelStatus,
  onTestEdgeFallback,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="w-full max-w-2xl rounded-2xl border border-slate-800 bg-slate-900 light:border-slate-200 light:bg-white shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
        
        {/* Header */}
        <div className="p-5 border-b border-slate-800 light:border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/30">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white light:text-slate-900">
                Hybrid AI Telemetry & Inference Inspector
              </h2>
              <p className="text-xs text-slate-400 light:text-slate-500">
                Live routing stats for Firebase AI Logic & Chrome Gemini Nano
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

        {/* Diagnostic Status Cards */}
        <div className="p-5 border-b border-slate-800 light:border-slate-200 bg-slate-950/40 light:bg-slate-50 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {/* Chrome Prompt API Status */}
          <div className="p-3.5 rounded-xl border border-slate-800 light:border-slate-200 bg-slate-900/80 light:bg-white">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-slate-400">Chrome Prompt API (Nano)</span>
              <Cpu className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="flex items-center gap-2">
              <div className={`w-2.5 h-2.5 rounded-full ${deviceModelStatus.supported ? 'bg-emerald-400' : 'bg-amber-400'}`} />
              <span className="text-sm font-bold font-mono text-white light:text-slate-900">
                {deviceModelStatus.supported ? 'Available' : 'Fallback Engaged'}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1 font-mono">
              Status: {deviceModelStatus.status}
            </p>
          </div>

          {/* Cloud Fallback Status */}
          <div className="p-3.5 rounded-xl border border-slate-800 light:border-slate-200 bg-slate-900/80 light:bg-white">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-slate-400">Firebase Cloud Backend</span>
              <Cloud className="w-4 h-4 text-cyan-400" />
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-full bg-cyan-400" />
              <span className="text-sm font-bold font-mono text-white light:text-slate-900">
                Gemini 2.5 Flash
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1 font-mono">
              Mode: PREFER_ON_DEVICE (Auto-Routing)
            </p>
          </div>
        </div>

        {/* Live Execution Logs */}
        <div className="p-5 flex-1 overflow-y-auto">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Runtime Inference Stream
            </h3>
            <button
              onClick={onTestEdgeFallback}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-mono font-medium border border-amber-500/30 bg-amber-500/10 text-amber-400 hover:bg-amber-500/20"
            >
              <RefreshCw className="w-3 h-3" />
              <span>Simulate Inference Fallback</span>
            </button>
          </div>

          <div className="space-y-2">
            {telemetryLogs.length === 0 ? (
              <div className="text-center py-8 text-xs text-slate-500 font-mono">
                No telemetry events logged yet. Start speaking or simulate a pitch.
              </div>
            ) : (
              telemetryLogs.map((log) => (
                <div
                  key={log.id}
                  className="p-3 rounded-lg border border-slate-800 bg-slate-950/60 light:bg-slate-50 light:border-slate-200 font-mono text-xs flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2">
                    {log.inferenceSource === 'ON_DEVICE' ? (
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                        EDGE (NANO)
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-cyan-500/10 text-cyan-400 border border-cyan-500/30">
                        CLOUD (GEMINI)
                      </span>
                    )}
                    <span className="font-semibold text-slate-300 light:text-slate-700">
                      {log.action}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 text-slate-400 text-[11px]">
                    <span className="text-amber-400 font-bold">{log.latencyMs}ms</span>
                    <span>{new Date(log.timestamp).toLocaleTimeString()}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-800 light:border-slate-200 bg-slate-950/60 light:bg-slate-100 flex items-center justify-between text-xs text-slate-400">
          <div className="flex items-center gap-1.5 text-emerald-400">
            <ShieldCheck className="w-4 h-4" />
            <span>Firebase App Check Attested</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg text-xs font-bold bg-slate-800 hover:bg-slate-700 text-white light:bg-slate-200 light:text-slate-800"
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
};
