import { useEffect } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { TrophyIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui";

/**
 * Victory moment: WIN, then reputation, then XP, then the new rank, in that
 * order, about 1.6s end to end. Deliberately restrained - one accent, no
 * particles, no neon. Everything animated is transform or opacity only, and the
 * whole sequence collapses to a static panel under reduced motion.
 */
export function VictoryOverlay({
  open,
  onClose,
  reputationGained,
  xpGained,
  newRank,
  opponentName,
}: {
  open: boolean;
  onClose: () => void;
  reputationGained: number;
  xpGained: number;
  newRank: number;
  opponentName: string;
}) {
  const reduce = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const step = (delay: number) =>
    reduce
      ? { initial: false as const, animate: { opacity: 1, y: 0 } }
      : {
          initial: { opacity: 0, y: 10 },
          animate: { opacity: 1, y: 0 },
          transition: { delay, duration: 0.42, ease: [0.22, 1, 0.36, 1] as const },
        };

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 grid place-items-center p-4">
          <motion.div
            className="absolute inset-0 bg-bg/92"
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          />

          <motion.div
            className="relative w-full max-w-sm rounded-md border border-accent/30 bg-panel p-8 text-center"
            initial={reduce ? false : { opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          >
            <motion.div {...step(0.05)} className="mb-5 flex justify-center">
              <span className="grid size-12 place-items-center rounded-md border border-accent/40 bg-accent/10">
                <TrophyIcon size={22} className="text-accent" weight="fill" />
              </span>
            </motion.div>

            <motion.h2
              {...step(0.12)}
              className="text-2xl font-bold tracking-[-0.02em] text-text-hi"
            >
              You won
            </motion.h2>
            <motion.p {...step(0.2)} className="mt-1.5 text-[13px] text-muted">
              Beat {opponentName} on Two Pointers
            </motion.p>

            <div className="mt-7 flex flex-col gap-px overflow-hidden rounded-md border border-line-strong">
              <motion.div {...step(0.48)} className="flex items-center justify-between bg-surface px-4 py-3">
                <span className="text-[13px] text-text">Reputation</span>
                <span className="num text-[14px] font-semibold text-accent">
                  +{reputationGained}
                </span>
              </motion.div>
              <motion.div {...step(0.74)} className="flex items-center justify-between bg-surface px-4 py-3">
                <span className="text-[13px] text-text">Experience</span>
                <span className="num text-[14px] font-semibold text-accent">+{xpGained} XP</span>
              </motion.div>
              <motion.div {...step(1.0)} className="flex items-center justify-between bg-surface px-4 py-3">
                <span className="text-[13px] text-text">New rank</span>
                <span className="num text-[14px] font-semibold text-text-hi">#{newRank}</span>
              </motion.div>
            </div>

            <motion.div {...step(1.28)} className="mt-6 flex gap-2">
              <Button variant="secondary" full onClick={onClose}>
                Review problems
              </Button>
              <Button full onClick={onClose}>
                Done
              </Button>
            </motion.div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
