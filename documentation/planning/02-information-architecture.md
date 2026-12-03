# Information architecture

## Home

Today is the only home. Opening the prototype with an empty hash shows Today. The wordmark returns to Today.

## Navigation

Ten items, in this order:

1. Today
2. Opportunities
3. Applications
4. Tasks
5. Habits
6. Skills
7. News
8. Calendar
9. Profile
10. Settings

Job detail is reached from a listing, a match, or a follow-up. It is not a nav item.

Routes are hashes so the page works without a server:

| Hash | Screen |
| --- | --- |
| `#/today` | Today |
| `#/opportunities` | Opportunities |
| `#/jobs/<id>` | Job detail |
| `#/applications` | Applications |
| `#/tasks` | Tasks |
| `#/habits` | Habits |
| `#/skills` | Skills |
| `#/news` | News |
| `#/calendar` | Calendar |
| `#/profile` | Profile |
| `#/settings` | Settings |

## How a job moves

```text
Opportunities  -->  Job detail  -->  Track
                         |                |
                         |                v
                         |         Applications
                         |          (manual status, follow-up date)
                         v
                    Tasks may link the job
                    Skills may show its gaps
                    Calendar may show the same sample dates
                    Profile suggestions may mention it
```

Tracking creates a pipeline row. It does not send an application. Removing the row sets the listing back to "Not tracked". The listing itself stays on Opportunities.

A personal star rating hangs off the job. It is stored beside the guidance score and does not replace it.

## Tasks and habits

Tasks and habits are different records.

- A task is a piece of work on the board: To do, Doing, Done. It may point at a goal and a job.
- A habit is a repeated practice on a week grid: Open, Done, Missed, Paused.

Today shows both, in separate blocks. Completing a task does not mark a habit, and a habit state does not move a card.

## Goals

A goal lives on Skills. Tasks point at a goal. The skills page lists those tasks. It does not create a second task for the same goal.

## Sample time

The sample clock is 29 November 2026. Habit columns are the week of 23–29 November 2026. Deadlines and follow-ups use absolute dates. The calendar placeholder can show November 2026, December 2026, and January 2027.

## What stays visible on purpose

- A low score stays in the opportunities list. The default sort does not hide it.
- "Needs checking" stays on the card, on the job page, and as a count on Today.
- An unknown deadline stays on the listing.
- An empty Offer column stays on the board.
- News ends after the day's cards.
- Calendar blocks are marked as sample reminders, not as a synced calendar.
