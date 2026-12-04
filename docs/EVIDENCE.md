# Evidence table

Status legend: **Satisfied** (implemented and tested by an automated test) · **Partial** (implemented, tested only on synthetic data or manually) · **Simulated** (demonstrated with synthetic inputs, no real-world validation) · **Not satisfied** (not done).

"Satisfied" always means *the software behaves as specified*. **None of the rows is clinically validated.**

Run all tests with `npm test` (79 tests, 9 files, all passing).

| # | Medical function | Acceptance criterion | Proof / test | Status |
|---|---|---|---|---|
| 1 | Glucose readings are interpreted only with timing | A reading without time or moment is kept, labelled "uncertain / not interpreted" and never used in a pattern | `tests/rules.test.ts`: G-DATA-01 (×2), "untimed reading g11 is never used in a pattern"; summary test "untimed reading is listed" | Satisfied |
| 2 | Implausible entries are not interpreted | Values <20 or >600 mg/dL are excluded with "check entry" | `rules.test.ts`: G-DATA-02 | Satisfied |
| 3 | Low readings are surfaced without treatment advice | <70 mg/dL → "show this to your doctor" + "does not give treatment advice" | `rules.test.ts`: G-LOW-01 | Satisfied |
| 4 | Targets are individualisable | Thresholds come from settings; default marked "ADA general, not individualised" and the summary asks the doctor for the right targets | `rules.test.ts`: "use the targets in settings"; `summary.test.ts`: "asks the doctor to confirm targets" | Satisfied |
| 5 | No false "good" label | An in-range reading produces no finding, no "normal" | `rules.test.ts`: "in-range reading produces no finding" | Satisfied |
| 6 | Meal composition cues based on carb quality / fibre / balance (ADA nutrition principles) | Refined-grain without fibre → M-FIBER-02; large refined portion → M-REFINED-01; sugary drink → M-SUGAR-01; fibre sources listed | `rules.test.ts`: 4 meal tests | Partial: food classification not reviewed by a dietitian |
| 7 | Patterns are associations, need ≥2 occurrences | P-POST-01 found exactly on g2, g3, g8 in the seed; one occurrence = "not a pattern"; wording "not a proven cause" | `rules.test.ts`: pattern tests (3) | Satisfied (software); clinical usefulness not evaluated |
| 8 | Too little data → no pattern | <3 usable readings → D-COVER-01 uncertain only | `rules.test.ts`: D-COVER-01 | Satisfied |
| 9 | Photo quality gate (blur / dark / over-exposed) | Sharp synthetic image accepted; blurred, dark and over-exposed versions rejected with a reason | `tests/imageQuality.test.ts` (5 tests) + browser end-to-end run (blurry and dark demo images rejected) | Partial: thresholds tuned on synthetic images, not on real foot photos |
| 10 | Day-to-day change flagging with explainable heatmap | Same scene with new noise or a global lighting change → no flag; new red patch → flagged and localised in the right cells | `tests/compare.test.ts` (3 tests) + browser run (red area flagged with cell score 96 vs 2-3 for unchanged) | Simulated: synthetic images only; sensitive to framing |
| 11 | Unusable or missing photo never leads to a result | Blurry photo or missing foot → "Uncertain, please show your doctor", even when every symptom is "no" | `tests/footCheck.test.ts`: blurry, missing photo | Satisfied |
| 12 | Any symptom → show doctor | Symptom "yes" → show doctor even if the images show no change; symptom wins over a bad photo | `footCheck.test.ts` (2 tests) | Satisfied |
| 13 | "Not sure" / unanswered → uncertain | | `footCheck.test.ts` | Satisfied |
| 14 | No false reassurance | The best possible outcome reads "No change detected by this tool… does not replace examination"; first check = baseline, no result | `footCheck.test.ts` (2 tests) | Satisfied |
| 15 | Safety language guard | Over 200 generated messages (all reading/meal/foot combinations, all before-you-eat comparisons, seed summary) contain none of 19 banned patterns (normal, fine, healthy, no need, safe, diagnos-, infection, ulcer, urgent, risk grades, dose/insulin/medication changes, "avoid", "never eat"…) | `tests/safetyLanguage.test.ts` (20 tests). It caught one real wording issue during development ("avoid direct sun"), which was fixed | Satisfied |
| 16 | Traceability | Every rule has a source; every finding has a rule ID and references data; every open question cites a rule | `rules.test.ts` traceability; `summary.test.ts` (3 tests) | Satisfied |
| 17 | Doctor-ready summary | Printable A4 PDF with questions, glucose table, patterns, meals, foot history with images, rules and sources | Browser end-to-end run with PDF generated (manual check) | Partial: format not reviewed by a clinician |
| 18 | Daily foot-check habit (IWGDF) | One check per day; missed days are reported, not ignored | `summary.test.ts`: "missing foot checks are reported" | Satisfied |
| 19 | Guided capture (ghost outline) | Live camera with outline overlay; upload fallback | Implemented; **not tested on a physical phone** at submission | Partial |
| 20 | Data stay on the device | No network call in the source; no backend | `grep` for fetch / XHR / WebSocket / sendBeacon finds nothing | Satisfied (by design) |
| 21 | Installable / offline | Manifest + service worker | Build OK; install not tested on a device | Partial |
| 22 | CNN anomaly model with Grad-CAM++ | | Not implemented: replaced by a transparent difference map (row 10) | Not satisfied |
| 23 | Clinician feedback | | **None collected.** See questions below | Not satisfied |
| 24 | Patient usability test | | **None conducted** | Not satisfied |
| 25 | Arabic / Darija / French interface | | English UI with French/Tunisian food names only | Not satisfied |
| 26 | Meal AI: personalised 2-hour glucose prediction and eat / smaller portion / don't eat verdict (Axis C) | Retrieval memory built only from timed post-meal readings linked to a meal; similar meals retrieved by cosine similarity; prediction blends retrieved readings with a food-level prior scaled by a learnt personal sensitivity; verdict from the user's target | `tests/mealModel.test.ts` (9 tests): the memory excludes the untimed reading; large white couscous retrieves the past couscous meal and predicts ≥180 → "don't eat"; a fibre-rich meal is not "don't eat"; with no history, confidence is low. Browser run: couscous large + soda → 213 mg/dL, "better not eat" | Partial: food priors are approximate and were not fitted on real data; no accuracy measured against real readings |
| 27 | Meal AI: better options, meals to eat, foods to limit | Counterfactual swaps/portion/removals ranked by predicted drop; suggested Tunisian meals ranked by prediction; only carbohydrate foods can appear in "Limit" | `mealModel.test.ts`: every suggestion lowers the prediction; recommendations sorted; chicken not blamed. Browser: "Replace couscous with couscous d'orge → 194 (-19)", Apply works | Partial (same reasons) |
| 28 | Risk agent: automatic risk detection | Glucose <54 or >300 → high; <70 or >250 → moderate; skin break → high; redness/swelling with photo change → high; photo change or redness alone → moderate; weekly trends; untimed readings ignored | `tests/riskAgent.test.ts` (6 tests) | Satisfied (software); thresholds not validated by clinicians |
| 29 | Risk agent: automatic alert to the doctor | Moderate/high signals are sent automatically, once per event (deduplicated), with the foot photos attached; can be turned off in Settings | `riskAgent.test.ts` (dedup + delivery) + browser run: a 48 mg/dL reading and a foot wound each produced a HIGH alert, which appeared live in the doctor inbox | Satisfied (prototype) |
| 30 | Doctor / patient interfaces, connected | Role chooser on opening; doctor inbox (unread, highest risk first), case view, mark reviewed, reply; patient sees "seen" + reply | `tests/sharing.test.ts` (6 tests) + browser end-to-end run (10/10 steps) | **Simulated** connection: two tabs of one browser sharing storage, not a network service |
| 31 | Trained image model on real foot photos | | Not done: no licensed diabetic-foot dataset was available offline (the public datasets require a signed agreement or a login). The agent uses the symptom checklist and the photo-comparison heatmap instead | Not satisfied |

