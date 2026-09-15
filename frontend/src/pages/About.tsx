import { Page } from "@/components/layout/AppShell";
import { Panel } from "@/components/ui";

const team = [
  { name: "Rudra Narayan Jena", role: "Backend, judge infrastructure" },
  { name: "Roshan M. Nair", role: "Frontend, product" },
  { name: "Saksham Kamra", role: "Problem authoring, test design" },
  { name: "Ronit Saxena", role: "Problem authoring, review" },
];

export function About() {
  return (
    <Page className="max-w-3xl">
      <h1 className="text-2xl leading-tight font-bold tracking-[-0.02em] text-text-hi">
        We got tired of grinding problems without getting better at recognising them.
      </h1>

      <div className="mt-6 flex flex-col gap-4 text-[14px] leading-relaxed text-text">
        <p>
          Most practice sites hand you a list of hundreds of problems and let you sort it. You solve
          one, it feels good, and a week later a near identical problem shows up and you start from
          nothing, because what you actually learned was that specific problem rather than the shape
          underneath it.
        </p>
        <p>
          Pattern Battle is built the other way round. The unit is the pattern, not the problem.
          Two Pointers is a thing you learn, practise until you recognise it cold, and then get
          tested on under pressure. The roadmap exists so you always know which pattern you are on
          and what it unlocks.
        </p>
      </div>

      <h2 className="mt-10 mb-3 text-[15px] font-semibold text-text-hi">
        Why the problems are ours
      </h2>
      <p className="text-[13.5px] leading-relaxed text-muted">
        Every public problem on the platform is written by us: the statement, the constraints, the
        samples, the hints, the editorial, the generators and every hidden test. We use existing
        competitive programming material only to understand which algorithmic skill is worth
        teaching, never as text to rewrite. That is slower, and it is the only way the difficulty
        labels and the test coverage mean anything.
      </p>

      <h2 className="mt-10 mb-3 text-[15px] font-semibold text-text-hi">
        Why there are battles at all
      </h2>
      <p className="text-[13.5px] leading-relaxed text-muted">
        Practising alone tells you whether you can solve something. Solving the same unseen problem
        as three friends, on the same clock, tells you whether you can find the pattern when it
        counts. The battles use the same judge and the same bank as practice, so nothing about the
        competitive side is a separate product bolted on.
      </p>

      <h2 className="mt-10 mb-3 text-[15px] font-semibold text-text-hi">The loop</h2>
      <Panel className="flex flex-wrap items-center gap-x-3 gap-y-2">
        {["Learn", "Practise", "Improve", "Compete", "Build reputation", "Help others"].map(
          (step, i, arr) => (
            <span key={step} className="flex items-center gap-3">
              <span className="text-[13px] text-text">{step}</span>
              {i < arr.length - 1 && <span className="text-dim">&rarr;</span>}
            </span>
          ),
        )}
      </Panel>
      <p className="mt-3 text-[13px] leading-relaxed text-muted">
        Each part feeds the next. Reputation earned answering doubts is the same reputation you
        stake in a ranked room. Events are where the loop meets people outside your own circle.
      </p>

      <h2 className="mt-10 mb-3 text-[15px] font-semibold text-text-hi">Who is building it</h2>
      <Panel flush>
        {team.map((m) => (
          <div key={m.name} className="rule flex items-center justify-between gap-4 px-4 py-3 last:border-0">
            <span className="text-[13.5px] text-text">{m.name}</span>
            <span className="text-[12.5px] text-muted">{m.role}</span>
          </div>
        ))}
      </Panel>

      <h2 className="mt-10 mb-3 text-[15px] font-semibold text-text-hi">Where this goes</h2>
      <p className="text-[13.5px] leading-relaxed text-muted">
        The roadmap fills out pattern by pattern, not all at once, because a pattern with weak
        problems is worse than no pattern at all. After that, larger rooms for clubs running real
        contests, and assessments for companies who want to hire against the same bank. The judge,
        the problems and the competition engine stay shared underneath.
      </p>

      <p className="num mt-12 border-t border-line pt-6 text-[11.5px] text-faint">
        Built by Engineek
      </p>
    </Page>
  );
}
