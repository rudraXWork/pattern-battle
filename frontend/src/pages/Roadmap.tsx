import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRightIcon, ArrowSquareOutIcon, CheckIcon, LockSimpleIcon } from "@phosphor-icons/react";
import { Page, PageHeader } from "@/components/layout/AppShell";
import { RoadmapMap } from "@/components/domain/RoadmapMap";
import { Button, Modal, ProgressLine, Skeleton, DifficultyLabel } from "@/components/ui";
import { roadmapSize, roadmapCount } from "@/data/leetcode";
import { api } from "@/data/api";
import { cn } from "@/lib/cn";
import type { Pattern, Problem } from "@/data/types";

export function Roadmap() {
  const navigate = useNavigate();
  const [patterns, setPatterns] = useState<Pattern[]>([]);
  const [selected, setSelected] = useState<Pattern | null>(null);
  const [problems, setProblems] = useState<Problem[]>([]);

  useEffect(() => {
    void api.getPatterns().then(async map => {
      const list = await api.getProblems(map);
      setProblems(list);
      setPatterns(map.map(pattern => {
        const graded = list.filter(p => p.patternId === pattern.id && p.source === "OWN");
        const solved = graded.filter(p => p.solvedByMe).length;
        const started = solved || graded.some(p => p.attempts);
        return { ...pattern, solved, total: graded.length, status: pattern.status === "LOCKED" ? "LOCKED"
          : solved && solved === graded.length ? "MASTERED" : started ? "IN_PROGRESS" : "AVAILABLE" };
      }));
    }).catch(api.showError);
  }, []);

  const patternProblems = problems.filter(p => p.patternId === selected?.id);
  const ownProblems = patternProblems.filter((p) => p.source === "OWN" && !p.roadmapDay);
  const draftProblems = patternProblems.filter(p => p.source === "DRAFT" && !patternProblems.some(q => q.roadmapDay && q.title === p.title));
  const roadmap = patternProblems.filter(p => p.roadmapDay);
  const mastered = patterns.filter((p) => p.status === "MASTERED").length;
  const totalSolved = patterns.reduce((sum, p) => sum + p.solved, 0);
  const totalProblems = patterns.reduce((sum, p) => sum + p.total, 0);

  return (
    <Page className="flex flex-col md:h-[calc(100dvh-4rem)]">
      <PageHeader
        title="Your DSA journey"
        subtitle={`${roadmapSize} unique questions across ${patterns.length || 15} patterns. Select a pattern to see its questions.`}
        action={
          <div className="flex items-center gap-6">
            <Legend />
            <div className="hidden text-right sm:block">
              <p className="num text-[13px] text-text-hi">
                {mastered}
                <span className="text-faint">/{patterns.length} patterns</span>
              </p>
              <p className="num text-[11px] text-muted">
                {totalSolved} of {totalProblems} graded
              </p>
            </div>
          </div>
        }
      />

      <div className="min-h-0 flex-1">
        {patterns.length === 0 ? (
          <Skeleton className="h-96 w-full md:h-full" />
        ) : (
          <>
            <div className="hidden h-full md:block"><RoadmapMap patterns={patterns} onOpen={setSelected} /></div>
            <PatternList patterns={patterns} onOpen={setSelected} />
          </>
        )}
      </div>

      <Modal
        open={!!selected}
        onClose={() => setSelected(null)}
        title={selected?.name ?? ""}
        description={selected?.blurb}
        width={520}
        footer={
          selected && (
            <>
              <Button variant="ghost" onClick={() => setSelected(null)}>
                Close
              </Button>
              <Button
                onClick={() => navigate(`/questions?pattern=${selected.id}${selected.total ? "" : "&source=DRAFT"}`)}
                iconRight={<ArrowRightIcon size={14} />}
              >
                View all {roadmapCount(selected.id)} questions
              </Button>
            </>
          )
        }
      >
        {selected && (
          <div className="flex flex-col gap-4">
            {selected.total > 0 && <div>
              <div className="mb-2 flex items-baseline justify-between">
                <span className="text-[13px] text-text">Graded progress</span>
                <span className="num text-[12px] text-faint">
                  {selected.solved} / {selected.total}
                </span>
              </div>
              <ProgressLine value={selected.solved / selected.total} />
            </div>}

            <div className="flex flex-col">
              <p className="num mb-1 text-[11px] tracking-wide text-muted uppercase">DSA roadmap · {roadmapCount(selected.id)} questions</p>
              {roadmap.map(p => {
                const label = <>
                  <span className="num w-12 shrink-0 text-[11px] text-muted">Day {p.roadmapDay}</span>
                  <span className="flex-1 text-[13.5px]">{p.title}</span>
                  <DifficultyLabel value={p.difficulty} />
                </>;
                const row = "rule flex items-center gap-3 py-2.5 text-left hover:text-accent";
                return p.externalUrl ? (
                  <a key={p.id} href={p.externalUrl} target="_blank" rel="noopener noreferrer" className={row}>
                    {label}
                    <span className="flex items-center justify-end gap-1 text-xs text-muted sm:w-20"><span className="hidden sm:inline">{p.source === "GFG" ? "GFG" : "LeetCode"}</span> <ArrowSquareOutIcon size={13} /></span>
                  </a>
                ) : (
                  <button key={p.id} onClick={() => navigate(`/questions/${p.id}`)} className={row}>
                    {label}
                    <span className="shrink-0 text-right text-xs text-accent sm:w-20">{p.solvedByMe ? "Solved" : "Solve here"}</span>
                  </button>
                );
              })}
            </div>
            <div className="flex flex-col">
              {ownProblems.length > 0 && <p className="text-xs text-muted">More graded practice</p>}
              {ownProblems.map((p) => (
                <button
                  key={p.id}
                  onClick={() => navigate(`/questions/${p.id}`)}
                  className="rule flex items-center gap-3 py-2.5 text-left transition-colors last:border-0 hover:text-accent"
                >
                  {p.solvedByMe ? (
                    <CheckIcon size={13} weight="bold" className="shrink-0 text-success" />
                  ) : (
                    <span className="block size-2.5 shrink-0 rounded-xs border-[1.5px] border-control" />
                  )}
                  <span className="flex-1 truncate text-[13.5px]">{p.title}</span>
                  <DifficultyLabel value={p.difficulty} />
                </button>
              ))}
            </div>

            {draftProblems.length > 0 && (
              <div className="flex flex-col">
                <p className="num mb-1 text-[10px] tracking-[0.06em] text-muted uppercase">Draft practice · samples only</p>
                {draftProblems.map((p) => (
                  <button key={p.id} onClick={() => navigate(`/questions/${p.id}`)} className="rule flex items-center gap-3 py-2.5 text-left transition-colors last:border-0 hover:text-accent">
                    <span className="flex-1 truncate text-[13.5px]">{p.title}</span>
                    <DifficultyLabel value={p.difficulty} />
                  </button>
                ))}
              </div>
            )}

            {selected.milestone && selected.total > 0 && (
              <p className="border-t border-line pt-3 text-[12.5px] text-muted">
                Clearing this pattern completes the <span className="text-text">{selected.milestone}</span>{" "}
                milestone.
              </p>
            )}
          </div>
        )}
      </Modal>
    </Page>
  );
}

