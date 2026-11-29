export type InferenceSourceType = 'ON_DEVICE' | 'IN_CLOUD' | 'EDGE_HEURISTIC';

export type ObjectionsCategory = 
  | 'DEFENSIBILITY' 
  | 'MARKET_SIZE' 
  | 'BUSINESS_MODEL' 
  | 'UNIT_ECONOMICS' 
  | 'COMPETITION' 
  | 'TECHNICAL_FEASIBILITY';

export type SeverityLevel = 'CRITICAL' | 'ELEVATED' | 'MODERATE';

export interface Battlecard {
  id: string;
  timestamp: number;
  category: ObjectionsCategory;
  severity: SeverityLevel;
  question: string;
  triggerQuote: string;
  suggestedDefense: string;
  inferenceSource: InferenceSourceType;
  latencyMs: number;
}

export interface ArgumentDebtItem {
  id: string;
  timestamp: number;
  type: 'UNANSWERED_QUESTION' | 'UNSUBSTANTIATED_CLAIM';
  phrase: string;
  detectedQuestion: string;
  resolved: boolean;
  resolvedAt?: number;
  elapsedSec: number;
}

export interface LiveMetrics {
  wpm: number;
  targetWpmMin: number;
  targetWpmMax: number;
  fillerWordCount: number;
  fillerBreakdown: Record<string, number>;
  totalWords: number;
  durationSeconds: number;
  clarityScore: number; // 0 - 100
  pacingState: 'TOO_SLOW' | 'OPTIMAL' | 'TOO_FAST';
}

export interface PitchMemo {
  id: string;
  sessionId: string;
  createdAt: number;
  overallScore: number;
  pitchTitle: string;
  executiveSummary: string;
  keyStrengths: string[];
  vulnerabilities: string[];
  toughJudgeQuestions: {
    question: string;
    suggestedAnswer: string;
  }[];
  pacingSummary: {
    averageWpm: number;
    fillerWordsTotal: number;
    topFillers: string[];
    durationMinutes: string;
  };
}

export interface TelemetryEvent {
  id: string;
  timestamp: number;
  action: string;
  inferenceMode: string;
  inferenceSource: InferenceSourceType;
  latencyMs: number;
  fallbackTriggered: boolean;
  notes?: string;
}

export interface PitchSession {
  id: string;
  userId?: string;
  title: string;
  createdAt: number;
  status: 'IDLE' | 'LIVE' | 'PAUSED' | 'COMPLETED';
  durationSeconds: number;
  finalMetrics?: LiveMetrics;
  transcriptHistory: string[];
}
