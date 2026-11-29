import { useCallback, useEffect, useRef, useState } from 'react';
import { analyzeLivePitch, friendlyError } from '../lib/aiLogic';
import type { ArgumentDebtItem, Battlecard, TelemetryEvent } from '../types/pitch';

export function useLiveAnalysis(transcript: string, onTelemetry: (event: TelemetryEvent) => void) {
  const [battlecards, setCards] = useState<Battlecard[]>([]);
  const [debtItems, setDebts] = useState<ArgumentDebtItem[]>([]);
  const [status, setStatus] = useState<'idle' | 'waiting' | 'loading' | 'ready' | 'error'>('idle');
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);
  const cursor = useRef(0);
  const epoch = useRef(0);
  const busy = useRef(false);
  const pendingSince = useRef<number | null>(null);
  const request = useRef<AbortController | null>(null);
  const telemetry = useRef(onTelemetry);
  telemetry.current = onTelemetry;
  const reset = useCallback(() => {
    epoch.current++; request.current?.abort(); request.current = null; busy.current = false; cursor.current = 0; pendingSince.current = null;
    setCards([]); setDebts([]); setStatus('idle'); setError(null); setVersion(v => v + 1);
  }, []);
  useEffect(() => () => { epoch.current++; request.current?.abort(); }, []);
  useEffect(() => {
    const fresh = transcript.slice(cursor.current).trim();
    if (busy.current || error) return;
    if (fresh.length < 30) { setStatus(cursor.current > 0 && !fresh ? 'ready' : transcript ? 'waiting' : 'idle'); return; }
    pendingSince.current ??= performance.now();
    const delay = Math.max(0, Math.min(900, 4000 - (performance.now() - pendingSince.current)));
    setStatus('waiting');
    const timer = setTimeout(async () => {
      busy.current = true; setStatus('loading');
      const run = epoch.current;
      const end = transcript.length;
      const controller = new AbortController(); request.current = controller;
      // Keep context bounded while including the newest unprocessed words.
      const window = transcript.slice(Math.max(0, end - 6000));
      try {
        const result = await analyzeLivePitch(window, event => { if (run === epoch.current) telemetry.current(event); }, controller.signal);
        if (run !== epoch.current) return;
        cursor.current = end; pendingSince.current = null;
        setCards(prev => [...result.battlecards.filter(card => !prev.some(old => old.triggerQuote === card.triggerQuote && old.category === card.category)), ...prev].slice(0, 40));
        setDebts(prev => [...result.debts.filter(item => !prev.some(old => old.phrase === item.phrase)), ...prev].slice(0, 40));
        setStatus('ready');
      } catch (err) {
        if (run === epoch.current) { setError(friendlyError(err)); setStatus('error'); }
      } finally {
        if (run === epoch.current) { busy.current = false; request.current = null; setVersion(v => v + 1); }
      }
    }, delay);
    return () => clearTimeout(timer);
  }, [transcript, version, error]);
  const retry = useCallback(() => { setError(null); setVersion(v => v + 1); }, []);
  const resolve = useCallback((id: string) => setDebts(prev => prev.map(item => item.id === id ? { ...item, resolved: true, resolvedAt: Date.now() } : item)), []);
  return { battlecards, debtItems, status, error, retry, resolve, reset };
}
