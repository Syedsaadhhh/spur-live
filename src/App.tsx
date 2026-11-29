import React, { useState, useEffect, useRef } from 'react';
import { Navbar } from './components/Navbar';
import { MetricsBar } from './components/MetricsBar';
import { Teleprompter } from './components/Teleprompter';
import { BattlecardsFeed } from './components/BattlecardsFeed';
import { TelemetryModal } from './components/TelemetryModal';
import { PitchMemoModal } from './components/PitchMemoModal';
import { useStreamingSpeechRecognition } from './hooks/useSpeechRecognition';
import { analyzeSpeechLocal } from './lib/edgeHeuristics';
import { 
  checkDeviceModelAvailability, 
  generateObjectionBattlecard, 
  generatePitchMemo,
  detectArgumentDebt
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
  InferenceSourceType,
  ArgumentDebtItem
} from './types/pitch';

export default function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [sessionId, setSessionId] = useState<string>(() => "ses_" + crypto.randomUUID().substring(0, 8));
  const [durationSeconds, setDurationSeconds] = useState(0);
  const [battlecards, setBattlecards] = useState<Battlecard[]>([]);
  const [debtItems, setDebtItems] = useState<ArgumentDebtItem[]>([]);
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

  // Streaming speech recognition engine with live Web Audio analysis
  const {
    isListening,
    transcript,
    interimText,
    volume,
    audioData,
    error: speechError,
    startListening,
    stopListening,
    clearTranscript,
  } = useStreamingSpeechRecognition();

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

  const timerRef = useRef<any>(null);
  const lastProcessedTranscriptLen = useRef(0);
  const lastDebtTranscriptLen = useRef(0);
  const isAnalyzingDebtRef = useRef(false);

  // Sync theme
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

    createSession("Live Pitch Session").then(id => {
      if (id) setSessionId(id);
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

  // Telemetry event handler
  const handleTelemetryEvent = (event: TelemetryEvent) => {
    setTelemetryLogs((prev) => [event, ...prev]);
    setActiveInferenceSource(event.inferenceSource);
    saveTelemetry(sessionId, event);
  };

  // Trigger real-time inference on new speech segments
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

  // Trigger argument debt detector
  const handleTriggerDebtCheck = async (chunkText: string) => {
    if (isAnalyzingDebtRef.current) return;
    isAnalyzingDebtRef.current = true;
    try {
      const debt = await detectArgumentDebt(chunkText);
      if (debt) {
        setDebtItems((prev) => [debt, ...prev]);
      }
    } finally {
      isAnalyzingDebtRef.current = false;
    }
  };

  // Analyze speech metrics whenever transcript or duration changes
  useEffect(() => {
    const nextMetrics = analyzeSpeechLocal(transcript, durationSeconds);
    setMetrics(nextMetrics);

    // Periodically trigger objection evaluation when a substantial new sentence arrives (> 30 characters)
    const newText = transcript.slice(lastProcessedTranscriptLen.current).trim();
    if (newText.length > 30 && !isAnalyzing) {
      lastProcessedTranscriptLen.current = transcript.length;
      handleTriggerInference(newText);
    }

    // Trigger Argument Debt detection every ~40 characters of fresh speech
    const debtChunk = transcript.slice(lastDebtTranscriptLen.current).trim();
    if (debtChunk.length > 40 && !isAnalyzingDebtRef.current) {
      lastDebtTranscriptLen.current = transcript.length;
      handleTriggerDebtCheck(debtChunk);
    }
  }, [transcript, durationSeconds]);

  // Toggle Live Pitching
  const handleToggleLive = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  };

  // Resolve an argument debt item
  const handleResolveDebt = (id: string) => {
    setDebtItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, resolved: true, resolvedAt: Date.now() } : item
      )
    );
  };

  // Generate Executive Post-Pitch Memo
  const handleGenerateMemo = async () => {
    if (!transcript.trim()) {
      alert("Please start speaking to record a pitch transcript before generating a memo.");
      return;
    }

    setIsMemoOpen(true);
    setIsGeneratingMemo(true);

    try {
      const memo = await generatePitchMemo(
        transcript.trim(),
        {
          averageWpm: metrics.wpm || 140,
          fillerCount: metrics.fillerWordCount,
          durationSec: durationSeconds || 60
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
        onRunDemo={() => {}}
        onGenerateMemo={handleGenerateMemo}
        onOpenBenchmark={() => setIsTelemetryOpen(true)}
        inferenceSource={activeInferenceSource}
        durationSeconds={durationSeconds}
      />

      {/* Main Cockpit Layout */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 flex flex-col gap-6">
        
        {/* Error notification banner if microphone is blocked */}
        {speechError && (
          <div className="p-3 rounded-xl border border-rose-500/30 bg-rose-950/30 text-rose-300 text-xs flex items-center justify-between">
            <span>{speechError}</span>
          </div>
        )}

        {/* 1. Real-time Metrics HUD Bar */}
        <MetricsBar metrics={metrics} />

        {/* 2. Dual-Column Cockpit: Live Teleprompter Stream & Battlecards Feed */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          
          {/* Left Column: Live Speech Stream (7 Cols) */}
          <div className="lg:col-span-7 flex flex-col">
            <Teleprompter
              transcript={transcript}
              interimText={interimText}
              isListening={isListening}
              onClear={clearTranscript}
              currentWpm={metrics.wpm}
              audioData={audioData}
              volume={volume}
            />
          </div>

          {/* Right Column: Live Adversarial Battlecards & Debt Radar (5 Cols) */}
          <div className="lg:col-span-5 flex flex-col rounded-2xl border border-slate-800 bg-slate-900/60 light:border-slate-200 light:bg-white p-5 shadow-sm">
            <BattlecardsFeed
              battlecards={battlecards}
              debtItems={debtItems}
              isAnalyzing={isAnalyzing}
              onResolveDebt={handleResolveDebt}
            />
          </div>
        </div>
      </main>

      {/* Telemetry Inspector Modal */}
      <TelemetryModal
        isOpen={isTelemetryOpen}
        onClose={() => setIsTelemetryOpen(false)}
        telemetryLogs={telemetryLogs}
        deviceModelStatus={deviceModelStatus}
        onTestEdgeFallback={() => {}}
      />

      {/* Executive Pitch Memo Modal */}
      <PitchMemoModal
        isOpen={isMemoOpen}
        onClose={() => setIsMemoOpen(false)}
        memo={pitchMemo}
        isLoading={isGeneratingMemo}
      />
    </div>
  );
}
