import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowsOutIcon, CaretRightIcon, PauseIcon, SnowflakeIcon, TrophyIcon } from "@phosphor-icons/react";
import { ContestStateBadge, StandingsTable, useContestClock } from "@/components/domain/EventStandings";
import { useEvent } from "./EventDetail";
import { api } from "@/data/api";
import { clockTime } from "@/lib/format";
import { cn } from "@/lib/cn";
import type { EventStandings, StandingRow } from "@/data/types";

/**
 * Projector view for the venue screen. During the contest it shows exactly what participants
 * see (frozen standings). After the organizer confirms results it runs the reveal: everyone
 * outside the top three from the bottom up, then 3rd, 2nd and 1st on a podium, one key press
 * at a time. Revealing first place publishes the results to everyone.
 */
export function EventProjector() {
  const { id = "" } = useParams();
  const { event, standings: publicBoard, error, refresh } = useEvent(id, { publicView: true });
  const clock = useContestClock(event?.contest);
  const [revealing, setRevealing] = useState(false);

  const enterFullscreen = () => { void document.documentElement.requestFullscreen?.().catch(() => {}); };

  if (!event) return <Screen><p className="text-2xl text-muted">{error || "Loading…"}</p></Screen>;
  if (!event.isOrganizer || !event.contest) {
    return <Screen><p className="text-2xl text-text">The projector view is for the event organizer.</p><Link to={`/events/${id}`} className="mt-4 text-accent">Back to the event</Link></Screen>;
  }
  const contest = event.contest;
  const state = contest.state;

  if (revealing || state === "PUBLISHED") {
    return <Reveal eventId={id} title={event.title} host={event.host.name} alreadyPublished={state === "PUBLISHED" && !revealing} onPublished={() => void refresh()} />;
  }

  return (
    <Screen>
      <header className="mb-8 flex w-full items-end justify-between gap-6">
        <div>
          <p className="text-lg text-muted">{event.host.name}</p>
          <h1 className="text-5xl font-bold tracking-[-0.02em] text-text-hi">{event.title}</h1>
        </div>
        <div className="text-right">
          <ContestStateBadge state={state} className="mb-2 text-sm" />
          {(state === "LIVE" || state === "PAUSED") && (
            <p className={cn("num text-7xl font-semibold", state === "PAUSED" ? "text-warn" : "text-text-hi")}>
              {state === "PAUSED" && <PauseIcon size={48} weight="fill" className="mr-3 inline align-baseline" />}
              {clockTime(clock.remainingSec)}
            </p>
          )}
          {state === "SCHEDULED" && <p className="num text-6xl font-semibold text-text-hi">{clockTime(contest.totalSec)}</p>}
        </div>
      </header>
      {clock.frozen && state !== "SCHEDULED" && (
        <p className="mb-5 flex items-center gap-2 self-start text-xl text-warn"><SnowflakeIcon size={22} /> Leaderboard frozen. Results are revealed at the end.</p>
      )}
      <div className="w-full flex-1 overflow-hidden rounded-md border border-line bg-panel p-6">
        {state === "SCHEDULED" ? (
          <div className="grid h-full place-items-center text-center">
            <div>
              <p className="text-3xl text-text-hi">Starting soon</p>
              <p className="mt-3 text-xl text-muted">{event.seatsTaken} registered · {contest.problemCount} {contest.problemCount === 1 ? "question" : "questions"}</p>
            </div>
          </div>
        ) : publicBoard ? <StandingsTable standings={{ ...publicBoard, rows: publicBoard.rows.slice(0, 15) }} large /> : null}
      </div>
      <footer className="mt-6 flex w-full items-center justify-between text-sm text-muted">
        <Link to={`/events/${id}/manage`} className="hover:text-text">← Organizer console</Link>
        <div className="flex items-center gap-3">
          {state === "ENDED" && <span>Confirm results in the organizer console to unlock the reveal.</span>}
          {state === "CONFIRMED" && (
            <button onClick={() => { enterFullscreen(); setRevealing(true); }} className="flex items-center gap-2 rounded-sm bg-accent px-5 py-3 text-base font-semibold text-accent-ink">
              <TrophyIcon size={18} weight="fill" /> Begin the reveal
            </button>
          )}
          <button onClick={enterFullscreen} className="flex items-center gap-1.5 hover:text-text"><ArrowsOutIcon size={14} /> Full screen</button>
        </div>
      </footer>
    </Screen>
  );
}

