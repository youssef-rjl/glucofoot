import { useState } from 'react';
import { doctorVisibleItems, markReviewed, reply } from '../logic/sharing';
import { evaluateFootCheck, OUTCOME_TEXT, SIDES, SYMPTOMS } from '../logic/footCheck';
import { nowLocal, useChannel } from '../store';
import { Heatmap, ResultCard } from './Foot';
import Summary from './Summary';
import { LEVEL_TEXT } from '../logic/riskAgent';

const RANK = { high: 2, moderate: 1, low: 0 } as const;

/** Clinician view: risk-agent alerts (unread, highest risk first) and cases shared by the patient. */
export default function DoctorApp({ onSwitch }: { onSwitch: () => void }) {
  const [channel, setChannel] = useChannel();
  const items = doctorVisibleItems(channel).sort((a, b) =>
    (a.status === 'sent' ? 0 : 1) - (b.status === 'sent' ? 0 : 1) || (RANK[b.alert?.level ?? 'low'] - RANK[a.alert?.level ?? 'low']) || b.sentAt.localeCompare(a.sentAt));
  const unreadHigh = items.filter((i) => i.status === 'sent' && i.alert?.level === 'high').length;
  const [openId, setOpenId] = useState<string | null>(null);
  const [text, setText] = useState('');
  const open = items.find((i) => i.id === openId);
  return (
    <div className="app doctor">
      <header className="top no-print">
        <div className="brand"><span className="logo doc">Dr</span> GlucoFoot · Doctor <span className="spacer" /><button className="exit-demo" onClick={onSwitch}>Switch role</button></div>
        <div className="safety">Alerts are sent automatically by the patient's risk agent; other cases are sent by the patient. Prototype models, not clinically validated.</div>
      </header>
      <main>
        {!open && (
          <section>
            <h2>Inbox</h2>
            {unreadHigh > 0 && <div className="risk r-high"><b>🚨 {unreadHigh} unread high-risk alert(s)</b></div>}
            {!items.length && <p className="muted">No alerts or shared cases yet. They appear here live.</p>}
            <ul className="history">
              {items.map((i) => {
                const o = i.footCheck ? evaluateFootCheck(i.footCheck).outcome : undefined;
                return (
                  <li key={i.id} className={`card inbox ${i.status} ${i.alert ? 'al-' + i.alert.level : ''}`} onClick={() => { setOpenId(i.id); setText(''); }}>
                    <div className="entry-head">
                      {i.status === 'sent' && <span className="dot" aria-label="unread" />}
                      <b>{i.patient}</b>
                      <span className="muted">{i.sentAt.replace('T', ' ')}</span>
                    </div>
                    {i.alert ? (
                      <div><span className={`lvl l-${i.alert.level}`}>{LEVEL_TEXT[i.alert.level]} risk</span> 🛡️ Risk agent: {i.alert.signals.map((x) => x.title).join(' · ')}</div>
                    ) : (
                      <div>{i.type === 'foot_check' ? `Foot check of ${i.footCheck?.date}: tool output “${o && OUTCOME_TEXT[o].title}”` : `7-day summary (to ${i.snapshotTo})`}</div>
                    )}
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
            {open.alert && (
              <div className={`card al-${open.alert.level}`}>
                <h3>🛡️ Risk agent alert: <span className={`lvl l-${open.alert.level}`}>{LEVEL_TEXT[open.alert.level]}</span></h3>
                <ul>{open.alert.signals.map((x) => <li key={x.key}><b>[{LEVEL_TEXT[x.level]}] {x.title}.</b> {x.detail}</li>)}</ul>
              </div>
            )}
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
