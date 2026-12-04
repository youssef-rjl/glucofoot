import { useMemo, useState } from 'react';
import type { AppState, GlucoseContext, GlucoseReading, Meal, MealItem, MealLabel, Portion } from '../types';
import { FOODS, FOOD_BY_ID } from '../data/foods';
import { CONTEXT_LABEL, evaluateMeal, evaluatePatterns, evaluateReading, mealProfile } from '../logic/rules';
import { addDays } from '../data/seed';
import { nowLocal, todayISO, uid } from '../store';
import { FindingList } from './common';
import { preMealCheck, PRE_MEAL_DISCLAIMER } from '../logic/preMeal';

interface Props {
  state: AppState;
  update: (fn: (s: AppState) => AppState) => void;
}

const TAGS = ['activity', 'stress', 'illness', 'poor sleep'];
const LABELS: MealLabel[] = ['breakfast', 'lunch', 'dinner', 'snack'];

function GlucoseForm({ state, update, onDone }: Props & { onDone: () => void }) {
  const [value, setValue] = useState('');
  const [time, setTime] = useState(nowLocal());
  const [context, setContext] = useState<GlucoseContext | ''>('');
  const [tags, setTags] = useState<string[]>([]);
  const [mealId, setMealId] = useState('');
  const recentMeals = state.meals.filter((m) => m.time).sort((a, b) => b.time!.localeCompare(a.time!)).slice(0, 6);
  const v = Number(value);
  const save = () => {
    const r: GlucoseReading = { id: uid(), value: v, time: time || undefined, context: context || undefined, tags, mealId: mealId || undefined };
    update((s) => ({ ...s, readings: [...s.readings, r] }));
    onDone();
  };
  return (
    <div className="card form">
      <h3>Add a glucose reading</h3>
      <label>
        Value (mg/dL)
        <input inputMode="numeric" type="number" value={value} onChange={(e) => setValue(e.target.value)} placeholder="e.g. 145" />
      </label>
      <label>
        Time <small className="muted">(clear it if you do not know)</small>
        <input type="datetime-local" value={time} onChange={(e) => setTime(e.target.value)} />
      </label>
      <fieldset>
        <legend>When was it measured?</legend>
        <div className="chips">
          {(Object.keys(CONTEXT_LABEL) as GlucoseContext[]).map((c) => (
            <button key={c} className={context === c ? 'chip on' : 'chip'} onClick={() => setContext(context === c ? '' : c)}>{CONTEXT_LABEL[c]}</button>
          ))}
        </div>
      </fieldset>
      {context === 'post_meal_2h' && (
        <label>
          Which meal?
          <select value={mealId} onChange={(e) => setMealId(e.target.value)}>
            <option value="">Match automatically by time</option>
            {recentMeals.map((m) => <option key={m.id} value={m.id}>{m.label} {m.time!.replace('T', ' ')}</option>)}
          </select>
        </label>
      )}
      <fieldset>
        <legend>Context (optional)</legend>
        <div className="chips">
          {TAGS.map((t) => (
            <button key={t} className={tags.includes(t) ? 'chip on' : 'chip'} onClick={() => setTags(tags.includes(t) ? tags.filter((x) => x !== t) : [...tags, t])}>{t}</button>
          ))}
        </div>
      </fieldset>
      {(!time || !context) && value && <p className="warn">Without a time and a moment, this reading will be saved but marked "not interpreted" (rule G-DATA-01).</p>}
      <div className="row">
        <button className="primary" disabled={!value || Number.isNaN(v)} onClick={save}>Save reading</button>
        <button onClick={onDone}>Cancel</button>
      </div>
    </div>
  );
}

