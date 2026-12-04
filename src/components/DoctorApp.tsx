import { useState } from 'react';
import { doctorVisibleItems, markReviewed, reply } from '../logic/sharing';
import { evaluateFootCheck, OUTCOME_TEXT, SIDES, SYMPTOMS } from '../logic/footCheck';
import { nowLocal, useChannel } from '../store';
import { Heatmap, ResultCard } from './Foot';
import Summary from './Summary';

/** Clinician view. Sees ONLY what the patient chose to send, after consent. Items are listed by date:
 *  the tool does not rank by urgency. Clinical judgement stays with the doctor. */
export default function DoctorApp() {
  const [channel, setChannel] = useChannel();
  const items = doctorVisibleItems(channel);
  const [openId, setOpenId] = useState<string | null>(null);
  const [text, setText] = useState('');
  const open = items.find((i) => i.id === openId);
  return (
    <div className="app doctor">
      <header className="top no-print">
        <div className="brand"><span className="logo doc">Dr</span> GlucoFoot · Clinician view <span className="demo-chip">Simulated connection</span></div>
        <div className="safety">Shared by the patient with consent. Rule outputs are observations from a prototype, not diagnoses; image checks are not clinically validated.</div>
      </header>
      <main>
        {!open && (
          <section>
            <h2>Inbox</h2>
            {!channel.consent.granted && <p className="muted">No patient has given sharing consent. Nothing is visible.</p>}
            {channel.consent.granted && !items.length && <p className="muted">Nothing shared yet. Items appear here live when the patient presses “Send”.</p>}
            <ul className="history">
              {items.map((i) => {
                const o = i.footCheck ? evaluateFootCheck(i.footCheck).outcome : undefined;
                return (
                  <li key={i.id} className={`card inbox ${i.status}`} onClick={() => { setOpenId(i.id); setText(''); }}>
                    <div className="entry-head">
                      {i.status === 'sent' && <span className="dot" aria-label="unread" />}
                      <b>{i.patient}</b>
                      <span className="muted">{i.sentAt.replace('T', ' ')}</span>
                    </div>
                    <div>{i.type === 'foot_check' ? `Foot check of ${i.footCheck?.date}: tool output “${o && OUTCOME_TEXT[o].title}”` : `7-day summary (to ${i.snapshotTo})`}</div>
                    {i.note && <div className="small">Patient note: “{i.note}”</div>}
                  </li>
                );
              })}
            </ul>
          </section>
        )}
        {open && (
          <section>
            <div className="row no-print">
              <button onClick={() => setOpenId(null)}>‹ Inbox</button>
              {open.status === 'sent' && <button className="primary" onClick={() => setChannel((c) => markReviewed(c, open.id, nowLocal()))}>Mark as reviewed</button>}
              {open.status === 'reviewed' && <span className="tag ok">Reviewed {open.reviewedAt?.replace('T', ' ')}</span>}
            </div>
            <p><b>{open.patient}</b> · sent {open.sentAt.replace('T', ' ')}{open.note && <> · note: “{open.note}”</>}</p>
            {open.footCheck && (
              <>
                <div className="thumbs big">{SIDES.map((s) => open.footCheck!.photos[s] && <Heatmap key={s} photo={open.footCheck!.photos[s]!} cmp={open.footCheck!.comparisons[s]} />)}</div>
                <p className="small">Checklist: {SYMPTOMS.map((q) => `${q.label.split(' (')[0]}: ${open.footCheck!.symptoms[q.key] ?? 'not answered'}`).join(' · ')}</p>
                <h3>Tool output shown to the patient (rule-based, not a diagnosis)</h3>
                <ResultCard check={open.footCheck} />
              </>
            )}
            {open.snapshot && <Summary state={open.snapshot} to={open.snapshotTo} />}
            <div className="card form no-print">
              <h3>Reply to the patient</h3>
              {open.replies.map((r, k) => <p key={k} className="reply"><b>{r.at.replace('T', ' ')}:</b> {r.text}</p>)}
              <input value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g. Please come to the clinic on Monday so I can examine your foot." />
              <div className="row">
                <button className="primary" disabled={!text.trim()} onClick={() => { setChannel((c) => reply(c, open.id, text, nowLocal())); setText(''); }}>Send reply</button>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
