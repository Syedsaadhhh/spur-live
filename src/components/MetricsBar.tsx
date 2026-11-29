import { Activity, Gauge, Hash, Waves } from 'lucide-react';
import type { LiveMetrics } from '../types/pitch';

export function MetricsBar({ metrics }: { metrics: LiveMetrics }) {
  const hasSpeech = metrics.totalWords > 0;
  const pace = !hasSpeech ? 'Waiting for your voice' : metrics.pacingState === 'TOO_FAST' ? 'Take a breath' : metrics.pacingState === 'TOO_SLOW' ? 'Pick up the rhythm' : 'In your rhythm';
  return <section className="metrics-grid" aria-label="Live delivery metrics">
    <div className="glass-panel metric"><div className="metric-label">Pacing <Gauge size={17} /></div><p className="metric-value">{metrics.wpm}<span>wpm</span></p><p className={`metric-note ${hasSpeech ? metrics.pacingState === 'OPTIMAL' ? 'text-success' : 'text-warning' : ''}`}><span className="small-dot" />{pace}</p></div>
    <div className="glass-panel metric"><div className="metric-label">Filler words <Waves size={17} /></div><p className="metric-value">{metrics.fillerWordCount}<span>detected</span></p><p className="metric-note">{Object.entries(metrics.fillerBreakdown).slice(0, 2).map(([word, count]) => `${word}: ${count}`).join(' · ') || (hasSpeech ? 'No tracked fillers detected' : 'A little less “um,” a little more you.')}</p></div>
    <div className="glass-panel metric"><div className="metric-label">Delivery clarity <Activity size={17} /></div><p className="metric-value">{hasSpeech ? metrics.clarityScore : '—'}<span>/ 100</span></p><div className="metric-track" title="Local estimate from pacing and filler frequency"><span style={{ width: `${hasSpeech ? metrics.clarityScore : 0}%` }} /></div><span className="sr-only">Local estimate from pacing and filler frequency</span></div>
    <div className="glass-panel metric"><div className="metric-label">Words spoken <Hash size={17} /></div><p className="metric-value">{metrics.totalWords}<span>words</span></p><p className="metric-note">Your story, one word at a time.</p></div>
  </section>;
}
