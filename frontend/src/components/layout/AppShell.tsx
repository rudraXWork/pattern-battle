import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { GearSixIcon, ListIcon, SignOutIcon, UserIcon, XIcon } from "@phosphor-icons/react";
import { cn } from "@/lib/cn";
import { Avatar } from "@/components/ui";
import { NotificationBell } from "./NotificationBell";
import { ToastHost } from "./ToastHost";
import { useAppState } from "@/data/store";
import { api } from "@/data/api";

const primaryNav = [
  { to: "/dashboard", label: "Dashboard" },
  { to: "/roadmap", label: "Roadmap" },
  { to: "/questions", label: "Questions" },
  { to: "/battlegrounds", label: "Battlegrounds" },
  { to: "/leaderboard", label: "Leaderboard" },
  { to: "/events", label: "Events" },
  { to: "/doubts", label: "Doubts" },
];

export function Logo({ compact = false, to = "/dashboard" }: { compact?: boolean; to?: string }) {
  return (
    <Link to={to} className="flex shrink-0 items-center gap-2.5">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
        <path
          d="M4 12L10 6M4 12L10 18M20 12L14 6M20 12L14 18"
          stroke="var(--color-accent)"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {!compact && (
        <span className="text-[15px] font-bold tracking-[-0.01em] text-text-hi">
          AlgoClash
        </span>
      )}
    </Link>
  );
}

/**
 * Global shell. Nav is a single row at desktop and capped at 64px tall, which is
 * the rule the console header in Direction A already sets.
 */
export function AppShell() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [userOpen, setUserOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { profile, session, stats } = useAppState();

  useEffect(() => {
    setMenuOpen(false);
    setUserOpen(false);
  }, [location.pathname]);

  return (
    <div className="flex min-h-[100dvh] flex-col bg-bg">
      <header className="sticky top-0 z-30 h-16 shrink-0 border-b border-line bg-bg/95 backdrop-blur-sm">
        <div className="mx-auto flex h-full max-w-[1600px] items-center justify-between gap-6 px-4 lg:px-8">
          <div className="flex min-w-0 items-center gap-8">
            <Logo />
            <nav className="hidden items-center gap-1 lg:flex">
              {primaryNav.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    cn(
                      "relative rounded-sm px-2.5 py-1.5 text-[13px] transition-colors duration-100",
                      isActive
                        ? "text-text-hi after:absolute after:inset-x-2.5 after:-bottom-[21px] after:h-px after:bg-accent"
                        : "text-muted hover:text-text",
                    )
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2 sm:gap-4">
            <div className="num hidden items-center gap-4 text-xs text-muted sm:flex">
              <span>
                rank <span className="text-text">{stats?.rank ? `#${stats.rank}` : "—"}</span>
              </span>
              <span>
                rep <span className="text-text">{stats?.reputation ?? 0}</span>
              </span>
            </div>

            <NotificationBell />

            <div className="relative">
              <button
                onClick={() => setUserOpen((o) => !o)}
                className="flex items-center gap-2 rounded-sm p-0.5 transition-opacity hover:opacity-80"
                aria-label="Account menu"
                aria-expanded={userOpen}
              >
                <Avatar name={profile.displayName} accent size={28} />
              </button>
              {userOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setUserOpen(false)} />
                  <div className="absolute top-[calc(100%+8px)] right-0 z-20 w-52 rounded-md border border-line-strong bg-raised py-1">
                    <div className="border-b border-line px-3 py-2.5">
                      <p className="text-[13px] font-semibold text-text-hi">
                        {profile.displayName}
                      </p>
                      <p className="num text-[11px] text-muted">
                        {session.status === "guest" ? "browsing as guest" : `@${profile.username}`}
                      </p>
                    </div>
                    <MenuItem to="/profile" icon={<UserIcon size={14} />}>
                      Profile
                    </MenuItem>
                    <MenuItem to="/settings" icon={<GearSixIcon size={14} />}>
                      Settings
                    </MenuItem>
                    <button
                      onClick={async () => {
                        await api.auth.logout();
                        navigate("/login", { replace: true });
                      }}
                      className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-[13px] text-text transition-colors hover:bg-panel"
                    >
                      <span className="text-muted">
                        <SignOutIcon size={14} />
                      </span>
                      Log out
                    </button>
                  </div>
                </>
              )}
            </div>

            <button
              className="rounded-sm p-2 pointer-coarse:p-3 text-muted transition-colors hover:bg-panel hover:text-text lg:hidden"
              onClick={() => setMenuOpen((o) => !o)}
              aria-label={menuOpen ? "Close menu" : "Open menu"}
            >
              {menuOpen ? <XIcon size={18} /> : <ListIcon size={18} />}
            </button>
          </div>
        </div>

        {menuOpen && (
          <nav className="border-b border-line bg-bg lg:hidden">
            {primaryNav.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  cn(
                    "block border-l-2 px-5 py-3 text-sm transition-colors",
                    isActive
                      ? "border-accent bg-panel text-text-hi"
                      : "border-transparent text-muted hover:text-text",
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        )}
      </header>

      <main className="min-h-0 flex-1">
        <Outlet />
      </main>

      <ToastHost />
    </div>
  );
}

function MenuItem({
  to,
  icon,
  children,
}: {
  to: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Link
      to={to}
      className="flex items-center gap-2.5 px-3 py-2 text-[13px] text-text transition-colors hover:bg-panel"
    >
      <span className="text-muted">{icon}</span>
      {children}
    </Link>
  );
}

/** Standard page container. Full-bleed pages (solve, battle) opt out. */
export function Page({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mx-auto w-full max-w-[1600px] px-4 py-6 lg:px-8 lg:py-8", className)}>
      {children}
    </div>
  );
}

export function PageHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-xl font-bold tracking-[-0.01em] text-text-hi">{title}</h1>
        {subtitle && <p className="mt-1 max-w-2xl text-[13px] text-muted">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
