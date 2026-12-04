# GlucoFoot

**A meal and glucose companion plus a once-daily guided foot check for adults with type 2 diabetes in Tunisia.**
HackNHeal 2026, Track 02 (systemic diseases and diabetes), Axes A (clinical monitoring, symptom burden) and C (dietary rules).

GlucoFoot turns fragmented daily data (meals, glucose readings, foot condition) into a clear, traceable summary that the patient brings to the doctor.
It **never diagnoses, never judges urgency, never reassures and never changes treatment**. When data are missing or a photo is unusable, it says *"uncertain, please show your doctor"* instead of guessing.

> Prototype. All bundled data are **synthetic**. Image checks are engineering heuristics **not clinically validated**. Not a medical device.

## Run it (4 commands)

```bash
npm install
npm test          # 70 automated tests: rules, image quality, comparison, before-you-eat, sharing/consent, safety language, summary
npm run demo      # opens the app with the synthetic demo patient loaded (http://localhost:5173/?demo=1)
npm run build     # static PWA in dist/ (deployable on any static host)
# Clinician view: open http://localhost:5173/?role=doctor in a second tab
```

Requirements: Node 20+. No backend, no API key, no account.

## What it does

| Workflow | What the patient does | What the app returns |
|---|---|---|
| Meals and glucose | Logs Tunisian meals (couscous, khobz, tabouna, mloukhia, lablabi…) with portion; logs glucose with time and moment (fasting / before meal / 2 h after) plus optional context (activity, stress) | Composition cues (vegetables, fibre, protein/legumes, carb base), observations and cross-day patterns from **numbered rules** with ADA 2026 sources. Untimed readings are kept but **not interpreted** |
| Daily foot check | Once a day: photo of each sole with a **ghost-outline guide**, then a 4-item checklist (redness/warmth, swelling, skin break, pain/numbness) | Photo **quality gate** (light, blur), **day-to-day comparison** with a transparent difference heatmap, outcome among: *show your doctor* / *uncertain* / *baseline saved* / *no change detected by this tool (does not replace examination)* |
| Doctor summary | Taps "Print / save as PDF" | Questions for the consultation, glucose table, patterns, meals, foot-check history with images, and the list of rules and sources used |
| Before you eat | Composes a meal before eating | "In your log, 3 of 3 similar meals were followed by a 2 h reading at or above your target; meals with vegetables/legumes: 0 of 4", plus ADA options to discuss. **Never "eat / don't eat"** |
| My doctor (patient) ↔ Clinician view | Gives consent, then chooses to send a foot check or a 7-day summary | The doctor (open `?role=doctor`) sees only what was sent, marks it reviewed and replies; the patient sees the reply. Withdrawing consent removes everything. **Simulated connection** (two tabs of one browser) |

## Design principles
1. **Deterministic rules for medical logic** ([src/logic/rules.ts](src/logic/rules.ts), [src/logic/footCheck.ts](src/logic/footCheck.ts)). Each output has a rule ID linked to a source ([src/logic/sources.ts](src/logic/sources.ts)).
2. **Computer vision only where it adds verifiable value**: image quality and change flagging, with every number shown ([src/logic/imageQuality.ts](src/logic/imageQuality.ts), [src/logic/compare.ts](src/logic/compare.ts)).
3. **No LLM, no generated text.** All sentences come from rule templates, and an automated test scans them for reassurance, diagnosis, triage and dosing words ([tests/safetyLanguage.test.ts](tests/safetyLanguage.test.ts)).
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
