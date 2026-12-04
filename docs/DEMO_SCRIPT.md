# Demo script (4 min 30 s)

Setup: `npm run demo` (loads the synthetic patient). Chrome device mode (iPhone size) or a real phone. Record at 1080p.

| Time | Screen | What to show | What to say (key line) |
|---|---|---|---|
| 0:00-0:30 | Slides | Problem | "Adults with type 2 diabetes in Tunisia arrive at the consultation with scattered data: a meter, memories of meals, and feet nobody checks daily. Foot ulcers are often found late. GlucoFoot turns one day of data into a traceable summary for the doctor. It never diagnoses and never changes treatment." |
| 0:30-1:30 | Meals & glucose | Timeline: breakfast ojja + tabouna, composition cues; tap a **rule ID** to show the ADA source. Add a meal live: *couscous semoule blanche, large + thé sucré*, then show M-FIBER-02 / M-REFINED-01 / M-SUGAR-01. Scroll to **Patterns**: P-POST-01 "3 occasions… association, not a proven cause" | "Every sentence has a rule ID and a source. No generated text." |
| 1:30-2:30 | Foot check | Left foot: tap **blurry**, shown as NOT USABLE with the reason; right foot: tap **dark**, rejected. Answer the checklist, save, result **Uncertain, please show your doctor**. Then tap **sharp** on both feet and answer "no" everywhere, result **No change detected by this tool. This does not replace examination.** Then **sharp + red area**, heatmap highlights it, result **Show this to your doctor** | "A bad photo never gives a result. The best answer the app ever gives is 'no change detected by this tool', never 'your foot is fine'." |
| 2:30-3:15 | Doctor summary | Questions for the consultation, glucose table with the **untimed reading highlighted as not interpreted**, patterns, meals, foot history with heatmaps, rules and sources table. Print / save as PDF | "The doctor sees the raw values, what the rules found, and exactly why." |
| 3:15-4:00 | Refusal cases | Add a glucose reading of 168 with the **time cleared** and no moment: the warning shows before saving, then "Not interpreted, G-DATA-01". Foot: set *skin break = yes* while the photo comparison shows no change, result **Show your doctor** (symptom wins). Enter 45 mg/dL, result G-LOW-01 "follow the plan your care team gave you… no treatment advice" | "When data are missing or worrying, the app refuses to guess and sends the person to the doctor." |
| 4:00-4:30 | docs/EVIDENCE.md + Safety tab | Evidence table (25 rows, with statuses), the safety-language test, "what was not verified" | "58 automated tests, including a guard that scans more than 200 generated messages for reassurance or dosing words. Image checks are tested on synthetic images only, with no clinical validation and no clinician feedback yet. That is our next step." |

Before recording: open the Safety tab and click "Load synthetic demo data" to reset.
