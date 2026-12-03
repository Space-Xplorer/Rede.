# Workspace structure

Root: `Rede(Opportunity-Radar)/`

```text
Rede(Opportunity-Radar)/
├── README.md
├── .gitignore
├── documentation/
│   ├── Rede-SRSv0.1.docx
│   └── planning/
│       ├── README.md
│       ├── 01-scope.md
│       ├── 02-information-architecture.md
│       ├── 03-screens.md
│       ├── 04-data-model.md
│       ├── 05-sample-data.md
│       ├── 06-open-decisions.md
│       └── 07-structure.md
├── .agents/
│   └── context/
│       └── Rede-SRSv0.1.md
└── prototype/
    ├── index.html
    ├── css/
    │   └── app.css
    └── js/
        ├── data.js
        ├── store.js
        └── app.js
```

| Path | Role |
| --- | --- |
| `README.md` | Name, status, how to open the prototype |
| `documentation/Rede-SRSv0.1.docx` | Requirements baseline v0.1 |
| `.agents/context/Rede-SRSv0.1.md` | Same baseline in Markdown |
| `documentation/planning/` | Scope, screens, data, open decisions, this tree |
| `prototype/index.html` | Entry. No external assets |
| `prototype/css/app.css` | Layout and type. System fonts only |
| `prototype/js/data.js` | Fictional seed (8 jobs, tasks, habits, goals, skills, news, events, profile, resumes, suggestions) |
| `prototype/js/store.js` | `localStorage` state, export, reset |
| `prototype/js/app.js` | Hash routes, all 11 screens, event handlers |

No `package.json`, server, environment file, or license. Those wait on decisions that are still open.

`.gitignore` already ignores `.agents/*`, caches, and env files. The prototype has no generated output to ignore.

## Prototype screens

All 11 screens are implemented and navigable:

| Screen | Hash | Description |
| --- | --- | --- |
| Today | `#/today` | Home. Tasks for today, habit strip with weekly dots, follow-ups, top 3 matches |
| Opportunities | `#/opportunities` | 8 jobs, filters, paste panel, score with one-line reason |
| Job detail | `#/jobs/<id>` | Score breakdown, per-job gap table, track, star rating |
| Applications | `#/applications` | Kanban pipeline: Saved, Applied, Interview, Offer (empty), Rejected |
| Tasks | `#/tasks` | To do / Doing / Done board, category filter, drag and buttons |
| Habits | `#/habits` | Weekly grid, Done/Missed/Paused/Open, streak with withheld logic |
| Skills | `#/skills` | Skill table from sample set, upskilling goals linked to tasks |
| News | `#/news` | 4 bounded sample cards, no live fetch |
| Calendar | `#/calendar` | Month/week placeholder, sample reminders, no edit or sync |
| Profile | `#/profile` | Matching profile, 2 resume versions, review suggestions |
| Settings | `#/settings` | Sources, model preference, export, delete |

## History

The `temp/radar/` folder (a Python backend skeleton from an earlier exploration) was removed when the prototype was completed. Its architecture notes were reviewed and are captured in the planning docs.
