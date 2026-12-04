import type { AppState, Settings } from '../types';
import { RULES } from '../logic/rules';
import { SOURCES } from '../logic/sources';
import { buildDemoState } from '../data/demo';
import { todayISO } from '../store';

interface Props {
  state: AppState;
  update: (fn: (s: AppState) => AppState) => void;
  onResetAll: () => void;
}

export default function About({ state, update, onResetAll }: Props) {
  const set = (p: Partial<Settings>) => update((s) => ({ ...s, settings: { ...s.settings, ...p } }));
  return (
    <section>
      <h2>How GlucoFoot works</h2>
      <div className="card">
        <p><b>Meal AI:</b> a model that runs on your phone. It remembers your past meals and the glucose measured 2 hours after them, retrieves the most similar ones for a new meal, predicts your 2-hour glucose and tells you whether to eat it, eat less, or choose a better option.</p>
        <p><b>Risk agent:</b> after every entry it checks your glucose (very low or very high values, repeated high values) and your foot checks (wound, redness, swelling, change on the photo). When it finds a moderate or high risk, it <b>alerts your doctor automatically</b>.</p>
        <p><b>Rules:</b> the observations in the Log and Foot tabs come from numbered rules with their sources (ADA 2026, IWGDF 2023).</p>
        <p className="muted small">Prototype for HackNHeal 2026, with synthetic data. The models are not clinically validated. If you feel unwell, contact your doctor or emergency services directly.</p>
      </div>

      <h2>Who can see your data</h2>
      <div className="card">
        <p>Everything stays on this device (browser storage). There is no account and no server. Your doctor receives the risk agent's alerts automatically (you can turn this off below) and the cases you choose to send. Patient and doctor are connected on this device in this prototype. Framework considered: Tunisian law 2004-63 on personal data protection; telemedicine decree 2022-318 (for a future tele-expertise version, access would be limited to the treating team, with consent).</p>
      </div>

      <h2>My glucose targets</h2>
      <div className="card form">
        <p className="muted small">Default values are the ADA general targets for many non-pregnant adults. Your doctor may set different targets for you.</p>
        <label>Fasting / before meal, minimum <input type="number" value={state.settings.fastingMin} onChange={(e) => set({ fastingMin: Number(e.target.value) })} /></label>
        <label>Fasting / before meal, maximum <input type="number" value={state.settings.fastingMax} onChange={(e) => set({ fastingMax: Number(e.target.value) })} /></label>
        <label>2 h after meal, below <input type="number" value={state.settings.postMealMax} onChange={(e) => set({ postMealMax: Number(e.target.value) })} /></label>
        <label className="check"><input type="checkbox" checked={state.settings.targetSource === 'doctor'} onChange={(e) => set({ targetSource: e.target.checked ? 'doctor' : 'ada_default' })} /> These targets were set by my doctor</label>
        <label className="check"><input type="checkbox" checked={state.settings.autoAlert !== false} onChange={(e) => set({ autoAlert: e.target.checked })} /> Risk agent: alert my doctor automatically</label>
        <label>Name shown on the summary <input value={state.settings.pseudonym} onChange={(e) => set({ pseudonym: e.target.value })} /></label>
      </div>

      <h2>Rule catalogue</h2>
      <table className="rules">
        <tbody>
          {Object.values(RULES).map((r) => <tr key={r.id}><td>{r.id}</td><td>{r.title}</td><td>{SOURCES[r.sourceId].label}</td></tr>)}
        </tbody>
      </table>

      <h2>Demo</h2>
      <div className="row wrap">
        <button onClick={() => confirm('Replace all data with the synthetic demo?') && (onResetAll(), update(() => buildDemoState(todayISO())))}>Load synthetic demo data</button>
        <button onClick={() => confirm('Delete all data on this device, including items shared with the doctor?') && onResetAll()}>Delete all my data</button>
      </div>
      <p className="muted small">GlucoFoot v0.1, HackNHeal 2026 prototype. Not a medical device.</p>
    </section>
  );
}
