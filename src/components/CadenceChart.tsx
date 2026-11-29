import { TrendingUp } from 'lucide-react';

export function CadenceChart({ wpmHistory, currentWpm }: { wpmHistory: { time: number; wpm: number }[]; currentWpm: number }) {
  const samples = wpmHistory.slice(-30);
  const max = Math.max(220, ...samples.map(p => p.wpm));
  const y = (value: number) => 60 - Math.min(value / max, 1) * 56;
  const points = samples.map((sample, index) => `${8 + index / Math.max(1, samples.length - 1) * 384},${y(sample.wpm)}`).join(' ');
  return <section className="cadence" aria-label="Measured cadence history"><div className="section-inline"><span><TrendingUp size={15} />Your rhythm</span><strong className="mono text-accent">{currentWpm} WPM</strong></div>
    {samples.length > 1 ? <svg viewBox="0 0 400 68" role="img" aria-label={`Measured pacing, currently ${currentWpm} words per minute`}><rect x="0" y={y(165)} width="400" height={y(130) - y(165)} className="chart-zone" /><polyline points={points} fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></svg> : <div className="chart-empty">Your cadence chart builds as you speak.</div>}
    <div className="section-inline caption"><span>Target range · 130–165 WPM</span><span>Session average over time</span></div>
  </section>;
}
