import { useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useVirtualizer } from "@tanstack/react-virtual";
import { ArrowSquareOutIcon, BookmarkSimpleIcon, CheckIcon } from "@phosphor-icons/react";
import { cn } from "@/lib/cn";
import { thousands } from "@/lib/format";
import { DifficultyLabel } from "@/components/ui";
import type { Problem } from "@/data/types";

/**
 * The Direction A console table, preserved.
 *
 * Rules that are deliberate and should not drift: no card per row, no row
 * background except the active row, 1px hairline between rows, difficulty as
 * coloured mono text rather than a pill, counts in tabular mono, right aligned.
 */

const ROW_HEIGHT = 45;

export function ProblemTable({
  problems,
  activeId,
  onToggleBookmark,
  showPattern = false,
  virtualize,
}: {
  problems: Problem[];
  activeId?: string;
  onToggleBookmark?: (id: string) => void;
  showPattern?: boolean;
  /** defaults to on above 40 rows */
  virtualize?: boolean;
}) {
  const navigate = useNavigate();
  const scrollRef = useRef<HTMLDivElement>(null);
  const shouldVirtualize = virtualize ?? problems.length > 40;
  const open = (p: Problem) => {
    if (p.externalUrl) {
      window.open(p.externalUrl, "_blank", "noopener,noreferrer");
    } else {
      navigate(`/questions/${p.id}`);
    }
  };

  const virtualizer = useVirtualizer({
    count: problems.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => ROW_HEIGHT,
    overscan: 10,
    enabled: shouldVirtualize,
  });

  const rows = (
    <>
      {problems.map((p) => (
        <Row
          key={p.id}
          problem={p}
          active={p.id === activeId}
          showPattern={showPattern}
          onOpen={() => open(p)}
          onToggleBookmark={onToggleBookmark}
        />
      ))}
    </>
  );

  return (
    <div className="flex min-h-0 flex-col">
      <Header showPattern={showPattern} />

      {shouldVirtualize ? (
        <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto">
          <div className="relative w-full" style={{ height: virtualizer.getTotalSize() }}>
            {virtualizer.getVirtualItems().map((v) => {
              const p = problems[v.index]!;
              return (
                <div
                  key={p.id}
                  className="absolute top-0 left-0 w-full"
                  style={{ transform: `translateY(${v.start}px)` }}
                >
                  <Row
                    problem={p}
                    active={p.id === activeId}
                    showPattern={showPattern}
                    onOpen={() => open(p)}
                    onToggleBookmark={onToggleBookmark}
                  />
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="min-h-0 flex-1 overflow-y-auto">{rows}</div>
      )}
    </div>
  );
}

function Header({ showPattern }: { showPattern: boolean }) {
  return (
    <div className="num flex shrink-0 items-center border-b border-line pr-6 pb-2.5 text-[11px] text-faint">
      <span className="w-[26px]" />
      <span className="flex-1">PROBLEM</span>
      {showPattern && <span className="hidden w-40 md:block">PATTERN</span>}
      <span className="w-[90px]">DIFFICULTY</span>
      <span className="hidden w-[70px] text-right sm:block">SOLVES</span>
      <span className="w-[34px]" />
    </div>
  );
}

function Row({
  problem,
  active,
  showPattern,
  onOpen,
  onToggleBookmark,
}: {
  problem: Problem;
  active?: boolean;
  showPattern: boolean;
  onOpen: () => void;
  onToggleBookmark?: (id: string) => void;
}) {
  const external = !!problem.externalUrl;
  const provider = problem.source === "GFG" ? "GeeksforGeeks" : "LeetCode";
  return (
    <div
      role={external ? "link" : "button"}
      tabIndex={0}
      title={external ? `Opens on ${provider} in a new tab` : undefined}
      onClick={onOpen}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onOpen();
        }
      }}
      className={cn(
        "rule group flex cursor-pointer items-center pr-6 text-[13.5px] transition-colors duration-100",
        "hover:bg-surface",
        active && "bg-surface",
        !problem.solvedByMe && !active && "text-text",
      )}
      style={{ height: ROW_HEIGHT }}
    >
      <span className="grid w-[26px] place-items-start">
        {external ? (
          <ArrowSquareOutIcon size={13} className="text-dim group-hover:text-accent" />
        ) : problem.solvedByMe ? (
          <CheckIcon size={13} weight="bold" className="text-success" />
        ) : (
          <span className="block size-2.5 rounded-xs border-[1.5px] border-control" />
        )}
      </span>

      <span
        className={cn(
          "flex-1 truncate pr-4",
          active ? "text-text-hi" : problem.solvedByMe ? "text-text" : "text-text",
        )}
      >
        {external && problem.externalNumber && (
          <span className="num mr-2 text-[11px] text-faint">{problem.externalNumber}.</span>
        )}
        {problem.roadmapDay && <span className="num mr-2 text-[11px] text-muted">Day {problem.roadmapDay}</span>}
        {problem.title}
        {external && <span className="num ml-2 text-[10.5px] text-dim">{provider}</span>}
        {problem.source === "DRAFT" && <span className="num ml-2 text-[10.5px] text-dim">Sample only</span>}
        {problem.attempts > 0 && !problem.solvedByMe && (
          <span className="num ml-2 text-[11px] text-faint">
            {problem.attempts} {problem.attempts === 1 ? "try" : "tries"}
          </span>
        )}
      </span>

      {showPattern && (
        <span className="hidden w-40 truncate pr-4 text-[12.5px] text-muted md:block">
          {problem.patternName}
        </span>
      )}

      <span className="w-[90px]">
        <DifficultyLabel value={problem.difficulty} />
      </span>

      <span className="num hidden w-[70px] text-right text-[11.5px] text-faint sm:block">
        {problem.source === "OWN" ? thousands(problem.solves) : "—"}
      </span>

      <span className="grid w-[34px] place-items-end">
        {onToggleBookmark && problem.source === "OWN" && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onToggleBookmark(problem.id);
            }}
            aria-label={problem.bookmarked ? "Remove bookmark" : "Bookmark problem"}
            className={cn(
              "rounded-xs p-1 transition-colors",
              problem.bookmarked
                ? "text-accent"
                : "text-dim opacity-0 group-hover:opacity-100 hover:text-text focus-visible:opacity-100",
            )}
          >
            <BookmarkSimpleIcon size={14} weight={problem.bookmarked ? "fill" : "regular"} />
          </button>
        )}
      </span>
    </div>
  );
}
