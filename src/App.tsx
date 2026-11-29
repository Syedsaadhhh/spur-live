import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight, Sparkles } from 'lucide-react';
import { Navbar } from './components/Navbar';
import { MetricsBar } from './components/MetricsBar';
import { Teleprompter } from './components/Teleprompter';
import { BattlecardsFeed } from './components/BattlecardsFeed';
import { TelemetryModal } from './components/TelemetryModal';
import { PitchMemoModal } from './components/PitchMemoModal';
import { useStreamingSpeechRecognition } from './hooks/useSpeechRecognition';
import { usePitchTimer } from './hooks/usePitchTimer';
import { useLiveAnalysis } from './hooks/useLiveAnalysis';
import { analyzeSpeechLocal } from './lib/edgeHeuristics';
import { checkDeviceModelAvailability, friendlyError, generatePitchMemo, type MemoStage } from './lib/aiLogic';
import { appCheckError } from './lib/firebase';
import { createSession, saveBattlecard, saveTelemetry, saveMemo } from './lib/firestoreService';
import type { PitchMemo, TelemetryEvent, InferenceSourceType } from './types/pitch';

export default function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try { const saved = localStorage.getItem('spur-theme'); if (saved === 'light' || saved === 'dark') return saved; } catch {}
    return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  });
  const [sessionId, setSessionId] = useState(() => crypto.randomUUID());
  const [telemetryLogs, setTelemetryLogs] = useState<TelemetryEvent[]>([]);
  const [activeSource, setSource] = useState<InferenceSourceType | null>(null);
  const [isTelemetryOpen, setTelemetryOpen] = useState(false);
  const [isMemoOpen, setMemoOpen] = useState(false);
  const [pitchMemo, setPitchMemo] = useState<PitchMemo | null>(null);
  const [memoError, setMemoError] = useState<string | null>(null);
  const [isGeneratingMemo, setGeneratingMemo] = useState(false);
  const [memoStage, setMemoStage] = useState<MemoStage>('capture');
  const [deviceStatus, setDeviceStatus] = useState({ supported: false, status: 'checking' });
  const [syncError, setSyncError] = useState<string | null>(null);
  const speech = useStreamingSpeechRecognition();
  const timer = usePitchTimer(speech.isListening);
  const metrics = useMemo(() => analyzeSpeechLocal(speech.transcript, timer.seconds), [speech.transcript, timer.seconds]);
  const memoRequest = useRef<AbortController | null>(null);
  const memoEpoch = useRef(0);
  const memoBusy = useRef(false);
  const syncEnabled = import.meta.env.VITE_ENABLE_SESSION_SYNC !== 'false';
  const syncReady = useRef(false);
  const onTelemetry = useCallback((event: TelemetryEvent) => {
    setTelemetryLogs(prev => [event, ...prev].slice(0, 100)); setSource(event.inferenceSource);
    if (syncReady.current) void saveTelemetry(sessionId, event);
  }, [sessionId]);
  const analysis = useLiveAnalysis(speech.transcript, onTelemetry);
  const [history, setHistory] = useState<{ time: number; wpm: number }[]>([]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem('spur-theme', theme); } catch {}
  }, [theme]);
  useEffect(() => { let active = true; void checkDeviceModelAvailability().then(status => { if (active) setDeviceStatus(status); }); return () => { active = false; }; }, []);
  useEffect(() => {
    if (!syncEnabled || appCheckError) return;
    let active = true; syncReady.current = false;
    void createSession('Live Pitch Session', sessionId).then(() => { if (active) syncReady.current = true; }).catch(() => { if (active) setSyncError('Cloud session sync is unavailable. This session remains available in this tab.'); });
    return () => { active = false; syncReady.current = false; };
  }, [syncEnabled, sessionId]);
  useEffect(() => {
    if (speech.isListening && metrics.totalWords && timer.seconds > 0) setHistory(prev => [...prev.filter(point => point.time !== timer.seconds), { time: timer.seconds, wpm: metrics.wpm }].slice(-60));
  }, [timer.seconds, metrics.wpm, metrics.totalWords, speech.isListening]);
  useEffect(() => { if (syncReady.current) for (const card of analysis.battlecards.slice(0, 1)) void saveBattlecard(sessionId, card); }, [analysis.battlecards, sessionId]);
  useEffect(() => () => { memoEpoch.current++; memoRequest.current?.abort(); }, []);

  const clearSession = () => {
    memoEpoch.current++; memoRequest.current?.abort(); memoRequest.current = null; memoBusy.current = false;
    speech.clearTranscript(); timer.reset(); analysis.reset();
    setHistory([]); setPitchMemo(null); setMemoError(null); setGeneratingMemo(false); setMemoOpen(false);
    setTelemetryLogs([]); setSource(null); setSessionId(crypto.randomUUID()); setSyncError(null);
  };
  const generateMemo = async () => {
    if (memoBusy.current) { setMemoOpen(true); return; }
    memoBusy.current = true;
    const run = ++memoEpoch.current;
    const controller = new AbortController(); memoRequest.current = controller;
    setMemoOpen(true); setGeneratingMemo(true); setMemoError(null); setPitchMemo(null); setMemoStage('capture');
    timer.stop();
    try {
      const captured = await speech.stopListening();
      if (run !== memoEpoch.current) return;
      const seconds = timer.getSeconds();
      const capturedMetrics = analyzeSpeechLocal(captured, seconds);
      const memo = await generatePitchMemo(captured, {
        averageWpm: capturedMetrics.wpm, fillerCount: capturedMetrics.fillerWordCount, durationSec: seconds,
        topFillers: Object.entries(capturedMetrics.fillerBreakdown).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([word]) => word),
      }, sessionId, stage => { if (run === memoEpoch.current) setMemoStage(stage); }, onTelemetry, controller.signal);
      if (run !== memoEpoch.current) return;
      setPitchMemo(memo);
      if (syncReady.current) void saveMemo(sessionId, memo);
    } catch (err) { if (run === memoEpoch.current) setMemoError(friendlyError(err)); }
    finally { if (run === memoEpoch.current) { setGeneratingMemo(false); memoBusy.current = false; memoRequest.current = null; } }
  };

  return (
    <div className="app-shell">
      <Navbar theme={theme} setTheme={setTheme} isLive={speech.isListening} speechStatus={speech.status}
        disabled={!speech.isSupported || isGeneratingMemo} onToggleLive={() => speech.isListening || speech.status === 'starting' ? void speech.stopListening() : void speech.startListening()}
        onGenerateMemo={() => void generateMemo()} onOpenBenchmark={() => setTelemetryOpen(true)} inferenceSource={activeSource} durationSeconds={timer.seconds} />
      <main className="workspace">
        <section className="workspace-heading">
          <div><p className="eyebrow"><Sparkles size={14} /> THE REHEARSAL ROOM</p><h1>A sharper pitch starts here.</h1><p className="text-secondary">Find your rhythm. Pressure-test your story. Walk in ready.</p></div>
          <span className="session-label"><span className="status-dot" /> YOUR LIVE WORKSPACE <ArrowUpRight size={16} /></span>
        </section>
        {(speech.error || !speech.isSupported) && <div className="notice danger" role="alert">{speech.error || 'Speech recognition is unavailable in this browser. Please use a supported Chrome browser.'}</div>}
        {appCheckError && <div className="notice warning" role="status">{appCheckError}</div>}
        {syncError && <div className="notice warning" role="status">{syncError}</div>}
        <MetricsBar metrics={metrics} />
        <div className="cockpit-grid">
          <Teleprompter transcript={speech.transcript} interimText={speech.interimText} isListening={speech.isListening} status={speech.status}
            onClear={clearSession} currentWpm={metrics.wpm} history={history} audioData={speech.audioData} volume={speech.volume}
            language={speech.language} onLanguageChange={speech.setLanguage} />
          <BattlecardsFeed battlecards={analysis.battlecards} debtItems={analysis.debtItems} status={analysis.status} error={analysis.error}
            onRetry={analysis.retry} onResolveDebt={analysis.resolve} />
        </div>
        <footer className="workspace-footer"><span>Built for the moment before the room.</span><span>Speech may use your browser provider. AI analysis can use cloud Gemini.</span></footer>
      </main>
      <TelemetryModal isOpen={isTelemetryOpen} onClose={() => setTelemetryOpen(false)} telemetryLogs={telemetryLogs} deviceModelStatus={deviceStatus} />
      <PitchMemoModal isOpen={isMemoOpen} onClose={() => setMemoOpen(false)} memo={pitchMemo} isLoading={isGeneratingMemo} stage={memoStage}
        error={memoError} onRetry={() => void generateMemo()} transcript={speech.transcript} />
    </div>
  );
}
