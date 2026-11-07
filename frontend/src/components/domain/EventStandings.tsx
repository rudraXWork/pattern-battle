import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";
import { clockTime } from "@/lib/format";
import type { Contest, ContestState, EventStandings, StandingCell } from "@/data/types";

export const contestStateLabel: Record<ContestState, string> = {
  SCHEDULED: "Not started",
  LIVE: "Live",
  PAUSED: "Paused",
  ENDED: "Ended · results being confirmed",
  CONFIRMED: "Results confirmed",
  PUBLISHED: "Final results",
};

export function ContestStateBadge({ state, className }: { state: ContestState; className?: string }) {
  return (
    <span
      className={cn(
        "num inline-flex items-center gap-1.5 rounded-sm border px-2 py-0.5 text-[11px] uppercase tracking-[0.06em]",
        state === "LIVE" && "border-success/40 text-success",
        state === "PAUSED" && "border-warn/40 text-warn",
        (state === "ENDED" || state === "CONFIRMED") && "border-line-strong text-muted",
        state === "PUBLISHED" && "border-accent/40 text-accent",
        state === "SCHEDULED" && "border-line-strong text-muted",
        className,
      )}
    >
      {state === "LIVE" && <span className="size-1.5 animate-pulse rounded-full bg-success" aria-hidden />}
      {contestStateLabel[state]}
    </span>
  );
}

/**
 * Ticking contest clock. The server sends remaining time and its own clock; we only
 * count down locally between polls, so a wrong device clock cannot skew it.
 */
export function useContestClock(contest: Contest | null | undefined) {
  const [now, setNow] = useState(() => Date.now());
  const [anchor, setAnchor] = useState(() => Date.now());
  useEffect(() => { setAnchor(Date.now()); setNow(Date.now()); }, [contest?.serverNow, contest?.state, contest?.remainingSec]);
  useEffect(() => {
    if (contest?.state !== "LIVE") return;
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, [contest?.state]);
  if (!contest) return { remainingSec: 0, elapsedSec: 0, frozen: false };
  const drift = contest.state === "LIVE" ? Math.floor((now - anchor) / 1000) : 0;
  const elapsedSec = Math.min(contest.totalSec, contest.elapsedSec + drift);
  return {
    elapsedSec,
    remainingSec: Math.max(0, contest.remainingSec - drift),
    frozen: contest.frozen || (contest.freezeStartSec !== null && contest.state === "LIVE" && elapsedSec >= contest.freezeStartSec),
  };
}

function Cell({ cell, large }: { cell: StandingCell; large: boolean }) {
  const main = large ? "text-[18px]" : "text-[12.5px]";
  const sub = large ? "text-[13px]" : "text-[10.5px]";
  if (cell.solvedSec !== null) {
    return (
      <span className="flex flex-col items-center leading-tight text-success">
        <span className={cn("num font-semibold", main)}>{clockTime(cell.solvedSec)}</span>
        <span className={cn("num text-muted", sub)}>{cell.attempts === 1 ? "first try" : `${cell.attempts} tries`}</span>
      </span>
    );
  }
  return (
    <span className={cn("num flex items-center justify-center gap-1.5 leading-tight", main)}>
      {cell.attempts > 0 && <span className="text-danger">−{cell.attempts}</span>}
      {cell.frozen > 0 && <span className="font-semibold text-warn" title="Submitted during the freeze">?{cell.frozen > 1 ? `×${cell.frozen}` : ""}</span>}
      {!cell.frozen && cell.pending > 0 && <span className="text-muted">judging…</span>}
      {!cell.attempts && !cell.frozen && !cell.pending && <span className="text-faint">·</span>}
    </span>
  );
}

export function StandingsTable({
  standings,
  emptyText = "No approved participants yet.",
  large = false,
}: {
  standings: EventStandings;
  emptyText?: string;
  large?: boolean;
}) {
  if (!standings.rows.length) return <p className="py-6 text-center text-sm text-muted">{emptyText}</p>;
  return (
    <div className="overflow-x-auto">
      <table className={cn("w-full text-left", large ? "text-[17px]" : "text-sm")}>
        <thead className={cn("text-muted", large ? "text-sm" : "text-xs")}>
          <tr>
            <th className="w-12 pb-2 pr-2">#</th>
            <th className="pb-2">Participant</th>
            <th className="pb-2 text-right">Score</th>
            {standings.problems.map((p, i) => (
              <th key={p.id} className="min-w-16 pb-2 text-center" title={`${p.title} · ${p.points} points`}>
                Q{i + 1}
                <span className="block text-[10px] font-normal text-faint">{p.points}</span>
              </th>
            ))}
            <th className="pb-2 text-right">Last solve</th>
          </tr>
        </thead>
        <tbody>
          {standings.rows.map((r) => (
            <tr
              key={r.id}
              className={cn(
                "border-t border-line",
                r.isYou && "bg-accent/5",
                r.disqualified && "opacity-50",
                standings.winners.includes(r.id) && "text-text-hi",
              )}
            >
              <td className="num py-2.5 pr-2 text-muted">{r.disqualified ? "DQ" : r.rank}</td>
              <td className="py-2.5">
                <span className={cn("font-medium", r.disqualified && "line-through")}>{r.name}</span>
                {r.isYou && <span className="text-accent"> (you)</span>}
                <span className="block text-[11px] text-muted">
                  @{r.handle}
                  {r.college ? ` · ${r.college}` : ""}
                  {r.disqualified && r.reason ? ` · ${r.reason}` : ""}
                </span>
              </td>
              <td className="num py-2.5 text-right font-semibold">{r.score}</td>
              {r.cells.map((c) => (
                <td key={c.problemId} className="py-2.5 text-center">
                  <Cell cell={c} large={large} />
                </td>
              ))}
              <td className="num py-2.5 text-right text-muted">{r.lastSolveSec === null ? "—" : clockTime(r.lastSolveSec)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
