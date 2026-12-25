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
  const [source, setSource] = useState<ProblemSource | "ROADMAP" | null>(params.get("source") === "DRAFT" ? "DRAFT" : params.has("pattern") || params.get("source") === "ROADMAP" ? "ROADMAP" : "OWN");
  const [sort, setSort] = useState<SortKey>("default");

  const patternId = params.get("pattern");

  useEffect(() => {
    void api.getPatterns().then(map => {
      setPatterns(map);
      return api.getProblems(map);
    }).then(setProblems).catch(api.showError);
  }, []);

  async function toggleBookmark(id: string) {
    try {
      const next = !problems?.find((p) => p.id === id)?.bookmarked;
      await api.bookmark(id, next);
      setProblems((prev) => prev?.map((p) => p.id === id ? { ...p, bookmarked: next } : p) ?? prev);
    } catch (err) { api.showError(err); }
  }

  const sourceProblems = useMemo(() => {
    const list = (problems ?? []).filter(p => !patternId || p.patternId === patternId);
    if (source === "ROADMAP") return list.filter(p => p.roadmapDay);
    if (source) return list.filter(p => p.source === source);
    const titles = new Set(list.filter(p => p.roadmapDay).map(p => p.title));
    return list.filter(p => p.source !== "DRAFT" || !titles.has(p.title));
  }, [problems, patternId, source]);

  const filtered = useMemo(() => {
    let list = sourceProblems;
    if (difficulty) list = list.filter((p) => p.difficulty === difficulty);
    if (status === "todo") list = list.filter((p) => p.source === "OWN" && !p.solvedByMe);
    if (status === "solved") list = list.filter((p) => p.solvedByMe);
    if (status === "saved") list = list.filter((p) => p.bookmarked);
    if (query.trim()) {
      const q = query.toLowerCase();
      list = list.filter(
        (p) => p.title.toLowerCase().includes(q) || (p.roadmapDay && `day ${p.roadmapDay}` === q.trim()) || p.patternName.toLowerCase().includes(q) || String(p.externalNumber ?? "") === q.trim(),
      );
    }
    if (sort === "difficulty") {
      const order: Record<Difficulty, number> = { EASY: 0, MEDIUM: 1, HARD: 2 };
      list = [...list].sort((a, b) => order[a.difficulty] - order[b.difficulty]);
    }
    if (sort === "solves") list = [...list].sort((a, b) => b.solves - a.solves);
    return list;
  }, [sourceProblems, difficulty, status, query, sort]);

  const patternProblems = problems?.filter((p) => !patternId || p.patternId === patternId) ?? [];
  const ownProblems = patternProblems.filter((p) => p.source === "OWN");
  const roadmap = patternProblems.filter(p => p.roadmapDay);
  const dailyTarget = ownProblems.find((p) => !p.solvedByMe);
  const solvedCount = ownProblems.filter((p) => p.solvedByMe).length;
  const activePattern = patterns.find((p) => p.id === patternId);

  return (
    <Page>
      <PageHeader
        title={activePattern ? activePattern.name : "Questions"}
        subtitle={
          activePattern
            ? activePattern.total === 0
              ? `${activePattern.blurb} Open a roadmap question to practice.`
              : activePattern.blurb
            : "Choose Solve here to run code and get a verdict. The DSA roadmap also includes external practice."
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
                your practice moving forward.
              </p>
              <ButtonLink to={`/questions/${dailyTarget.id}`} size="sm">
                Start
              </ButtonLink>
            </div>
          ) : (
            <p className="text-[13.5px] text-text">{ownProblems.length ? "All graded questions here are solved." : "Choose a roadmap question below to practice."}</p>
          )}
        </div>
        <StatTile label="DSA roadmap" value={roadmap.length} footer="Unique questions" />
        <StatTile label="Graded here" value={ownProblems.length} footer={ownProblems.length ? `${solvedCount} solved in AlgoClash` : "Practice via external links"} />
      </div>

      <Panel flush className="flex flex-col">
        <div className="flex flex-col gap-3 border-b border-line p-4">
          <Toolbar className="justify-between">
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by title, number or day"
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
                  { value: "ROADMAP" as const, label: "DSA roadmap" },
                  { value: "OWN" as const, label: "Solve here" },
                  { value: "DRAFT" as const, label: "Draft practice" },
                  { value: "LEETCODE" as const, label: "LeetCode" },
                  { value: "GFG" as const, label: "GeeksforGeeks" },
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
              { value: "all", label: "All", count: sourceProblems.length },
              { value: "todo", label: "Unsolved here", count: sourceProblems.filter((p) => p.source === "OWN" && !p.solvedByMe).length },
              { value: "solved", label: "Solved", count: sourceProblems.filter((p) => p.solvedByMe).length },
              { value: "saved", label: "Saved", count: sourceProblems.filter((p) => p.bookmarked).length },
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
              title={source === "OWN" && ownProblems.length === 0 ? "No graded questions in this pattern yet" : "No problems match those filters"}
              body={source === "OWN" && ownProblems.length === 0 ? "Select DSA roadmap to see practice questions for this pattern." : "Try clearing the difficulty or status filter, or search for a different title."}
            />
          ) : (
            <ProblemTable
              problems={filtered}
              onToggleBookmark={toggleBookmark}
              showPattern={!patternId}
            />
          )}
        </div>
      </Panel>
    </Page>
  );
}
