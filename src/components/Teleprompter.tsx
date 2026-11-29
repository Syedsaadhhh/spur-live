import { useLayoutEffect, useRef, useState } from 'react';
import { ArrowDown, AudioLines, Mic, RotateCcw } from 'lucide-react';
import { AudioWaveform } from './AudioWaveform';
import { CadenceChart } from './CadenceChart';

interface TeleprompterProps {
  transcript: string; interimText: string; isListening: boolean; status: string; onClear: () => void;
  currentWpm: number; history: { time: number; wpm: number }[]; audioData: Uint8Array; volume: number;
  language: string; onLanguageChange: (language: string) => void;
}
export function Teleprompter({ transcript, interimText, isListening, status, onClear, currentWpm, history, audioData, volume, language, onLanguageChange }: TeleprompterProps) {
  const scroll = useRef<HTMLDivElement>(null);
  const follow = useRef(true);
  const [following, setFollowing] = useState(true);
  useLayoutEffect(() => {
    if (!transcript && !interimText) { follow.current = true; setFollowing(true); }
    if (follow.current && scroll.current) scroll.current.scrollTop = scroll.current.scrollHeight;
  }, [transcript, interimText]);
  const settledWords = transcript ? transcript.split(/\s+/) : [];
  const provisionalWords = interimText ? interimText.split(/\s+/) : [];
  return <section className="glass-panel speech-panel" aria-labelledby="speech-title">
    <header className="panel-heading"><div className="panel-heading-text"><span className="panel-icon"><AudioLines size={19} /></span><div><h2 id="speech-title">Live Speech Stream</h2><p>Less in your head. More in the moment.</p></div></div><button className="button button-quiet clear-button" onClick={onClear}><RotateCcw size={14} />Clear Stream</button></header>
    <div className="audio-strip"><div className="audio-status"><span className={`status-dot ${isListening ? 'live' : ''}`} /><span>{status === 'starting' ? 'Opening microphone' : status === 'reconnecting' ? 'Reconnecting speech' : isListening ? 'Listening live' : status === 'stopping' ? 'Settling final words' : 'Ready when you are'}</span></div><AudioWaveform isActive={isListening} audioData={audioData} /><span className="mono caption">{volume}%</span></div>
    <div className="transcript-wrap"><div className="transcript" ref={scroll} role="region" aria-label="Live transcript" tabIndex={0} onScroll={() => {
      const el = scroll.current; if (!el) return;
      follow.current = el.scrollHeight - el.scrollTop - el.clientHeight < 48; setFollowing(follow.current);
    }}>
      {settledWords.length || provisionalWords.length ? <p>{[...settledWords, ...provisionalWords].map((word, index) => <span key={index} className={`transcript-word ${index >= settledWords.length ? 'interim-word' : ''}`}>{word}{' '}</span>)}{isListening && <span className="typing-caret" aria-hidden="true" />}</p> : <div className="speech-empty"><div className="empty-orbit"><Mic size={28} /></div><h3>Your next great pitch<br />starts with a word.</h3><p>Tap <strong>Start Pitch</strong> and speak naturally.<br />Your words will appear here as you go.</p><span className="badge">LIVE TRANSCRIPTION</span></div>}
    </div>{!following && <button className="button follow-button" onClick={() => { follow.current = true; setFollowing(true); if (scroll.current) scroll.current.scrollTop = scroll.current.scrollHeight; }}><ArrowDown size={14} />Follow live words</button>}</div>
    <div className="transcript-footer"><span className="caption">{transcript ? `${settledWords.length} settled words` : 'Interim words settle as recognition completes.'}</span><label className="language-select">Speech language<select aria-label="Speech language" value={language} disabled={status !== 'idle'} onChange={event => onLanguageChange(event.target.value)}><option value="en-US">English · US</option><option value="en-GB">English · UK</option><option value="en-IN">English · India</option><option value="en-PK">English · Pakistan</option></select></label></div>
    <CadenceChart wpmHistory={history} currentWpm={currentWpm} />
    <p className="caption speech-disclosure">Recognition may use your browser’s speech service. Review important names and numbers.</p>
  </section>;
}
