import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { CalendarBlankIcon, PauseIcon, ProjectorScreenIcon, SlidersHorizontalIcon, SnowflakeIcon, TrophyIcon, UsersIcon } from "@phosphor-icons/react";
import { Page, PageHeader } from "@/components/layout/AppShell";
import { Button, ButtonLink, EmptyState, ErrorState, Panel, Skeleton, Tabs, VerdictLabel } from "@/components/ui";
import { JudgePanel } from "@/components/domain/JudgePanel";
import { ContestStateBadge, StandingsTable, useContestClock } from "@/components/domain/EventStandings";
import { Statement } from "./Solve";
import { api, starters } from "@/data/api";
import { useAppState } from "@/data/store";
import { clockTime, dateTime, duration } from "@/lib/format";
import { cn } from "@/lib/cn";
import type { EventDetail as Detail, EventStandings, Language, Problem, Submission } from "@/data/types";

const POLL_MS = 5000;

/** Event page and polling shared by the participant view, organizer console and projector. */
export function useEvent(id: string, { publicView = false } = {}) {
  const [event, setEvent] = useState<Detail | null>(null);
  const [standings, setStandings] = useState<EventStandings | null>(null);
  const [error, setError] = useState("");
  const refresh = useCallback(async () => {
    try {
      const next = await api.getEvent(id);
      setEvent(next);
      if (next.contest && (next.contest.state !== "SCHEDULED" || next.isOrganizer)) {
        setStandings(await (publicView ? api.getEventStandingsPublic(id) : api.getEventStandings(id)));
      }
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load the event.");
    }
  }, [id, publicView]);
  useEffect(() => {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    const loop = async () => { await refresh(); if (!stopped) timer = setTimeout(loop, POLL_MS); };
    void loop();
    return () => { stopped = true; clearTimeout(timer); };
  }, [refresh]);
  return { event, setEvent, standings, error, refresh };
}

