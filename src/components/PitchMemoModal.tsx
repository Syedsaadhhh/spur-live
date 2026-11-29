import { useEffect, useState } from 'react';
import { Check, Copy, FileText, Sparkles } from 'lucide-react';
import { Modal } from './Modal';
import type { PitchMemo } from '../types/pitch';
import type { MemoStage } from '../lib/aiLogic';

const stages: { id: MemoStage; title: string; lines: string[] }[] = [
  { id: 'capture', title: 'Settle the final words', lines: ['Finishing speech capture…', 'Waiting for your final recognized words…'] },
  { id: 'prepare', title: 'Prepare your pitch', lines: ['Preparing the captured transcript and measured delivery…', 'Keeping this memo tied to your actual words…'] },
  { id: 'generate', title: 'Draft the assessment', lines: ['Awaiting Gemini’s pitch assessment…', 'Your transcript is with the model. The memo is on its way…', 'Still waiting for the assessment. Longer pitches may take a moment…', 'Preparing room for your strengths, gaps, and Q&A prompts…'] },
  { id: 'validate', title: 'Check the response', lines: ['Checking the memo structure and required fields…', 'Validating the score, summary, and questions…'] },
  { id: 'complete', title: 'Ready for your review', lines: ['Your executive memo is ready.'] },
];
export function MemoProgress({ stage }: { stage: MemoStage }) {
  const [line, setLine] = useState(0);
  const current = stages.find(item => item.id === stage) || stages[0];
  const index = stages.indexOf(current);
  useEffect(() => { setLine(0); const timer = setInterval(() => setLine(value => value + 1), 4200); return () => clearInterval(timer); }, [stage]);
  return <div className="memo-progress" role="status" aria-live="polite"><div className="thinking-orb"><Sparkles size={29} /></div><p className="eyebrow">A MOMENT FOR PERSPECTIVE</p><h3 key={stage + line} className="enter-content">{current.lines[line % current.lines.length]}</h3><p className="text-secondary">From your captured pitch to a clearer next rehearsal.</p><ol className="progress-stages">{stages.slice(0, 4).map((item, step) => <li key={item.id} className={step < index ? 'done' : step === index ? 'current' : ''} aria-current={step === index ? 'step' : undefined}><span>{step < index ? <Check size={14} /> : step + 1}</span>{item.title}</li>)}</ol><p className="caption">Status reflects the request stage. Wording changes while waiting; it does not expose the model’s internal reasoning.</p></div>;
}
export function PitchMemoModal({ isOpen, onClose, memo, isLoading, stage, error, onRetry, transcript }: { isOpen: boolean; onClose: () => void; memo: PitchMemo | null; isLoading: boolean; stage: MemoStage; error: string | null; onRetry: () => void; transcript: string }) {
  const [copyStatus, setCopyStatus] = useState('');
  useEffect(() => { setCopyStatus(''); }, [memo]);
  const copy = async () => {
    if (!memo) return;
    const text = `# ${memo.pitchTitle}\nReadiness estimate: ${memo.overallScore}/100\n\n${memo.executiveSummary}\n\n## Strengths\n${memo.keyStrengths.map(s => `- ${s}`).join('\n')}\n\n## Gaps to address\n${memo.vulnerabilities.map(s => `- ${s}`).join('\n')}\n\n## Q&A preparation\n${memo.toughJudgeQuestions.map(q => `${q.question}\n${q.suggestedAnswer}`).join('\n\n')}\n\nDelivery: ${memo.pacingSummary.durationMinutes}; ${memo.pacingSummary.averageWpm} WPM; ${memo.pacingSummary.fillerWordsTotal} fillers.`;
    try { await navigator.clipboard.writeText(text); setCopyStatus('Copied'); } catch { setCopyStatus('Clipboard unavailable. Select memo text to copy.'); }
  };
  return <Modal isOpen={isOpen} onClose={onClose} title="Executive Post-Pitch Memo" subtitle="Your story, with a little more perspective." footer={<><div><button className="button" disabled={!memo || isLoading} onClick={() => void copy()}><Copy size={15} />Copy memo</button><span role="status" className="caption">{copyStatus}</span></div><button className="button button-primary" onClick={onClose}>Done</button></>}>
    {isLoading ? <MemoProgress stage={stage} /> : error ? <div className="memo-failure"><FileText size={32} /><h3>{transcript.trim() ? 'The memo needs another try.' : 'No captured transcript yet.'}</h3><p className="notice danger" role="alert">{error}</p>{transcript.trim() && <><button className="button button-primary" onClick={onRetry}>Retry memo</button><details><summary>Review the captured transcript</summary><p>{transcript}</p></details></>}</div> : memo ? <div className="memo-result enter-content"><div className="memo-summary"><div><p className="eyebrow">PITCH READINESS · AI ESTIMATE</p><h3>{memo.pitchTitle}</h3></div><span className="memo-score">{memo.overallScore}<small>/100</small></span></div><section><h3>Executive summary</h3><p>{memo.executiveSummary}</p></section><div className="memo-columns"><section className="memo-highlight"><h3 className="text-success">What’s working</h3>{memo.keyStrengths.length ? <ul>{memo.keyStrengths.map((item, i) => <li key={i}>{item}</li>)}</ul> : <p>Not enough evidence in this transcript to identify strengths.</p>}</section><section className="memo-highlight"><h3 className="text-warning">Where to go deeper</h3>{memo.vulnerabilities.length ? <ul>{memo.vulnerabilities.map((item, i) => <li key={i}>{item}</li>)}</ul> : <p>No specific gaps were identified. This is not a completeness guarantee.</p>}</section></div><section><h3>Walk into Q&A prepared</h3>{memo.toughJudgeQuestions.length ? memo.toughJudgeQuestions.map((item, i) => <article className="memo-question" key={i}><h4>{item.question}</h4><p>{item.suggestedAnswer}</p></article>) : <p>No supported questions could be extracted from this pitch.</p>}</section><dl className="memo-delivery"><div><dt>Duration</dt><dd>{memo.pacingSummary.durationMinutes}</dd></div><div><dt>Average pace</dt><dd>{memo.pacingSummary.averageWpm} WPM</dd></div><div><dt>Filler words</dt><dd>{memo.pacingSummary.fillerWordsTotal}</dd></div></dl><p className="caption">Generated from the captured transcript via Firebase AI Logic. Review suggestions before presenting them as facts.</p></div> : <p className="notice">No memo yet. Capture a pitch to begin.</p>}
  </Modal>;
}
