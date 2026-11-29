import { Zap, Sun, Moon, Cpu, Cloud, Play, Square, FileText, Activity } from 'lucide-react';
import type { InferenceSourceType } from '../types/pitch';

interface NavbarProps {
  theme: 'dark' | 'light'; setTheme: (theme: 'dark' | 'light') => void;
  isLive: boolean; speechStatus: string; disabled: boolean;
  onToggleLive: () => void; onGenerateMemo: () => void; onOpenBenchmark: () => void;
  inferenceSource: InferenceSourceType | null; durationSeconds: number;
}
export function Navbar(props: NavbarProps) {
  const { theme, setTheme, isLive, speechStatus, disabled, onToggleLive, onGenerateMemo, onOpenBenchmark, inferenceSource, durationSeconds } = props;
  const connecting = speechStatus === 'starting';
  return <header className="navbar"><div className="navbar-inner">
    <a className="brand" href="#" aria-label="Spur home"><span className="brand-mark"><Zap size={23} fill="currentColor" /></span><span className="brand-name">spur<span className="brand-period">.</span></span><span className="badge brand-badge">PITCH STUDIO</span></a>
    <div className="nav-session"><span className="timer" aria-label="Pitch duration" role="timer"><span className={`status-dot ${isLive ? 'live' : ''}`} />{String(Math.floor(durationSeconds / 60)).padStart(2, '0')}:{String(durationSeconds % 60).padStart(2, '0')}</span>
      <span className="route-status">{inferenceSource === 'ON_DEVICE' ? <Cpu size={15} /> : <Cloud size={15} />}{inferenceSource === 'ON_DEVICE' ? 'Nano · on device' : inferenceSource ? 'Gemini · cloud' : 'Awaiting AI response'}</span></div>
    <nav className="nav-actions" aria-label="Pitch controls">
      <button className="button icon-button" onClick={onOpenBenchmark} aria-label="Open AI diagnostics" title="AI diagnostics"><Activity size={18} /></button>
      <button className={`button ${isLive ? 'button-danger' : 'button-primary'}`} onClick={onToggleLive} disabled={disabled || speechStatus === 'stopping'}>
        {isLive || connecting ? <Square size={14} fill="currentColor" /> : <Play size={14} fill="currentColor" />}{isLive ? 'Stop Pitch' : connecting ? 'Cancel' : speechStatus === 'stopping' ? 'Finishing…' : 'Start Pitch'}</button>
      <button className="button memo-button" onClick={onGenerateMemo} aria-label="Executive Memo"><FileText size={16} /><span>Executive Memo</span></button>
      <span className="nav-divider" />
      <button className="button icon-button" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`} title="Switch theme">{theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}</button>
    </nav>
  </div></header>;
}
