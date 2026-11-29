import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../src/lib/aiLogic', () => ({ analyzeLivePitch: vi.fn(), friendlyError: (e: Error) => e.message }));
import { analyzeLivePitch } from '../src/lib/aiLogic';
import { useLiveAnalysis } from '../src/hooks/useLiveAnalysis';
const empty = { battlecards: [], debts: [] };
const text = 'We help founders practice their pitches and prepare for difficult investor questions.';
beforeEach(() => { vi.useFakeTimers(); vi.mocked(analyzeLivePitch).mockReset().mockResolvedValue(empty); });
describe('live analysis queue', () => {
  it('serializes requests and processes words received while the model is busy', async () => {
    let resolve!: (value: typeof empty) => void;
    vi.mocked(analyzeLivePitch).mockImplementationOnce(() => new Promise(done => { resolve = done; }));
    const { result, rerender } = renderHook(({ transcript }) => useLiveAnalysis(transcript, vi.fn()), { initialProps: { transcript: text } });
    await act(async () => vi.advanceTimersByTimeAsync(900)); expect(result.current.status).toBe('loading');
    rerender({ transcript: text + ' We charge customers a subscription of twenty dollars every month.' });
    await act(async () => vi.advanceTimersByTimeAsync(1500)); expect(analyzeLivePitch).toHaveBeenCalledTimes(1);
    await act(async () => resolve(empty)); await act(async () => vi.advanceTimersByTimeAsync(900)); expect(analyzeLivePitch).toHaveBeenCalledTimes(2);
    expect(vi.mocked(analyzeLivePitch).mock.calls[1][0]).toContain('twenty dollars');
  });
  it('keeps a failed cursor pending for explicit retry', async () => {
    vi.mocked(analyzeLivePitch).mockRejectedValueOnce(new Error('Quota exhausted'));
    const { result } = renderHook(() => useLiveAnalysis(text, vi.fn()));
    await act(async () => vi.advanceTimersByTimeAsync(900)); expect(result.current.error).toBe('Quota exhausted');
    await act(async () => vi.advanceTimersByTimeAsync(9000)); expect(analyzeLivePitch).toHaveBeenCalledTimes(1);
    act(() => result.current.retry()); await act(async () => vi.advanceTimersByTimeAsync(900)); expect(analyzeLivePitch).toHaveBeenCalledTimes(2); expect(result.current.error).toBeNull();
  });
  it('does not resurrect a cleared session when a request resolves late', async () => {
    let resolve!: (value: any) => void;
    vi.mocked(analyzeLivePitch).mockImplementationOnce(() => new Promise(done => { resolve = done; }));
    const { result, rerender } = renderHook(({ transcript }) => useLiveAnalysis(transcript, vi.fn()), { initialProps: { transcript: text } });
    await act(async () => vi.advanceTimersByTimeAsync(900)); const signal = vi.mocked(analyzeLivePitch).mock.calls[0][2];
    act(() => result.current.reset()); rerender({ transcript: '' }); expect(signal?.aborted).toBe(true);
    await act(async () => resolve({ battlecards: [{ id: 'old' }], debts: [] })); expect(result.current.battlecards).toEqual([]); expect(result.current.status).toBe('idle');
  });
});
