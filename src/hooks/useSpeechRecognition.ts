import { useState, useEffect, useRef, useCallback } from 'react';

export interface SpeechEngineState {
  isListening: boolean;
  transcript: string;
  interimText: string;
  volume: number; // 0 to 100 decibel-normalized level
  audioData: Uint8Array;
  error: string | null;
  isSupported: boolean;
  wpmHistory: { time: number; wpm: number }[];
}

export function useStreamingSpeechRecognition() {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [interimText, setInterimText] = useState('');
  const [volume, setVolume] = useState(0);
  const [audioData, setAudioData] = useState<Uint8Array>(new Uint8Array(32));
  const [error, setError] = useState<string | null>(null);
  const [isSupported, setIsSupported] = useState(true);

  const recognitionRef = useRef<any>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const shouldBeListeningRef = useRef(false);

  // Initialize SpeechRecognition once
  useEffect(() => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setIsSupported(false);
      setError('Web Speech API is not supported in this browser. Please use Chrome.');
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
    recognition.lang = 'en-US';

    recognition.onresult = (event: any) => {
      let finalSegment = '';
      let interimSegment = '';

      for (let i = event.resultIndex; i < event.results.length; ++i) {
        const item = event.results[i];
        if (item.isFinal) {
          finalSegment += item[0].transcript + ' ';
        } else {
          interimSegment += item[0].transcript;
        }
      }

      if (finalSegment) {
        setTranscript((prev) => prev ? `${prev} ${finalSegment.trim()}` : finalSegment.trim());
        setInterimText('');
      } else {
        setInterimText(interimSegment);
      }
    };

    recognition.onerror = (event: any) => {
      // Ignore routine 'no-speech' silence events without dropping the mic
      if (event.error === 'no-speech') {
        return;
      }
      console.warn('SpeechRecognition error:', event.error);
      if (event.error === 'not-allowed') {
        setError('Microphone access denied. Please allow microphone permissions.');
        setIsListening(false);
        shouldBeListeningRef.current = false;
      }
    };

    // Auto-reconnect on end if user did not deliberately click stop
    recognition.onend = () => {
      if (shouldBeListeningRef.current) {
        try {
          recognition.start();
        } catch {
          // ignore already started conflict
        }
      } else {
        setIsListening(false);
      }
    };

    recognitionRef.current = recognition;

    return () => {
      shouldBeListeningRef.current = false;
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {}
      }
      stopAudioAnalysis();
    };
  }, []);

  // Web Audio API: Live Real-Time Frequency Analyser
  const startAudioAnalysis = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        }
      });
      mediaStreamRef.current = stream;

      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioContextClass();
      audioContextRef.current = ctx;

      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64; // Gives 32 frequency bins
      analyser.smoothingTimeConstant = 0.8;
      source.connect(analyser);
      analyserRef.current = analyser;

      const dataArray = new Uint8Array(analyser.frequencyBinCount);

      const updateAnalysis = () => {
        if (!analyserRef.current) return;
        analyserRef.current.getByteFrequencyData(dataArray);

        // Calculate average volume
        let sum = 0;
        for (let i = 0; i < dataArray.length; i++) {
          sum += dataArray[i];
        }
        const avg = Math.min(Math.round((sum / dataArray.length) / 255 * 100), 100);
        setVolume(avg);
        setAudioData(new Uint8Array(dataArray));

        animationFrameRef.current = requestAnimationFrame(updateAnalysis);
      };

      updateAnalysis();
    } catch (err) {
      console.warn("Could not start Web Audio analyser:", err);
    }
  };

  const stopAudioAnalysis = () => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    if (analyserRef.current) {
      analyserRef.current.disconnect();
      analyserRef.current = null;
    }
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    setVolume(0);
    setAudioData(new Uint8Array(32));
  };

  const startListening = useCallback(async () => {
    setError(null);
    shouldBeListeningRef.current = true;
    setIsListening(true);

    await startAudioAnalysis();

    if (recognitionRef.current) {
      try {
        recognitionRef.current.start();
      } catch (e) {
        console.warn("Speech recognition start issue:", e);
      }
    }
  }, []);

  const stopListening = useCallback(() => {
    shouldBeListeningRef.current = false;
    setIsListening(false);
    setInterimText('');

    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {}
    }
    stopAudioAnalysis();
  }, []);

  const clearTranscript = useCallback(() => {
    setTranscript('');
    setInterimText('');
  }, []);

  return {
    isListening,
    transcript,
    interimText,
    volume,
    audioData,
    error,
    isSupported,
    startListening,
    stopListening,
    clearTranscript,
    setTranscript,
  };
}