## What was NOT verified (honest limits)
- No clinical validation of any rule, threshold or image heuristic; no sensitivity or specificity can be claimed.
- Image thresholds (blur, brightness, change) were set on **synthetic** images; real foot photos (skin tones, lighting, camera quality) were not tested.
- The comparison is sensitive to position and lighting; the ghost outline reduces but does not remove this.
- ADA Standards of Care 2026 section names and numbers must be re-checked against the published text; the targets used are the widely published general ADA targets.
- The food catalogue is a qualitative classification of usual home recipes (recipes vary); it was not reviewed by a dietitian.
- No interviews with clinicians or patients were conducted. No feedback is reported because none exists.
- Glucose values are typed manually; no meter or CGM integration.
- The patient-doctor connection is simulated inside one browser; there is no server, authentication or delivery guarantee. Doctor replies are free text written by a human.
- The Meal AI predictions have no measured accuracy. The food priors are rough estimates, and with only a few days of history the retrieval memory is tiny.
- The Meal AI gives direct eat / don't eat verdicts, and the risk agent alerts the doctor automatically from fixed thresholds. Both are product choices for this prototype and have not been clinically validated.

## Questions we would ask clinicians (not yet asked)
1. Which outputs in the summary would you actually read in a 10-minute consultation? What should we remove?
2. Is "show your doctor" the right instruction for each foot symptom, or do you want a different channel (podiatrist, nurse)?
3. Are fasting/pre-meal and 2 h post-meal pairs the readings you want, or a different schedule?
4. Is a daily sole photo useful to you, or only the checklist?
5. What false-positive rate of "visual difference" would be acceptable before patients stop trusting it?
6. Dietitian: are the carb-base / fibre classifications of Tunisian dishes acceptable?
