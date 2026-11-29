import { beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../src/lib/firebase', () => ({ app: {}, appCheckError: null }));
const { generate, model } = vi.hoisted(() => ({ generate: vi.fn(), model: vi.fn() }));
vi.mock('firebase/ai', async () => { const actual = await vi.importActual<typeof import('firebase/ai')>('firebase/ai'); return { ...actual, getAI: vi.fn(), getGenerativeModel: model }; });
import { analyzeLivePitch, generatePitchMemo, friendlyError } from '../src/lib/aiLogic';
const stats = { averageWpm: 0, fillerCount: 0, durationSec: 0, topFillers: [] };
const response = { pitchTitle: 'Captured idea', overallScore: 0, executiveSummary: 'The captured pitch lacks detail.', keyStrengths: [], vulnerabilities: ['Explain the customer.'], toughJudgeQuestions: [] };
beforeEach(() => { generate.mockReset(); model.mockReset().mockReturnValue({ generateContent: generate }); });
describe('Firebase AI pipeline', () => {
  it('rejects empty transcripts before making a model request', async () => { await expect(generatePitchMemo(' ', stats, 'session', vi.fn())).rejects.toThrow(/No captured transcript/); expect(generate).not.toHaveBeenCalled(); });
  it('uses exact capture, real zero metrics, session ID, structured output and stages', async () => {
    generate.mockResolvedValue({ response: { text: () => JSON.stringify(response), inferenceSource: 'IN_CLOUD' } });
    const stage = vi.fn(); const telemetry = vi.fn(); const memo = await generatePitchMemo('I build tools for founders.', stats, 'actual-session', stage, telemetry);
    expect(memo.sessionId).toBe('actual-session'); expect(memo.overallScore).toBe(0); expect(memo.pacingSummary.averageWpm).toBe(0);
    expect(generate.mock.calls[0][0]).toContain('I build tools for founders.'); expect(stage.mock.calls.flat()).toEqual(['prepare', 'generate', 'validate', 'complete']);
    expect(model.mock.calls[0][1].inCloudParams.generationConfig.responseMimeType).toBe('application/json'); expect(telemetry).toHaveBeenCalledOnce();
  });
  it('propagates malformed model output instead of inventing a memo', async () => { generate.mockResolvedValue({ response: { text: () => 'not JSON' } }); await expect(generatePitchMemo('A real pitch.', stats, 'session', vi.fn())).rejects.toThrow(/malformed/); });
  it('propagates live model failures so the feed can render an error', async () => { generate.mockRejectedValue(new Error('network failed')); await expect(analyzeLivePitch('A claim with no proof.')).rejects.toThrow(/network/); });
  it.each([['403 attestation', /authorization/], ['429 quota', /quota/], ['network fetch', /connection/], ['request timed out', /time/]])('makes %s actionable', (input, expected) => { expect(friendlyError(new Error(input))).toMatch(expected); });
});
