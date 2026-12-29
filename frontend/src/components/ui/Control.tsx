import { useEffect, useRef, useState, type ReactNode } from "react";
import { CaretDownIcon, CheckIcon } from "@phosphor-icons/react";
import { cn } from "@/lib/cn";

export function Tabs<T extends string>({
  value,
  onChange,
  options,
  className,
}: {
  value: T;
  onChange: (next: T) => void;
  options: { value: T; label: string; count?: number }[];
  className?: string;
}) {
  return (
    <div className={cn("flex items-center gap-1 overflow-x-auto overflow-y-hidden border-b border-line [scrollbar-width:none]", className)} role="tablist">
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            className={cn(
              "relative -mb-px shrink-0 border-b-2 px-3 py-2 text-[13px] whitespace-nowrap pointer-coarse:py-3 transition-colors duration-100",
              active
                ? "border-accent text-text-hi"
                : "border-transparent text-muted hover:text-text",
            )}
          >
            {opt.label}
            {opt.count !== undefined && (
              <span className="num ml-1.5 text-[11px] text-faint">{opt.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function Segmented<T extends string>({
  value,
  onChange,
  options,
  className,
}: {
  value: T;
  onChange: (next: T) => void;
  options: { value: T; label: string }[];
  className?: string;
}) {
  return (
    <div className={cn("inline-flex rounded-sm border border-control bg-surface p-0.5", className)}>
      {options.map((opt) => (
        <button
          key={opt.value}
          onClick={() => onChange(opt.value)}
          className={cn(
            "rounded-xs px-2.5 py-1 text-xs pointer-coarse:px-3 pointer-coarse:py-2.5 transition-colors duration-100",
            opt.value === value
              ? "bg-accent/12 text-accent"
              : "text-muted hover:text-text",
          )}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

export function Select<T extends string>({
  value,
  onChange,
  options,
  placeholder = "Select",
  className,
  width = 176,
}: {
  value: T | null;
  onChange: (next: T | null) => void;
  options: { value: T; label: string }[];
  placeholder?: string;
  className?: string;
  width?: number;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const selected = options.find((o) => o.value === value);

  return (
    <div ref={ref} className={cn("relative", className)} style={{ width }}>
      <button
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={cn(
          "flex h-9 pointer-coarse:h-11 w-full items-center justify-between gap-2 rounded-sm border bg-surface px-3 text-[13px] transition-colors duration-100",
          open ? "border-accent" : "border-control hover:border-control-hi",
          selected ? "text-text" : "text-muted",
        )}
      >
        <span className="truncate">{selected?.label ?? placeholder}</span>
        <CaretDownIcon size={12} className={cn("shrink-0 text-muted transition-transform duration-150", open && "rotate-180")} />
      </button>

      {open && (
        <ul
          role="listbox"
          className="absolute top-[calc(100%+4px)] left-0 z-30 max-h-64 w-full overflow-y-auto rounded-md border border-line-strong bg-raised py-1"
        >
          {value !== null && (
            <li>
              <button
                onClick={() => {
                  onChange(null);
                  setOpen(false);
                }}
                className="flex w-full items-center px-3 py-1.5 pointer-coarse:py-2.5 text-left text-[13px] text-muted hover:bg-panel hover:text-text"
              >
                {placeholder}
              </button>
            </li>
          )}
          {options.map((opt) => (
            <li key={opt.value}>
              <button
                role="option"
                aria-selected={opt.value === value}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={cn(
                  "flex w-full items-center justify-between gap-2 px-3 py-1.5 pointer-coarse:py-2.5 text-left text-[13px] hover:bg-panel",
                  opt.value === value ? "text-accent" : "text-text",
                )}
              >
                {opt.label}
                {opt.value === value && <CheckIcon size={12} weight="bold" />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function Avatar({
  name,
  size = 28,
  accent,
  className,
}: {
  name: string;
  size?: number;
  accent?: boolean;
  className?: string;
}) {
  const initials = name
    .split(/[\s.-]+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
  return (
    <span
      className={cn(
        "inline-grid shrink-0 place-items-center rounded-full font-semibold select-none",
        accent ? "bg-accent text-accent-ink" : "bg-control text-text",
        className,
      )}
      style={{ width: size, height: size, fontSize: size * 0.38 }}
      aria-hidden
    >
      {initials}
    </span>
  );
}

export function Toolbar({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>{children}</div>
  );
}
