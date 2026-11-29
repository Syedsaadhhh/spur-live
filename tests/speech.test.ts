import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { readSpeechResults, useStreamingSpeechRecognition } from '../src/hooks/useSpeechRecognition';
class FakeRecognition {
  static instances: FakeRecognition[] = [];
  continuous = false; interimResults = false; maxAlternatives = 1; lang = '';
  onstart: (() => void) | null = null; onend: (() => void) | null = null;
  onresult: ((event: any) => void) | null = null; onerror: ((event: any) => void) | null = null;
  start = vi.fn(() => this.onstart?.()); stop = vi.fn(() => this.onend?.()); abort = vi.fn(() => this.onend?.());
  constructor() { FakeRecognition.instances.push(this); }
  emit(items: [string, boolean][], resultIndex = 0) { this.onresult?.({ resultIndex, results: items.map(([transcript, isFinal]) => ({ isFinal, 0: { transcript } })) }); }
}
const track = { stop: vi.fn() };
const mic = { getTracks: () => [track], getAudioTracks: () => [track] };
beforeEach(() => {
  FakeRecognition.instances = []; track.stop.mockClear();
  vi.stubGlobal('SpeechRecognition', FakeRecognition);
  Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia: vi.fn().mockResolvedValue(mic) } });
});
describe('speech capture', () => {
  it('keeps both final and interim results in the same event', () => { expect(readSpeechResults([{ isFinal: true, 0: { transcript: 'hello' } }, { isFinal: false, 0: { transcript: 'our product' } }])).toEqual({ final: 'Hello.', interim: 'our product' }); });
  it('revises interim text, deduplicates final indices, preserves intentional repetition across runs', async () => {
    vi.useFakeTimers(); const { result } = renderHook(() => useStreamingSpeechRecognition());
    await act(async () => result.current.startListening());
    const first = FakeRecognition.instances[0];
    act(() => first.emit([['we sell', false]])); expect(result.current.interimText).toBe('we sell');
    act(() => first.emit([['we help', false]])); expect(result.current.interimText).toBe('we help');
    act(() => first.emit([['we help', true], ['founders', false]])); expect(result.current.transcript).toBe('We help.'); expect(result.current.interimText).toBe('founders');
    act(() => first.emit([['we help', true], ['founders', true]], 1)); expect(result.current.transcript).toBe('We help. Founders.');
    act(() => first.onend?.()); act(() => vi.advanceTimersByTime(350));
    act(() => FakeRecognition.instances[1].emit([['we help', true]])); expect(result.current.transcript).toBe('We help. Founders. We help.');
  });
  it('waits for final speech produced by stop before returning the memo snapshot', async () => {
    const { result } = renderHook(() => useStreamingSpeechRecognition()); await act(async () => result.current.startListening());
    const engine = FakeRecognition.instances[0]; engine.stop.mockImplementation(() => { engine.emit([['the final point', true]]); engine.onend?.(); });
    let captured = ''; await act(async () => { captured = await result.current.stopListening(); }); expect(captured).toBe('The final point.'); expect(track.stop).toHaveBeenCalled(); expect(result.current.isListening).toBe(false);
  });
  it('clear cancels restart and ignores late callbacks from the old session', async () => {
    vi.useFakeTimers(); const { result } = renderHook(() => useStreamingSpeechRecognition()); await act(async () => result.current.startListening());
    const old = FakeRecognition.instances[0]; act(() => old.emit([['old pitch', true]])); act(() => old.onend?.());
    act(() => result.current.clearTranscript()); act(() => old.emit([['late words', true]])); act(() => vi.advanceTimersByTime(5000));
    expect(result.current.transcript).toBe(''); expect(result.current.isListening).toBe(false); expect(FakeRecognition.instances).toHaveLength(1);
  });
  it('stops a microphone granted after clear without starting recognition', async () => {
    let resolve!: (value: unknown) => void;
    vi.mocked(navigator.mediaDevices.getUserMedia).mockReturnValue(new Promise(done => { resolve = done; }) as Promise<MediaStream>);
    const { result } = renderHook(() => useStreamingSpeechRecognition()); let pending!: Promise<void>;
    act(() => { pending = result.current.startListening(); }); act(() => result.current.clearTranscript());
    await act(async () => { resolve(mic); await pending; }); expect(track.stop).toHaveBeenCalled(); expect(FakeRecognition.instances).toHaveLength(0);
  });
  it('releases audio and surfaces a permission error', async () => {
    const { result } = renderHook(() => useStreamingSpeechRecognition()); await act(async () => result.current.startListening());
    act(() => FakeRecognition.instances[0].onerror?.({ error: 'not-allowed' }));
    expect(result.current.error).toMatch(/denied/); expect(result.current.isListening).toBe(false); expect(track.stop).toHaveBeenCalled();
  });
  it('does not promote interim words when stop times out', async () => {
    vi.useFakeTimers(); const { result } = renderHook(() => useStreamingSpeechRecognition()); await act(async () => result.current.startListening());
    const engine = FakeRecognition.instances[0]; engine.stop.mockImplementation(() => {}); act(() => engine.emit([['uncertain words', false]]));
    let pending!: Promise<string>; act(() => { pending = result.current.stopListening(); }); await act(async () => vi.advanceTimersByTimeAsync(1500)); expect(await pending).toBe(''); expect(result.current.status).toBe('idle');
  });
});