function MealForm({ state, update, onDone }: Props & { onDone: () => void }) {
  const [label, setLabel] = useState<MealLabel>('lunch');
  const [time, setTime] = useState(nowLocal());
  const [items, setItems] = useState<MealItem[]>([]);
  const [q, setQ] = useState('');
  const shown = FOODS.filter((f) => (f.name + ' ' + f.en).toLowerCase().includes(q.toLowerCase()));
  const draft: Meal = { id: 'draft', label, time: time || undefined, items };
  const toggle = (id: string) => setItems(items.some((i) => i.foodId === id) ? items.filter((i) => i.foodId !== id) : [...items, { foodId: id, portion: 'medium' }]);
  const setPortion = (id: string, portion: Portion) => setItems(items.map((i) => (i.foodId === id ? { ...i, portion } : i)));
  return (
    <div className="card form">
      <h3>Log a meal</h3>
      <div className="chips">
        {LABELS.map((l) => <button key={l} className={label === l ? 'chip on' : 'chip'} onClick={() => setLabel(l)}>{l}</button>)}
      </div>
      <label>
        Time <small className="muted">(clear it if you do not know)</small>
        <input type="datetime-local" value={time} onChange={(e) => setTime(e.target.value)} />
      </label>
      <input placeholder="Search: couscous, mloukhia, tabouna…" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="chips foods">
        {shown.map((f) => (
          <button key={f.id} className={items.some((i) => i.foodId === f.id) ? 'chip on' : 'chip'} onClick={() => toggle(f.id)}>{f.name}</button>
        ))}
      </div>
      {items.length > 0 && (
        <ul className="items">
          {items.map((i) => (
            <li key={i.foodId}>
              <span>{FOOD_BY_ID[i.foodId].name}</span>
              <span className="seg">
                {(['small', 'medium', 'large'] as Portion[]).map((p) => (
                  <button key={p} className={i.portion === p ? 'on' : ''} onClick={() => setPortion(i.foodId, p)}>{p}</button>
                ))}
              </span>
            </li>
          ))}
        </ul>
      )}
      {items.length > 0 && <PlateCues meal={draft} />}
      {items.length > 0 && <FindingList findings={evaluateMeal(draft)} />}
      {items.length > 0 && (
        <div className="premeal">
          <h4>Before you eat: compare with my log</h4>
          <FindingList findings={preMealCheck(draft, state.meals, state.readings, state.settings)} />
          <p className="muted small">{PRE_MEAL_DISCLAIMER}</p>
        </div>
      )}
      <div className="row">
        <button className="primary" disabled={!items.length} onClick={() => { update((s) => ({ ...s, meals: [...s.meals, { ...draft, id: uid() }] })); onDone(); }}>Save meal</button>
        <button onClick={onDone}>Cancel</button>
      </div>
    </div>
  );
}

export function PlateCues({ meal }: { meal: Meal }) {
  const p = mealProfile(meal);
  const base = p.carbBases.length ? p.carbBases.map((c) => c.replace('_', ' ')).join(', ') : 'none logged';
  return (
    <div className="cues" aria-label="Meal composition cues">
      <span className={p.hasVegetable ? 'cue yes' : 'cue no'}>Vegetables {p.hasVegetable ? '✓' : '–'}</span>
      <span className={p.fiberFoods.length ? 'cue yes' : 'cue no'}>Fibre {p.fiberFoods.length ? '✓' : '–'}</span>
      <span className={p.hasProtein ? 'cue yes' : 'cue no'}>Protein / legumes {p.hasProtein ? '✓' : '–'}</span>
      <span className="cue neutral">Carb base: {base}</span>
    </div>
  );
}

