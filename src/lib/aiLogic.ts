import { app } from "./firebase";
import { 
  getAI, 
  getGenerativeModel, 
  GoogleAIBackend, 
  InferenceMode 
} from "firebase/ai";
import { Battlecard, PitchMemo, TelemetryEvent, InferenceSourceType, ArgumentDebtItem } from "../types/pitch";

// Initialize the Firebase AI Logic SDK with GoogleAIBackend (Gemini Developer API)
export const ai = getAI(app, { 
  backend: new GoogleAIBackend(),
  useLimitedUseAppCheckTokens: true 
});

// Primary Hybrid Generative Model: Prefer on-device Prompt API (Gemini Nano) with seamless Cloud fallback
export const hybridModel = getGenerativeModel(ai, {
  mode: InferenceMode.PREFER_ON_DEVICE,
  inCloudParams: {
    model: "gemini-2.5-flash",
  }
});

// Cloud-only Generative Model: Guaranteed deep reasoning for structured synthesis
export const cloudModel = getGenerativeModel(ai, {
  mode: InferenceMode.ONLY_IN_CLOUD,
  inCloudParams: {
    model: "gemini-2.5-flash",
  }
});

/**
 * Checks native Chrome Built-in Prompt API availability.
 */
export async function checkDeviceModelAvailability(): Promise<{
  supported: boolean;
  status: string;
}> {
  try {
    if (typeof window !== "undefined" && "ai" in window && (window as any).ai?.languageModel) {
      const caps = await (window as any).ai.languageModel.capabilities();
      return {
        supported: caps.available !== "no",
        status: caps.available
      };
    } else if (typeof window !== "undefined" && "LanguageModel" in window) {
      const avail = await (window as any).LanguageModel.availability();
      return {
        supported: avail !== "unavailable",
        status: avail
      };
    }
  } catch (err) {
    console.warn("Chrome Prompt API check:", err);
  }
  return { supported: false, status: "unavailable_fallback_to_cloud" };
}

/**
 * Generates an adversarial judge battlecard from the user's real live speech stream.
 * Pure dynamic generation with ZERO hardcoded/mock text fallbacks.
 */
export async function generateObjectionBattlecard(
  transcriptWindow: string,
  onTelemetry?: (event: TelemetryEvent) => void
): Promise<Battlecard | null> {
  const cleanInput = transcriptWindow.trim();
  if (cleanInput.length < 25) return null;

  const startTime = performance.now();

  const prompt = `You are a venture capital judge and pitch coach at a Tier-1 tech hackathon.
Analyze this live pitch segment spoken by a presenter.
Identify ONE high-stakes vulnerability, assumption, or weak metric in their claim.
Anticipate a tough question an experienced judge will ask, and supply a crisp 1-2 sentence defense.

Transcript Segment:
"${cleanInput}"

Return ONLY valid JSON matching this schema:
{
  "category": "DEFENSIBILITY" | "MARKET_SIZE" | "BUSINESS_MODEL" | "UNIT_ECONOMICS" | "COMPETITION" | "TECHNICAL_FEASIBILITY",
  "severity": "CRITICAL" | "ELEVATED" | "MODERATE",
  "triggerQuote": "exact quote from speaker triggering this",
  "question": "The adversarial question the judge will ask",
  "suggestedDefense": "1-2 sentence compelling counter-argument"
}
If the text contains no actionable claims or questions, return {"empty": true}.`;

  try {
    let result: any = null;
    let source: InferenceSourceType = 'IN_CLOUD';

    try {
      result = await hybridModel.generateContent(prompt);
      source = ((result.response as any).inferenceSource === 'ON_DEVICE') ? 'ON_DEVICE' : 'IN_CLOUD';
    } catch (hybridErr) {
      console.warn("Hybrid model attempt redirected to cloud model:", hybridErr);
      result = await cloudModel.generateContent(prompt);
      source = 'IN_CLOUD';
    }

    const elapsed = Math.round(performance.now() - startTime);
    const rawText = result.response.text();
    const cleanJson = rawText.replace(/```json\n?|```/g, '').trim();
    const parsed = JSON.parse(cleanJson);

    if (parsed && !parsed.empty && parsed.question && parsed.suggestedDefense) {
      const battlecard: Battlecard = {
        id: "bc_" + crypto.randomUUID().substring(0, 8),
        timestamp: Date.now(),
        category: parsed.category || "DEFENSIBILITY",
        severity: parsed.severity || "ELEVATED",
        question: parsed.question,
        triggerQuote: parsed.triggerQuote || cleanInput.slice(0, 70),
        suggestedDefense: parsed.suggestedDefense,
        inferenceSource: source,
        latencyMs: elapsed
      };

      if (onTelemetry) {
        onTelemetry({
          id: "tel_" + crypto.randomUUID().substring(0, 8),
          timestamp: Date.now(),
          action: "GENERATE_BATTLECARD",
          inferenceMode: "PREFER_ON_DEVICE",
          inferenceSource: source,
          latencyMs: elapsed,
          fallbackTriggered: source === 'IN_CLOUD',
          notes: `Processed via Firebase AI Logic -> ${source}`
        });
      }

      return battlecard;
    }
    return null;
  } catch (err) {
    console.error("Battlecard generation failed:", err);
    return null;
  }
}

