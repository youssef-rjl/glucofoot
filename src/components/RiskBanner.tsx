import type { Channel } from '../logic/sharing';
import { LEVEL_TEXT, type RiskAssessment } from '../logic/riskAgent';

export default function RiskBanner({ risk, channel }: { risk: RiskAssessment; channel: Channel }) {
  const alerts = channel.items.filter((i) => i.type === 'alert').sort((a, b) => b.sentAt.localeCompare(a.sentAt));
  const last = alerts[0];
  return (
    <div className={`risk r-${risk.level} no-print`}>
      <div className="risk-head">
        <b>🛡️ Risk agent: {LEVEL_TEXT[risk.level]}</b>
        {last && <span className="small">Doctor alerted {last.sentAt.replace('T', ' ')}{last.status === 'reviewed' ? ' · seen ✓' : ''}</span>}
      </div>
      {risk.signals.length > 0 && (
        <details>
          <summary className="small">{risk.signals.length} signal(s) detected</summary>
          <ul className="small">{risk.signals.map((s) => <li key={s.key}><b>[{LEVEL_TEXT[s.level]}]</b> {s.title}. {s.detail}</li>)}</ul>
        </details>
      )}
    </div>
  );
}