/** The map needs width to be readable, so phones get the same patterns as a list in learning order. */
function PatternList({ patterns, onOpen }: { patterns: Pattern[]; onOpen: (p: Pattern) => void }) {
  const ordered = [...patterns].sort((a, b) => a.x - b.x || a.y - b.y);
  return (
    <ol className="flex flex-col gap-2 md:hidden">
      {ordered.map((p, i) => (
        <li key={p.id}>
          <button onClick={() => onOpen(p)} className={cn("flex w-full items-center gap-3 rounded-md border bg-panel p-3.5 text-left active:bg-raised", p.status === "IN_PROGRESS" ? "border-accent" : "border-line-strong")}>
            <span className="num w-5 shrink-0 text-xs text-muted">{p.status === "MASTERED" ? <CheckIcon size={14} weight="bold" className="text-accent" /> : p.status === "LOCKED" ? <LockSimpleIcon size={14} /> : i + 1}</span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-text-hi">{p.name}</span>
              <span className="mt-0.5 block text-xs text-muted">{roadmapCount(p.id)} questions{p.total > 0 && ` · ${p.solved}/${p.total} graded solved`}</span>
            </span>
            <ArrowRightIcon size={14} className="shrink-0 text-muted" />
          </button>
        </li>
      ))}
    </ol>
  );
}

function Legend() {
  const items = [
    { label: "Done", className: "border-accent/35 bg-panel", icon: <CheckIcon size={9} weight="bold" className="text-accent" /> },
    { label: "Current", className: "border-accent bg-panel", icon: null },
    { label: "Locked", className: "border-line bg-panel/40", icon: <LockSimpleIcon size={9} className="text-dim" /> },
  ];
  return (
    <div className="hidden items-center gap-4 md:flex">
      {items.map((it) => (
        <span key={it.label} className="flex items-center gap-1.5 text-[11.5px] text-muted">
          <span className={cn("grid size-3.5 place-items-center rounded-xs border", it.className)}>
            {it.icon}
          </span>
          {it.label}
        </span>
      ))}
    </div>
  );
}
