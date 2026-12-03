# Decisions kept open

The prototype needs a visible behavior where the SRS still has an open decision. The rule used here is a display rule for sample data. It is not an owner decision and it does not update the SRS.

## Pause and streaks

OD not in the SRS as a numbered item. The product ask for this prototype: show Done, Missed, and Paused honestly, and do not decide whether a pause keeps or breaks a streak.

Display rule:

- Cells store only `open`, `done`, `missed`, or `paused`.
- If any day in the visible week is `paused`, the streak cell reads **Withheld**. The page explains that the pause rule is undecided.
- Week counts of Done, Missed, and Paused still show. Counts are not a streak.
- If no day is paused, the number is consecutive `done` days from the most recent marked day, skipping only trailing `open` days. A `missed` day or an `open` day in the middle ends the run.
- Trailing `open` is "not recorded". It is not shown as Missed.
- Nothing in the copy praises a streak or warns that one is about to break.

Replacing this with "pause freezes the streak" or "pause resets the streak" needs an owner decision first.

## Scores

OD-05 is open. No threshold, weight, or hard gate is coded.

Display rule: each sample score is a hand-written integer plus reasons. The UI calls it guidance. Pasted descriptions get no number. A star rating is stored and labeled as unused by ranking.

A low senior-role score does not filter the job out and does not write a durable preference.

## Eligibility and freshness

OD-09 is open. Display rule used so the screen can be reviewed:

- Missing graduation or student criteria → `needs-checking`, chip text "Needs checking", listing kept.
- A stated senior requisition → `mismatch`, not "needs checking", because the fact is present.
- Unknown deadline → kept, with a note that unknown is not closure and a future date is not proof the role is open.
- The seed has no passed deadline and no "closed early" case. Those waits stay with OD-09.

## Calendar

OD-06 is open. The screen shows month and week layouts and sample blocks. It does not edit, delete, invite, recur, or sync. "Add event" states that editing is unavailable.

## Tasks and goals

OD-07 is open. The prototype picks one explorable shape, not the decision: one task list, optional goal link, optional job link, a Today list that is a subset, habits kept separate. Categories are Applications, Learning, Projects, and Admin.

## Applications and resumes

OD-08 is open. Stages used so the board can be clicked: Saved, Applied, Interview, Offer, Rejected. Offer starts empty. No duplicate or reapplication rule. Resume versions are two sample snapshots. Suggestions cannot add facts.

## Models, sources, data control

OD-02, OD-03, and OD-11 are open. Settings can remember a model preference and can export or delete browser state. They do not contact a provider, store a key, encrypt, or back up to a server. "Add a source" does not save a URL.

## Stack and license

OD-12 is open. Static HTML, CSS, and JavaScript are the prototype medium. No license file is added.

## Name

Rede is the working name for the UI and this repo's readme. Trademark and existing-product checks are pending. The requirements documents keep the Opportunity Radar title until they are revised on purpose.
