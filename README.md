# GlucoFoot

**A meal and glucose companion plus a once-daily guided foot check for adults with type 2 diabetes in Tunisia.**
HackNHeal 2026, Track 02 (systemic diseases and diabetes), Axes A (clinical monitoring, symptom burden) and C (dietary rules).

GlucoFoot turns fragmented daily data (meals, glucose readings, foot condition) into a clear, traceable summary that the patient brings to the doctor.
It includes a **local Meal AI** (personalised glucose prediction with eat / smaller portion / don't eat verdicts), a **risk agent** that alerts the doctor automatically, and separate **patient and doctor interfaces**. It never changes medication or doses. When data are missing or a photo is unusable, it says *"uncertain"* instead of guessing.

> Prototype. All bundled data are **synthetic**. Image checks are engineering heuristics **not clinically validated**. Not a medical device.

## Run it (4 commands)

```bash
npm install
npm test          # 79 automated tests: rules, Meal AI, risk agent, image quality, comparison, sharing, safety language, summary
npm run demo      # opens the app with the synthetic demo patient loaded (http://localhost:5173/?demo=1)
npm run build     # static PWA in dist/ (deployable on any static host)
# Open the app, choose Patient in one tab and Doctor in another: alerts appear live
```

Requirements: Node 20+. No backend, no API key, no account.

## What it does

| Workflow | What the patient does | What the app returns |
|---|---|---|
| Meals and glucose | Logs Tunisian meals (couscous, khobz, tabouna, mloukhia, lablabi…) with portion; logs glucose with time and moment (fasting / before meal / 2 h after) plus optional context (activity, stress) | Composition cues (vegetables, fibre, protein/legumes, carb base), observations and cross-day patterns from **numbered rules** with ADA 2026 sources. Untimed readings are kept but **not interpreted** |
| Daily foot check | Once a day: photo of each sole with a **ghost-outline guide**, then a 4-item checklist (redness/warmth, swelling, skin break, pain/numbness) | Photo **quality gate** (light, blur), **day-to-day comparison** with a transparent difference heatmap, outcome among: *show your doctor* / *uncertain* / *baseline saved* / *no change detected by this tool (does not replace examination)* |
| Doctor summary | Taps "Print / save as PDF" | Questions for the consultation, glucose table, patterns, meals, foot-check history with images, and the list of rules and sources used |
| Meal AI | Picks the foods of a meal | Personalised prediction of the 2-hour glucose (retrieval over the user's own meals + readings, blended with a food model) → **eat / smaller portion / don't eat**, better options with one-tap Apply, suggested Tunisian meals, foods to eat more / limit. Runs offline, no API key |
| Risk agent | Nothing: it runs after every entry | Detects risk (very low/high glucose, foot wound, redness + photo change, weekly trends) and **alerts the doctor automatically** |
| Doctor / patient | Chooses a role when opening the app | Doctor: inbox of alerts (highest risk first) and shared cases, review, reply. Patient sees "seen" and the reply. Connection simulated on one device |

## Design principles
0. **Meal AI** ([src/logic/mealModel.ts](src/logic/mealModel.ts)) and **risk agent** ([src/logic/riskAgent.ts](src/logic/riskAgent.ts)) run entirely in the browser, with no API key.
1. **Deterministic rules for the observations** ([src/logic/rules.ts](src/logic/rules.ts), [src/logic/footCheck.ts](src/logic/footCheck.ts)). Each output has a rule ID linked to a source ([src/logic/sources.ts](src/logic/sources.ts)).
2. **Computer vision only where it adds verifiable value**: image quality and change flagging, with every number shown ([src/logic/imageQuality.ts](src/logic/imageQuality.ts), [src/logic/compare.ts](src/logic/compare.ts)).
3. **No LLM.** The rule observations come from templates, and an automated test scans them for reassurance, diagnosis and dosing words ([tests/safetyLanguage.test.ts](tests/safetyLanguage.test.ts)).
4. **Privacy by architecture**: data stay in the browser (localStorage); there is no server and no network call in the source code.

## Documentation
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): architecture, data flow, access control, costs and scaling
- [docs/EVIDENCE.md](docs/EVIDENCE.md): evidence table (function / criterion / test / status) and what was **not** verified
- [docs/DEMO_SCRIPT.md](docs/DEMO_SCRIPT.md): 4-5 minute demo script, including the refusal cases
- [docs/ANNEXE_B_DRAFT.md](docs/ANNEXE_B_DRAFT.md): draft content for the project sheet

## Repository layout
```
src/logic/      rules, foot-check evaluation, image quality, comparison, summary (pure, tested)
src/data/       Tunisian food catalogue, synthetic seed and demo builder
src/components/ screens: Meals & glucose, Foot check, Doctor summary, Safety & settings
tests/          Vitest suites (Node, synthetic pixel arrays)
public/         PWA manifest, service worker, icon
docs/           architecture, evidence, demo script, Annexe B draft
```
