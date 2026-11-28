import React, { useState, useEffect, useRef } from 'react';
import { Navbar } from './components/Navbar';
import { MetricsBar } from './components/MetricsBar';
import { Teleprompter } from './components/Teleprompter';
import { BattlecardsFeed } from './components/BattlecardsFeed';
import { TelemetryModal } from './components/TelemetryModal';
import { PitchMemoModal } from './components/PitchMemoModal';
import { useSpeechRecognition } from './hooks/useSpeechRecognition';
import { analyzeSpeechLocal } from './lib/edgeHeuristics';
import { 
  checkDeviceModelAvailability, 
  generateObjectionBattlecard, 
  generatePitchMemo 
} from './lib/aiLogic';
import { 
  createSession, 
  saveBattlecard, 
  saveTelemetry, 
  saveMemo 
} from './lib/firestoreService';
import { 
  Battlecard, 
  LiveMetrics, 
  PitchMemo, 
  TelemetryEvent, 
  InferenceSourceType 
} from './types/pitch';

export default function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [sessionId, setSessionId] = useState<string>('ses_live_demo');
  const [durationSeconds, setDurationSeconds] = useState(0);
  const [battlecards, setBattlecards] = useState<Battlecard[]>([]);
  const [telemetryLogs, setTelemetryLogs] = useState<TelemetryEvent[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [activeInferenceSource, setActiveInferenceSource] = useState<InferenceSourceType>('IN_CLOUD');
  
  // Modals state
  const [isTelemetryOpen, setIsTelemetryOpen] = useState(false);
  const [isMemoOpen, setIsMemoOpen] = useState(false);
  const [pitchMemo, setPitchMemo] = useState<PitchMemo | null>(null);
  const [isGeneratingMemo, setIsGeneratingMemo] = useState(false);

  // Chrome Prompt API readiness
  const [deviceModelStatus, setDeviceModelStatus] = useState<{
    supported: boolean;
    status: string;
  }>({ supported: false, status: 'checking' });

  // Real-time speech recognition hook
  const {
    isListening,
    transcript,
    interimText,
    startListening,
    stopListening,
    simulateSpeechSnippet,
    setTranscript
  } = useSpeechRecognition();

  // Metrics calculated via edge heuristics (sub-2ms)
  const [metrics, setMetrics] = useState<LiveMetrics>({
    wpm: 0,
    targetWpmMin: 130,
    targetWpmMax: 165,
    fillerWordCount: 0,
    fillerBreakdown: {},
    totalWords: 0,
    durationSeconds: 0,
    clarityScore: 100,
    pacingState: 'OPTIMAL'
  });

  // Track session timer
  const timerRef = useRef<any>(null);
  const lastProcessedTranscriptLen = useRef(0);

  // Sync theme class to document element
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
      root.classList.remove('light');
    } else {
      root.classList.add('light');
      root.classList.remove('dark');
    }
  }, [theme]);

  // Check Chrome Prompt API availability on mount
  useEffect(() => {
    checkDeviceModelAvailability().then((res) => {
      setDeviceModelStatus(res);
      if (res.supported) {
        setActiveInferenceSource('ON_DEVICE');
      } else {
        setActiveInferenceSource('IN_CLOUD');
      }
    });

    // Create session on load
    createSession("Live Pitch Co-Pilot Session").then(id => {
      setSessionId(id);
    });
  }, []);

  // Timer loop for active pitch
  useEffect(() => {
    if (isListening) {
      timerRef.current = setInterval(() => {
        setDurationSeconds((sec) => sec + 1);
      }, 1000);
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isListening]);

  // Analyze speech metrics whenever transcript or duration changes (Edge Heuristics)
  useEffect(() => {
    const nextMetrics = analyzeSpeechLocal(transcript, durationSeconds);
    setMetrics(nextMetrics);

    // Periodically trigger objection evaluation when a substantial new sentence arrives
    const newText = transcript.slice(lastProcessedTranscriptLen.current).trim();
    if (newText.length > 35 && !isAnalyzing) {
      lastProcessedTranscriptLen.current = transcript.length;
      handleTriggerInference(newText);
    }
  }, [transcript, durationSeconds]);

  // Telemetry handler
  const handleTelemetryEvent = (event: TelemetryEvent) => {
    setTelemetryLogs((prev) => [event, ...prev]);
    setActiveInferenceSource(event.inferenceSource);
    saveTelemetry(sessionId, event);
  };

  // Trigger Hybrid AI Inference for Battlecard
  const handleTriggerInference = async (chunkText: string) => {
    setIsAnalyzing(true);
    try {
      const card = await generateObjectionBattlecard(chunkText, handleTelemetryEvent);
      if (card) {
        setBattlecards((prev) => [card, ...prev]);
        saveBattlecard(sessionId, card);
      }
    } catch (err) {
      console.warn("Objection battlecard generation error:", err);
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Toggle Live Pitching
  const handleToggleLive = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  };

  // Simulate snippet for demo/testing
  const handleSimulateSnippet = () => {
    if (!isListening) {
      startListening();
    }
    simulateSpeechSnippet((chunk) => {
      // Direct instant inference on simulation chunk
      handleTriggerInference(chunk);
    });
  };

  // Generate Executive Post-Pitch Memo
  const handleGenerateMemo = async () => {
    setIsMemoOpen(true);
    setIsGeneratingMemo(true);

    const fullText = transcript.trim() || 
      "Judges, Spur is a real-time hybrid presentation co-pilot solving communication anxiety for 40M founders with Firebase AI Logic and edge pacing telemetry.";

    try {
      const memo = await generatePitchMemo(
        fullText,
        {
          averageWpm: metrics.wpm || 142,
          fillerCount: metrics.fillerWordCount,
          durationSec: durationSeconds || 95
        },
        handleTelemetryEvent
      );
      setPitchMemo(memo);
      saveMemo(sessionId, memo);
    } catch (err) {
      console.error("Error generating pitch memo:", err);
    } finally {
      setIsGeneratingMemo(false);
    }
  };

  // Simulate Edge Fallback Telemetry test
  const handleTestEdgeFallback = () => {
    const simEvent: TelemetryEvent = {
      id: "tel_sim_" + Date.now(),
      timestamp: Date.now(),
      action: "SIMULATED_ROUTING_FALLBACK",
      inferenceMode: "PREFER_ON_DEVICE",
      inferenceSource: "IN_CLOUD",
      latencyMs: 342,
      fallbackTriggered: true,
      notes: "On-device Nano absent -> Auto-recovered via Cloud Gemini 2.5 Flash in 342ms"
    };
    handleTelemetryEvent(simEvent);
  };

  return (
    <div className={`min-h-screen flex flex-col transition-colors duration-200 ${
      theme === 'dark' 
        ? 'bg-slate-950 text-slate-100' 
        : 'bg-slate-50 text-slate-900 light'
    }`}>
      {/* Top Navbar */}
      <Navbar
        theme={theme}
        setTheme={setTheme}
        isLive={isListening}
        onToggleLive={handleToggleLive}
        onRunDemo={handleSimulateSnippet}
        onGenerateMemo={handleGenerateMemo}
        onOpenBenchmark={() => setIsTelemetryOpen(true)}
        inferenceSource={activeInferenceSource}
        durationSeconds={durationSeconds}
      />

      {/* Main Cockpit Layout */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8">
        
        {/* Real-time Executive Metrics HUD (WPM, Fillers, Clarity, Volume) */}
        <MetricsBar metrics={metrics} />

        {/* Split Screen Stage: Teleprompter & Live Speech on Left | Adversarial Battlecards on Right */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* Left Column: Live Speech Stream (5 Cols) */}
          <div className="lg:col-span-5 h-[620px]">
            <Teleprompter
              transcript={transcript}
              interimText={interimText}
              isListening={isListening}
              currentWpm={metrics.wpm}
              onClear={() => {
                setTranscript('');
                lastProcessedTranscriptLen.current = 0;
              }}
            />
          </div>

          {/* Right Column: Adversarial Judge Battlecards Feed (7 Cols) */}
          <div className="lg:col-span-7 h-[620px] rounded-2xl border border-slate-800 bg-slate-900/60 light:border-slate-200 light:bg-white p-5 shadow-sm flex flex-col">
            <BattlecardsFeed
              battlecards={battlecards}
              isAnalyzing={isAnalyzing}
            />
          </div>

        </div>

      </main>

      {/* Telemetry & Hybrid AI Inspector Modal */}
      <TelemetryModal
        isOpen={isTelemetryOpen}
        onClose={() => setIsTelemetryOpen(false)}
        telemetryLogs={telemetryLogs}
        deviceModelStatus={deviceModelStatus}
        onTestEdgeFallback={handleTestEdgeFallback}
      />

      {/* Executive Post-Pitch Memo Modal */}
      <PitchMemoModal
        isOpen={isMemoOpen}
        onClose={() => setIsMemoOpen(false)}
        memo={pitchMemo}
        isLoading={isGeneratingMemo}
      />

      {/* Footer */}
      <footer className="border-t border-slate-800/80 light:border-slate-200 py-4 px-6 text-center text-xs text-slate-500 font-mono">
        Spur ⚡ Built with Firebase AI Logic (Hybrid Inference), Chrome Prompt API & Gemini 2.5 Flash for #BuildHybridAI 2026.
      </footer>
    </div>
  );
}
