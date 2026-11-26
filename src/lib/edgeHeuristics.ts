import { LiveMetrics } from "../types/pitch";

export const COMMON_FILLERS = [
  "um", "uh", "like", "you know", "basically", 
  "literally", "actually", "sort of", "kind of", "so yeah"
];

/**
 * Analyzes raw transcript text locally in under 2ms to extract pacing metrics and filler words.
 */
export function analyzeSpeechLocal(
  transcript: string,
  durationSeconds: number
): LiveMetrics {
  const words = transcript
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(w => w.length > 0);

  const totalWords = words.length;
  
  // Calculate Words Per Minute (WPM)
  const durationMinutes = Math.max(durationSeconds / 60, 0.05);
  const wpm = Math.round(totalWords / durationMinutes);

  // Pacing status (Optimal conversational pitch speed is 130 - 165 WPM)
  let pacingState: 'TOO_SLOW' | 'OPTIMAL' | 'TOO_FAST' = 'OPTIMAL';
  if (wpm < 120 && durationSeconds > 10) {
    pacingState = 'TOO_SLOW';
  } else if (wpm > 175) {
    pacingState = 'TOO_FAST';
  }

  // Count filler words
  const fillerBreakdown: Record<string, number> = {};
  let fillerWordCount = 0;

  // Single word checks
  for (const word of words) {
    const clean = word.replace(/[^a-z]/g, "");
    if (["um", "uh", "like", "basically", "literally", "actually"].includes(clean)) {
      fillerBreakdown[clean] = (fillerBreakdown[clean] || 0) + 1;
      fillerWordCount++;
    }
  }

  // Multi-word phrase checks
  const lowerTranscript = transcript.toLowerCase();
  for (const phrase of ["you know", "sort of", "kind of", "so yeah"]) {
    const matches = lowerTranscript.split(phrase).length - 1;
    if (matches > 0) {
      fillerBreakdown[phrase] = matches;
      fillerWordCount += matches;
    }
  }

  // Calculate delivery clarity score (100 - penalties for pacing & excessive fillers)
  const fillerRatio = totalWords > 0 ? (fillerWordCount / totalWords) * 100 : 0;
  let clarityPenalty = Math.min(fillerRatio * 8, 40);
  
  if (pacingState !== 'OPTIMAL' && durationSeconds > 15) {
    clarityPenalty += 15;
  }
  
  const clarityScore = Math.max(Math.round(100 - clarityPenalty), 45);

  return {
    wpm,
    targetWpmMin: 130,
    targetWpmMax: 165,
    fillerWordCount,
    fillerBreakdown,
    totalWords,
    durationSeconds,
    clarityScore,
    pacingState
  };
}
