import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export function Skeleton({
  className,
  style,
}: {
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <div
      className={cn("animate-pulse rounded-sm bg-line", className)}
      style={style}
      aria-hidden
    />
  );
}

/** Skeleton shaped like the console table, so nothing shifts when data lands. */
export function TableSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className="flex flex-col">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="rule flex items-center gap-4 py-3.5">
          <Skeleton className="size-3" />
          <Skeleton className="h-3 flex-1" style={{ maxWidth: 180 + ((i * 37) % 120) }} />
          <Skeleton className="h-3 w-16" />
          <Skeleton className="h-3 w-12" />
        </div>
      ))}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  body,
  action,
  className,
}: {
  icon?: ReactNode;
  title: string;
  body?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-3 px-6 py-14 text-center",
        className,
      )}
    >
      {icon && <span className="text-faint">{icon}</span>}
      <div>
        <p className="text-sm font-semibold text-text">{title}</p>
        {body && <p className="mx-auto mt-1.5 max-w-sm text-[13px] leading-relaxed text-muted">{body}</p>}
      </div>
      {action}
    </div>
  );
}

export function ErrorState({
  title = "Something went wrong",
  body,
  onRetry,
}: {
  title?: string;
  body?: string;
  onRetry?: () => void;
}) {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-12 text-center">
      <p className="text-sm font-semibold text-danger">{title}</p>
      {body && <p className="max-w-sm text-[13px] text-muted">{body}</p>}
      {onRetry && (
        <button
          onClick={onRetry}
          className="rounded-sm border border-control px-3 py-1.5 text-xs text-text hover:border-control-hi"
        >
          Try again
        </button>
      )}
    </div>
  );
}
