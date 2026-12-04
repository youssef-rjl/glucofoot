import type React from 'react';
import { useEffect, useRef, useState } from 'react';
import type { Answer, AppState, ComparisonResult, FootCheck, FootPhoto, FootSide } from '../types';
import { evaluateFootCheck, OUTCOME_TEXT, SIDE_LABEL, SIDES, SYMPTOMS } from '../logic/footCheck';
import { QUALITY_REASON_TEXT, QC } from '../logic/imageQuality';
import { compareWithPrevious, FOOT_PATH, loadFile, processImage, syntheticFoot, TOES, type SyntheticVariant } from '../logic/imageTools';
import { nowLocal, todayISO, uid } from '../store';
import type { Channel } from '../logic/sharing';
import SendToDoctor from './SendToDoctor';
import { FindingList } from './common';

interface Props {
  state: AppState;
  update: (fn: (s: AppState) => AppState) => void;
  channel: Channel;
  setChannel: (fn: (c: Channel) => Channel) => void;
}

export function GhostOutline({ mirror }: { mirror?: boolean }) {
  return (
    <svg className="ghost" viewBox="0 0 300 400" preserveAspectRatio="xMidYMid meet" aria-hidden style={mirror ? { transform: 'scaleX(-1)' } : undefined}>
      <path d={FOOT_PATH} />
      {TOES.map((t, i) => <circle key={i} cx={t.cx} cy={t.cy} r={t.r} />)}
    </svg>
  );
}

/** Image with the comparison heatmap drawn on top (per-cell change score; nothing hidden). */
export function Heatmap({ photo, cmp }: { photo: FootPhoto; cmp?: ComparisonResult }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const img = new Image();
    img.onload = () => {
      const c = ref.current;
      if (!c) return;
      c.width = img.width;
      c.height = img.height;
      const ctx = c.getContext('2d')!;
      ctx.drawImage(img, 0, 0);
      if (cmp) {
        const n = Math.sqrt(cmp.cellScores.length);
        const cw = img.width / n, ch = img.height / n;
        cmp.cellScores.forEach((s, k) => {
          const a = Math.min(0.65, s / 60);
          if (a < 0.12) return;
          ctx.fillStyle = `rgba(255,${s >= 28 ? 0 : 160},0,${a})`;
          ctx.fillRect((k % n) * cw, Math.floor(k / n) * ch, cw, ch);
        });
      }
    };
    img.src = photo.dataUrl;
  }, [photo, cmp]);
  return <canvas ref={ref} className="photo" />;
}

function Camera({ side, onShot, onClose }: { side: FootSide; onShot: (c: HTMLCanvasElement) => void; onClose: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [err, setErr] = useState('');
  useEffect(() => {
    let stream: MediaStream | undefined;
    navigator.mediaDevices?.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } } })
      .then((s) => { stream = s; if (video.current) { video.current.srcObject = s; video.current.play(); } })
      .catch(() => setErr('Camera not available. Use "Upload photo" instead.'));
    return () => stream?.getTracks().forEach((t) => t.stop());
  }, []);
  const shoot = () => {
    const v = video.current!;
    const c = document.createElement('canvas');
    c.width = v.videoWidth;
    c.height = v.videoHeight;
    c.getContext('2d')!.drawImage(v, 0, 0);
    onShot(c);
  };
  return (
    <div className="camera">
      <div className="viewport">
        <video ref={video} playsInline muted />
        <GhostOutline mirror={side === 'right'} />
      </div>
      {err ? <p className="warn">{err}</p> : <p className="muted small">Place the sole of the {side} foot inside the outline, in good light, phone still.</p>}
      <div className="row">
        <button className="primary" onClick={shoot} disabled={!!err}>Take photo</button>
        <button onClick={onClose}>Close</button>
      </div>
    </div>
  );
}

