import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { usePitchTimer } from '../src/hooks/usePitchTimer';
describe('pitch timer lifecycle', () => {
  it('stops, resumes and resets with no stale interval', () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'performance'] });
    const { result, rerender, unmount } = renderHook(({ active }) => usePitchTimer(active), { initialProps: { active: true } });
    act(() => vi.advanceTimersByTime(3400)); expect(result.current.seconds).toBe(3);
    rerender({ active: false }); act(() => vi.advanceTimersByTime(4000)); expect(result.current.seconds).toBe(3);
    rerender({ active: true }); act(() => vi.advanceTimersByTime(1600)); expect(result.current.seconds).toBe(5);
    act(() => result.current.reset()); expect(result.current.seconds).toBe(0); expect(vi.getTimerCount()).toBe(0);
    rerender({ active: false }); act(() => vi.advanceTimersByTime(5000)); expect(result.current.seconds).toBe(0);
    rerender({ active: true }); act(() => vi.advanceTimersByTime(1000)); expect(result.current.seconds).toBe(1);
    unmount(); expect(vi.getTimerCount()).toBe(0);
  });
});
