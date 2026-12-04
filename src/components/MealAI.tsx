import { useMemo, useState } from 'react';
import type { AppState, Meal, MealItem, Portion } from '../types';
import { FOODS, FOOD_BY_ID } from '../data/foods';
import { buildContext, foodsToFavour, foodsToLimit, improve, predict, recommendMeals, type Verdict } from '../logic/mealModel';

const VERDICT: Record<Verdict, { icon: string; title: string; cls: string }> = {
  eat: { icon: '✅', title: 'Good choice: you can eat this meal', cls: 'v-eat' },
  moderate: { icon: '🟡', title: 'OK, but take a smaller portion', cls: 'v-moderate' },
  avoid: { icon: '❌', title: 'Better not eat this meal as it is', cls: 'v-avoid' },
};

const itemsText = (m: Meal) => m.items.map((i) => `${FOOD_BY_ID[i.foodId]?.name} (${i.portion})`).join(', ');

/** Verdict card: prediction, retrieved similar meals (RAG evidence) and better options. */
export function MealVerdict({ meal, state, onApply }: { meal: Meal; state: AppState; onApply?: (items: MealItem[]) => void }) {
  const ctx = useMemo(() => buildContext(state.meals, state.readings), [state.meals, state.readings]);
  if (!meal.items.length) return null;
  const p = predict(meal, ctx, state.settings);
  const v = VERDICT[p.verdict];
  const better = p.verdict === 'eat' ? [] : improve(meal, ctx, state.settings);
  return (
    <div className={`card verdict ${v.cls}`}>
      <div className="v-head"><span className="v-icon">{v.icon}</span><div><b>{v.title}</b><div className="small">Predicted 2-hour glucose: <b>{p.predicted} mg/dL</b> (your target &lt;{state.settings.postMealMax}) · confidence {p.confidence}</div></div></div>
      {better.length > 0 && (
        <>
          <h4>Better options</h4>
          <ul className="better">
            {better.map((b, i) => (
              <li key={i}>
                <span>{b.text} → <b>{b.predicted} mg/dL</b> <span className="muted">({b.delta})</span></span>
                {onApply && <button onClick={() => onApply(b.meal.items)}>Apply</button>}
              </li>
            ))}
          </ul>
        </>
      )}
      <details>
        <summary>Why? Based on {p.neighbours.length} similar meal(s) from your history</summary>
        {p.neighbours.length ? (
          <ul className="small">
            {p.neighbours.map((n) => <li key={n.meal.id}>{n.meal.time?.replace('T', ' ')} · {itemsText(n.meal)} → measured <b>{n.reading.value} mg/dL</b> (similarity {Math.round(n.similarity * 100)}%)</li>)}
          </ul>
        ) : <p className="small">No similar meal with a 2-hour reading yet: prediction from the food model only. Log a 2-hour reading after meals to personalise it.</p>}
        <p className="small muted">Model: {Math.round(p.retrievalWeight * 100)}% retrieved meals ({p.retrievedEstimate ?? '–'} mg/dL) + {Math.round((1 - p.retrievalWeight) * 100)}% personalised food model ({p.modelEstimate} mg/dL; your usual level {ctx.baseline}, sensitivity ×{ctx.sensitivity.toFixed(2)}). Prototype model, not clinically validated.</p>
      </details>
    </div>
  );
}

export default function MealAI({ state }: { state: AppState }) {
  const [items, setItems] = useState<MealItem[]>([]);
  const [q, setQ] = useState('');
  const ctx = useMemo(() => buildContext(state.meals, state.readings), [state.meals, state.readings]);
  const recs = recommendMeals(ctx, state.settings);
  const limit = foodsToLimit(ctx, state.settings);
  const favour = foodsToFavour(ctx, state.settings);
  const toggle = (id: string) => setItems(items.some((i) => i.foodId === id) ? items.filter((i) => i.foodId !== id) : [...items, { foodId: id, portion: 'medium' }]);
  const setPortion = (id: string, portion: Portion) => setItems(items.map((i) => (i.foodId === id ? { ...i, portion } : i)));
  const shown = FOODS.filter((f) => (f.name + ' ' + f.en).toLowerCase().includes(q.toLowerCase()));
  return (
    <section>
      <h2>🤖 Meal AI</h2>
      <p className="muted small">Learns from your own meals and glucose readings ({ctx.memory.length} meals with a 2-hour reading in memory). Runs on your phone; no internet needed.</p>

      <div className="card form">
        <h3>Should I eat this?</h3>
        <input placeholder="Search: couscous, mloukhia, tabouna…" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="chips foods">
          {shown.map((f) => <button key={f.id} className={items.some((i) => i.foodId === f.id) ? 'chip on' : 'chip'} onClick={() => toggle(f.id)}>{f.name}</button>)}
        </div>
        {items.length > 0 && (
          <ul className="items">
            {items.map((i) => (
              <li key={i.foodId}>
                <span>{FOOD_BY_ID[i.foodId].name}</span>
                <span className="seg">{(['small', 'medium', 'large'] as Portion[]).map((p) => <button key={p} className={i.portion === p ? 'on' : ''} onClick={() => setPortion(i.foodId, p)}>{p}</button>)}</span>
              </li>
            ))}
          </ul>
        )}
        <MealVerdict meal={{ id: 'ai-draft', label: 'lunch', items }} state={state} onApply={setItems} />
        {!items.length && <p className="muted small">Pick the foods of your meal to get a verdict.</p>}
      </div>

      <h3>Suggested for you</h3>
      <ul className="history">
        {recs.map((r) => (
          <li key={r.name} className="card rec" onClick={() => setItems(r.meal.items)}>
            <b>{r.name}</b>
            <div className="small">Predicted 2-hour glucose <b>{r.prediction.predicted} mg/dL</b> · tap to check</div>
          </li>
        ))}
      </ul>

      <div className="two">
        <div className="card">
          <h3>👍 Eat more</h3>
          <ul className="small">{favour.map((f) => <li key={f.food.id}>{f.food.name}{f.personal !== undefined && <span className="muted"> · your meals: {f.personal} mg/dL</span>}</li>)}</ul>
        </div>
        <div className="card">
          <h3>👎 Limit</h3>
          <ul className="small">{limit.map((f) => <li key={f.food.id}>{f.food.name}{f.personal !== undefined && <span className="muted"> · your meals: {f.personal} mg/dL</span>}</li>)}</ul>
        </div>
      </div>
    </section>
  );
}
