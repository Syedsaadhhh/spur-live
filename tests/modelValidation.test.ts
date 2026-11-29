import { describe, expect, it } from 'vitest';
import { parseJsonObject, validateLive, validateMemo } from '../src/lib/modelValidation';
const memo = { pitchTitle: 'Tools for founders', overallScore: 0, executiveSummary: 'Insufficient detail.', keyStrengths: [], vulnerabilities: ['No customer evidence.'], toughJudgeQuestions: [{ question: 'Who pays?', suggestedAnswer: 'Prepare customer evidence.' }] };
describe('model response validation', () => {
  it('accepts fenced JSON and a genuine score of zero without replacing it', () => { expect(validateMemo('```json\r\n' + JSON.stringify(memo) + '\r\n```').overallScore).toBe(0); });
  it.each(['', '{bad', '[]', 'null', '"text"', '{"a":1} trailing'])('rejects malformed/non-object JSON: %s', raw => { expect(() => parseJsonObject(raw)).toThrow(); });
  it.each([{ overallScore: 101 }, { overallScore: -1 }, { overallScore: '80' }, { keyStrengths: 'good' }, { vulnerabilities: [1] }, { toughJudgeQuestions: [{}] }, { executiveSummary: '' }, { pitchTitle: null }])('rejects invalid render fields: %j', patch => { expect(() => validateMemo(JSON.stringify({ ...memo, ...patch }))).toThrow(); });
  it('accepts honest empty live results', () => { expect(validateLive('{"battlecards":[],"debts":[]}', 'Hello.')).toEqual({ battlecards: [], debts: [] }); });
  it('rejects invented source quotes', () => { expect(() => validateLive(JSON.stringify({ battlecards: [], debts: [{ type: 'UNANSWERED_QUESTION', phrase: 'We have a million customers', detectedQuestion: 'Where is the proof?' }] }), 'We are preparing to launch.')).toThrow(/absent/); });
  it('validates category and severity before rendering', () => { expect(() => validateLive(JSON.stringify({ battlecards: [{ category: 'INVENTED', severity: 'LOW', triggerQuote: 'Hello', question: '?', suggestedDefense: 'Prepare evidence' }], debts: [] }), 'Hello.')).toThrow(/category/); });
});
