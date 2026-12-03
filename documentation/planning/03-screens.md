# Screens

Controls marked **local** change browser state. Controls marked **placeholder** explain a missing capability and do not fake success.

Shared chrome: wordmark, "Local prototype", primary nav, footer line that this is sample data with no network.

## Today

Purpose: the next actions for the sample day.

- Unfinished tasks flagged for today. Link to the board. **local** via the board, read-only here except the link.
- Count of other open tasks that are not on today's list.
- Habit strip for Sunday 29 November: today's state, and either a streak or "Withheld". Selects on the strip are **local**.
- Follow-ups taken from application dates.
- Top three guidance scores, each with its one-line reason and stage.
- A line for how many listings need an eligibility check, with a link to Opportunities.

## Opportunities

- Filters **local**: text, family (All, SWE, AI/ML, Other), eligibility (All, Needs checking, Stated), stage.
- Sort: guidance score descending. Unscored pasted rows sink to the bottom. Low scores remain.
- Cards: company, title, place, level, deadline, score, one-line reason, eligibility chip, stage chip.
- One line under the heading: scores are guidance, not a hiring probability.
- Paste panel: company, title, location, description. **local** save. The new row is unscored and "Needs checking".

## Job detail

- Guidance score, or an em dash when unscored, and the one-line reason.
- Breakdown rows: experience band, skill evidence, career direction, eligibility. Each row has a mark and a reason.
- Applicant metric: either unavailable, or a labeled sample click count.
- Deadline line, including unknown and "not proof the role is open".
- Skill gaps for that job: ask, reading (evidence, missing evidence, coursework only, direction), detail.
- Description text.
- Track **local**: creates Saved, or shows the stage select if already tracked. Follow-up date **local**.
- Stars 1–5 and a reason **local**. Copy states the guidance score does not change, and personalization is not built.

## Applications

Five columns: Saved, Applied, Interview, Offer, Rejected.

- Cards show company, role, note, follow-up date, stage select. **local**.
- "Remove from pipeline" deletes the application row and leaves the job in Opportunities.
- Offer has an empty state until a row is moved there. The seed does not invent an offer.

## Tasks

- Category filter **local**: All, Applications, Learning, Projects, Admin.
- Columns To do, Doing, Done.
- Move by dragging a card onto a column, or by the column buttons. Both are **local**. Buttons are the keyboard path.
- A card can show a goal link and a job link.

## Habits

- Sample week 23–29 November 2026.
- Each cell is a select: Open, Done, Missed, Paused. **local**.
- Counts for the week.
- Streak column: a number only when the week has no Paused day. Otherwise "Withheld", with one explanation under the grid.
- Legend. Missed uses the same visual weight as the other states, in a quieter fill. No streak-risk language.

## Skills

- Skill table written from the sample profile and the eight jobs.
- "Missing evidence" is distinct from evidence that is present, and from embedded work that is also outside the recorded direction.
- Goals. Each goal lists the tasks already on the board that point at it. A goal with no task says that none has been added.

## News

- Four sample cards: source, date, summary, caveat where a claim should stay uncertain.
- No anchors to the network. Link text is withheld.
- Closing line: end of the selection.

## Calendar

- Banner: Google Calendar is not connected. Blocks are sample reminders.
- Month / week toggle **local**. Previous and next month stay inside November 2026–January 2027.
- "Add event" is a **placeholder** message. Events cannot be edited.

## Profile

- Synthetic matching profile used as the evidence behind the written scores.
- Resume v1 (August 2026) and v2 (November 2026, marked current). Short bullets, not a full document.
- Suggestions for the Kaveri sample posting: one reorder of an existing bullet, one refusal to add PyTorch, one refusal to add years of experience for the senior posting.

## Settings

- Sources: manual paste marked available; Greenhouse, Lever, Adzuna, and Google Calendar marked not connected. "Add a source" is a **placeholder**.
- Model: No choice yet, Local, Cloud. **local** preference only. Copy states no request is sent and no key is stored.
- Export **local** file download of the prototype state.
- Delete **local** with a confirm step. Restores the seed. Copy states there is no server copy.
