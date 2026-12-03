# Data model

Prototype only. Entities are plain objects in `prototype/js/data.js` (seed) and `localStorage` key `rede-prototype-v1` (edits).

## Seed, not edited in place

`RedeData.seed` holds jobs, the initial applications, tasks, habits, goals, skills, news, events, profile, resumes, and suggestions. The store copies applications, tasks, and habits into state on first load. Jobs are read from the seed plus `pastedJobs`.

## Job

| Field | Meaning |
| --- | --- |
| `id` | Stable id. Pasted ids look like `paste-<timestamp>` |
| `company`, `title`, `location`, `season` | Listing identity |
| `family` | `SWE`, `AI`, or `Other` |
| `level`, `levelLabel` | `intern`, `senior`, or `unknown` |
| `score` | Integer guidance score, or `null` if not scored |
| `cardReason` | One sentence shown wherever the score is shown |
| `breakdown[]` | `{ label, mark, text }` for experience, skills, direction, eligibility |
| `eligibility` | `clear`, `needs-checking`, or `mismatch` |
| `eligibilityLabel` | Chip text. The unclear case uses "Needs checking" |
| `deadline` | ISO date or `null` |
| `deadlineNote` | Freshness wording. Unknown stays visible |
| `applicant` | `{ state: "unavailable" \| "sample-clicks", text }` |
| `stipend` | Stated sample figure or "Not stated" |
| `source` | Always a sample or paste label. Never a live fetch |
| `gaps[]` | `{ skill, ask, reading, detail }` |
| `jd` | Sample description text |
| `pasted` | True for browser-entered rows |

A score without `cardReason` is invalid for this prototype. Renderers always print the reason under the number.

## Application

Keyed by job id.

| Field | Meaning |
| --- | --- |
| `status` | `saved`, `applied`, `interview`, `offer`, `rejected` |
| `followUp` | ISO date or empty |
| `note` | Short manual note |

Absence of a key means "Not tracked". There is no separate saved-boolean.

## Rating

Keyed by job id: `{ stars: 1–5, reason: string }`. Stored even when the reason is filled before a star. Never copied onto `job.score`.

## Task

| Field | Meaning |
| --- | --- |
| `id`, `title` | Identity |
| `category` | Applications, Learning, Projects, Admin |
| `column` | `todo`, `doing`, `done` |
| `today` | Shown on Today while the column is not Done |
| `goalId` | Optional link to a goal |
| `jobId` | Optional link to a job |

## Habit

| Field | Meaning |
| --- | --- |
| `id`, `name` | Identity |
| `days` | Length 7, Monday through Sunday of the sample week. Each cell is `""` (open), `done`, `missed`, or `paused` |

Streak is derived at render. It is not stored. See [06-open-decisions.md](06-open-decisions.md).

## Goal

`{ id, title, skill, detail }`. Related tasks are those whose `goalId` matches. The goal does not own a duplicate task list.

## Skill row

`{ name, status, where, note }`. Authored, not computed, so "missing evidence" cannot be confused with a generated zero.

## Profile, resumes, suggestions

Profile is the evidence the sample reasons refer to. Resumes are two short versions. Suggestions have `boundary: true` when the point is to refuse an unsupported claim.

## Settings state

| Field | Meaning |
| --- | --- |
| `settings.model` | `unset`, `local`, or `cloud` |
| `pastedJobs` | Jobs added in the browser |
| `calendar.mode` | `month` or `week` |
| `calendar.cursor` | ISO date inside the sample range |
| `opp` | Opportunity filters |
| `taskCategory` | Task filter |
| `pasteError`, `confirmDelete`, `sourceNote`, `calendarNote` | UI flags |

## Export file

```json
{
  "prototype": "rede",
  "version": 1,
  "notice": "Browser export from the local prototype. Not a backup service.",
  "state": {}
}
```

The blob is created in memory and downloaded. No upload.

## Integrity rules the UI keeps

- Eligibility `needs-checking` is never rendered as eligible.
- Applicant absence is the word "unavailable", not the number 0.
- A senior-years penalty and an intern-band direction penalty use different breakdown text.
- Pausing a habit does not write a streak policy.
- Hostile or odd pasted text is shown as text. It does not change settings, model choice, or other records.
