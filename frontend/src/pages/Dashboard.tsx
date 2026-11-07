import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRightIcon,
  CalendarBlankIcon,
  CheckIcon,
  FireIcon,
  MedalIcon,
  SwordIcon,
  TrophyIcon,
} from "@phosphor-icons/react";
import { Page, PageHeader } from "@/components/layout/AppShell";
import {
  ButtonLink,
  DifficultyLabel,
  Panel,
  PanelHeader,
  ProgressLine,
  SectionTitle,
  StatTile,
  Skeleton,
} from "@/components/ui";
import { api } from "@/data/api";
import { ratingLabel, relativeTime, thousands } from "@/lib/format";
import type {
  Achievement,
  ActivityEntry,
  Battle,
  Difficulty,
  OrgEvent,
  Problem,
  UserStats,
} from "@/data/types";

/**
 * Hierarchy, top to bottom: how am I doing (performance) -> where am I
 * (progress) -> what do I do next (recommendation) -> what just happened
 * (activity). Nothing on this page is a statistic without a next step attached.
 */
export function Dashboard() {
  const [stats, setStats] = useState<UserStats | null>(null);
  const [activity, setActivity] = useState<ActivityEntry[]>([]);
  const [problems, setProblems] = useState<Problem[]>([]);
  const [events, setEvents] = useState<OrgEvent[]>([]);
  const [battles, setBattles] = useState<Battle[]>([]);
  const [achievements, setAchievements] = useState<Achievement[]>([]);

  useEffect(() => {
    void Promise.all([
      api.getStats(),
      api.getActivity(),
      api.getProblems(),
      api.getEvents(),
      api.getBattles(),
      api.getAchievements(),
    ]).then(([s, a, p, e, b, ac]) => {
      setStats(s);
      setActivity(a);
      setProblems(p);
      setEvents(e);
      setBattles(b);
      setAchievements(ac);
    });
  }, []);

  const ownProblems = problems.filter((p) => p.source === "OWN");
  const nextProblem = ownProblems.find((p) => !p.solvedByMe && p.patternId === "p-two-pointers");
  const recommended = ownProblems.filter((p) => !p.solvedByMe).slice(0, 4);
  const upcomingEvent = events.find((e) => e.registered);
  const openBattle = battles[0];

  return (
    <Page>
      <PageHeader
        title={stats ? `Welcome back, ${stats.displayName}` : "Welcome back"}
        subtitle="Practice original problems and track the results of your submitted code."
        action={
          nextProblem && (
            <ButtonLink to={`/questions/${nextProblem.id}`} iconRight={<ArrowRightIcon size={14} />}>
              Continue with {nextProblem.title}
            </ButtonLink>
          )
        }
      />

      {/* 1 - performance */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {stats ? (
          <>
            <StatTile
              label="Streak"
              value={stats.streakDays}
              suffix="days"
            />
            <StatTile
              label={`Level ${stats.level}`}
              value={<span className="num">{thousands(stats.xp)}</span>}
              suffix={`/ ${thousands(stats.xpToNext)}`}
              progress={stats.xp / stats.xpToNext}
            />
            <StatTile
              label="Solved"
              value={<span className="num">{stats.solved}</span>}
              suffix={`/ ${stats.totalProblems}`}
              progress={stats.solved / stats.totalProblems}
            />
            <StatTile
              label="Accuracy"
              value={<span className="num">{stats.accuracy.toFixed(1)}%</span>}
            />
            <StatTile
              label="Battle rating"
              value={<span className="num">{ratingLabel(stats.rating, stats.ratingProvisional)}</span>}
              footer={stats.ratingRank ? `#${thousands(stats.ratingRank)} of ${thousands(stats.ratingRankTotal)} on the ladder` : "Play a ranked battle to join the ladder"}
              className="col-span-2 lg:col-span-1"
            />
          </>
        ) : (
          Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-[92px]" />)
        )}
      </div>

      {/* 2 and 3 - progress, then the next action */}
      <div className="mt-8 grid gap-6 lg:grid-cols-[1.35fr_1fr]">
        <div>
          <SectionTitle
            action={
              <Link to="/roadmap" className="text-xs text-muted transition-colors hover:text-accent">
                Open roadmap
              </Link>
            }
          >
            Where you are
          </SectionTitle>

          <Panel flush>
            <div className="flex flex-col gap-4 p-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-[15px] font-semibold text-text-hi">Two Pointers</p>
                  <p className="mt-0.5 text-[12.5px] text-muted">
                    Converging and trailing index pairs
                  </p>
                </div>
                <span className="num shrink-0 text-[12px] text-faint">{problems.filter((p) => p.patternId === "p-two-pointers" && p.solvedByMe).length} / {problems.filter((p) => p.patternId === "p-two-pointers").length} solved</span>
              </div>
              <ProgressLine value={stats && stats.totalProblems ? stats.solved / stats.totalProblems : 0} />

              <div className="grid grid-cols-3 gap-3 border-t border-line pt-4">
                {stats &&
                  (Object.entries(stats.byDifficulty) as [Difficulty, { solved: number; total: number }][]).map(
                    ([key, v]) => (
                      <div key={key} className="flex flex-col gap-1.5">
                        <DifficultyLabel value={key} />
                        <span className="num text-[13px] text-text">
                          {v.solved}
                          <span className="text-faint">/{v.total}</span>
                        </span>
                        <ProgressLine
                          value={v.total ? v.solved / v.total : 0}
                          tone={key === "EASY" ? "success" : key === "MEDIUM" ? "warn" : "accent"}
                        />
                      </div>
                    ),
                  )}
              </div>
            </div>

            <div className="border-t border-line px-4 py-3.5">
              <p className="num mb-2.5 text-[10px] tracking-[0.06em] text-muted uppercase">
                Worth another pass
              </p>
              <div className="flex flex-col gap-2">
                {stats?.weakPatterns.map((w) => (
                  <Link
                    key={w.patternId}
                    to="/questions"
                    className="flex items-center justify-between gap-3 text-[13px] text-text transition-colors hover:text-accent"
                  >
                    <span>{w.name}</span>
                    <span className="num text-[11.5px] text-faint">
                      {w.accuracy > 0 ? `${w.accuracy.toFixed(0)}% accuracy` : "not started"}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          </Panel>
        </div>

        <div>
          <SectionTitle>Do this next</SectionTitle>
          <Panel flush>
            {recommended.length === 0 ? (
              <div className="p-4">
                <p className="text-sm text-muted">You have completed the available problems. More are coming.</p>
              </div>
            ) : (
              <>
                {recommended.map((p, i) => (
                  <Link
                    key={p.id}
                    to={`/questions/${p.id}`}
                    className="rule flex items-center gap-3 px-4 py-3 transition-colors last:border-0 hover:bg-surface"
                  >
                    <span className="num w-4 shrink-0 text-[11px] text-dim">{i + 1}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13.5px] text-text">{p.title}</span>
                      <span className="block truncate text-[11.5px] text-muted">{p.patternName}</span>
                    </span>
                    <DifficultyLabel value={p.difficulty} />
                    <span className="num w-10 text-right text-[11px] text-faint">+{p.xp}</span>
                  </Link>
                ))}
                <div className="px-4 py-3">
                  <p className="text-[12px] leading-relaxed text-muted">
                    Picked from the pattern you are mid-way through, hardest last.
                  </p>
                </div>
              </>
            )}
          </Panel>
        </div>
      </div>

      {/* battles and events */}
      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        <Panel flush>
          <PanelHeader
            title="Next battle"
            action={
              <Link to="/battlegrounds" className="text-[11px] text-muted hover:text-accent">
                All rooms
              </Link>
            }
          />
          {openBattle ? (
            <div className="flex flex-col gap-3 p-4">
              <div className="flex items-center gap-2">
                <SwordIcon size={15} className="text-accent" />
                <span className="text-[13.5px] text-text-hi">{openBattle.patternName}</span>
                <span className="num ml-auto text-[11px] text-faint">{openBattle.code}</span>
              </div>
              <p className="text-[12.5px] text-muted">
                {openBattle.players.length} in the room &middot; {openBattle.problemCount} problems
                &middot; {openBattle.durationMin} min
              </p>
              <ButtonLink to={`/battlegrounds/${openBattle.id}`} variant="secondary" size="sm">
                Open lobby
              </ButtonLink>
            </div>
          ) : (
            <div className="p-4">
              <p className="text-sm text-muted">Create a private room and challenge a friend in Battlegrounds.</p>
            </div>
          )}
        </Panel>

        <Panel flush>
          <PanelHeader
            title="Registered event"
            action={
              <Link to="/events" className="text-[11px] text-muted hover:text-accent">
                Browse
              </Link>
            }
          />
          {upcomingEvent ? (
            <div className="flex flex-col gap-3 p-4">
              <div className="flex items-center gap-2">
                <CalendarBlankIcon size={15} className="text-accent" />
                <span className="line-clamp-2 text-[13.5px] text-text-hi">{upcomingEvent.title}</span>
              </div>
              <p className="text-[12.5px] text-muted">
                {upcomingEvent.host.name} &middot; {relativeTime(upcomingEvent.startsAt)}
              </p>
              <ButtonLink to="/events" variant="secondary" size="sm">
                Event details
              </ButtonLink>
            </div>
          ) : (
            <div className="p-4 text-[13px] text-muted">Nothing registered yet.</div>
          )}
        </Panel>

        <Panel flush>
          <PanelHeader title="Recent achievements" />
          <div className="flex flex-col">
            {achievements
              .filter((a) => a.earnedAt)
              .slice(0, 3)
              .map((a) => (
                <div key={a.id} className="rule flex items-start gap-3 px-4 py-3 last:border-0">
                  <MedalIcon size={15} className="mt-0.5 shrink-0 text-accent" />
                  <div className="min-w-0">
                    <p className="truncate text-[13px] text-text">{a.name}</p>
                    <p className="truncate text-[11.5px] text-muted">{a.description}</p>
                  </div>
                </div>
              ))}
          </div>
        </Panel>
      </div>

      {/* 4 - activity */}
      <div className="mt-8">
        <SectionTitle>Recent activity</SectionTitle>
        <Panel flush>
          {activity.map((entry) => (
            <div key={entry.id} className="rule flex items-center gap-3 px-4 py-3 last:border-0">
              <ActivityIcon kind={entry.kind} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13.5px] text-text">{entry.label}</span>
                <span className="block truncate text-[11.5px] text-muted">{entry.detail}</span>
              </span>
              {entry.xp && <span className="num text-[11.5px] text-accent">+{entry.xp}</span>}
              <span className="num w-20 shrink-0 text-right text-[11px] text-faint">
                {relativeTime(entry.at)}
              </span>
            </div>
          ))}
        </Panel>
      </div>
    </Page>
  );
}

function ActivityIcon({ kind }: { kind: ActivityEntry["kind"] }) {
  const common = "shrink-0";
  switch (kind) {
    case "SOLVED":
      return <CheckIcon size={14} weight="bold" className={`${common} text-success`} />;
    case "BATTLE_WON":
      return <TrophyIcon size={14} className={`${common} text-accent`} />;
    case "BATTLE_LOST":
      return <SwordIcon size={14} className={`${common} text-muted`} />;
    case "BADGE":
      return <FireIcon size={14} className={`${common} text-accent`} />;
    case "ANSWER_ACCEPTED":
      return <CheckIcon size={14} className={`${common} text-accent`} />;
  }
}
