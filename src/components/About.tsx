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
      <h2>Safety: what this tool does and does not do</h2>
      <div className="card">
        <p><b>Does:</b> organise your meals, glucose readings and daily foot checks; explain observations with fixed, numbered rules and their sources; prepare a summary for your doctor.</p>
        <p><b>Does not:</b> diagnose, judge urgency, tell you that your foot is without problems, or change any medicine or dose. When data are missing or a photo is unusable, it says <i>“uncertain, please show your doctor”</i> instead of guessing.</p>
        <p><b>Image checks</b> (photo quality, day-to-day colour comparison) are engineering heuristics tested on synthetic images only. They are <b>not clinically validated</b>.</p>
        <p><b>No AI-generated text:</b> every sentence shown comes from a written rule template.</p>
      </div>

      <h2>Who can see your data</h2>
      <div className="card">
        <p>Everything stays on this device (browser storage). There is no account and no server. Only you decide what to send to your doctor (tab “My doctor”), after giving consent, and you can withdraw it at any time. Framework considered: Tunisian law 2004-63 on personal data protection; telemedicine decree 2022-318 (for a future tele-expertise version, access would be limited to the treating team, with consent).</p>
      </div>

      <h2>My glucose targets</h2>
      <div className="card form">
        <p className="muted small">Default values are the ADA general targets for many non-pregnant adults. Your doctor may set different targets for you.</p>
        <label>Fasting / before meal, minimum <input type="number" value={state.settings.fastingMin} onChange={(e) => set({ fastingMin: Number(e.target.value) })} /></label>
        <label>Fasting / before meal, maximum <input type="number" value={state.settings.fastingMax} onChange={(e) => set({ fastingMax: Number(e.target.value) })} /></label>
        <label>2 h after meal, below <input type="number" value={state.settings.postMealMax} onChange={(e) => set({ postMealMax: Number(e.target.value) })} /></label>
        <label className="check"><input type="checkbox" checked={state.settings.targetSource === 'doctor'} onChange={(e) => set({ targetSource: e.target.checked ? 'doctor' : 'ada_default' })} /> These targets were set by my doctor</label>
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
