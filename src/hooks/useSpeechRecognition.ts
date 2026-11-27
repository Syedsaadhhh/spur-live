import { useState, useEffect, useRef, useCallback } from 'react';
import { COMMON_FILLERS } from '../lib/edgeHeuristics';

// Sample pitch script for judges or offline testing
export const DEMO_PITCH_SNIPPETS = [
  "Good morning judges, we are building Spur, the real-time presentation co-pilot.",
  "Uh, you know, pitching is high-stakes and most founders literally lose the room in the first two minutes.",
  "We are targeting the 40 million knowledge workers, and uh, our unit economics show an 82% gross margin.",
  "Basically, unlike static teleprompters, our hybrid engine anticipates judge objections in real time using Firebase AI Logic.",
  "Even if Google or Microsoft build this, our edge architecture and proprietary battlecard graphs give us an unbreakable moat.",
  "We are raising a $1.5 million seed round to capture the developer and founder market, so yeah, let's open for questions."
];

export function useSpeechRecognition() {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [interimText, setInterimText] = useState('');
  const [isSupported, setIsSupported] = useState(true);
  const recognitionRef = useRef<any>(null);
  const simulationTimerRef = useRef<any>(null);
  const snippetIndexRef = useRef(0);

  useEffect(() => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setIsSupported(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    recognition.onresult = (event: any) => {
      let finalTranscript = '';
      let currentInterim = '';

      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          finalTranscript += event.results[i][0].transcript + ' ';
        } else {
          currentInterim += event.results[i][0].transcript;
        }
      }

      if (finalTranscript) {
        setTranscript((prev) => prev + finalTranscript);
      }
      setInterimText(currentInterim);
    };

    recognition.onerror = (event: any) => {
      console.warn('Speech recognition event:', event.error);
    };

    recognition.onend = () => {
      if (isListening) {
        try {
          recognition.start();
        } catch (e) {
          // ignore restart clash
        }
      }
    };

    recognitionRef.current = recognition;

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      if (simulationTimerRef.current) {
        clearInterval(simulationTimerRef.current);
      }
    };
  }, [isListening]);

  const startListening = useCallback(() => {
    setTranscript('');
    setInterimText('');
    setIsListening(true);
    if (recognitionRef.current) {
      try {
        recognitionRef.current.start();
      } catch (err) {
        console.warn('Could not start live mic, falling back to simulated stream:', err);
      }
    }
  }, []);

  const stopListening = useCallback(() => {
    setIsListening(false);
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {
        // ignore
      }
    }
    if (simulationTimerRef.current) {
      clearInterval(simulationTimerRef.current);
      simulationTimerRef.current = null;
    }
  }, []);

  const simulateSpeechSnippet = useCallback((onChunkAdded?: (chunk: string) => void) => {
    const index = snippetIndexRef.current % DEMO_PITCH_SNIPPETS.length;
    const snippet = DEMO_PITCH_SNIPPETS[index];
    snippetIndexRef.current++;

    setTranscript((prev) => {
      const next = prev ? `${prev} ${snippet}` : snippet;
      return next;
    });

    if (onChunkAdded) {
      onChunkAdded(snippet);
    }
  }, []);

  return {
    isListening,
    transcript,
    interimText,
    isSupported,
    startListening,
    stopListening,
    simulateSpeechSnippet,
    setTranscript
  };
}
