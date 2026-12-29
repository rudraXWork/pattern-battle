import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/cn";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";

const variants: Record<Variant, string> = {
  primary:
    "bg-accent text-accent-ink font-semibold hover:bg-[#7ff3e1] active:translate-y-px disabled:bg-accent/40",
  secondary:
    "bg-panel text-text border border-control hover:border-control-hi hover:bg-raised active:translate-y-px",
  ghost:
    "bg-transparent text-muted hover:text-text hover:bg-panel active:translate-y-px",
  danger:
    "bg-transparent text-danger border border-danger/40 hover:bg-danger/10 active:translate-y-px",
};

const sizes: Record<Size, string> = {
  sm: "h-8 px-3 text-xs pointer-coarse:h-10",
  md: "h-9 px-4 text-[13px] pointer-coarse:h-11",
  lg: "h-11 px-5 text-sm",
};

interface BaseProps {
  variant?: Variant;
  size?: Size;
  icon?: ReactNode;
  iconRight?: ReactNode;
  full?: boolean;
  loading?: boolean;
  children?: ReactNode;
  className?: string;
}

function classes({ variant = "primary", size = "md", full, className }: BaseProps) {
  return cn(
    "inline-flex items-center justify-center gap-2 rounded-sm whitespace-nowrap",
    "transition-[background-color,border-color,color,transform] duration-100",
    "disabled:pointer-events-none disabled:opacity-50",
    variants[variant],
    sizes[size],
    full && "w-full",
    className,
  );
}

export function Button({
  variant,
  size,
  icon,
  iconRight,
  full,
  loading,
  children,
  className,
  ...rest
}: BaseProps & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      className={classes({ variant, size, full, className })}
      disabled={rest.disabled || loading}
      {...rest}
    >
      {loading ? <Spinner /> : icon}
      {children}
      {iconRight}
    </button>
  );
}

export function ButtonLink({
  to,
  variant,
  size,
  icon,
  iconRight,
  full,
  children,
  className,
}: BaseProps & { to: string }) {
  return (
    <Link to={to} className={classes({ variant, size, full, className })}>
      {icon}
      {children}
      {iconRight}
    </Link>
  );
}

function Spinner() {
  return (
    <span
      aria-hidden
      className="size-3.5 animate-spin rounded-full border-2 border-current border-t-transparent"
    />
  );
}
