import type React from 'react';
import { useEffect, useMemo, useState } from 'react';
import { usePersistentState, todayISO, EMPTY_STATE, useChannel, nowLocal, uid } from './store';
import { buildDemoState } from './data/demo';
import { EMPTY_CHANNEL, pushAlert, sentSignalKeys } from './logic/sharing';
import { assessRisk, maxLevel, signalsToSend } from './logic/riskAgent';
import Today from './components/Today';
import Foot from './components/Foot';
import Summary from './components/Summary';
import About from './components/About';
import PatientDoctor from './components/PatientDoctor';
import DoctorApp from './components/DoctorApp';
import MealAI from './components/MealAI';
import RiskBanner from './components/RiskBanner';
import RoleChooser from './components/RoleChooser';

type Role = 'patient' | 'doctor' | null;
const readRole = (): Role => { const r = new URLSearchParams(location.search).get('role'); return r === 'patient' || r === 'doctor' ? r : null; };

export default function App() {
  const [role, setRole] = useState<Role>(readRole);
  useEffect(() => {
    const onPop = () => setRole(readRole());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  const go = (r: Role) => { history.pushState(null, '', r ? `?role=${r}` : location.pathname); setRole(r); };
  if (role === 'doctor') return <DoctorApp onSwitch={() => go(null)} />;
  if (role === 'patient') return <PatientApp onSwitch={() => go(null)} />;
  return <DemoLoader><RoleChooser onPick={go} /></DemoLoader>;
}

/** ?demo=1 loads the synthetic patient, then shows the role chooser. */
function DemoLoader({ children }: { children: React.ReactNode }) {
  const [, update] = usePersistentState();
  const [, setChannel] = useChannel();
  useEffect(() => {
    if (new URLSearchParams(location.search).get('demo') === '1') {
      update(() => buildDemoState(todayISO()));
      setChannel(() => EMPTY_CHANNEL);
      history.replaceState(null, '', location.pathname);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return <>{children}</>;
}

type Tab = 'ai' | 'today' | 'foot' | 'summary' | 'doctor' | 'about';
const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'ai', label: 'Meal AI', icon: '🤖' },
  { id: 'today', label: 'Log', icon: '🍽️' },
  { id: 'foot', label: 'Foot', icon: '🦶' },
  { id: 'summary', label: 'Summary', icon: '📄' },
  { id: 'doctor', label: 'Doctor', icon: '✉️' },
  { id: 'about', label: 'Settings', icon: '⚙️' },
];

function PatientApp({ onSwitch }: { onSwitch: () => void }) {
  const [state, update] = usePersistentState();
  const [channel, setChannel] = useChannel();
  const [tab, setTab] = useState<Tab>('ai');
  const risk = useMemo(() => assessRisk(state, todayISO()), [state]);
  const replies = channel.items.reduce((n, i) => n + i.replies.length, 0);

  // Risk agent: after every data change, send new moderate/high signals to the doctor automatically.
  useEffect(() => {
    if (state.settings.autoAlert === false) return;
    if (!signalsToSend(risk, sentSignalKeys(channel)).length) return;
    setChannel((c) => {
      const send = signalsToSend(risk, sentSignalKeys(c));
      if (!send.length) return c;
      const fcId = send.find((s) => s.footCheckId)?.footCheckId;
      return pushAlert(c, {
        id: uid(), type: 'alert', sentAt: nowLocal(), patient: state.settings.pseudonym, status: 'sent', replies: [],
        alert: { level: maxLevel(send.map((s) => s.level)), signals: send },
        footCheck: fcId ? state.footChecks.find((f) => f.id === fcId) : undefined,
      });
    });
  }, [risk]); // eslint-disable-line react-hooks/exhaustive-deps

  const resetAll = () => { update(() => EMPTY_STATE); setChannel(() => EMPTY_CHANNEL); };

  return (
    <div className="app">
      <header className="top no-print">
        <div className="brand">
          <span className="logo">GF</span> GlucoFoot
          {state.demo && <span className="demo-chip">Demo data</span>}
          <span className="spacer" />
          {state.demo && <button className="exit-demo" onClick={() => confirm('Leave the demo and start with an empty app?') && resetAll()}>Exit demo</button>}
          <button className="exit-demo" onClick={onSwitch}>Switch role</button>
        </div>
      </header>
      <RiskBanner risk={risk} channel={channel} />
      <main>
        {tab === 'ai' && <MealAI state={state} />}
        {tab === 'today' && <Today state={state} update={update} />}
        {tab === 'foot' && <Foot state={state} update={update} channel={channel} setChannel={setChannel} />}
        {tab === 'summary' && <Summary state={state} />}
        {tab === 'doctor' && <PatientDoctor state={state} channel={channel} setChannel={setChannel} />}
        {tab === 'about' && <About state={state} update={update} onResetAll={resetAll} />}
      </main>
      <nav className="tabs no-print" aria-label="Main">
        {TABS.map((t) => (
          <button key={t.id} className={tab === t.id ? 'active' : ''} onClick={() => setTab(t.id)} aria-current={tab === t.id}>
            <span aria-hidden>{t.icon}</span>
            {t.label}
            {t.id === 'doctor' && replies > 0 && <i className="badge">{replies}</i>}
          </button>
        ))}
      </nav>
    </div>
  );
}
