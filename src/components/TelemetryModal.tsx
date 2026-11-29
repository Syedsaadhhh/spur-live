import { Modal } from './Modal';
import { appCheckError } from '../lib/firebase';
import { cloudModelName } from '../lib/aiLogic';
import type { TelemetryEvent } from '../types/pitch';

export function TelemetryModal({ isOpen, onClose, telemetryLogs, deviceModelStatus }: { isOpen: boolean; onClose: () => void; telemetryLogs: TelemetryEvent[]; deviceModelStatus: { supported: boolean; status: string } }) {
  return <Modal isOpen={isOpen} onClose={onClose} title="AI diagnostics" subtitle="Measured responses and configuration, without assumed routing." footer={<button className="button" onClick={onClose}>Close</button>}>
    <dl className="diagnostics"><div><dt>Chrome Prompt API</dt><dd>{deviceModelStatus.status}</dd></div><div><dt>Configured cloud model</dt><dd>{cloudModelName}</dd></div><div><dt>Live analysis routing</dt><dd>Prefer on device, cloud fallback</dd></div><div><dt>Executive memo routing</dt><dd>Cloud only</dd></div><div><dt>App Check</dt><dd>{appCheckError || 'Enterprise provider initialized. Server enforcement is not independently verified.'}</dd></div></dl>
    <h3>Completed inference requests</h3>{telemetryLogs.length ? <ul className="telemetry-list">{telemetryLogs.map(log => <li key={log.id}><div><strong>{log.action.replaceAll('_', ' ')}</strong><p className="caption">{log.inferenceSource === 'ON_DEVICE' ? 'On device' : 'Cloud'} · {new Date(log.timestamp).toLocaleTimeString()}</p></div><span className="mono text-accent">{log.latencyMs.toLocaleString()} ms</span></li>)}</ul> : <p className="notice">No successful model responses yet. Start a pitch to see actual inference routing and latency here.</p>}
  </Modal>;
}
