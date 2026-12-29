import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeftIcon, ArrowSquareOutIcon, CaretRightIcon, LightbulbIcon } from "@phosphor-icons/react";
import { JudgePanel } from "@/components/domain/JudgePanel";
import { Button, DifficultyLabel, EmptyState, Segmented, Skeleton, Tabs } from "@/components/ui";
import { api, starters } from "@/data/api";
import { ApiError } from "@/data/http";
import { useAppState } from "@/data/store";
import { cn } from "@/lib/cn";
import { thousands } from "@/lib/format";
import type { Language, Problem, Submission } from "@/data/types";

type Panel = "statement" | "hints" | "submissions";

/**
 * Full-bleed split view: statement on the left, the Direction A judge console on
 * the right. The console is untouched - this page only wraps it.
 */
export function Solve() {
  const { id = "" } = useParams();
  const [problem, setProblem] = useState<Problem | null>(null);
  const [missing, setMissing] = useState(false);
  const [language, setLanguage] = useState<Language>("JAVA");
  const [drafts, setDrafts] = useState(starters);
  const [panel, setPanel] = useState<Panel>("statement");
  const [revealed, setRevealed] = useState(0);
  const [history, setHistory] = useState<Submission[]>([]);
  const [mobilePane, setMobilePane] = useState<"problem" | "code">("problem");
  const [error, setError] = useState("");
  const { session } = useAppState();
  const source = drafts[language];
  const draftKey = `pattern-battle:draft:${session.userId}:${id}:${language}`;

  useEffect(() => {
    const oldJavaKey = `pattern-battle:draft:${session.userId}:${id}`;
    setDrafts({
      JAVA: localStorage.getItem(`${oldJavaKey}:JAVA`) ?? localStorage.getItem(oldJavaKey) ?? starters.JAVA,
      PYTHON: localStorage.getItem(`${oldJavaKey}:PYTHON`) ?? starters.PYTHON,
      CPP: localStorage.getItem(`${oldJavaKey}:CPP`) ?? starters.CPP,
    });
  }, [id, session.userId]);

  useEffect(() => {
    setProblem(null);
    setMissing(false);
    setError("");
    void Promise.all([api.getProblem(id), api.getSubmissions()]).then(([p,s]) => {
      setProblem(p);
      setRevealed(p.hintsRevealed ?? 0);
      setHistory(s.filter((x) => x.problemId === id));
    }).catch((err) => err instanceof ApiError && err.status === 404 ? setMissing(true) : setError(err.message));
  }, [id]);

  if (missing) return <div className="p-8"><EmptyState title="That problem does not exist" body="It may have been retired, or the link is mistyped." /></div>;
  if (error) return <p role="alert" className="p-8 text-danger">{error}</p>;
  if (problem?.externalUrl) return <ExternalProblem problem={problem} />;

  if (!problem) {
    return (
      <div className="flex h-[calc(100dvh-4rem)] flex-col gap-3 p-8">
        <Skeleton className="h-6 w-64" />
        <Skeleton className="h-full w-full" />
      </div>
    );
  }

  return (
    <div className="flex h-[calc(100dvh-4rem)] flex-col">
      {/* problem bar */}
      <div className={cn("shrink-0 flex-wrap items-center gap-x-4 gap-y-2 border-b border-line px-4 py-3 lg:flex lg:px-6", mobilePane === "code" ? "hidden" : "flex")}>
        <Link
          to={`/questions?pattern=${problem.patternId}`}
          className="flex items-center gap-1.5 text-[12.5px] text-muted transition-colors hover:text-text"
        >
          <ArrowLeftIcon size={13} />
          {problem.patternName}
        </Link>
        <span className="text-dim">/</span>
        <h1 className="text-[15px] font-semibold text-text-hi">{problem.title}</h1>
        <DifficultyLabel value={problem.difficulty} />
        {problem.source === "DRAFT" ? (
          <span className="num ml-auto text-[11.5px] text-muted">Draft practice · samples only · no XP</span>
        ) : (
          <span className="num ml-auto hidden text-[11.5px] text-faint sm:block">
            {thousands(problem.solves)} solves &middot; {problem.acceptance.toFixed(1)}% acceptance
            &middot; +{problem.xp} XP
          </span>
        )}
      </div>

      {/* below lg the two panes would each be too short to use, so they become a
          switch instead of a stack - the editor needs full height to be usable */}
      <div className="shrink-0 border-b border-line px-4 py-2 lg:hidden">
        <Segmented
          value={mobilePane}
          onChange={setMobilePane}
          options={[
            { value: "problem", label: "Problem" },
            { value: "code", label: "Code" },
          ]}
        />
      </div>

      <div className="grid min-h-0 flex-1 *:min-w-0 lg:grid-cols-[minmax(340px,42%)_1fr]">
        {/* left: statement, hints, submissions */}
        <div
          className={cn(
            "min-h-0 flex-col border-line lg:flex lg:border-r",
            mobilePane === "problem" ? "flex" : "hidden",
          )}
        >
          <Tabs
            value={panel}
            onChange={setPanel}
            options={[
              { value: "statement", label: "Statement" },
              { value: "hints", label: "Hints", count: problem.hintCount ?? problem.hints.length },
              { value: "submissions", label: "Submissions", count: history.length },
            ]}
            className="shrink-0 px-4 lg:px-6"
          />

          <div className="min-h-0 flex-1 overflow-y-auto px-4 py-5 lg:px-6">
            {panel === "statement" && <Statement problem={problem} />}

            {panel === "hints" && (
              <div className="flex flex-col gap-3">
                <p className="text-[12.5px] leading-relaxed text-muted">
                  {problem.source === "DRAFT" ? "Draft hints are free. Reveal them in order, starting with the smallest nudge." : "Hints cost a small XP deduction and are recorded against this problem. They are ordered, so the first one is the smallest nudge."}
                </p>
                {Array.from({ length: problem.hintCount ?? problem.hints.length }, (_, i) => problem.hints[i]).map((hint, i) => (
                  <div
                    key={i}
                    className="rounded-md border border-line-strong bg-panel p-3.5"
                  >
                    {i < revealed ? (
                      <p className="text-[13px] leading-relaxed text-text">{hint}</p>
                    ) : (
                      <div className="flex items-center justify-between gap-3">
                        <span className="flex items-center gap-2 text-[13px] text-muted">
                          <LightbulbIcon size={14} />
                          Hint {i + 1}
                        </span>
                        <Button
                          size="sm"
                          variant="secondary"
                          disabled={i > revealed}
                          onClick={() => { void api.revealHint(id, i + 1).then((r) => { setProblem((p) => p && { ...p, hints: r.hints }); setRevealed(r.revealed); }).catch(api.showError); }}
                        >
                          Reveal {problem.source === "DRAFT" || i === 0 ? "" : `(-${5 * (i + 1)} XP)`}
                        </Button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {panel === "submissions" && (
              <div className="flex flex-col">
                {history.length === 0 && (
                  <p className="text-[13px] text-muted">No submissions on this problem yet.</p>
                )}
                  {history.map((s) => (
                  <div key={s.id} className="rule flex items-center gap-3 py-3 last:border-0">
                    <span
                      className={cn(
                        "text-[13px] font-semibold",
                        s.verdict === "ACCEPTED" ? "text-success" : "text-danger",
                      )}
                    >
                      {s.verdict.replace(/_/g, " ").toLowerCase()}
                    </span>
                    <span className="num ml-auto text-[11.5px] text-faint">
                      {s.language} &middot; {s.testsPassed}/{s.totalTests} &middot; {s.executionTimeMs}ms
                      {s.memoryKb != null && <> &middot; {(s.memoryKb / 1024).toFixed(1)}MB</>}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* right: the console, exactly as designed */}
        <div
          className={cn(
            "min-h-0 flex-col bg-bg lg:flex",
            mobilePane === "code" ? "flex" : "hidden",
          )}
        >
          <JudgePanel
            problem={problem}
            language={language}
            onLanguageChange={setLanguage}
            source={source}
            onSourceChange={(s) => { setDrafts((d) => ({ ...d, [language]: s })); localStorage.setItem(draftKey, s); }}
            onSubmitted={(s) => { setHistory((h) => [s, ...h]); void api.getProblem(id).then(setProblem).catch(api.showError); }}
          />
        </div>
      </div>
    </div>
  );
}

function ExternalProblem({ problem }: { problem: Problem }) {
  const provider = problem.source === "GFG" ? "GeeksforGeeks" : "LeetCode";
  return (
    <div className="mx-auto flex max-w-xl flex-col gap-4 p-8">
      <Link to={`/questions?pattern=${problem.patternId}`} className="flex items-center gap-1.5 text-[12.5px] text-muted hover:text-text">
        <ArrowLeftIcon size={13} />{problem.patternName}
      </Link>
      <div className="flex flex-wrap items-baseline gap-3">
        <h1 className="text-[17px] font-semibold text-text-hi">{problem.externalNumber && <span className="num mr-2 text-faint">{problem.externalNumber}.</span>}{problem.title}</h1>
        <DifficultyLabel value={problem.difficulty} />
      </div>
      <p className="text-[13.5px] leading-relaxed text-text">Practice {problem.patternName} on {provider}. External solves do not affect your graded progress here.</p>
      <a href={problem.externalUrl} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 w-fit items-center gap-2 rounded-sm bg-accent px-4 text-[13px] font-semibold text-accent-ink">
        Open on {provider} <ArrowSquareOutIcon size={14} />
      </a>
    </div>
  );
}

export function Statement({ problem }: { problem: Problem }) {
  return (
    <article className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 text-[13.5px] leading-relaxed text-text">
        {problem.statementMd.split("\n\n").map((block, i) =>
          block.startsWith("###") ? (
            <h3 key={i} className="mt-2 text-[12px] font-semibold tracking-wide text-text-hi">
              {block.replace(/^###\s*/, "")}
            </h3>
          ) : block.startsWith("- ") ? (
            <ul key={i} className="flex flex-col gap-1.5 pl-1">
              {block.split("\n").map((line, j) => (
                <li key={j} className="num flex gap-2 text-[12.5px] text-muted">
                  <CaretRightIcon size={11} className="mt-1 shrink-0 text-dim" />
                  {line.replace(/^-\s*/, "")}
                </li>
              ))}
            </ul>
          ) : (
            <p key={i}>{block}</p>
          ),
        )}
      </div>

      <div className="flex flex-col gap-3">
        {problem.samples.map((sample, i) => (
          <div key={i} className="overflow-hidden rounded-md border border-line-strong">
            <div className="num border-b border-line bg-panel px-3 py-2 text-[10px] tracking-[0.06em] text-muted uppercase">
              Sample {i + 1}
            </div>
            <div className="grid sm:grid-cols-2">
              <div className="border-line p-3 sm:border-r">
                <p className="num mb-1.5 text-[10px] text-faint uppercase">input</p>
                <pre className="num text-[12px] whitespace-pre-wrap text-text">{sample.input}</pre>
              </div>
              <div className="p-3">
                <p className="num mb-1.5 text-[10px] text-faint uppercase">output</p>
                <pre className="num text-[12px] whitespace-pre-wrap text-text">{sample.expected}</pre>
              </div>
            </div>
            {sample.explanation && (
              <p className="border-t border-line px-3 py-2.5 text-[12.5px] text-muted">
                {sample.explanation}
              </p>
            )}
          </div>
        ))}
      </div>
    </article>
  );
}
