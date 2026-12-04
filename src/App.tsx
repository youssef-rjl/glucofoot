import { useEffect, useState } from 'react';
import { usePersistentState, todayISO, EMPTY_STATE } from './store';
import { buildDemoState } from './data/demo';
import Today from './components/Today';
import Foot from './components/Foot';
import Summary from './components/Summary';
import About from './components/About';
import { SafetyBanner } from './components/common';

type Tab = 'today' | 'foot' | 'summary' | 'about';
const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'today', label: 'Meals & glucose', icon: '🍽️' },
  { id: 'foot', label: 'Foot check', icon: '🦶' },
  { id: 'summary', label: 'Doctor summary', icon: '📄' },
  { id: 'about', label: 'Safety & settings', icon: '⚙️' },
];

export default function App() {
  const [state, update] = usePersistentState();
  const [tab, setTab] = useState<Tab>('today');

  useEffect(() => {
    if (new URLSearchParams(location.search).get('demo') === '1') {
      update(() => buildDemoState(todayISO()));
      history.replaceState(null, '', location.pathname);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="app">
      <header className="top no-print">
        <div className="brand">
          <span className="logo">GF</span> GlucoFoot
          {state.demo && <span className="demo-chip">Synthetic demo data</span>}
          {state.demo && (
            <button className="exit-demo" onClick={() => confirm('Leave the demo and start with an empty app? Demo data will be removed from this device.') && update(() => EMPTY_STATE)}>
              Exit demo
            </button>
          )}
        </div>
        <SafetyBanner />
      </header>
      <main>
        {tab === 'today' && <Today state={state} update={update} />}
        {tab === 'foot' && <Foot state={state} update={update} />}
        {tab === 'summary' && <Summary state={state} />}
        {tab === 'about' && <About state={state} update={update} />}
      </main>
      <nav className="tabs no-print" aria-label="Main">
        {TABS.map((t) => (
          <button key={t.id} className={tab === t.id ? 'active' : ''} onClick={() => setTab(t.id)} aria-current={tab === t.id}>
            <span aria-hidden>{t.icon}</span>
            {t.label}
          </button>
        ))}
      </nav>
    </div>
  );
}