export function EventDetail() {
  const { id = "" } = useParams();
  const { session } = useAppState();
  const navigate = useNavigate();
  const { event, setEvent, standings, error, refresh } = useEvent(id);
  const [tab, setTab] = useState<"problems" | "leaderboard" | "submissions">("problems");
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");
  const clock = useContestClock(event?.contest);

  if (error && !event) return <Page><ErrorState body={error} onRetry={() => void refresh()} /></Page>;
  if (!event) return <Page><Skeleton className="h-40" /></Page>;

  const contest = event.contest;
  const state = contest?.state;
  const approved = event.registrationStatus === "APPROVED";
  const competing = approved && (state === "LIVE" || state === "PAUSED");

  async function register(next: boolean) {
    if (session.status !== "authenticated") return navigate("/login", { state: { from: `/events/${id}` } });
    setBusy(true); setActionError("");
    try { setEvent(await api.registerForEvent(id, next)); }
    catch (err) { setActionError(err instanceof Error ? err.message : "Could not update your registration."); }
    finally { setBusy(false); }
  }

  const statusLine = {
    PENDING: "Registration received. The organizer will approve it before the start.",
    APPROVED: !contest ? "You are registered." : state === "SCHEDULED" ? "You are in. Questions appear here when the organizer starts the contest." : state === "LIVE" || state === "PAUSED" ? "You are competing. Each solve earns its points once; wrong answers cost nothing." : "You took part in this contest.",
    REMOVED: `The organizer removed your registration${event.registrationReason ? `: ${event.registrationReason}` : "."}`,
    DISQUALIFIED: `You were disqualified${event.registrationReason ? `: ${event.registrationReason}` : "."}`,
  } as const;

  return (
    <Page>
      <PageHeader
        title={event.title}
        subtitle={`${event.host.name} · ${dateTime(event.startsAt)} · ${duration(event.durationMin)}`}
        action={event.isOrganizer && contest ? (
          <div className="flex gap-2">
            <ButtonLink to={`/events/${id}/projector`} variant="secondary" icon={<ProjectorScreenIcon size={14} />}>Projector</ButtonLink>
            <ButtonLink to={`/events/${id}/manage`} icon={<SlidersHorizontalIcon size={14} />}>Manage event</ButtonLink>
          </div>
        ) : <ButtonLink to="/events" variant="secondary">All events</ButtonLink>}
      />
      {(actionError || error) && <p role="alert" className="mb-3 text-sm text-danger">{actionError || error}</p>}

      <Panel className="mb-4">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          {contest && <ContestStateBadge state={contest.state} />}
          {contest && (state === "LIVE" || state === "PAUSED") && (
            <p className="num text-2xl font-semibold text-text-hi" role="timer" aria-label="Time remaining">
              {state === "PAUSED" ? <span className="flex items-center gap-2 text-warn"><PauseIcon size={18} weight="fill" />{clockTime(clock.remainingSec)}</span> : clockTime(clock.remainingSec)}
              <span className="ml-2 text-xs font-normal text-muted">remaining</span>
            </p>
          )}
          {contest && clock.frozen && state !== "PUBLISHED" && (
            <p className="flex items-center gap-1.5 text-[13px] text-warn"><SnowflakeIcon size={14} /> Leaderboard frozen · results revealed at the end</p>
          )}
          <p className="flex items-center gap-1.5 text-[13px] text-muted"><UsersIcon size={14} />{event.seatsTaken} of {event.seats} seats</p>
          {contest && <p className="flex items-center gap-1.5 text-[13px] text-muted"><CalendarBlankIcon size={14} />{contest.problemCount} {contest.problemCount === 1 ? "question" : "questions"}{contest.freezeMin ? ` · freeze last ${contest.freezeMin} min` : ""}</p>}
          <div className="ml-auto">
            {!event.isOrganizer && (!contest || state === "SCHEDULED") && event.registrationStatus !== "REMOVED" && (
              <Button loading={busy} variant={event.registered ? "secondary" : "primary"} onClick={() => void register(!event.registered)}>
                {event.registered ? "Cancel registration" : contest?.requireApproval ? "Request a seat" : "Register"}
              </Button>
            )}
          </div>
        </div>
        {event.registrationStatus && !event.isOrganizer && <p className="mt-3 text-[13px] text-text">{statusLine[event.registrationStatus]}</p>}
        {contest && !event.isOrganizer && !event.registered && state === "SCHEDULED" && event.registrationStatus !== "REMOVED" && (
          <p className="mt-3 text-[12px] text-muted">By registering you share your name, username, college and email with {event.host.name}, the organizer, for running the event and contacting winners.</p>
        )}
        {event.isOrganizer && contest && state === "SCHEDULED" && <p className="mt-3 text-[13px] text-text">You are organizing this contest. Approve participants and start it from Manage event.</p>}
        {state === "PAUSED" && <p className="mt-3 flex items-center gap-2 text-[13px] text-warn"><PauseIcon size={14} />The organizer paused the contest. The clock is stopped and submissions reopen when it resumes.</p>}
        <p className="mt-3 max-w-3xl text-[13px] leading-relaxed text-muted">{event.summary}</p>
      </Panel>

      {contest && state === "PUBLISHED" && standings && <Podium standings={standings} />}

      {contest && state !== "SCHEDULED" && (
        <>
          <Tabs
            value={competing ? tab : "leaderboard"}
            onChange={setTab}
            className="mb-4"
            options={competing ? [
              { value: "problems", label: "Questions" },
              { value: "leaderboard", label: "Leaderboard" },
              { value: "submissions", label: "My submissions" },
            ] : [{ value: "leaderboard", label: state === "PUBLISHED" ? "Final standings" : "Leaderboard" }]}
          />
          {competing && tab === "problems" && <Arena eventId={id} event={event} standings={standings} paused={state === "PAUSED"} onSubmitted={() => void refresh()} />}
          {competing && tab === "submissions" && <MySubmissions eventId={id} />}
          {(!competing || tab === "leaderboard") && (
            <Panel>
              {standings ? <StandingsTable standings={standings} /> : <Skeleton className="h-40" />}
              {standings?.frozen && <p className="mt-3 text-xs text-muted">Submissions made during the freeze show as ? until the organizer reveals the results.</p>}
              {state === "ENDED" && <p className="mt-3 text-xs text-muted">The contest is over. The organizer is checking the results before announcing winners.</p>}
            </Panel>
          )}
        </>
      )}

      {contest && state === "SCHEDULED" && !event.isOrganizer && (
        <Panel><EmptyState icon={<TrophyIcon size={26} />} title="Questions are hidden until the start" body={`${contest.problemCount} original ${contest.problemCount === 1 ? "question" : "questions"}. Points for each solve; ties go to whoever finished their last solve first. Wrong answers cost nothing.`} /></Panel>
      )}
    </Page>
  );
}