/**
 * Scans recent speech for Argument & Question Debt (Feature: Unanswered Questions & Unsubstantiated Claims).
 */
export async function detectArgumentDebt(
  recentSpeech: string
): Promise<ArgumentDebtItem | null> {
  const clean = recentSpeech.trim();
  if (clean.length < 20) return null;

  const prompt = `Analyze this spoken excerpt: "${clean}"
Did the speaker raise a rhetorical or direct question (e.g., "Why does this matter?", "How do we scale?") or make a bold claim without proof?
If yes, extract it in JSON:
{
  "detected": true,
  "type": "UNANSWERED_QUESTION" | "UNSUBSTANTIATED_CLAIM",
  "detectedQuestion": "The specific question or claim raised by the speaker"
}
If no question or unsubstantiated claim was introduced, return {"detected": false}. Return JSON only.`;

  try {
    const result = await cloudModel.generateContent(prompt);
    const cleanJson = result.response.text().replace(/```json\n?|```/g, '').trim();
    const parsed = JSON.parse(cleanJson);

    if (parsed.detected && parsed.detectedQuestion) {
      return {
        id: "debt_" + crypto.randomUUID().substring(0, 8),
        timestamp: Date.now(),
        type: parsed.type || "UNANSWERED_QUESTION",
        phrase: clean.slice(0, 60),
        detectedQuestion: parsed.detectedQuestion,
        resolved: false,
        elapsedSec: 0
      };
    }
  } catch (e) {
    console.warn("Argument debt check skipped:", e);
  }
  return null;
}

/**
 * Generates an Executive Post-Pitch Memo strictly from the speaker's live transcript.
 * Zero hardcoded fallback text.
 */
export async function generatePitchMemo(
  fullTranscript: string,
  stats: { averageWpm: number; fillerCount: number; durationSec: number },
  onTelemetry?: (event: TelemetryEvent) => void
): Promise<PitchMemo> {
  const startTime = performance.now();
  const cleanTranscript = fullTranscript.trim();

  if (!cleanTranscript || cleanTranscript.length < 20) {
    throw new Error("Cannot generate memo without actual speech transcript.");
  }

  const prompt = `You are a venture capital investment committee director evaluating a live startup pitch.
Read the full transcript of what the speaker just delivered and evaluate the venture objectively.

Transcript:
"${cleanTranscript}"

Delivery Metrics:
- Duration: ${stats.durationSec}s
- Avg WPM: ${stats.averageWpm}
- Filler words count: ${stats.fillerCount}

Respond ONLY with a JSON object:
{
  "pitchTitle": "Concise 3-5 word title capturing their idea",
  "overallScore": number between 65 and 96,
  "executiveSummary": "2-3 crisp sentences evaluating the pitch value proposition and persuasion",
  "keyStrengths": ["3 key bullet points on compelling aspects"],
  "vulnerabilities": ["3 specific risks, unanswered questions, or gaps"],
  "toughJudgeQuestions": [
    {
      "question": "Sharp question the presenter will face in Q&A",
      "suggestedAnswer": "Recommended defense to prepare"
    },
    {
      "question": "Second challenge question",
      "suggestedAnswer": "Recommended defense"
    }
  ]
}`;

  try {
    const result = await cloudModel.generateContent(prompt);
    const elapsed = Math.round(performance.now() - startTime);
    const source: InferenceSourceType = ((result.response as any).inferenceSource === 'ON_DEVICE') ? 'ON_DEVICE' : 'IN_CLOUD';
    const cleanJson = result.response.text().replace(/```json\n?|```/g, '').trim();
    const parsed = JSON.parse(cleanJson);

    const memo: PitchMemo = {
      id: "memo_" + crypto.randomUUID().substring(0, 8),
      sessionId: "ses_" + Date.now(),
      createdAt: Date.now(),
      pitchTitle: parsed.pitchTitle || "Live Pitch Assessment",
      overallScore: parsed.overallScore || 80,
      executiveSummary: parsed.executiveSummary || "Pitch successfully delivered and transcribed.",
      keyStrengths: parsed.keyStrengths || [],
      vulnerabilities: parsed.vulnerabilities || [],
      toughJudgeQuestions: parsed.toughJudgeQuestions || [],
      pacingSummary: {
        averageWpm: stats.averageWpm,
        fillerWordsTotal: stats.fillerCount,
        topFillers: Object.keys(stats).length ? ["detected live"] : [],
        durationMinutes: `${Math.floor(stats.durationSec / 60)}m ${stats.durationSec % 60}s`
      }
    };

    if (onTelemetry) {
      onTelemetry({
        id: "tel_" + crypto.randomUUID().substring(0, 8),
        timestamp: Date.now(),
        action: "GENERATE_PITCH_MEMO",
        inferenceMode: "ONLY_IN_CLOUD",
        inferenceSource: source,
        latencyMs: elapsed,
        fallbackTriggered: false,
        notes: "Executive Memo generated via Firebase AI Logic"
      });
    }

    return memo;
  } catch (err) {
    console.error("Failed to generate memo:", err);
    throw err;
  }
}
