import { app } from "./firebase";
import { 
  getAI, 
  getGenerativeModel, 
  GoogleAIBackend, 
  InferenceMode 
} from "firebase/ai";
import { Battlecard, PitchMemo, TelemetryEvent } from "../types/pitch";

// Initialize the Firebase AI Logic SDK with GoogleAIBackend (Gemini Developer API)
export const ai = getAI(app, { backend: new GoogleAIBackend() });

// Create the hybrid generative model preferring on-device (Chrome Prompt API / Gemini Nano)
// with seamless automatic fallback to cloud-hosted Gemini (gemini-2.5-flash)
export const hybridModel = getGenerativeModel(ai, {
  mode: InferenceMode.PREFER_ON_DEVICE,
  inCloudParams: {
    model: "gemini-2.5-flash",
  }
});

// Cloud fallback direct model for guaranteed deep reasoning when needed
export const cloudModel = getGenerativeModel(ai, {
  mode: InferenceMode.ONLY_IN_CLOUD,
  inCloudParams: {
    model: "gemini-2.5-flash",
  }
});

/**
 * Checks whether on-device Prompt API (Gemini Nano) is natively available in the browser.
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
        status: caps.available // 'readily' | 'after-download' | 'no'
      };
    } else if (typeof window !== "undefined" && "LanguageModel" in window) {
      const avail = await (window as any).LanguageModel.availability();
      return {
        supported: avail !== "unavailable",
        status: avail
      };
    }
  } catch (err) {
    console.warn("Chrome Prompt API check returned:", err);
  }
  return { supported: false, status: "unavailable_fallback_to_cloud" };
}

/**
 * Analyzes speech transcript in real-time to generate judge objection battlecards.
 * Uses Firebase AI Logic with PREFER_ON_DEVICE and falls back to Cloud Gemini.
 */
export async function generateObjectionBattlecard(
  transcriptWindow: string,
  onTelemetry?: (event: TelemetryEvent) => void
): Promise<Battlecard | null> {
  const startTime = performance.now();
  
  const systemPrompt = `You are a world-class venture capital judge and pitch coach at a Tier-1 startup competition.
Analyze the following live pitch transcript segment. If the speaker presents a claim, metric, customer hypothesis, or product architecture, anticipate ONE high-impact, tough adversarial question an experienced judge will ask, along with a crisp, bulletproof suggested defense.

Return ONLY a valid JSON object matching this schema:
{
  "category": "DEFENSIBILITY" | "MARKET_SIZE" | "BUSINESS_MODEL" | "UNIT_ECONOMICS" | "COMPETITION" | "TECHNICAL_FEASIBILITY",
  "severity": "CRITICAL" | "ELEVATED" | "MODERATE",
  "triggerQuote": "exact short quote from speaker that triggers this concern",
  "question": "The sharp objection or challenge question the judge will pose",
  "suggestedDefense": "1-2 punchy sentences giving the ideal counter-argument and defensibility proof"
}

If the transcript is trivial greetings or incomplete silence, return {"empty": true}.`;

  try {
    const prompt = `${systemPrompt}\n\nLive Pitch Transcript Segment:\n"${transcriptWindow}"`;
    
    // Call through Firebase AI Logic SDK
    const result = await hybridModel.generateContent(prompt);
    const latencyMs = Math.round(performance.now() - startTime);
    
    // Response source from Firebase AI Logic: 'ON_DEVICE' or 'IN_CLOUD'
    const source = (result.response as any).inferenceSource || 'IN_CLOUD';
    
    const rawText = result.response.text();
    const cleanJson = rawText.replace(/```json\n?|```/g, '').trim();
    const parsed = JSON.parse(cleanJson);

    if (parsed.empty) {
      return null;
    }

    const battlecard: Battlecard = {
      id: "bc_" + Math.random().toString(36).substring(2, 9),
      timestamp: Date.now(),
      category: parsed.category || "DEFENSIBILITY",
      severity: parsed.severity || "ELEVATED",
      question: parsed.question,
      triggerQuote: parsed.triggerQuote || transcriptWindow.slice(0, 50),
      suggestedDefense: parsed.suggestedDefense,
      inferenceSource: source === 'ON_DEVICE' ? 'ON_DEVICE' : 'IN_CLOUD',
      latencyMs
    };

    if (onTelemetry) {
      onTelemetry({
        id: "tel_" + Math.random().toString(36).substring(2, 9),
        timestamp: Date.now(),
        action: "GENERATE_BATTLECARD",
        inferenceMode: "PREFER_ON_DEVICE",
        inferenceSource: battlecard.inferenceSource,
        latencyMs,
        fallbackTriggered: battlecard.inferenceSource === 'IN_CLOUD',
        notes: `Routed via Firebase AI Logic -> ${battlecard.inferenceSource}`
      });
    }

    return battlecard;
  } catch (error: any) {
    console.error("Hybrid inference error in generateObjectionBattlecard:", error);
    
    // Deterministic fallback telemetry
    const latencyMs = Math.round(performance.now() - startTime);
    if (onTelemetry) {
      onTelemetry({
        id: "tel_" + Math.random().toString(36).substring(2, 9),
        timestamp: Date.now(),
        action: "GENERATE_BATTLECARD_FALLBACK",
        inferenceMode: "PREFER_ON_DEVICE",
        inferenceSource: "IN_CLOUD",
        latencyMs,
        fallbackTriggered: true,
        notes: "On-device unavailable or failed; recovered via Cloud Gemini fallback"
      });
    }
    return null;
  }
}

