import { useReducedMotion } from "motion/react";
import { ArrowRightIcon, CodeIcon, PathIcon, SwordIcon } from "@phosphor-icons/react";
import { Logo } from "@/components/layout/AppShell";
import { ButtonLink } from "@/components/ui";
import { useAppState } from "@/data/store";
import { roadmapSize } from "@/data/leetcode";

export function Landing() {
  const { session } = useAppState();
  const reducedMotion = useReducedMotion();
  const member = session.status === "authenticated";
  return (
    <div className="min-h-dvh bg-bg text-text">
      <header className="border-b border-line">
        <div className="mx-auto flex h-18 max-w-7xl items-center justify-between px-5 sm:px-10">
          <Logo to="/" />
          <ButtonLink to={member ? "/dashboard" : "/login"} variant="secondary">
            {member ? "Dashboard" : "Sign in"}
          </ButtonLink>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-5 sm:px-10">
        <section className="grid items-center gap-12 py-16 lg:grid-cols-[1fr_1.25fr] lg:py-28">
          <div>
            <p className="num mb-6 text-xs tracking-widest text-accent uppercase">DSA practice / Multiplayer</p>
            <h1 className="text-[clamp(2.6rem,5.2vw,4.6rem)] leading-[1.04] font-bold tracking-[-0.05em] text-text-hi">
              Learn the pattern.<br /><span className="text-accent">Race a friend.</span>
            </h1>
            <p className="mt-6 max-w-md text-base leading-7 text-muted">Pick a topic, practice in your browser, then invite up to three friends to solve the same questions against the clock.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink size="lg" to={member ? "/battlegrounds" : "/login?mode=signup"} iconRight={<ArrowRightIcon />}>{member ? "Create a room" : "Create account"}</ButtonLink>
              <ButtonLink size="lg" variant="secondary" to="/roadmap">Explore roadmap</ButtonLink>
            </div>
          </div>
          <div className="relative">
            <div className="absolute -inset-4 rounded-full bg-accent/10 blur-3xl" />
            <div className="relative overflow-hidden rounded-xl border border-control bg-panel shadow-2xl">
              <div className="num flex justify-between border-b border-line px-5 py-4 text-xs text-muted">
                <span>AlgoClash tour</span><span className="text-accent">00:18</span>
              </div>
              <video
                className="block aspect-video w-full bg-bg"
                aria-label="AlgoClash tour showing the roadmap, code editor, test results and a private battle"
                src="/algoclash-tour.mp4"
                poster="/algoclash-tour.jpg"
                autoPlay={!reducedMotion}
                muted
                loop
                playsInline
                controls
                preload="metadata"
              />
            </div>
          </div>
        </section>
        <section className="grid gap-8 border-t border-line py-10 sm:grid-cols-3">
          {([
            [PathIcon, "15 patterns", roadmapSize + " questions from arrays to dynamic programming."],
            [CodeIcon, "Three languages", "Run Java, Python or C++ on locally graded challenges."],
            [SwordIcon, "Private battles", "Share a room code and play one to three questions per round."],
          ] as const).map(([Icon, title, body]) => <div key={title}><Icon size={24} className="text-accent" /><h2 className="mt-4 font-semibold text-text-hi">{title}</h2><p className="mt-2 text-sm leading-6 text-muted">{body}</p></div>)}
        </section>
      </main>
    </div>
  );
}
