import { ArrowUpRight, Check, Cloud, Cpu, Radar, ShieldAlert, Sparkles } from 'lucide-react';
import type { ArgumentDebtItem, Battlecard } from '../types/pitch';

interface BattlecardsFeedProps {
  battlecards: Battlecard[]; debtItems: ArgumentDebtItem[];
  status: 'idle' | 'waiting' | 'loading' | 'ready' | 'error'; error: string | null;
  onRetry: () => void; onResolveDebt: (id: string) => void;
}
export function BattlecardsFeed({ battlecards, debtItems, status, error, onRetry, onResolveDebt }: BattlecardsFeedProps) {
  const open = debtItems.filter(item => !item.resolved).length;
  return <section className="glass-panel intelligence-panel" aria-labelledby="intelligence-title">
    <header className="panel-heading"><div className="panel-heading-text"><span className="panel-icon"><Sparkles size={19} /></span><div><h2 id="intelligence-title">Your second brain</h2><p>Live battlecards & argument radar</p></div></div><span className="badge"><span className={`status-dot ${status === 'loading' ? 'live' : ''}`} />{status === 'loading' ? 'ANALYZING' : 'LIVE INTELLIGENCE'}</span></header>
    <div className="analysis-status" role="status" aria-live="polite">{status === 'loading' ? <><span className="thinking-dots"><i /><i /><i /></span>Checking your latest claims and questions…</> : status === 'waiting' ? 'Gathering enough settled speech for the next analysis…' : status === 'ready' ? `${battlecards.length} battlecard${battlecards.length === 1 ? '' : 's'} · ${open} open argument${open === 1 ? '' : 's'}` : status === 'error' ? 'Analysis needs your attention.' : 'Listening for the claims that matter.'}</div>
    {error && <div className="notice danger" role="alert"><p>{error}</p><button className="button" onClick={onRetry}>Retry analysis</button></div>}
    <section className="debt-radar" aria-label="Argument debt radar"><div className="section-inline"><h3><Radar size={16} />Argument Debt</h3><span className={`badge ${open ? 'warning' : ''}`}>{open} OPEN</span></div>
      <p className="caption">Questions and claims to return to. Mark them answered when covered.</p>
      {debtItems.length === 0 ? <p className="debt-empty">{status === 'loading' ? 'Checking this excerpt for open questions…' : status === 'ready' ? 'No unresolved questions detected in the analyzed speech.' : 'Your unanswered questions will surface here.'}</p> : <ul className="debt-list">{debtItems.map(item => <li key={item.id} className={`debt-item enter-content ${item.resolved ? 'resolved' : ''}`}><div><span className="eyebrow">{item.type === 'UNANSWERED_QUESTION' ? 'OPEN QUESTION' : 'EVIDENCE TO PREPARE'}</span><p>{item.detectedQuestion}</p><blockquote>“{item.phrase}”</blockquote></div>{item.resolved ? <span className="text-success caption"><Check size={14} />Answered</span> : <button className="button button-quiet" onClick={() => onResolveDebt(item.id)} aria-label={`Mark answered: ${item.detectedQuestion}`}>Answered <Check size={14} /></button>}</li>)}</ul>}
    </section>
    <div className="section-inline battlecards-label"><h3><ShieldAlert size={16} />Live Battlecards</h3><span className="caption">A question ahead.</span></div>
    <div className="battlecards-scroll" aria-busy={status === 'loading'}>
      {battlecards.length === 0 ? <div className="intelligence-empty"><span className="radar-visual" aria-hidden="true"><Radar size={37} /></span><h3>{status === 'loading' ? 'Pressure-testing your story…' : status === 'ready' ? 'No actionable objections yet.' : 'A little foresight. A lot more confidence.'}</h3><p>{status === 'error' ? 'Your transcript is still here. Resolve the issue above and retry.' : 'Share your idea, your numbers, or your edge. Questions to prepare will appear as you speak.'}</p><span className="caption"><ArrowUpRight size={14} />Grounded in what you actually say.</span></div> : battlecards.map(card => <article key={card.id} className="battlecard enter-content"><div className="card-meta"><span className="badge">{card.category.replaceAll('_', ' ')}</span><span className={`badge ${card.severity === 'CRITICAL' ? 'danger' : card.severity === 'ELEVATED' ? 'warning' : ''}`}>{card.severity}</span></div><blockquote>“{card.triggerQuote}”</blockquote><h4>{card.question}</h4><div className="defense"><span className="eyebrow text-success"><Check size={13} />PREPARE YOUR RESPONSE</span><p>{card.suggestedDefense}</p></div><div className="card-route caption mono">{card.inferenceSource === 'ON_DEVICE' ? <Cpu size={13} /> : <Cloud size={13} />}{card.inferenceSource === 'ON_DEVICE' ? 'Nano · on device' : 'Gemini · cloud'}<span>· {card.latencyMs.toLocaleString()} ms</span></div></article>)}
    </div>
  </section>;
}
