export function AudioWaveform({ isActive, audioData }: { isActive: boolean; audioData: Uint8Array }) {
  return <div className="waveform" aria-hidden="true">{Array.from(audioData.slice(0, 32)).map((amplitude, index) => <span key={index} style={{ height: `${isActive ? Math.max(3, amplitude / 255 * 30) : 3}px` }} />)}</div>;
}
