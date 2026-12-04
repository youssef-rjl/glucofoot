import type { AppState } from '../types';
import { CONSENT_TEXT, grantConsent, NOT_EMERGENCY, revokeConsent, summarySnapshot, type Channel } from '../logic/sharing';
import { addDays } from '../data/seed';
import { nowLocal, todayISO, uid } from '../store';
import SendToDoctor from './SendToDoctor';

interface Props {
  state: AppState;
  channel: Channel;
  setChannel: (fn: (c: Channel) => Channel) => void;
}

export default function PatientDoctor({ state, channel, setChannel }: Props) {
  const to = todayISO();
  const from = addDays(to, -6);
  const items = [...channel.items].sort((a, b) => b.sentAt.localeCompare(a.sentAt));
  return (
    <section>
      <h2>My doctor</h2>
      <p className="muted small">Simulated connection: in this prototype the clinician view runs in another tab of the same browser. A real deployment would use an authorised tele-expertise platform (decree 2022-318).</p>
      <div className="card">
        <b>Sharing consent: {channel.consent.granted ? `given on ${channel.consent.at?.replace('T', ' ')}` : 'not given'}</b>
        <p className="small">{CONSENT_TEXT}</p>
        {channel.consent.granted ? (
          <button onClick={() => confirm('Withdraw consent? Everything you shared will be removed from the doctor view.') && setChannel(revokeConsent)}>Withdraw consent and remove shared items</button>
        ) : (
          <button className="primary" onClick={() => setChannel((c) => grantConsent(c, nowLocal()))}>I agree</button>
        )}
      </div>
      <p className="warn small">{NOT_EMERGENCY}</p>
      <SendToDoctor
        channel={channel}
        setChannel={setChannel}
        label="Send my 7-day summary to my doctor"
        build={(note) => ({ id: uid(), type: 'summary', sentAt: nowLocal(), patient: state.settings.pseudonym, note, snapshot: summarySnapshot(state, from, to), snapshotTo: to, status: 'sent', replies: [] })}
      />
      <h3>Sent</h3>
      {!items.length && <p className="muted">Nothing sent yet.</p>}
      <ul className="history">
        {items.map((i) => (
          <li key={i.id} className="card">
            <b>{i.type === 'foot_check' ? `Foot check ${i.footCheck?.date}` : `Summary to ${i.snapshotTo}`}</b> · sent {i.sentAt.replace('T', ' ')} ·{' '}
            <span className={i.status === 'reviewed' ? 'tag ok' : 'tag'}>{i.status === 'reviewed' ? `seen by doctor ${i.reviewedAt?.replace('T', ' ')}` : 'not yet seen'}</span>
            {i.note && <p className="small">You wrote: “{i.note}”</p>}
            {i.replies.map((r, k) => <p key={k} className="reply"><b>Doctor ({r.at.replace('T', ' ')}):</b> {r.text}</p>)}
          </li>
        ))}
      </ul>
      <p className="small"><a href="?role=doctor" target="_blank" rel="noopener">Open the clinician view (simulated) in a new tab ↗</a></p>
    </section>
  );
}