export default function Today({ state, update }: Props) {
  const [day, setDay] = useState(todayISO());
  const [form, setForm] = useState<'none' | 'glucose' | 'meal'>('none');
  const onDay = (t?: string) => !!t && t.slice(0, 10) === day;
  const entries = useMemo(() => {
    const r = state.readings.filter((x) => onDay(x.time)).map((x) => ({ t: x.time!, kind: 'r' as const, r: x }));
    const m = state.meals.filter((x) => onDay(x.time)).map((x) => ({ t: x.time!, kind: 'm' as const, m: x }));
    return [...r, ...m].sort((a, b) => a.t.localeCompare(b.t));
  }, [state, day]); // eslint-disable-line react-hooks/exhaustive-deps
  const untimedR = state.readings.filter((r) => !r.time);
  const untimedM = state.meals.filter((m) => !m.time);
  const weekR = state.readings.filter((r) => !r.time || (r.time.slice(0, 10) <= day && r.time.slice(0, 10) >= addDays(day, -6)));
  const patterns = evaluatePatterns(weekR, state.meals, state.settings);
  const del = (kind: 'r' | 'm', id: string) => update((s) => (kind === 'r' ? { ...s, readings: s.readings.filter((x) => x.id !== id) } : { ...s, meals: s.meals.filter((x) => x.id !== id) }));

  return (
    <section>
      <div className="daynav">
        <button onClick={() => setDay(addDays(day, -1))} aria-label="Previous day">‹</button>
        <h2>{day === todayISO() ? 'Today' : day}</h2>
        <button onClick={() => setDay(addDays(day, 1))} disabled={day >= todayISO()} aria-label="Next day">›</button>
      </div>
      {form === 'none' && (
        <div className="row big">
          <button className="primary" onClick={() => setForm('glucose')}>+ Glucose</button>
          <button className="primary" onClick={() => setForm('meal')}>+ Meal</button>
        </div>
      )}
      {form === 'glucose' && <GlucoseForm state={state} update={update} onDone={() => setForm('none')} />}
      {form === 'meal' && <MealForm state={state} update={update} onDone={() => setForm('none')} />}

      <h3>Timeline</h3>
      {!entries.length && <p className="muted">Nothing logged on this day.</p>}
      <ol className="timeline">
        {entries.map((e) =>
          e.kind === 'r' ? (
            <li key={e.r.id} className="card entry">
              <div className="entry-head">
                <span className="time">{e.t.slice(11, 16)}</span>
                <b className="glu">{e.r.value} mg/dL</b>
                <span className="muted">{CONTEXT_LABEL[e.r.context ?? ''] ?? 'moment not set'}</span>
                {e.r.tags.map((t) => <span key={t} className="tag">{t}</span>)}
                <button className="del" onClick={() => del('r', e.r.id)} aria-label="Delete">×</button>
              </div>
              <FindingList findings={evaluateReading(e.r, state.settings)} />
            </li>
          ) : (
            <li key={e.m.id} className="card entry meal">
              <div className="entry-head">
                <span className="time">{e.t.slice(11, 16)}</span>
                <b>{e.m.label}</b>
                <span className="muted">{e.m.items.map((i) => `${FOOD_BY_ID[i.foodId]?.name} (${i.portion})`).join(', ')}</span>
                <button className="del" onClick={() => del('m', e.m.id)} aria-label="Delete">×</button>
              </div>
              <PlateCues meal={e.m} />
              <FindingList findings={evaluateMeal(e.m)} />
            </li>
          ),
        )}
      </ol>

      {(untimedR.length > 0 || untimedM.length > 0) && (
        <>
          <h3>Entries without time</h3>
          <ul className="timeline">
            {untimedR.map((r) => (
              <li key={r.id} className="card entry">
                <div className="entry-head"><span className="time">--:--</span><b className="glu">{r.value} mg/dL</b><button className="del" onClick={() => del('r', r.id)} aria-label="Delete">×</button></div>
                <FindingList findings={evaluateReading(r, state.settings)} />
              </li>
            ))}
            {untimedM.map((m) => (
              <li key={m.id} className="card entry meal">
                <div className="entry-head"><span className="time">--:--</span><b>{m.label}</b><span className="muted">{m.items.map((i) => FOOD_BY_ID[i.foodId]?.name).join(', ')}</span><button className="del" onClick={() => del('m', m.id)} aria-label="Delete">×</button></div>
                <FindingList findings={evaluateMeal(m).filter((f) => f.ruleId === 'M-DATA-01')} />
              </li>
            ))}
          </ul>
        </>
      )}

      <h3>Patterns over the last 7 days</h3>
      <p className="muted small">Associations in your own log, from fixed rules. Not a cause, not a diagnosis.</p>
      <FindingList findings={patterns} empty="No pattern found by the rules in this period." />
    </section>
  );
}
