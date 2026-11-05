import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRightIcon, ArrowSquareOutIcon, CheckIcon, LockSimpleIcon } from "@phosphor-icons/react";
import { Page, PageHeader } from "@/components/layout/AppShell";
import { RoadmapMap } from "@/components/domain/RoadmapMap";
import { Button, Modal, ProgressLine, Skeleton, DifficultyLabel } from "@/components/ui";
import { api } from "@/data/api";
import { cn } from "@/lib/cn";
import type { Pattern, Problem } from "@/data/types";

export function Roadmap() {
  const navigate = useNavigate();
  const [patterns, setPatterns] = useState<Pattern[]>([]);
  const [selected, setSelected] = useState<Pattern | null>(null);
  const [patternProblems, setPatternProblems] = useState<Problem[]>([]);

  useEffect(() => {
    void api.getPatterns().then(setPatterns);
  }, []);

  useEffect(() => {
    if (!selected) return;
    setPatternProblems([]);
    void api.getProblemsByPattern(selected.id).then(setPatternProblems);
  }, [selected]);

  const ownProblems = patternProblems.filter((p) => p.source === "OWN");
  const draftProblems = patternProblems.filter((p) => p.source === "DRAFT");
  const leetcodeLinks = patternProblems.filter((p) => p.source === "LEETCODE");
  const mastered = patterns.filter((p) => p.status === "MASTERED").length;
  const totalSolved = patterns.reduce((sum, p) => sum + p.solved, 0);
  const totalProblems = patterns.reduce((sum, p) => sum + p.total, 0);

  return (
    <Page className="flex h-[calc(100dvh-4rem)] flex-col">
      <PageHeader
        title="Your DSA journey"
        subtitle="Explore each pattern, solve reviewed questions, run draft samples, or open external practice links. Drag to pan, ctrl or cmd and scroll to zoom."
        action={
          <div className="flex items-center gap-6">
            <Legend />
            <div className="hidden text-right sm:block">
              <p className="num text-[13px] text-text-hi">
                {mastered}
                <span className="text-faint">/{patterns.length} patterns</span>
              </p>
              <p className="num text-[11px] text-muted">
                {totalSolved} of {totalProblems} problems
              </p>
            </div>
          </div>
        }
      />

      <div className="min-h-0 flex-1">
        {patterns.length === 0 ? (
          <Skeleton className="h-full w-full" />
        ) : (
          <RoadmapMap patterns={patterns} onOpen={setSelected} />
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
                {selected.total === 0 ? "Practice drafts" : selected.solved > 0 ? "Continue pattern" : "Start pattern"}
              </Button>
            </>
          )
        }
      >
        {selected && (
          <div className="flex flex-col gap-4">
            <div>
              <div className="mb-2 flex items-baseline justify-between">
                <span className="text-[13px] text-text">Progress</span>
                <span className="num text-[12px] text-faint">
                  {selected.solved} / {selected.total}
                </span>
              </div>
              <ProgressLine value={selected.total ? selected.solved / selected.total : 0} />
            </div>

            <div className="flex flex-col">
              {ownProblems.length === 0 && (
                <p className="py-3 text-[13px] text-muted">
                  Graded problems for this pattern are still in content review. You can run draft samples below.
                </p>
              )}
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

            {leetcodeLinks.length > 0 && (
              <div className="flex flex-col">
                <p className="num mb-1 text-[10px] tracking-[0.06em] text-muted uppercase">
                  Extra practice on LeetCode
                </p>
                {leetcodeLinks.map((p) => (
                  <a
                    key={p.id}
                    href={p.externalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rule group flex items-center gap-3 py-2.5 text-left transition-colors last:border-0 hover:text-accent"
                  >
                    <ArrowSquareOutIcon size={13} className="shrink-0 text-dim group-hover:text-accent" />
                    <span className="num w-10 shrink-0 text-[11px] text-faint">{p.externalNumber}.</span>
                    <span className="flex-1 truncate text-[13.5px]">{p.title}</span>
                    <DifficultyLabel value={p.difficulty} />
                  </a>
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
