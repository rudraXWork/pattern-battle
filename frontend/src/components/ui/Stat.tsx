import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * The stat tile from Direction A's merged row: mono label, large value, optional
 * thin progress line. No filled track, no glow.
 */
export function StatTile({
  label,
  value,
  suffix,
  footer,
  progress,
  className,
}: {
  label: string;
  value: ReactNode;
  suffix?: string;
  footer?: ReactNode;
  /** 0 to 1 */
  progress?: number;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-1.5 rounded-md border border-line-strong bg-panel p-3.5",
        className,
      )}
    >
      <span className="num text-[10px] tracking-[0.06em] text-muted uppercase">{label}</span>
      <span className="text-[19px] leading-none font-bold text-text-hi">
        {value}
        {suffix && <span className="ml-1 text-xs font-medium text-muted">{suffix}</span>}
      </span>
      {progress !== undefined && <ProgressLine value={progress} className="mt-1" />}
      {footer && <span className="text-[11.5px] text-muted">{footer}</span>}
    </div>
  );
}

export function ProgressLine({
  value,
  className,
  tone = "accent",
}: {
  /** 0 to 1 */
  value: number;
  className?: string;
  tone?: "accent" | "success" | "warn";
}) {
  const pct = Math.max(0, Math.min(1, value)) * 100;
  const bg = tone === "accent" ? "bg-accent" : tone === "success" ? "bg-success" : "bg-warn";
  return (
    <div className={cn("h-0.5 w-full bg-line", className)} role="presentation">
      <div
        className={cn("h-full transition-[width] duration-500 ease-out", bg)}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

export function ProgressRing({
  value,
  size = 56,
  stroke = 4,
  children,
}: {
  /** 0 to 1 */
  value: number;
  size?: number;
  stroke?: number;
  children?: ReactNode;
}) {
  const r = (size - stroke) / 2;
  const circumference = 2 * Math.PI * r;
  const offset = circumference * (1 - Math.max(0, Math.min(1, value)));
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--color-line)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--color-accent)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-[stroke-dashoffset] duration-700 ease-out"
        />
      </svg>
      {children && (
        <div className="absolute inset-0 grid place-items-center text-[12px] font-semibold text-text-hi">
          {children}
        </div>
      )}
    </div>
  );
}
