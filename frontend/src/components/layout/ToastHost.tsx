import { useEffect } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { CheckCircleIcon, XIcon } from "@phosphor-icons/react";
import { store, useAppState, type Toast } from "@/data/store";

const DISMISS_AFTER = 4200;

/**
 * Immediate confirmation for actions that otherwise only change a button label.
 * Registering for an event, hosting one, posting a doubt. The bell is for things
 * that happened while you were elsewhere; this is for what you just did.
 */
export function ToastHost() {
  const { toasts } = useAppState();

  return (
    <div className="pointer-events-none fixed right-4 bottom-4 z-50 flex w-[320px] max-w-[calc(100vw-2rem)] flex-col gap-2">
      <AnimatePresence initial={false}>
        {toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} />
        ))}
      </AnimatePresence>
    </div>
  );
}

function ToastItem({ toast }: { toast: Toast }) {
  const reduce = useReducedMotion();

  useEffect(() => {
    const t = setTimeout(() => store.dismissToast(toast.id), DISMISS_AFTER);
    return () => clearTimeout(t);
  }, [toast.id]);

  return (
    <motion.div
      role="status"
      aria-live="polite"
      layout
      initial={reduce ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={reduce ? { opacity: 0 } : { opacity: 0, y: 6 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      className="pointer-events-auto flex items-start gap-3 rounded-md border border-line-strong bg-raised px-4 py-3"
    >
      {toast.tone === "success" && (
        <CheckCircleIcon size={15} weight="fill" className="mt-0.5 shrink-0 text-accent" />
      )}
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-semibold text-text-hi">{toast.title}</p>
        {toast.body && (
          <p className="mt-0.5 text-[12px] leading-relaxed text-muted">{toast.body}</p>
        )}
      </div>
      <button
        onClick={() => store.dismissToast(toast.id)}
        aria-label="Dismiss"
        className="-mt-0.5 -mr-1 rounded-sm p-1 text-faint transition-colors hover:text-text"
      >
        <XIcon size={13} />
      </button>
    </motion.div>
  );
}
