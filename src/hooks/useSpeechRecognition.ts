import { useCallback, useEffect, useRef, useState } from 'react';

export interface RecognitionResult { isFinal: boolean; 0: { transcript: string }; }
interface RecognitionEvent { results: ArrayLike<RecognitionResult>; resultIndex: number; }
interface Recognizer {
  continuous: boolean; interimResults: boolean; maxAlternatives: number; lang: string;
  onresult: ((event: RecognitionEvent) => void) | null;
  onstart: (() => void) | null; onend: (() => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  start: (track?: MediaStreamTrack) => void; stop: () => void; abort: () => void;
}
type SpeechWindow = Window & { SpeechRecognition?: new () => Recognizer; webkitSpeechRecognition?: new () => Recognizer };

// Rebuild the result list for this run: final entries can recur in later events.
// Formatting changes whitespace/case/punctuation only, never the recognized words.
export function readSpeechResults(results: ArrayLike<RecognitionResult>) {
  const final: string[] = [], interim: string[] = [];
  for (let i = 0; i < results.length; i++) {
    const raw = results[i][0].transcript.replace(/\s+/g, ' ').trim();
    if (!raw) continue;
    if (results[i].isFinal) {
      const capitalized = raw[0].toLocaleUpperCase() + raw.slice(1);
      final.push(/[.!?,;:]$/.test(capitalized) ? capitalized : `${capitalized}.`);
    } else interim.push(raw);
  }
  return { final: final.join(' '), interim: interim.join(' ') };
}

export function useStreamingSpeechRecognition() {
  const [status, setStatus] = useState<'idle' | 'starting' | 'listening' | 'reconnecting' | 'stopping'>('idle');
  const [isListening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [interimText, setInterim] = useState('');
  const [volume, setVolume] = useState(0);
  const [audioData, setAudioData] = useState<Uint8Array>(new Uint8Array(32));
  const [error, setError] = useState<string | null>(null);
  const [language, setLanguage] = useState('en-US');
  const isSupported = typeof window !== 'undefined' && !!((window as SpeechWindow).SpeechRecognition || (window as SpeechWindow).webkitSpeechRecognition);
  const recognition = useRef<Recognizer | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const context = useRef<AudioContext | null>(null);
  const frame = useRef<number | null>(null);
  const restart = useRef<ReturnType<typeof setTimeout> | null>(null);
  const flush = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stopResolver = useRef<((text: string) => void) | null>(null);
  const stopPromise = useRef<Promise<string> | null>(null);
  const wanted = useRef(false);
  const generation = useRef(0);
  const finalText = useRef('');

  const releaseAudio = useCallback(() => {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = null;
    stream.current?.getTracks().forEach(track => track.stop()); stream.current = null;
    void context.current?.close().catch(() => {}); context.current = null;
    setVolume(0); setAudioData(new Uint8Array(32));
  }, []);
  const finish = useCallback(() => {
    if (restart.current !== null) clearTimeout(restart.current); restart.current = null;
    if (flush.current !== null) clearTimeout(flush.current); flush.current = null;
    recognition.current = null; releaseAudio(); setListening(false); setStatus('idle'); setInterim('');
    stopResolver.current?.(finalText.current); stopResolver.current = null; stopPromise.current = null;
  }, [releaseAudio]);

  const startListening = useCallback(async () => {
    if (wanted.current || stopPromise.current) return;
    const Constructor = (window as SpeechWindow).SpeechRecognition || (window as SpeechWindow).webkitSpeechRecognition;
    if (!Constructor) { setError('Speech recognition is unavailable. Open this app in a supported Chrome browser.'); return; }
    if (!navigator.mediaDevices?.getUserMedia) { setError('Microphone capture requires HTTPS or localhost and a supported browser.'); return; }
    wanted.current = true; const run = ++generation.current; setStatus('starting'); setError(null);
    try {
      const mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } });
      if (!wanted.current || run !== generation.current) { mic.getTracks().forEach(track => track.stop()); return; }
      stream.current = mic;
      // Audio visualization is optional and must not prevent transcription.
      try {
        const audio = new AudioContext(); context.current = audio; await audio.resume();
        if (!wanted.current || run !== generation.current) { mic.getTracks().forEach(track => track.stop()); void audio.close().catch(() => {}); return; }
        const analyser = audio.createAnalyser(); analyser.fftSize = 64; analyser.smoothingTimeConstant = 0.8;
        audio.createMediaStreamSource(mic).connect(analyser);
        const bins = new Uint8Array(analyser.frequencyBinCount);
        let lastFrame = 0;
        const draw = (time: number) => {
          if (run !== generation.current || !stream.current) return;
          if (time - lastFrame > 60) {
            analyser.getByteFrequencyData(bins); setAudioData(new Uint8Array(bins));
            setVolume(Math.round(bins.reduce((sum, value) => sum + value, 0) / bins.length / 255 * 100)); lastFrame = time;
          }
          frame.current = requestAnimationFrame(draw);
        };
        frame.current = requestAnimationFrame(draw);
      } catch { /* Recognition remains available without a visualizer. */ }
      let networkFailures = 0;
      const begin = () => {
        if (!wanted.current || run !== generation.current) return;
        const engine = new Constructor(); recognition.current = engine;
        const base = finalText.current;
        engine.continuous = true; engine.interimResults = true; engine.maxAlternatives = 1; engine.lang = language;
        engine.onstart = () => { if (run === generation.current && wanted.current) { setListening(true); setStatus('listening'); } };
        engine.onresult = event => {
          if (run !== generation.current || recognition.current !== engine) return;
          const parts = readSpeechResults(event.results);
          finalText.current = [base, parts.final].filter(Boolean).join(' ');
          setTranscript(finalText.current); setInterim(parts.interim); networkFailures = 0;
        };
        engine.onerror = event => {
          if (run !== generation.current || recognition.current !== engine) return;
          if (event.error === 'no-speech' || event.error === 'aborted') return;
          if (event.error === 'network' && ++networkFailures < 4) { setStatus('reconnecting'); return; }
          wanted.current = false;
          setError(event.error === 'not-allowed' || event.error === 'service-not-allowed'
            ? 'Microphone or speech-service access was denied. Allow access in browser settings, then retry.'
            : event.error === 'audio-capture' ? 'No microphone is available. Check your input device and retry.'
            : event.error === 'network' ? 'The speech service could not connect after several attempts. Check your connection and retry.'
            : `Speech recognition stopped (${event.error}). Check your language and microphone, then retry.`);
          try { engine.abort(); } catch { /* Already stopped. */ }
          finish();
        };
        engine.onend = () => {
          if (run !== generation.current || recognition.current !== engine) return;
          setInterim('');
          if (!wanted.current) { finish(); return; }
          setStatus('reconnecting');
          restart.current = setTimeout(begin, Math.min(4000, 350 * 2 ** networkFailures));
        };
        try {
          // Modern implementations accept the noise-constrained track. Older
          // implementations ignore it or reject it and use their own mic input.
          try { engine.start(mic.getAudioTracks()[0]); }
          catch (err) { if (err instanceof DOMException && err.name === 'InvalidStateError') throw err; engine.start(); }
        } catch (err) { wanted.current = false; setError(err instanceof Error ? err.message : 'Could not start speech recognition.'); finish(); }
      };
      begin();
    } catch (err) {
      if (run !== generation.current) return;
      wanted.current = false;
      setError(err instanceof DOMException && err.name === 'NotAllowedError' ? 'Microphone access denied. Allow access in browser settings and retry.' : 'Could not open your microphone. Check the input device and retry.');
      finish();
    }
  }, [language, finish, releaseAudio]);

  const stopListening = useCallback((): Promise<string> => {
    if (stopPromise.current) return stopPromise.current;
    wanted.current = false; setListening(false);
    if (restart.current !== null) clearTimeout(restart.current); restart.current = null;
    if (!recognition.current) { generation.current++; finish(); return Promise.resolve(finalText.current); }
    setStatus('stopping');
    const pending = new Promise<string>(resolve => { stopResolver.current = resolve; }); stopPromise.current = pending;
    const engine = recognition.current;
    flush.current = setTimeout(() => { generation.current++; try { engine.abort(); } catch {} finish(); }, 1500);
    try { engine.stop(); } catch { finish(); }
    return pending;
  }, [finish]);

  const clearTranscript = useCallback(() => {
    wanted.current = false; generation.current++;
    try { recognition.current?.abort(); } catch {}
    finalText.current = ''; setTranscript(''); setInterim(''); setError(null); finish();
  }, [finish]);
  useEffect(() => () => {
    wanted.current = false; generation.current++;
    if (restart.current !== null) clearTimeout(restart.current);
    if (flush.current !== null) clearTimeout(flush.current);
    try { recognition.current?.abort(); } catch {}
    stopResolver.current?.(finalText.current); releaseAudio();
  }, [releaseAudio]);

  return { status, isListening, transcript, interimText, volume, audioData, error, isSupported, language, setLanguage, startListening, stopListening, clearTranscript };
}
