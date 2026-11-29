import type { Battlecard, ArgumentDebtItem } from '../types/pitch';

export function parseJsonObject(raw: string): Record<string, unknown> {
  const cleaned = raw.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  let value: unknown;
  try { value = JSON.parse(cleaned); }
  catch { throw new Error('The model returned malformed JSON. Your transcript is safe. Please retry.'); }
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('The model response must be a JSON object. Please retry.');
  return value as Record<string, unknown>;
}

export function text(value: unknown, field: string): string {
  if (typeof value !== 'string' || !value.trim() || value.length > 8000) throw new Error(`The model response has an invalid ${field}. Please retry.`);
  return value.trim();
}
export function textList(value: unknown, field: string): string[] {
  if (!Array.isArray(value) || value.length > 12) throw new Error(`The model response has an invalid ${field}. Please retry.`);
  return value.map(item => text(item, field));
}
export function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('The model returned an invalid item. Please retry.');
  return value as Record<string, unknown>;
}
function member<T extends string>(value: unknown, values: readonly T[], field: string): T {
  if (!values.includes(value as T)) throw new Error(`The model returned an invalid ${field}. Please retry.`);
  return value as T;
}
function exactQuote(value: unknown, transcript: string): string {
  const quote = text(value, 'source quote');
  const normalized = (s: string) => s.replace(/\s+/g, ' ').trim();
  if (!normalized(transcript).includes(normalized(quote))) throw new Error('The model quoted words absent from this transcript. Please retry.');
  return quote;
}
export function validateLive(raw: string, transcript: string) {
  const parsed = parseJsonObject(raw);
  if (!Array.isArray(parsed.battlecards) || !Array.isArray(parsed.debts) || parsed.battlecards.length > 3 || parsed.debts.length > 5) throw new Error('The model returned an invalid live analysis. Please retry.');
  const battlecards = parsed.battlecards.map(item => {
    const p = object(item);
    return {
      category: member<Battlecard['category']>(p.category, ['DEFENSIBILITY', 'MARKET_SIZE', 'BUSINESS_MODEL', 'UNIT_ECONOMICS', 'COMPETITION', 'TECHNICAL_FEASIBILITY'], 'category'),
      severity: member<Battlecard['severity']>(p.severity, ['CRITICAL', 'ELEVATED', 'MODERATE'], 'severity'),
      triggerQuote: exactQuote(p.triggerQuote, transcript), question: text(p.question, 'question'), suggestedDefense: text(p.suggestedDefense, 'suggested defense'),
    };
  });
  const debts = parsed.debts.map(item => {
    const p = object(item);
    return {
      type: member<ArgumentDebtItem['type']>(p.type, ['UNANSWERED_QUESTION', 'UNSUBSTANTIATED_CLAIM'], 'argument type'),
      phrase: exactQuote(p.phrase, transcript), detectedQuestion: text(p.detectedQuestion, 'open question'),
    };
  });
  return { battlecards, debts };
}
export function validateMemo(raw: string) {
  const p = parseJsonObject(raw);
  if (typeof p.overallScore !== 'number' || !Number.isFinite(p.overallScore) || p.overallScore < 0 || p.overallScore > 100) throw new Error('The model returned an invalid readiness score. Please retry.');
  if (!Array.isArray(p.toughJudgeQuestions) || p.toughJudgeQuestions.length > 12) throw new Error('The model returned invalid judge questions. Please retry.');
  return {
    pitchTitle: text(p.pitchTitle, 'title'), overallScore: Math.round(p.overallScore),
    executiveSummary: text(p.executiveSummary, 'summary'),
    keyStrengths: textList(p.keyStrengths, 'strengths'), vulnerabilities: textList(p.vulnerabilities, 'vulnerabilities'),
    toughJudgeQuestions: p.toughJudgeQuestions.map(item => { const q = object(item); return { question: text(q.question, 'question'), suggestedAnswer: text(q.suggestedAnswer, 'suggested answer') }; }),
  };
}
