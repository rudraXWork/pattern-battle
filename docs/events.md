# Organizer-run events

Any member can host an event from **Events → Host an event**. Choosing one or more graded questions turns it into a contest that runs on the platform; without questions it stays a listing with registration, as before.

## Lifecycle

| State | What happens | Who acts |
|---|---|---|
| Not started | People register. With **Approve each registration**, they wait as *pending*. Questions and rules can still change. | Organizer approves or removes registrants |
| Live | Approved participants see the questions (no hints) and submit through the normal judge. | Organizer can pause, add time, end early, disqualify |
| Paused | The clock stops and submissions are refused. Paused time never counts toward solve times. | Organizer resumes |
| Ended | Submissions close. Anything already admitted is still judged. Participants still see the frozen board. | Organizer reviews, disqualifies if needed, then confirms |
| Confirmed | Results are locked; participant status can no longer change. | Organizer runs the projector reveal or publishes directly |
| Final results | Everyone sees the full standings and winners and is notified. | — |

The organizer of a contest cannot take part in it, because they can see the questions early.

## Question locking

While an event's results are unpublished, its questions are hidden from practice, hints and new battles for everyone except the organizer, so nobody can see or solve them early. Publishing releases them. An organizer can cancel an event that has not started, which also releases its questions. Abandoned events stop holding questions: one that never started a day after its scheduled time, or one whose results stayed unpublished a week after it ended.

## Scoring

- Each question is worth its points (defaults: easy 100, medium 200, hard 300; editable before the start).
- A question scores once, on the first accepted submission. Wrong answers cost nothing.
- Ties on points go to whoever made their last solve earlier, in contest time (pauses excluded). Equal points and equal time share a rank.
- Disqualified participants appear last, without a rank. The reason is visible to the organizer and to the participant, not to other players.

## Leaderboard freeze

With a freeze of N minutes, submissions in the last N minutes of contest time show as `?` to participants and on the projector until results are published. The organizer console always shows live results. Extending the contest moves the freeze with the end.

## Projector

`/events/:id/projector` is a full-screen view for the venue display, available to the organizer. During the contest it shows exactly what participants see. After results are confirmed, **Begin the reveal** walks through places 4 and below (from the bottom), then 3rd, 2nd and 1st on a podium, one key press (Space or →) at a time. Revealing first place publishes the results. Animations are skipped for viewers who prefer reduced motion.

## Export

**Export CSV** in the organizer console downloads rank, name, username, email, college, status, score, solve time and attempts for every question, and any disqualification reason. Participants see a notice before registering for a contest that their name, username, college and email go to the organizer. Emails never appear on public standings.

## API

| Method | Path | Who |
|---|---|---|
| POST | `/api/events` (with `problems`, `freezeMin`, `requireApproval`) | member |
| GET | `/api/events/:id` | anyone |
| PUT | `/api/events/:id/registration` | member |
| GET | `/api/events/:id/standings` (`?view=public` for the frozen view) | anyone; full view for the organizer |
| GET | `/api/events/:id/problems/:problemId` | approved participants after the start, organizer |
| GET | `/api/events/:id/submissions` | your own |
| PUT | `/api/events/:id/config` | organizer, before the start |
| GET | `/api/events/:id/participants`, `/participants/:userId/submissions` | organizer |
| PUT | `/api/events/:id/participants/:userId` (`APPROVED`, `REMOVED`, `DISQUALIFIED` + reason) | organizer |
| POST | `/api/events/:id/start`, `pause`, `resume`, `extend` (`{minutes}`), `end`, `confirm`, `publish` | organizer |
| GET | `/api/events/:id/export` | organizer |

`POST /api/submissions` accepts `eventId`; the contest second is fixed at admission.

## Hosting a fest

- Set `TRUST_PROXY=1` when the app runs behind Caddy, Nginx or a tunnel, so rate limits see each visitor's address rather than the proxy's.
- Rate limits are per signed-in user (`RATE_LIMIT_PER_USER`, default 300 requests a minute). The per-address limit (`RATE_LIMIT_PER_ADDRESS`, default 6000) only stops floods, so a whole campus on one Wi-Fi address is fine. Sign-in attempts are limited per account (10 per 15 minutes).
- Judge throughput: `JUDGE_CONCURRENCY` submissions at once per worker (default: CPU cores minus one, at most 4) and `JUDGE_QUEUE_LIMIT` waiting submissions (default 100). On a 2-core machine one worker judged about 4 to 6 full submissions a minute in testing; plan capacity and load-test before a large event.

## Known limits

- Five graded questions exist. Four (Trail Battery, Steady Pace, Signal Towers, Relay Legs) are Claude-written drafts that still need review by the content team before a public event.
- No separate organization accounts: the member who creates the event is its organizer, and there is no co-organizer role yet.
- Hosting the projector and a public event still needs the separate judge machine described in `local-backend.md`.
