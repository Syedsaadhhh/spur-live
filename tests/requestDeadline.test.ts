import { describe, expect, it, vi } from 'vitest';
import { withRequestDeadline } from '../src/lib/requestDeadline';

describe('whole-operation model deadline', () => {
  it('settles an authorization/model promise that never responds and aborts the client', async () => {
    vi.useFakeTimers(); let requestSignal!: AbortSignal;
    const pending = withRequestDeadline(signal => { requestSignal = signal; return new Promise(() => {}); }, 30000);
    const assertion = expect(pending).rejects.toThrow(/timed out/);
    await vi.advanceTimersByTimeAsync(30000); await assertion;
    expect(requestSignal.aborted).toBe(true); expect(vi.getTimerCount()).toBe(0);
  });
  it('responds to session cancellation even when an SDK ignores the signal', async () => {
    vi.useFakeTimers(); const controller = new AbortController();
    const pending = withRequestDeadline(() => new Promise(() => {}), 30000, controller.signal);
    const assertion = expect(pending).rejects.toMatchObject({ name: 'AbortError' });
    controller.abort(); await assertion; expect(vi.getTimerCount()).toBe(0);
  });
  it('does not start already cancelled work', async () => {
    const controller = new AbortController(); controller.abort(); const work = vi.fn();
    await expect(withRequestDeadline(work, 30000, controller.signal)).rejects.toMatchObject({ name: 'AbortError' }); expect(work).not.toHaveBeenCalled();
  });
  it('clears the deadline after success', async () => {
    vi.useFakeTimers(); await expect(withRequestDeadline(async () => 'actual result', 30000)).resolves.toBe('actual result'); expect(vi.getTimerCount()).toBe(0);
  });
  it('clears the deadline after a synchronous SDK/configuration error', async () => {
    vi.useFakeTimers(); await expect(withRequestDeadline(() => { throw new Error('Invalid configuration'); }, 30000)).rejects.toThrow(/Invalid configuration/); expect(vi.getTimerCount()).toBe(0);
  });
});