function Screen({ children }: { children: React.ReactNode }) {
  return <div className="flex min-h-screen flex-col items-center bg-bg px-10 py-8 text-text">{children}</div>;
}

function Reveal({ eventId, title, host, alreadyPublished, onPublished }: { eventId: string; title: string; host: string; alreadyPublished: boolean; onPublished: () => void }) {
  const reduce = useReducedMotion();
  const [board, setBoard] = useState<EventStandings | null>(null);
  const [error, setError] = useState("");
  const [shown, setShown] = useState(0); // how many of the non-podium rows are visible
  const [podium, setPodium] = useState<number>(alreadyPublished ? 1 : 4); // lowest podium rank revealed (4 = none)
  const [published, setPublished] = useState(alreadyPublished);
  // The lower places stay on screen until the organizer moves on to the podium.
  const [onPodium, setOnPodium] = useState(alreadyPublished);

  useEffect(() => { void api.getEventStandings(eventId).then(setBoard).catch((err) => setError(err.message)); }, [eventId]);

  const ranked = useMemo(() => board?.rows.filter((r) => !r.disqualified) ?? [], [board]);
  const groups = useMemo(() => ([1, 2, 3] as const).map((rank) => ranked.filter((r) => r.rank === rank && r.score > 0)), [ranked]);
  // Everyone below the podium, worst first.
  const rest = useMemo(() => ranked.filter((r) => !(r.rank !== null && r.rank <= 3 && r.score > 0)).reverse(), [ranked]);
  // Podium places that have someone on them, in reveal order (3rd, 2nd, 1st).
  const podiumRanks = useMemo(() => ([3, 2, 1] as const).filter((rank) => groups[rank - 1].length), [groups]);
  const lastRank = podiumRanks.at(-1) ?? null;

  useEffect(() => { if (alreadyPublished) setShown(rest.length); }, [alreadyPublished, rest.length]);

  // Non-podium rows reveal on their own, quicker when there are many.
  const restRunning = !alreadyPublished && shown > 0 && shown < rest.length;
  useEffect(() => {
    if (!restRunning) return;
    const t = setTimeout(() => setShown((n) => n + 1), reduce ? 0 : rest.length > 20 ? 180 : 550);
    return () => clearTimeout(t);
  }, [restRunning, shown, rest.length, reduce]);

  const publish = useCallback(async () => {
    try { await api.eventAction(eventId, "publish"); setPublished(true); onPublished(); }
    catch (err) { setError(err instanceof Error ? err.message : "Could not publish the results."); }
  }, [eventId, onPublished]);

  const next = useCallback(() => {
    if (!board || restRunning) return;
    if (rest.length && shown === 0) { setShown(1); return; }
    if (shown < rest.length) return;
    if (!onPodium) { setOnPodium(true); return; }
    const rank = podiumRanks.find((r) => r < podium);
    if (rank === undefined) return;
    setPodium(rank);
    if (rank === lastRank && !published) void publish();
  }, [board, restRunning, rest.length, shown, onPodium, podiumRanks, podium, lastRank, published, publish]);

  // Nobody scored: there is no podium, so publish once the list has been shown.
  useEffect(() => {
    if (board && lastRank === null && shown >= rest.length && (rest.length === 0 || shown > 0) && !published) void publish();
  }, [board, lastRank, shown, rest.length, published, publish]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === " " || e.key === "ArrowRight" || e.key === "Enter") { e.preventDefault(); next(); } };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next]);

  if (!board) return <Screen><p className="text-2xl text-muted">{error || "Loading final standings…"}</p></Screen>;
  const podiumStage = onPodium || rest.length === 0;
  const finished = podiumStage && (lastRank === null || podium <= lastRank);

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-bg px-10 py-8 text-text">
      <header className="relative z-10 mb-6 text-center">
        <p className="text-lg text-muted">{host}</p>
        <h1 className="text-4xl font-bold tracking-[-0.02em] text-text-hi">{title} · Final results</h1>
      </header>

      {!podiumStage ? (
        <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col justify-end gap-2 overflow-hidden">
          {shown === 0 && <p className="mb-auto mt-24 text-center text-2xl text-muted">Press space to begin</p>}
          {shown > 0 && <p className="mb-auto mt-4 text-center text-xl text-muted">{shown < rest.length ? "Revealing from the bottom…" : `Places ${rest.at(-1)?.rank} to ${rest[0]?.rank}. The podium is next.`}</p>}
          <AnimatePresence initial={false}>
            {rest.slice(0, shown).reverse().slice(0, 12).map((r) => <RestRow key={r.id} row={r} reduce={!!reduce} />)}
          </AnimatePresence>
        </div>
      ) : (
        <Podium groups={groups} revealedFrom={podium} reduce={!!reduce} />
      )}

      {podiumStage && podium === 1 && !alreadyPublished && !reduce && <><WinnerGlow /><Confetti key="first" big /></>}
      {podiumStage && (podium === 2 || podium === 3) && !alreadyPublished && !reduce && <Confetti key={`place-${podium}`} big={false} />}

      <footer className="relative z-30 mt-6 flex items-center justify-between text-sm text-muted">
        <Link to={`/events/${eventId}/manage`} className="hover:text-text">← Organizer console</Link>
        <span>{error ? <span className="text-danger">{error}</span> : published ? "Results published to everyone" : finished ? "" : "Space or → for the next reveal"}</span>
        {!finished && <button onClick={next} disabled={restRunning} className="flex items-center gap-1 rounded-sm border border-line-strong px-3 py-1.5 text-text hover:bg-panel disabled:opacity-40">Next <CaretRightIcon size={14} /></button>}
        {finished && <Link to={`/events/${eventId}`} className="text-accent">Open results page</Link>}
      </footer>
    </div>
  );
}