function Arena({ eventId, event, standings, paused, onSubmitted }: { eventId: string; event: Detail; standings: EventStandings | null; paused: boolean; onSubmitted: () => void }) {
  const { session } = useAppState();
  const problems = event.contest?.problems ?? [];
  const [selected, setSelected] = useState(problems[0]?.id ?? "");
  const [problem, setProblem] = useState<Problem | null>(null);
  const [language, setLanguage] = useState<Language>("JAVA");
  const key = (l: Language) => `pattern-battle:event:${session.userId}:${eventId}:${selected}:${l}`;
  const [drafts, setDrafts] = useState<Record<Language, string>>(starters);
  const [error, setError] = useState("");
  useEffect(() => { if (!selected && problems[0]) setSelected(problems[0].id); }, [problems, selected]);
  useEffect(() => {
    if (!selected) return;
    let stopped = false;
    setProblem(null);
    setDrafts(Object.fromEntries((Object.keys(starters) as Language[]).map((l) => [l, localStorage.getItem(key(l)) ?? starters[l]])) as Record<Language, string>);
    void api.getEventProblem(eventId, selected).then((p) => { if (!stopped) setProblem(p); }).catch((err) => { if (!stopped) setError(err.message); });
    return () => { stopped = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventId, selected]);
  const mine = standings?.rows.find((r) => r.isYou);
  return (
    <div className="grid gap-4 *:min-w-0 lg:grid-cols-[220px_1fr_1fr]">
      <Panel className="flex flex-col gap-1 self-start">
        {problems.map((p, i) => {
          const cell = mine?.cells.find((c) => c.problemId === p.id);
          return (
            <button key={p.id} onClick={() => setSelected(p.id)} className={cn("flex items-center gap-2 rounded-sm px-2 py-2 text-left text-sm", selected === p.id ? "bg-raised text-text-hi" : "text-text hover:bg-surface")}>
              <span className="num w-6 text-muted">Q{i + 1}</span>
              <span className="min-w-0 flex-1 truncate">{p.title}</span>
              <span className={cn("num text-xs", cell?.solvedSec != null ? "text-success" : "text-muted")}>{cell?.solvedSec != null ? "✓" : p.points}</span>
            </button>
          );
        })}
        {mine && <p className="mt-2 border-t border-line pt-2 text-xs text-muted">Your score <span className="num font-semibold text-text-hi">{mine.score}</span>{mine.rank && !standingsFrozen(standings) ? ` · rank ${mine.rank}` : ""}</p>}
      </Panel>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      {problem ? (
        <>
          <Panel className="max-h-[680px] overflow-auto"><Statement problem={problem} /></Panel>
          <Panel flush className="flex h-[680px] min-h-0 flex-col overflow-hidden">
            <JudgePanel
              key={selected}
              problem={problem}
              language={language}
              onLanguageChange={setLanguage}
              source={drafts[language]}
              onSourceChange={(text) => { setDrafts((old) => ({ ...old, [language]: text })); localStorage.setItem(key(language), text); }}
              eventId={eventId}
              disabled={paused}
              onSubmitted={onSubmitted}
            />
          </Panel>
        </>
      ) : !error && <Skeleton className="h-96 lg:col-span-2" />}
    </div>
  );
}

const standingsFrozen = (s: EventStandings | null) => !!s?.frozen;

function MySubmissions({ eventId }: { eventId: string }) {
  const [list, setList] = useState<Submission[] | null>(null);
  useEffect(() => { void api.getEventSubmissions(eventId).then(setList).catch(() => setList([])); }, [eventId]);
  if (!list) return <Skeleton className="h-32" />;
  return (
    <Panel>
      {!list.length && <p className="text-sm text-muted">No submissions yet. Sample runs are not listed.</p>}
      {list.filter((s) => s.mode !== "SAMPLES").map((s) => (
        <details key={s.id} className="rule py-3 text-sm">
          <summary className="flex cursor-pointer flex-wrap items-center gap-3"><span>{s.problemTitle}</span><VerdictLabel value={s.verdict} /><span className="num text-xs text-muted">{s.language} · {s.testsPassed}/{s.totalTests} tests · {s.executionTimeMs}ms</span></summary>
          <pre className="mt-3 max-h-60 overflow-auto whitespace-pre-wrap rounded-sm bg-surface p-3 text-xs">{s.sourceCode}</pre>
        </details>
      ))}
    </Panel>
  );
}

function Podium({ standings }: { standings: EventStandings }) {
  const top = [1, 2, 3].map((rank) => standings.rows.filter((r) => r.rank === rank && r.score > 0));
  if (!top.some((t) => t.length)) return null;
  const medal = ["text-[#e3b341]", "text-[#c0c8d2]", "text-[#c98a5a]"];
  return (
    <Panel className="mb-4">
      <h2 className="mb-4 flex items-center gap-2 font-semibold text-text-hi"><TrophyIcon size={16} className="text-accent" weight="fill" />Winners</h2>
      <div className="grid gap-3 sm:grid-cols-3">
        {top.map((group, i) => group.length > 0 && (
          <div key={i} className="rounded-sm border border-line bg-surface p-4">
            <p className={cn("num text-xs uppercase tracking-[0.08em]", medal[i])}>{["1st", "2nd", "3rd"][i]} place</p>
            {group.map((r) => <p key={r.id} className="mt-1 font-semibold text-text-hi">{r.name}{r.isYou ? " (you)" : ""}<span className="block text-xs font-normal text-muted">{r.score} points{r.college ? ` · ${r.college}` : ""}</span></p>)}
          </div>
        ))}
      </div>
    </Panel>
  );
}
