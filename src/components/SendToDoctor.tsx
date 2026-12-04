import { useState } from 'react';
import { CONSENT_TEXT, grantConsent, NOT_EMERGENCY, share, type Channel, type SharedItem } from '../logic/sharing';
import { nowLocal } from '../store';

interface Props {
  channel: Channel;
  setChannel: (fn: (c: Channel) => Channel) => void;
  build: (note: string) => SharedItem;
  label: string;
  highlight?: boolean;
}

/** Patient-initiated sending. Nothing is sent automatically; no urgency is computed. */
export default function SendToDoctor({ channel, setChannel, build, label, highlight }: Props) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState('');
  const [sent, setSent] = useState(false);
  const [agree, setAgree] = useState(false);
  if (sent) return <div className="card sent"><b>Sent to your doctor's inbox.</b><p className="small">{NOT_EMERGENCY}</p></div>;
  if (!open) return <button className={highlight ? 'primary wide' : 'wide'} onClick={() => setOpen(true)}>✉️ {label}</button>;
  const send = () => {
    setChannel((c) => share(c.consent.granted ? c : grantConsent(c, nowLocal()), build(note)));
    setSent(true);
  };
  return (
    <div className="card form">
      <p className="warn">{NOT_EMERGENCY}</p>
      {!channel.consent.granted && (
        <label className="check consent">
          <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} /> {CONSENT_TEXT}
        </label>
      )}
      <label>
        Message to your doctor (optional)
        <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. the red area appeared yesterday" />
      </label>
      <div className="row">
        <button className="primary" disabled={!channel.consent.granted && !agree} onClick={send}>Send</button>
        <button onClick={() => setOpen(false)}>Cancel</button>
      </div>
    </div>
  );
}
