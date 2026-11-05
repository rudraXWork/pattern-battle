import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import type { Difficulty, Verdict } from "@/data/types";

/**
 * Difficulty is rendered as coloured monospace text, exactly as the Direction A
 * console table does - no pill, no background chip.
 */
const difficultyColor: Record<Difficulty, string> = {
  EASY: "text-success",
  MEDIUM: "text-warn",
  HARD: "text-danger",
};

export function DifficultyLabel({
  value,
  className,
}: {
  value: Difficulty;
  className?: string;
}) {
  return (
    <span className={cn("num text-[11.5px]", difficultyColor[value], className)}>
      {value}
    </span>
  );
}

const verdictMeta: Record<Verdict, { label: string; className: string }> = {
  ACCEPTED: { label: "Accepted", className: "text-success" },
  WRONG_ANSWER: { label: "Wrong Answer", className: "text-danger" },
  COMPILATION_ERROR: { label: "Compilation Error", className: "text-danger" },
  RUNTIME_ERROR: { label: "Runtime Error", className: "text-danger" },
  JUDGE_ERROR: { label: "Judge unavailable", className: "text-warn" },
  TIME_LIMIT_EXCEEDED: { label: "Time Limit Exceeded", className: "text-warn" },
  MEMORY_LIMIT_EXCEEDED: { label: "Memory Limit Exceeded", className: "text-warn" },
  PENDING: { label: "Queued", className: "text-muted" },
  RUNNING: { label: "Running", className: "text-accent" },
};

export function VerdictLabel({ value }: { value: Verdict }) {
  const meta = verdictMeta[value];
  return <span className={cn("text-[13px] font-semibold", meta.className)}>{meta.label}</span>;
}

export function verdictLabel(value: Verdict) {
  return verdictMeta[value].label;
}

export function Tag({
  children,
  onClick,
  active,
}: {
  children: ReactNode;
  onClick?: () => void;
  active?: boolean;
}) {
  const Comp = onClick ? "button" : "span";
  return (
    <Comp
      onClick={onClick}
      className={cn(
        "rounded-sm border px-2 py-0.5 text-[11px] whitespace-nowrap transition-colors duration-100",
        active
          ? "border-accent/50 bg-accent/10 text-accent"
          : "border-line-strong bg-surface text-muted",
        onClick && "hover:border-control-hi hover:text-text",
      )}
    >
      {children}
    </Comp>
  );
}

export function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="num rounded-xs border border-control bg-surface px-1.5 py-0.5 text-[10px] text-muted">
      {children}
    </kbd>
  );
}
