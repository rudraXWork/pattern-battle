import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { MagnifyingGlassIcon, TargetIcon } from "@phosphor-icons/react";
import { Page, PageHeader } from "@/components/layout/AppShell";
import { ProblemTable } from "@/components/domain/ProblemTable";
import {
  ButtonLink,
  EmptyState,
  Input,
  Panel,
  Segmented,
  Select,
  StatTile,
  TableSkeleton,
  Tabs,
  Toolbar,
} from "@/components/ui";
import { api } from "@/data/api";
import type { Difficulty, Pattern, Problem, ProblemSource } from "@/data/types";

type StatusFilter = "all" | "todo" | "solved" | "saved";
type SortKey = "default" | "difficulty" | "solves";

export function Questions() {
  const [params, setParams] = useSearchParams();
  const [problems, setProblems] = useState<Problem[] | null>(null);
  const [patterns, setPatterns] = useState<Pattern[]>([]);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [difficulty, setDifficulty] = useState<Difficulty | null>(null);
  const [source, setSource] = useState<ProblemSource | null>(null);
  const [sort, setSort] = useState<SortKey>("default");

  const patternId = params.get("pattern");

  useEffect(() => {
    void api.getProblems().then(setProblems);
    void api.getPatterns().then(setPatterns);
  }, []);

  function toggleBookmark(id: string) {
    setProblems((prev) =>
      prev?.map((p) => (p.id === id ? { ...p, bookmarked: !p.bookmarked } : p)) ?? prev,
    );
  }

  const filtered = useMemo(() => {
    if (!problems) return [];
    let list = problems;
    if (patternId) list = list.filter((p) => p.patternId === patternId);
    if (difficulty) list = list.filter((p) => p.difficulty === difficulty);
    if (source) list = list.filter((p) => p.source === source);
    if (status === "todo") list = list.filter((p) => !p.solvedByMe);
    if (status === "solved") list = list.filter((p) => p.solvedByMe);
    if (status === "saved") list = list.filter((p) => p.bookmarked);
    if (query.trim()) {
      const q = query.toLowerCase();
      list = list.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.patternName.toLowerCase().includes(q) ||
          // lets "167" find LeetCode 167
          String(p.externalNumber ?? "") === q.trim(),
      );
    }
    if (sort === "difficulty") {
      const order: Record<Difficulty, number> = { EASY: 0, MEDIUM: 1, HARD: 2 };
      list = [...list].sort((a, b) => order[a.difficulty] - order[b.difficulty]);
    }
    if (sort === "solves") list = [...list].sort((a, b) => b.solves - a.solves);
    return list;
  }, [problems, patternId, difficulty, source, status, query, sort]);

  // progress is only tracked for problems judged here; LeetCode rows are links
  const ownProblems = problems?.filter((p) => p.source === "OWN") ?? [];
  const dailyTarget = ownProblems.find((p) => !p.solvedByMe);
  const solvedCount = ownProblems.filter((p) => p.solvedByMe).length;
  const leetcodeCount = (problems?.length ?? 0) - ownProblems.length;
  const activePattern = patterns.find((p) => p.id === patternId);

  return (
    <Page>
      <PageHeader
        title={activePattern ? activePattern.name : "Questions"}
        subtitle={
          activePattern
            ? activePattern.blurb
            : "Pattern Battle problems are written, tested and judged in house. LeetCode picks for each pattern open on leetcode.com for extra practice."
        }
        action={
          activePattern && (
            <button
              onClick={() => setParams({})}
              className="text-xs text-muted transition-colors hover:text-accent"
            >
              Clear pattern filter
            </button>
          )
        }
      />

      {/* today's run: the progression layer that keeps this from being a spreadsheet */}
      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-md border border-accent/30 bg-panel p-3.5 sm:col-span-2">
          <div className="mb-1.5 flex items-center gap-2">
            <TargetIcon size={13} className="text-accent" />
            <span className="num text-[10px] tracking-[0.06em] text-muted uppercase">
              Today&rsquo;s run
            </span>
          </div>
          {dailyTarget ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-[13.5px] text-text">
                Solve <span className="font-semibold text-text-hi">{dailyTarget.title}</span> to keep
                the 7 day streak and clear the first half of Two Pointers.
              </p>
              <ButtonLink to={`/questions/${dailyTarget.id}`} size="sm">
                Start
              </ButtonLink>
            </div>
          ) : (
            <p className="text-[13.5px] text-text">Everything in this filter is solved.</p>
          )}
        </div>
        <StatTile
          label="Solved"
          value={<span className="num">{solvedCount}</span>}
          suffix={`/ ${ownProblems.length}`}
          footer={leetcodeCount ? `plus ${leetcodeCount} LeetCode links` : undefined}
        />
        <StatTile label="Chain" value="3" suffix="in a row" footer="Two more to unlock a Hard" />
      </div>

      <Panel flush className="flex flex-col">
        <div className="flex flex-col gap-3 border-b border-line p-4">
          <Toolbar className="justify-between">
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search problems"
              icon={<MagnifyingGlassIcon size={14} />}
              className="h-9 w-full sm:w-72"
            />
            <Toolbar>
              <Select
                value={patternId as string | null}
                onChange={(next) => setParams(next ? { pattern: next } : {})}
                options={patterns.map((p) => ({ value: p.id, label: p.name }))}
                placeholder="All patterns"
                width={190}
              />
              <Select
                value={difficulty}
                onChange={setDifficulty}
                options={[
                  { value: "EASY" as const, label: "Easy" },
                  { value: "MEDIUM" as const, label: "Medium" },
                  { value: "HARD" as const, label: "Hard" },
                ]}
                placeholder="Any difficulty"
                width={150}
              />
              <Select
                value={source}
                onChange={setSource}
                options={[
                  { value: "OWN" as const, label: "Pattern Battle" },
                  { value: "LEETCODE" as const, label: "LeetCode" },
                ]}
                placeholder="All sources"
                width={150}
              />
              <Segmented
                value={sort}
                onChange={setSort}
                options={[
                  { value: "default", label: "Roadmap" },
                  { value: "difficulty", label: "Difficulty" },
                  { value: "solves", label: "Popular" },
                ]}
              />
            </Toolbar>
          </Toolbar>

          <Tabs
            value={status}
            onChange={setStatus}
            options={[
              { value: "all", label: "All", count: problems?.length },
              { value: "todo", label: "To do", count: problems?.filter((p) => !p.solvedByMe).length },
              { value: "solved", label: "Solved", count: solvedCount },
              { value: "saved", label: "Saved", count: problems?.filter((p) => p.bookmarked).length },
            ]}
            className="border-0"
          />
        </div>

        <div className="px-4 pb-1">
          {!problems ? (
            <div className="py-3">
              <TableSkeleton rows={8} />
            </div>
          ) : filtered.length === 0 ? (
            <EmptyState
              title="No problems match those filters"
              body="Try clearing the difficulty or status filter, or search for a different title."
            />
          ) : (
            <ProblemTable
              problems={filtered}
              onToggleBookmark={toggleBookmark}
              showPattern={!patternId}
            />
          )}
          <div className="py-3"><p className="rounded-sm border border-dashed border-line px-3 py-2 text-[12.5px] text-muted">More questions will be added soon.</p></div>
        </div>
      </Panel>
    </Page>
  );
}
