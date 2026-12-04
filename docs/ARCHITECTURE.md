# GlucoFoot: architecture

## 1. Overview

```mermaid
flowchart LR
  subgraph Device["Patient's phone (browser / installed PWA)"]
    UI["React UI<br/>Meals & glucose · Foot check · Summary · Safety"]
    Store[("localStorage<br/>readings, meals, foot checks,<br/>settings (targets)")]
    subgraph Logic["Deterministic core (pure TypeScript, unit-tested)"]
      R["Rule engine<br/>G-*, M-*, P-*, D-*"]
      F["Foot-check evaluator<br/>F-SYM, F-QC, F-CMP"]
      Q["Image quality gate<br/>brightness, clipping,<br/>Laplacian variance"]
      C["Day-to-day comparison<br/>16x16 colour/redness grid<br/>→ heatmap"]
      S["Summary builder<br/>questions + traceability"]
    end
    Src["Sources catalogue<br/>ADA SoC 2026, IWGDF 2023"]
    Cam["Camera + ghost outline"]
  end
  Doc["Doctor<br/>(paper / PDF)"]
  Cam --> Q --> C --> F
  UI <--> Store
  UI --> R & F & S
  R & F --> Src
  S --> R & F
  S -->|"Print / save as PDF<br/>patient decides"| Doc
```

- **Front end:** Vite + React 19 + TypeScript, installable PWA (manifest + service worker, offline after first load).
- **No backend.** No account, no API, no third-party script. `grep` of `src/` for `fetch`, `XMLHttpRequest`, `WebSocket` and `sendBeacon` finds nothing.
- **Core logic is pure functions** (no DOM), so it is tested in Node with synthetic pixel arrays.

## 2. Hybrid design: what is rule-based and what is computer vision

| Component | Technique | Why | Output |
|---|---|---|---|
| Glucose interpretation | Fixed thresholds from settings (default ADA general targets, editable, flagged "not individualised" until the doctor sets them) | Must be predictable and auditable | Rule ID + template sentence |
| Data completeness | Rules G-DATA-01/02, M-DATA-01, D-COVER-01, F-PHOTO-01, F-DAILY-01 | Missing data must lead to "uncertain", never a guess | Entry excluded from patterns, listed for the doctor |
| Meal composition | Qualitative food catalogue (carb base, fibre source, groups) | Carbohydrate quality, fibre and balance, not calories | Cues + M-* observations |
| Patterns | Counting rules over 7 days, ≥2 occurrences required | A single event is never called a pattern; association ≠ cause | P-POST-01, P-FAST-01 |
| Photo quality | Classical computer vision: mean brightness, clipped-pixel share, variance of the Laplacian | Cheap, explainable, runs on any phone, measurable | Pass/fail with reasons and the raw numbers |
| Change flagging | Brightness-normalised colour + redness difference on a 16×16 grid vs. the last usable check | Every cell score is visible as a heatmap, so the "explanation" is the computation itself | F-CMP-01 (show doctor) or F-CMP-03 (no change detected by this tool) |
| Text | Rule templates only, **no LLM** | An AI-generated explanation is not evidence | Sentences scanned by the safety-language test |

**Planned next (not implemented):** a lightweight CNN (e.g. MobileNetV3) trained on an authorised public diabetic-foot dataset with Grad-CAM++ heatmaps, used **only** as an additional "visual change / uncertain" flag that feeds the same rule F-CMP-01. It would never produce a diagnosis label. It was deliberately left out of this prototype because it could not be validated in time.

## 3. Decision logic of the foot check (priority order)

1. Any symptom answered **yes** → **Show your doctor** (F-SYM-01), whatever the images say.
2. Any visual difference flagged → **Show your doctor** (F-CMP-01).
3. Photo unusable, a foot missing, or a symptom unanswered / "not sure" → **Uncertain, please show your doctor** (F-QC-01, F-PHOTO-01, F-SYM-02).
4. First usable photos → **Baseline saved, no result** (F-CMP-02).
5. Otherwise → **No change detected by this tool. This does not replace examination** (F-CMP-03).

There is no "normal", "healthy" or risk grade at any level.

## 3b. Patient ↔ doctor connection (simulated)
- The patient presses **Send** on a foot check or a 7-day summary, after giving consent once. A frozen copy (only the chosen period) goes into a shared channel ([src/logic/sharing.ts](../src/logic/sharing.ts)).
- The clinician view (`?role=doctor`, [DoctorApp.tsx](../src/components/DoctorApp.tsx)) reads that channel only. It lists items **by date, never by computed urgency**. The doctor can mark an item reviewed and write a reply.
- In this prototype the channel is browser storage shared by two tabs, kept in sync live by the `storage` event. **In production** it would be an authorised tele-expertise platform (decree 2022-318) with authentication, encryption, audit log and delivery status.
- **Why no automatic urgent alert:** deciding urgency from a photo is autonomous triage. An unvalidated model could also miss a case while the patient believes the doctor was alerted. The patient decides to send, and every send screen states that this is not an emergency service.

## 4. Data protection and access (Tunisian law 2004-63; telemedicine decree 2022-318)

| Who | Access in this prototype | In a future connected version (not built) |
|---|---|---|
| Patient | Full, on their own device only | Same, plus consent management |
| Treating doctor | Only what the patient prints or sends (PDF) | Read access to a shared case after explicit patient consent, through an authorised tele-expertise platform |
| Other clinicians (tele-expertise) | None | Case access only by request from the treating doctor, logged |
| GlucoFoot team / hosting | None (no server) | Encrypted storage; no access to identifiable data; hosting declared to INPDP |

- Only synthetic data are used and bundled. The demo patient is fictional.
- A "Delete all my data" button erases everything locally.
- The PDF states that it was generated by the patient's device and contains no diagnosis.

## 5. Costs (prototype) and scaling

| Item | Prototype | At scale (assumptions, **not measured**) |
|---|---|---|
| Hosting | Static files: €0 (GitHub Pages / Netlify free tier) | Static CDN: under €20/month for 10k users (assumption) |
| Compute | On the patient's phone | Same: no server inference for the rules or image checks |
| AI / API | €0 (no LLM, no cloud vision) | If a CNN is added: on-device (TF.js / ONNX web), still €0 per inference |
| Data storage | On the device | Connected version: encrypted DB, cost to be estimated |

**Scaling paragraph:** because all logic runs on the device, the cost per extra user is close to zero and the app works offline (important where connectivity is irregular). The main scaling costs are not technical: clinical validation of the rules and image thresholds, translation (Arabic / Tunisian Darija / French), a dietitian review of the food catalogue, and integration with an authorised tele-expertise channel. These are listed as **unmeasured assumptions**.
