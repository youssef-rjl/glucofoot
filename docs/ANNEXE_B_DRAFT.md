# Annexe B: project sheet (draft, adapt to the official template)

**Project:** GlucoFoot · **Track:** 02, systemic diseases and diabetes · **Axes:** A (clinical monitoring, symptom burden), C (dietary rules)

## 1. Priority need
Adults with type 2 diabetes in Tunisia manage meals, glucose and foot care day to day, but this information is fragmented and rarely reaches the consultation in a usable form. Daily foot inspection, recommended by IWGDF to prevent ulcers, is rarely done in a structured way. GlucoFoot addresses one need: **turn daily data into clear, traceable context for the patient and their doctor, without changing treatment.**

## 2. Solution
A mobile-first installable web app (PWA) with two workflows: (1) a meal and glucose companion using Tunisian staples and composition cues (carbohydrate quality, fibre, balance) explained by numbered rules sourced from the ADA Standards of Care 2026; (2) a once-daily guided foot check (ghost outline, photo quality gate, day-to-day comparison with a visible heatmap, 4-item symptom checklist). Output: a doctor-ready PDF summary with questions for the consultation.

## 3. Evidence
See `docs/EVIDENCE.md` (25 rows: 15 satisfied at software level, 5 partial, 1 simulated, 4 not satisfied). 58 automated tests. No clinical validation.

## 4. Safety
No diagnosis, triage, reassurance or dosing. Missing, poor or uncertain input leads to "uncertain, please show your doctor". The highest-confidence output is "no change detected by this tool; this does not replace examination". An automated test scans all generated messages for banned wording. All data are synthetic.

## 5. Use of AI
Hybrid: deterministic rules for all medical logic; classical computer vision for photo quality and change flagging, where every number is shown. **No LLM.** A CNN with Grad-CAM++ is planned only as an extra "uncertain / changed" flag after validation on an authorised dataset.

## 6. Data protection
Local-first: no server, data stay on the phone, and the patient decides what to share (law 2004-63). A future tele-expertise version would follow decree 2022-318: consent, access limited to the treating team, and logging.

## 7. Feasibility, costs and scaling
€0 prototype (static hosting, on-device compute). Per-user marginal cost close to zero. Main costs ahead: clinical validation, translation (AR/Darija/FR), dietitian review, integration with an authorised channel (assumptions, not measured).

## 8. Limits and next steps
Thresholds tuned on synthetic images only; no clinician or patient feedback collected yet; English UI. Next: a structured interview with an endocrinologist and a podiatrist (questions in EVIDENCE.md), a test on real consented photos, and Arabic/French localisation.
