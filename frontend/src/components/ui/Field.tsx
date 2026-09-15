import { useId, type InputHTMLAttributes, type ReactNode } from "react";
import { WarningCircleIcon } from "@phosphor-icons/react";
import { cn } from "@/lib/cn";

/**
 * Label above input, helper below, error below that. Never placeholder-as-label.
 * Placeholder and helper both clear WCAG AA against --color-panel.
 */
export function Field({
  label,
  helper,
  error,
  children,
  className,
  htmlFor,
}: {
  label: string;
  helper?: string;
  error?: string;
  children: ReactNode;
  className?: string;
  htmlFor?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <label htmlFor={htmlFor} className="text-xs font-medium text-text">
        {label}
      </label>
      {children}
      {helper && !error && <p className="text-xs text-muted">{helper}</p>}
      {error && (
        <p className="flex items-center gap-1.5 text-xs text-danger" role="alert">
          <WarningCircleIcon size={13} weight="bold" />
          {error}
        </p>
      )}
    </div>
  );
}

export function Input({
  label,
  helper,
  error,
  className,
  icon,
  ...rest
}: InputHTMLAttributes<HTMLInputElement> & {
  label?: string;
  helper?: string;
  error?: string;
  icon?: ReactNode;
}) {
  const id = useId();
  const input = (
    <div className="relative">
      {icon && (
        <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted">
          {icon}
        </span>
      )}
      <input
        id={id}
        aria-invalid={!!error}
        className={cn(
          "h-10 w-full rounded-sm border bg-surface px-3 text-[13px] text-text-hi",
          "placeholder:text-faint",
          "transition-colors duration-100",
          error
            ? "border-danger/60 focus:border-danger"
            : "border-control hover:border-control-hi focus:border-accent",
          "focus:outline-none focus-visible:outline-none",
          icon && "pl-9",
          className,
        )}
        {...rest}
      />
    </div>
  );

  if (!label) return input;
  return (
    <Field label={label} helper={helper} error={error} htmlFor={id}>
      {input}
    </Field>
  );
}

export function Textarea({
  label,
  helper,
  error,
  className,
  ...rest
}: React.TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label?: string;
  helper?: string;
  error?: string;
}) {
  const id = useId();
  const el = (
    <textarea
      id={id}
      aria-invalid={!!error}
      className={cn(
        "min-h-28 w-full resize-y rounded-sm border bg-surface p-3 text-[13px] text-text-hi",
        "placeholder:text-faint focus:outline-none",
        error ? "border-danger/60" : "border-control hover:border-control-hi focus:border-accent",
        className,
      )}
      {...rest}
    />
  );
  if (!label) return el;
  return (
    <Field label={label} helper={helper} error={error} htmlFor={id}>
      {el}
    </Field>
  );
}
