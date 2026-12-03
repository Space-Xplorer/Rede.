# Rede

Pronounced "reed". A personal career workspace for choosing what comes next.

Rede is an old English word for counsel, a decision, or a plan. It comes through Middle English from Old English *rǣd*. The project uses the word in that plain sense. Job discovery is one part of the work. Applications, tasks, habits, learning, and the week ahead belong in the same place, so a possibility can become a decision and a decision can become the next action.

The judgment stays with you. A match score is guidance with reasons beside it. Rede does not apply to jobs, does not read your inbox, and does not treat a score as a chance of being hired.

**Rede** is the working name. A check against existing product names and trademarks has not been done. Notes from November 2026 call the same workspace **Opportunity Radar**. Those requirements are still the baseline:

- [documentation/Rede-SRSv0.1.docx](documentation/Rede-SRSv0.1.docx)
- [.agents/context/Rede-SRSv0.1.md](.agents/context/Rede-SRSv0.1.md)

Word note: [rede](https://en.wiktionary.org/wiki/rede) on Wiktionary.

## Where the work stands

A breadth-first prototype is complete: all eleven screens, filled with synthetic sample data, with no real integrations. Anything described as a target in the requirements and not labeled as working in the prototype is not built.

This prototype:

- Runs in a browser on your machine
- Stores edits in `localStorage` on that browser
- Makes no network calls
- Uses fictional people, companies, and postings

No license is selected yet. No hosting, account, or model provider is set up.

## Open the prototype

Open [prototype/index.html](prototype/index.html) in a current Chrome, Edge, or Firefox. The page loads its own CSS and scripts. It does not need an install or a server.

If the browser blocks local script files, serve the `prototype` folder with any static file server and open the local address. That server is only a file host. The app still does not call a job board, a model, or Google.

```
# quick local server options (run from the prototype/ folder)
python -m http.server 8080
# or
npx serve .
```

Sample day inside the app: **Sunday 29 November 2026**. If the computer's date is different, the screens say so and keep the sample week.

Edits live under the storage key `rede-prototype-v1`. Settings can export that JSON or delete it and restore the sample.

## What you can click through

Today is home. The other screens are Opportunities, a job page, Applications, Tasks, Habits, Skills, News, Calendar, Profile, and Settings.

| Screen | What it shows |
| --- | --- |
| Today | Unfinished tasks flagged for today, a habit strip with weekly dots and today's select, follow-up dates from applications, top 3 job matches |
| Opportunities | 8 fictional job cards with guidance scores and one-line reasons, filters, paste-a-JD entry |
| Job detail | Score breakdown by dimension, per-job skill gap table, applicant metric (or "unavailable"), track and follow-up, 1–5 star rating with reason |
| Applications | Saved, Applied, Interview, Offer (empty), Rejected — manual stage selects and follow-up dates |
| Tasks | To do / Doing / Done board, category filter, drag-and-drop and button moves, links to goals and jobs |
| Habits | Weekly grid for 23–29 Nov 2026, Done/Missed/Paused/Open per cell, streak number or "Withheld" (open decision on pause behaviour) |
| Skills | Skill status across the sample set, upskilling goals linked to existing board tasks |
| News | 4 bounded sample cards with caveats, no live fetch, no next page |
| Calendar | Month and week layouts, sample reminders, no edit or sync (placeholder) |
| Profile | Synthetic matching profile, two resume versions, three sample suggestions with an evidence boundary |
| Settings | Source connection state, local/cloud model preference (stored only), export JSON, delete and restore |

The sample person is fictional: **Anika Sharma**, a 2027 graduate looking for software and AI internships in India.

Eight fictional jobs are seeded:
- One senior role (Helios, score 17) — low score stays visible with written reasons
- One posting with unclear eligibility (Saffron Pay, score 68) — marked **Needs checking**, not removed
- One out-of-direction intern role (EmbeddedForge, score 24) — different reason from the senior role
- Five internships ranging from strong to partial matches

Habits are separate from tasks. Done, Missed, and Paused are all visible. If a habit week contains a pause, the streak number is withheld, because whether a pause keeps or breaks a streak is still undecided.

## Layout of this repo

```text
README.md                          this introduction
documentation/
  Rede-SRSv0.1.docx                requirements baseline (v0.1)
  planning/                        prototype scope, screens, data, open decisions
.agents/context/
  Rede-SRSv0.1.md                  same requirements in Markdown
prototype/                         the clickable local prototype
  index.html
  css/app.css
  js/data.js                       sample records (jobs, tasks, habits, profile…)
  js/store.js                      browser-only state (localStorage)
  js/app.js                        all 11 screens and event handlers
```

The planning notes are the map for the next build. They do not close open decisions from the SRS. Start with [documentation/planning/README.md](documentation/planning/README.md). The full tree is in [documentation/planning/07-structure.md](documentation/planning/07-structure.md).

## Suggested next slice

The SRS recommendation (unapproved): one flow — discover, review a match, track it by hand, plan the next action. A sensible build after this prototype is that flow with one real pasted description, a scorer you can inspect, and saved application state. Calendar sync stays behind OD-06. A technology stack decision is needed before that build can begin (OD-12).