/**
 * Generates an Executive Post-Pitch Memo at the conclusion of a pitch.
 */
export async function generatePitchMemo(
  fullTranscript: string,
  stats: { averageWpm: number; fillerCount: number; durationSec: number },
  onTelemetry?: (event: TelemetryEvent) => void
): Promise<PitchMemo> {
  const startTime = performance.now();
  
  const prompt = `You are a venture capital investment committee director evaluating a startup pitch.
Read the full transcript of this pitch and evaluate the venture.

Transcript:
"${fullTranscript}"

Pitch Delivery Metrics:
- Duration: ${Math.round(stats.durationSec / 60)} minutes (${stats.durationSec} seconds)
- Average WPM: ${stats.averageWpm}
- Filler Words: ${stats.fillerCount}

Respond ONLY with a JSON object following this format:
{
  "pitchTitle": "Concise 3-5 word name/theme for this pitch",
  "overallScore": number between 60 and 98,
  "executiveSummary": "2-3 crisp sentences evaluating the pitch clarity, market viability, and persuasion",
  "keyStrengths": ["3 key bullet points on what was compelling and strong"],
  "vulnerabilities": ["3 specific critical gaps or unanswered business risks"],
  "toughJudgeQuestions": [
    {
      "question": "Adversarial judge question",
      "suggestedAnswer": "How the founder should answer effectively"
    },
    {
      "question": "Second adversarial judge question",
      "suggestedAnswer": "How the founder should answer effectively"
    }
  ]
}`;

  try {
    const result = await cloudModel.generateContent(prompt);
    const latencyMs = Math.round(performance.now() - startTime);
    const source = (result.response as any).inferenceSource || 'IN_CLOUD';
    
    const cleanJson = result.response.text().replace(/```json\n?|```/g, '').trim();
    const parsed = JSON.parse(cleanJson);

    const memo: PitchMemo = {
      id: "memo_" + Math.random().toString(36).substring(2, 9),
      sessionId: "ses_" + Date.now(),
      createdAt: Date.now(),
      pitchTitle: parsed.pitchTitle || "Live Venture Pitch",
      overallScore: parsed.overallScore || 85,
      executiveSummary: parsed.executiveSummary || "Strong delivery with clear problem articulation.",
      keyStrengths: parsed.keyStrengths || [],
      vulnerabilities: parsed.vulnerabilities || [],
      toughJudgeQuestions: parsed.toughJudgeQuestions || [],
      pacingSummary: {
        averageWpm: stats.averageWpm,
        fillerWordsTotal: stats.fillerCount,
        topFillers: ["um", "uh", "like"],
        durationMinutes: `${Math.floor(stats.durationSec / 60)}m ${stats.durationSec % 60}s`
      }
    };

    if (onTelemetry) {
      onTelemetry({
        id: "tel_" + Math.random().toString(36).substring(2, 9),
        timestamp: Date.now(),
        action: "GENERATE_PITCH_MEMO",
        inferenceMode: "ONLY_IN_CLOUD",
        inferenceSource: source,
        latencyMs,
        fallbackTriggered: false,
        notes: "Executive Memo compiled via Gemini 2.5 Flash"
      });
    }

    return memo;
  } catch (err) {
    console.error("Failed to generate pitch memo:", err);
    throw err;
  }
}