function RestRow({ row, reduce }: { row: StandingRow; reduce: boolean }) {
  return (
    <motion.div
      layout={!reduce}
      initial={reduce ? false : { opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className="flex items-center gap-6 rounded-md border border-line bg-panel px-6 py-3 text-xl"
    >
      <span className="num w-14 text-muted">#{row.rank}</span>
      <span className="flex-1 font-medium text-text-hi">{row.name}<span className="ml-3 text-base font-normal text-muted">{row.college}</span></span>
      <span className="num font-semibold">{row.score}</span>
    </motion.div>
  );
}

const PLACES = [
  { rank: 2, height: 230, label: "2nd", tone: "text-[#c0c8d2]", border: "border-[#c0c8d2]/40" },
  { rank: 1, height: 320, label: "1st", tone: "text-[#e3b341]", border: "border-[#e3b341]/50" },
  { rank: 3, height: 170, label: "3rd", tone: "text-[#c98a5a]", border: "border-[#c98a5a]/40" },
] as const;

function Podium({ groups, revealedFrom, reduce }: { groups: StandingRow[][]; revealedFrom: number; reduce: boolean }) {
  return (
    <div className="relative z-10 mx-auto flex w-full max-w-5xl flex-1 items-end justify-center gap-6 pb-4">
      {PLACES.map((place) => {
        const people = groups[place.rank - 1];
        const shown = revealedFrom <= place.rank && people.length > 0;
        return (
          <div key={place.rank} className="flex w-1/3 flex-col items-center justify-end">
            <div className="mb-4 flex min-h-36 flex-col items-center justify-end text-center">
              <AnimatePresence>
                {shown && people.map((r, i) => (
                  <motion.div
                    key={r.id}
                    initial={reduce ? false : { opacity: 0, y: 30, scale: 0.9 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ delay: reduce ? 0 : 0.55 + i * 0.15, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                    className="mb-2"
                  >
                    {place.rank === 1 && (
                      <motion.span
                        className="mb-2 block"
                        initial={reduce ? false : { scale: 0, rotate: -25 }}
                        animate={{ scale: [0, 1.35, 1], rotate: [-25, 10, 0] }}
                        transition={{ delay: reduce ? 0 : 0.45, duration: 0.7, ease: "easeOut" }}
                      >
                        <TrophyIcon size={72} weight="fill" className="mx-auto text-[#e3b341] drop-shadow-[0_0_24px_rgba(227,179,65,0.55)]" />
                      </motion.span>
                    )}
                    <p className={cn("font-bold text-text-hi", place.rank === 1 ? "text-5xl" : "text-3xl")}>{r.name}</p>
                    <p className="mt-1 text-lg text-muted">{r.college || `@${r.handle}`}</p>
                    <p className="num mt-1 text-xl text-text">{r.score} pts{r.lastSolveSec !== null ? ` · ${clockTime(r.lastSolveSec)}` : ""}</p>
                  </motion.div>
                ))}
              </AnimatePresence>
              {!shown && people.length > 0 && <p className="text-4xl text-faint">?</p>}
            </div>
            <motion.div
              initial={false}
              animate={{ scaleY: shown || reduce ? 1 : 0.12, opacity: shown ? 1 : 0.4 }}
              transition={{ duration: reduce ? 0 : 0.6, ease: [0.22, 1, 0.36, 1] }}
              style={{ height: place.height, transformOrigin: "bottom" }}
              className={cn("grid w-full place-items-center rounded-t-md border bg-panel", place.border)}
            >
              <motion.span animate={{ opacity: shown ? 1 : 0 }} transition={{ delay: shown && !reduce ? 0.3 : 0 }} className={cn("num text-6xl font-bold", place.tone)}>{place.label}</motion.span>
            </motion.div>
          </div>
        );
      })}
    </div>
  );
}

const CONFETTI_COLORS = ["var(--color-accent)", "#e3b341", "#f5d06f", "var(--color-success)", "#f2f5f8", "#c0c8d2", "#e06c75"];

type Piece = { id: string; x0: number; y0: number; x: number; y: number; delay: number; duration: number; rotate: number; color: string; w: number; round: boolean };

function burst(wave: number, count: number, from: "left" | "right" | "top", startDelay: number): Piece[] {
  const vw = typeof window === "undefined" ? 1920 : window.innerWidth;
  const vh = typeof window === "undefined" ? 1080 : window.innerHeight;
  return Array.from({ length: count }, (_, i) => {
    const side = from === "left" ? -1 : 1;
    const cannon = from !== "top";
    return {
      id: `${wave}-${from}-${i}`,
      // Cannons fire from the bottom corners up and inwards; the rain falls across the whole width.
      x0: cannon ? side * (vw / 2 - 20) : (Math.random() - 0.5) * vw,
      y0: cannon ? vh - 40 : -30,
      x: cannon ? side * (vw / 2 - 20) - side * (vw * (0.15 + Math.random() * 0.55)) : (Math.random() - 0.5) * vw * 1.1,
      y: cannon ? vh * (0.05 + Math.random() * 0.45) : vh + 40,
      delay: startDelay + Math.random() * (cannon ? 0.25 : 1.2),
      duration: cannon ? 1.1 + Math.random() * 0.8 : 3 + Math.random() * 2.2,
      rotate: (Math.random() - 0.5) * 1440,
      color: CONFETTI_COLORS[(i + wave) % CONFETTI_COLORS.length],
      w: 7 + Math.random() * 9,
      round: Math.random() < 0.2,
    };
  });
}

/** Loud for the winner: corner cannons and a full-width rain, in three waves. Smaller pop for 2nd and 3rd. */
function Confetti({ big }: { big: boolean }) {
  const pieces = useMemo(() => big
    ? [0, 1, 2].flatMap((wave) => [
        ...burst(wave, 70, "left", 0.5 + wave * 1.6),
        ...burst(wave, 70, "right", 0.5 + wave * 1.6),
        ...burst(wave, 110, "top", 0.9 + wave * 1.6),
      ])
    : [...burst(0, 35, "left", 0.5), ...burst(0, 35, "right", 0.5)], [big]);
  return (
    <div className="pointer-events-none fixed inset-0 z-20 overflow-hidden" aria-hidden>
      {pieces.map((p) => (
        <motion.span
          key={p.id}
          className="absolute left-1/2 top-0 block"
          style={{ width: p.w, height: p.round ? p.w : p.w * 0.45, background: p.color, borderRadius: p.round ? "999px" : "1px" }}
          initial={{ x: p.x0, y: p.y0, rotate: 0, opacity: 0 }}
          animate={{ x: p.x, y: p.y, rotate: p.rotate, opacity: [0, 1, 1, 0] }}
          transition={{ delay: p.delay, duration: p.duration, ease: p.y0 < 0 ? "easeIn" : [0.15, 0.85, 0.35, 1], opacity: { delay: p.delay, duration: p.duration, times: [0, 0.05, 0.8, 1] } }}
        />
      ))}
    </div>
  );
}

/** A warm glow behind the champion that breathes for a few seconds. */
function WinnerGlow() {
  return (
    <motion.div
      aria-hidden
      className="pointer-events-none absolute left-1/2 top-[38%] -z-0 size-[900px] -translate-x-1/2 -translate-y-1/2 rounded-full"
      style={{ background: "radial-gradient(circle, rgba(227,179,65,0.28) 0%, rgba(227,179,65,0.08) 40%, transparent 70%)" }}
      initial={{ opacity: 0, scale: 0.6 }}
      animate={{ opacity: [0, 1, 0.7, 1, 0.75], scale: [0.6, 1.05, 1, 1.04, 1] }}
      transition={{ delay: 0.4, duration: 4, ease: "easeOut" }}
    />
  );
}
