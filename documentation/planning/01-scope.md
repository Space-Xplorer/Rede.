# Prototype scope

Status: breadth-first clickable prototype. Sample data. No backend.

The SRS (v0.1, 18 November 2026) asks for a basic whole-product look before production pieces. This pass is that look. It is not the first working end-to-end slice, and it does not freeze release scope (OD-01).

Working name on the screens: **Rede**. The SRS still says the product name is a working name. Opportunity Radar remains the title on the v0.1 requirements.

## In this prototype

| Area | Behavior you can use | Bound |
| --- | --- | --- |
| Today | Home. Unfinished tasks marked for the sample day, habit strip, follow-ups, top three matches, and a visible count of listings that need an eligibility check | Dates are the sample day 29 November 2026 |
| Opportunities | Eight jobs, filters, score with a one-line reason, paste a description | Paste stores text locally and does not score it |
| Job detail | Score breakdown, per-job gaps, personal star rating with a reason, track | Rating does not change the guidance score |
| Applications | Saved, Applied, Interview, Offer, Rejected. Status and follow-up date can be edited | Nothing is submitted to an employer. Offer starts empty |
| Tasks | To do, Doing, Done. Drag and buttons. Categories. Links to a goal and a job | No calendar write |
| Habits | Week grid. Done, Missed, Paused, Open | Streak number withheld when any day is paused |
| Skills | Gaps across the sample set, upskilling goals pointing at existing tasks | No new task is created from a goal |
| News | Four cards, then a stop | Sources are not fetched |
| Calendar | Month and week for November 2026–January 2027 | Google sync is not connected. Events are not editable |
| Profile | Matching profile, two resume versions, suggestions with an evidence boundary | Suggestions are sample copy, not a model |
| Settings | Source list, local-or-cloud choice, export, delete | The model choice sends nothing. Sources cannot be connected |

Persistence is `localStorage` key `rede-prototype-v1`. Export downloads a JSON file built in the page. Delete clears that key and restores the seed.

## Illustrated requirements

These screens make the confirmed targets visible. They do not pass the acceptance checks. The checks in the SRS need real fixtures, a chosen model, and owner review.

| IDs | How the prototype shows them |
| --- | --- |
| SYS-01, SYS-02 | Files open locally in a browser. No host, no Electron |
| SYS-03 | Settings offers local or cloud and states that neither is connected |
| JOB-02 | Paste path. Missing eligibility stays "Needs checking" |
| JOB-03 | One sample apply-click field, labeled as clicks. Others say unavailable |
| MAT-01 | Fresher, senior, and out-of-direction listings with different experience reasons |
| MAT-02, MAT-03 | A rating can be stored. Copy says it does not rerank, and a senior-role note is not a lifetime block |
| APP-01 | Manual stages, including an empty Offer column |
| RES-01, P-01 | Suggestions quote existing resume evidence and refuse an unclaimed skill |
| SKL-01, SKL-02 | Per-job gaps and a skills page whose goals point at tasks already on the board |
| NEWS-01, P-02 | A short daily set with source, date, and uncertainty. No further page |
| TSK-01, TSK-02 | Kanban plus learning tasks linked to goals. Today shows a short list |
| CAL-01–03 | Placeholder only. The screen says sync and editing are not available |
| UX-01 | One primary nav. Job detail is not a nav item. Today is home |
| REL-01 | Unknown deadline stays listed. The seed does not pretend a future date proves the role is open |
| DATA-01 | Copy says resume text is allowed to go to a chosen cloud model later. This build sends nothing |

## Not in this prototype

- Live job sources, scraping, or applicant counts from a network
- A base scorer, thresholds, or a learning-to-rank / RL layer
- Resume file import, export to PDF, or automatic rewriting
- Email (EMAIL-01 is deferred in the SRS)
- Google Calendar read or write, OAuth, or an offline sync queue
- Accounts, hosting, encryption, or a backup service
- A chosen license, stack decision for the product, or contribution process (OD-12)

The temporary UI stack is static HTML, CSS, and JavaScript. That choice is for this prototype only. It does not close OD-12.

## Suggested next slice, not a release contract

The SRS recommendation still stands and is still unapproved: one flow from discover, to review a match, to track it by hand, to plan the next action. A sensible build after this prototype is that flow with one real pasted description, a scorer you can inspect, and saved application state. Calendar sync stays behind OD-06.
