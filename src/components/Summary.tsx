import { useState } from 'react';
import type { AppState } from '../types';
import { buildSummary } from '../logic/summary';
import { CONTEXT_LABEL, RULES } from '../logic/rules';
import { SOURCES } from '../logic/sources';
import { FOOD_BY_ID } from '../data/foods';
import { OUTCOME_TEXT, SIDES, SYMPTOMS } from '../logic/footCheck';
import { todayISO } from '../store';
import { FindingList, KIND_LABEL } from './common';
import { Heatmap } from './Foot';
import { PlateCues } from './Today';

export default function Summary({ state, to }: { state: AppState; to?: string }) {
  const [days, setDays] = useState(7);
  const s = buildSummary(state, to ?? todayISO(), days);
  const usedRules = [...new Set(s.allFindings.map((f) => f.ruleId))].sort();
  const fById = (id: string) => s.readingFindings.filter((f) => f.refs.readingIds?.includes(id));
  return (
    <section className="report">
      <div className="no-print row">
        <select value={days} onChange={(e) => setDays(Number(e.target.value))} aria-label="Period">
          <option value={7}>Last 7 days</option>
          <option value={14}>Last 14 days</option>
          <option value={30}>Last 30 days</option>
        </select>
        <button className="primary" onClick={() => window.print()}>Print / save as PDF</button>
      </div>

      <header className="report-head">
        <h2>GlucoFoot: summary for the consultation</h2>
        <p><b>{state.settings.pseudonym}</b> · period {s.from} to {s.to} · generated {new Date().toLocaleString()}</p>
        <p className="disclaimer">
          Prepared by the patient with GlucoFoot (hackathon prototype). It is a structured view of self-logged data, produced by fixed rules (IDs in brackets).
          It is not a diagnosis, does not assess urgency and contains no treatment advice. Image checks are engineering heuristics, not clinically validated.
          {state.demo && <b> All data in this document are synthetic (demo).</b>}
        </p>
      </header>

      <h3>1. Questions for the consultation</h3>
      <ol className="questions">
        {s.questions.map((q, i) => <li key={i}>{q.text} <span className="muted">[{q.ruleIds.join(', ')}]</span></li>)}
      </ol>

      <h3>2. Glucose readings (mg/dL)</h3>
      <p className="muted small">
        Targets used: fasting/pre-meal {state.settings.fastingMin}-{state.settings.fastingMax}, 2 h post-meal &lt;{state.settings.postMealMax}
        {' '}({state.settings.targetSource === 'doctor' ? 'set by the doctor' : 'ADA general default, not yet individualised'}).
      </p>
      <table>
        <thead><tr><th>Date / time</th><th>Value</th><th>Moment</th><th>Context</th><th>Rule output</th></tr></thead>
        <tbody>
          {s.readings.map((r) => (
            <tr key={r.id} className={fById(r.id).some((f) => f.kind === 'excluded') ? 'excluded' : ''}>
              <td>{r.time ? r.time.replace('T', ' ') : <i>no time</i>}</td>
              <td><b>{r.value}</b></td>
              <td>{r.context ? CONTEXT_LABEL[r.context] : <i>not set</i>}</td>
              <td>{r.tags.join(', ')}</td>
              <td>{fById(r.id).map((f) => `${KIND_LABEL[f.kind]} [${f.ruleId}]`).join('; ') || '-'}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h3>3. Patterns (fixed rules, associations only)</h3>
      <FindingList findings={s.patternFindings} empty="No pattern found by the rules." />

      <h3>4. Meals</h3>
      <table>
        <thead><tr><th>Date / time</th><th>Meal</th><th>Composition</th><th>Rules</th></tr></thead>
        <tbody>
          {s.meals.map((m) => (
            <tr key={m.id}>
              <td>{m.time ? m.time.replace('T', ' ') : <i>no time</i>}</td>
              <td>{m.label}: {m.items.map((i) => `${FOOD_BY_ID[i.foodId]?.name} (${i.portion})`).join(', ')}</td>
              <td><PlateCues meal={m} /></td>
              <td>{s.mealFindings.filter((f) => f.refs.mealIds?.includes(m.id)).map((f) => f.ruleId).join(', ')}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h3>5. Daily foot checks</h3>
      {s.foot.map(({ check, outcome, findings }) => (
        <div key={check.id} className={`card o-${outcome} avoid-break`}>
          <b>{check.date} {check.time}</b> · {OUTCOME_TEXT[outcome].title}
          <div className="muted small">
            Checklist: {SYMPTOMS.map((q) => `${q.label.split(' (')[0]}: ${check.symptoms[q.key] ?? 'not answered'}`).join(' · ')}
            {check.note && <> · Note: “{check.note}”</>}
          </div>
          <div className="thumbs">{SIDES.map((sd) => check.photos[sd] && <Heatmap key={sd} photo={check.photos[sd]!} cmp={check.comparisons[sd]} />)}</div>
          <FindingList findings={findings} />
        </div>
      ))}
      <FindingList findings={s.footFindings.filter((f) => f.ruleId === 'F-DAILY-01')} />

      <h3>6. Rules and sources used in this document</h3>
      <table className="rules">
        <tbody>
          {usedRules.map((id) => <tr key={id}><td>{id}</td><td>{RULES[id].title}</td><td>{SOURCES[RULES[id].sourceId].label}</td></tr>)}
        </tbody>
      </table>
      <p className="muted small">Data access: this document was generated on the patient's device. GlucoFoot has no server; data are shared only when the patient chooses to give this document to a health professional.</p>
    </section>
  );
}
