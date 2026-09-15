import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * The only container in the system. Direction A does not use drop shadows or
 * elevation - separation comes from a 1px line and a slightly lighter surface.
 */
export function Panel({
  children,
  className,
  flush,
}: {
  children: ReactNode;
  className?: string;
  /** remove inner padding, for tables and editors that manage their own */
  flush?: boolean;
}) {
  return (
    <section
      className={cn(
        "rounded-md border border-line-strong bg-panel",
        !flush && "p-4",
        className,
      )}
    >
      {children}
    </section>
  );
}

export function PanelHeader({
  title,
  action,
  className,
}: {
  title: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <header
      className={cn(
        "flex items-center justify-between gap-3 border-b border-line px-4 py-3",
        className,
      )}
    >
      <h2 className="num text-[10px] tracking-[0.08em] text-muted uppercase">{title}</h2>
      {action}
    </header>
  );
}

/** Section heading used directly on the page background, no eyebrow label. */
export function SectionTitle({
  children,
  action,
  className,
}: {
  children: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mb-3 flex items-baseline justify-between gap-4", className)}>
      <h2 className="text-[15px] font-semibold text-text-hi">{children}</h2>
      {action}
    </div>
  );
}
