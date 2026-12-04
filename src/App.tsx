import { useEffect, useState } from 'react';
import { usePersistentState, todayISO, EMPTY_STATE, useChannel } from './store';
import { buildDemoState } from './data/demo';
import { EMPTY_CHANNEL } from './logic/sharing';
import Today from './components/Today';
import Foot from './components/Foot';
import Summary from './components/Summary';
import About from './components/About';
import PatientDoctor from './components/PatientDoctor';
import DoctorApp from './components/DoctorApp';
import { SafetyBanner } from './components/common';

type Tab = 'today' | 'foot' | 'summary' | 'doctor' | 'about';
const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'today', label: 'Meals & glucose', icon: '🍽️' },
  { id: 'foot', label: 'Foot check', icon: '🦶' },
  { id: 'summary', label: 'Summary', icon: '📄' },
  { id: 'doctor', label: 'My doctor', icon: '✉️' },
  { id: 'about', label: 'Settings', icon: '⚙️' },
];

export default function App() {
  if (new URLSearchParams(location.search).get('role') === 'doctor') return <DoctorApp />;
  return <PatientApp />;
}

function PatientApp() {
  const [state, update] = usePersistentState();
  const [channel, setChannel] = useChannel();
  const [tab, setTab] = useState<Tab>('today');
  const unreadReplies = channel.items.reduce((n, i) => n + i.replies.length, 0);

  useEffect(() => {
    if (new URLSearchParams(location.search).get('demo') === '1') {
      update(() => buildDemoState(todayISO()));
      setChannel(() => EMPTY_CHANNEL);
      history.replaceState(null, '', location.pathname);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const resetAll = () => { update(() => EMPTY_STATE); setChannel(() => EMPTY_CHANNEL); };

  return (
    <div className="app">
      <header className="top no-print">
        <div className="brand">
          <span className="logo">GF</span> GlucoFoot
          {state.demo && <span className="demo-chip">Synthetic demo data</span>}
          {state.demo && (
            <button className="exit-demo" onClick={() => confirm('Leave the demo and start with an empty app? Demo data and shared items will be removed from this device.') && resetAll()}>
              Exit demo
            </button>
          )}
        </div>
        <SafetyBanner />
      </header>
      <main>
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
            {t.id === 'doctor' && unreadReplies > 0 && <i className="badge">{unreadReplies}</i>}
          </button>
        ))}
      </nav>
    </div>
  );
}