function PhotoSlot({ side, photo, cmp, onPhoto, demo }: { side: FootSide; photo?: FootPhoto; cmp?: ComparisonResult; onPhoto: (p: FootPhoto) => void; demo: boolean }) {
  const [cam, setCam] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const fromSynthetic = (v: SyntheticVariant) => onPhoto(processImage(syntheticFoot(v, Date.now() % 100000, side === 'right'), 300, 400, true));
  return (
    <div className="card slot">
      <h4>{SIDE_LABEL[side]}</h4>
      {cam ? (
        <Camera side={side} onClose={() => setCam(false)} onShot={(c) => { onPhoto(processImage(c, c.width, c.height, false)); setCam(false); }} />
      ) : (
        <>
          {photo ? (
            <div className="viewport small">
              <Heatmap photo={photo} cmp={cmp} />
              {!photo.quality.ok && <span className="stamp">NOT USABLE</span>}
            </div>
          ) : (
            <div className="viewport small empty"><GhostOutline mirror={side === 'right'} /></div>
          )}
          {photo && (
            <div className={photo.quality.ok ? 'qc ok' : 'qc bad'}>
              {photo.quality.ok ? 'Photo quality check passed (light and focus). This says nothing about the foot itself.' : <>Photo not usable: {photo.quality.reasons.map((r) => QUALITY_REASON_TEXT[r]).join('; ')}. Please retake.</>}
              <details>
                <summary>Measurements (rule F-QC-01)</summary>
                brightness {photo.quality.brightness.toFixed(0)} (accepted {QC.DARK_MEAN}-{QC.BRIGHT_MEAN}), sharpness {photo.quality.sharpness.toFixed(0)} (min {QC.MIN_SHARPNESS}), over/under-exposed pixels {(photo.quality.clippedFraction * 100).toFixed(0)}%.
                {photo.synthetic && ' Synthetic demo image.'}
              </details>
            </div>
          )}
          {cmp && photo?.quality.ok && (
            <p className={cmp.changed ? 'warn' : 'muted small'}>
              Compared with {cmp.comparedWithDate}: {cmp.changed ? 'visual difference detected (orange/red areas)' : 'no change detected by this tool'} · max cell score {cmp.maxScore}, mean {cmp.meanScore} (rule {cmp.changed ? 'F-CMP-01' : 'F-CMP-03'})
            </p>
          )}
          <div className="row wrap">
            <button className="primary" onClick={() => setCam(true)}>📷 Camera with guide</button>
            <button onClick={() => fileRef.current?.click()}>Upload photo</button>
            <input ref={fileRef} type="file" accept="image/*" capture="environment" hidden onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              const img = await loadFile(f);
              onPhoto(processImage(img, img.naturalWidth, img.naturalHeight, false));
              e.target.value = '';
            }} />
          </div>
          {demo && (
            <div className="row wrap demo-row">
              <small className="muted">Synthetic test images:</small>
              <button onClick={() => fromSynthetic('blurry')}>blurry</button>
              <button onClick={() => fromSynthetic('dark')}>dark</button>
              <button onClick={() => fromSynthetic('sharp')}>sharp</button>
              <button onClick={() => fromSynthetic('changed')}>sharp + red area</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export function ResultCard({ check, children }: { check: FootCheck; children?: React.ReactNode }) {
  const { outcome, findings } = evaluateFootCheck(check);
  const t = OUTCOME_TEXT[outcome];
  return (
    <div className={`card result o-${outcome}`}>
      <h3>{t.title}</h3>
      <p>{t.body}</p>
      <FindingList findings={findings} />
      {children}
    </div>
  );
}

export default function Foot({ state, update, channel, setChannel }: Props) {
  const today = todayISO();
  const existing = state.footChecks.find((c) => c.date === today);
  const [draft, setDraft] = useState<FootCheck>(() => existing ?? { id: uid(), date: today, time: '', photos: {}, comparisons: {}, symptoms: {} });
  const [saved, setSaved] = useState<boolean>(!!existing);
  const others = state.footChecks.filter((c) => c.date !== today);

  const setPhoto = (side: FootSide, p: FootPhoto) => {
    setSaved(false);
    setDraft((d) => ({ ...d, photos: { ...d.photos, [side]: p }, comparisons: { ...d.comparisons, [side]: compareWithPrevious(others, today, side, p) } }));
  };
  const setAnswer = (k: string, a: Answer) => { setSaved(false); setDraft((d) => ({ ...d, symptoms: { ...d.symptoms, [k]: a } })); };
  const save = () => {
    const c = { ...draft, time: new Date().toTimeString().slice(0, 5) };
    update((s) => ({ ...s, footChecks: [...s.footChecks.filter((x) => x.date !== today), c] }));
    setDraft(c);
    setSaved(true);
  };
  const history = [...state.footChecks].sort((a, b) => b.date.localeCompare(a.date));

  return (
    <section>
      <h2>Daily foot check</h2>
      <p className="muted small">Once a day, in good light. Look at both feet, including between the toes (IWGDF prevention guidance). Use a mirror or ask someone to help if needed.</p>
      {existing && saved && <p className="muted small">Today's check is saved. You can redo it; the new one replaces it.</p>}

      <h3>1. Photos</h3>
      <div className="slots">
        {SIDES.map((s) => <PhotoSlot key={s} side={s} photo={draft.photos[s]} cmp={draft.comparisons[s]} onPhoto={(p) => setPhoto(s, p)} demo={state.demo} />)}
      </div>

      <h3>2. What do you see or feel today?</h3>
      <div className="card">
        {SYMPTOMS.map((s) => (
          <div key={s.key} className="q">
            <span>{s.label}</span>
            <span className="seg">
              {(['yes', 'no', 'unsure'] as Answer[]).map((a) => (
                <button key={a} className={draft.symptoms[s.key] === a ? 'on' : ''} onClick={() => setAnswer(s.key, a)}>{a === 'unsure' ? 'not sure' : a}</button>
              ))}
            </span>
          </div>
        ))}
        <label>
          Note for your doctor (optional)
          <input value={draft.note ?? ''} onChange={(e) => setDraft({ ...draft, note: e.target.value })} placeholder="e.g. new shoes since Monday" />
        </label>
      </div>

      <div className="row big">
        <button className="primary" onClick={save}>{saved ? 'Saved ✓' : 'Save today\'s check'}</button>
      </div>
      {saved && (
        <ResultCard check={draft}>
          <SendToDoctor
            key={draft.id + draft.time}
            channel={channel}
            setChannel={setChannel}
            highlight={evaluateFootCheck(draft).outcome !== 'no_change_detected' && evaluateFootCheck(draft).outcome !== 'baseline'}
            label="Send this foot check to my doctor"
            build={(note) => ({ id: uid(), type: 'foot_check', sentAt: nowLocal(), patient: state.settings.pseudonym, note, footCheck: draft, status: 'sent', replies: [] })}
          />
        </ResultCard>
      )}

      <h3>History</h3>
      {!history.length && <p className="muted">No check yet.</p>}
      <ul className="history">
        {history.map((c) => {
          const o = evaluateFootCheck(c).outcome;
          return (
            <li key={c.id} className={`card o-${o}`}>
              <b>{c.date}</b> · {OUTCOME_TEXT[o].title}
              <div className="thumbs">
                {SIDES.map((s) => c.photos[s] && <Heatmap key={s} photo={c.photos[s]!} cmp={c.comparisons[s]} />)}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
