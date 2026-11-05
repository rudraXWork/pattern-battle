import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  BellIcon,
  CalendarBlankIcon,
  ChatCircleIcon,
  CheckCircleIcon,
  MedalIcon,
  SwordIcon,
} from "@phosphor-icons/react";
import { cn } from "@/lib/cn";
import { relativeTime } from "@/lib/format";
import { useAppState } from "@/data/store";
import { api } from "@/data/api";
import { EmptyState } from "@/components/ui";
import type { NotificationKind } from "@/data/types";

const icons: Record<NotificationKind, React.ReactNode> = {
  BATTLE_INVITE: <SwordIcon size={14} />,
  ANSWER: <ChatCircleIcon size={14} />,
  EVENT: <CalendarBlankIcon size={14} />,
  ACHIEVEMENT: <MedalIcon size={14} />,
  VERDICT: <CheckCircleIcon size={14} />,
};

export function NotificationBell() {
  const { notifications } = useAppState();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  const unread = notifications.filter((n) => !n.read).length;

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

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "relative rounded-sm p-2 transition-colors",
          open ? "bg-panel text-text" : "text-muted hover:bg-panel hover:text-text",
        )}
        aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}
        aria-expanded={open}
      >
        <BellIcon size={17} weight={unread ? "fill" : "regular"} />
        {unread > 0 && (
          <span className="absolute top-1.5 right-1.5 size-1.5 rounded-full bg-accent" />
        )}
      </button>

      {open && (
        <div className="absolute top-[calc(100%+8px)] right-0 z-40 w-[340px] max-w-[calc(100vw-2rem)] rounded-md border border-line-strong bg-raised">
          <header className="flex items-center justify-between border-b border-line px-4 py-3">
            <h2 className="text-[13px] font-semibold text-text-hi">
              Notifications
              {unread > 0 && <span className="num ml-2 text-[11px] text-accent">{unread} new</span>}
            </h2>
            {unread > 0 && (
              <button
                onClick={() => void api.markNotificationRead()}
                className="text-[11.5px] text-muted transition-colors hover:text-accent"
              >
                Mark all read
              </button>
            )}
          </header>

          <div className="max-h-[400px] overflow-y-auto">
            {notifications.length === 0 ? (
              <EmptyState title="Nothing yet" body="Battle invites and answers show up here." />
            ) : (
              notifications.map((n) => (
                <button
                  key={n.id}
                  onClick={() => {
                    void api.markNotificationRead(n.id);
                    if (n.href) {
                      setOpen(false);
                      navigate(n.href);
                    }
                  }}
                  className={cn(
                    "rule flex w-full gap-3 px-4 py-3 text-left transition-colors last:border-0",
                    n.read ? "hover:bg-panel" : "bg-panel/60 hover:bg-panel",
                  )}
                >
                  <span className={cn("mt-0.5 shrink-0", n.read ? "text-faint" : "text-accent")}>
                    {icons[n.kind]}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span
                      className={cn(
                        "block text-[13px]",
                        n.read ? "text-text" : "font-semibold text-text-hi",
                      )}
                    >
                      {n.title}
                    </span>
                    <span className="mt-0.5 block text-[12px] leading-relaxed text-muted">
                      {n.body}
                    </span>
                    <span className="num mt-1 block text-[10.5px] text-faint">
                      {relativeTime(n.at)}
                    </span>
                  </span>
                  {!n.read && <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-accent" />}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
