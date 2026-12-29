import { lazy, Suspense, useState } from "react";
import { CheckIcon, PlayIcon } from "@phosphor-icons/react";
import { cn } from "@/lib/cn";
import { Button, Skeleton, VerdictLabel } from "@/components/ui";
import { api } from "@/data/api";
import { useAppState } from "@/data/store";
import { isTouch } from "@/lib/device";
import { TouchEditor } from "./TouchEditor";
import type { Language, Problem, Submission, Verdict } from "@/data/types";

const languages: Record<Language, { label: string; editor: string; file: string }> = {
  JAVA: { label: "Java 21", editor: "java", file: "Main.java" },
  PYTHON: { label: "Python 3", editor: "python", file: "main.py" },
  CPP: { label: "C++17", editor: "cpp", file: "main.cpp" },
};

const MonacoEditor = lazy(async () => {
  // configures the self-hosted loader before the editor mounts
  await import("@/lib/monaco");
  const m = await import("@monaco-editor/react");
  return { default: m.Editor };
});

/** Monaco theme matching the Direction A code panel exactly. */
const THEME = {
  base: "vs-dark" as const,
  inherit: true,
  rules: [
    { token: "", foreground: "9AA4B0", background: "0A0D11" },
    { token: "comment", foreground: "4C5561", fontStyle: "italic" },
    { token: "keyword", foreground: "5EEAD4" },
    { token: "type", foreground: "5EEAD4" },
    { token: "number", foreground: "DCE3EA" },
    { token: "string", foreground: "B8C2CE" },
    { token: "delimiter", foreground: "6B7684" },
  ],
  colors: {
    "editor.background": "#0A0D11",
    "editor.foreground": "#9AA4B0",
    "editorLineNumber.foreground": "#2C333D",
    "editorLineNumber.activeForeground": "#6B7684",
    "editor.lineHighlightBackground": "#0F141A",
    "editor.selectionBackground": "#1D3B3A",
    "editorCursor.foreground": "#5EEAD4",
    "editorIndentGuide.background1": "#161D27",
    "editorWidget.background": "#121821",
    "editorWidget.border": "#202834",
    "scrollbarSlider.background": "#262E3899",
    "scrollbarSlider.hoverBackground": "#3A4453",
  },
};

export function JudgePanel({
  problem,
  language,
  onLanguageChange,
  source,
  onSourceChange,
  onSubmitted,
  compact = false,
  battleId,
  eventId,
  disabled = false,
}: {
  problem: Problem;
  language: Language;
  onLanguageChange: (next: Language) => void;
  source: string;
  onSourceChange: (next: string) => void;
  onSubmitted?: (submission: Submission) => void;
  compact?: boolean;
  battleId?: string;
  eventId?: string;
  disabled?: boolean;
}) {
  const { preferences, session } = useAppState();
  const blocked = disabled || !session.canJudge;
  const [stage, setStage] = useState<Verdict | null>(null);
  const [result, setResult] = useState<Submission | null>(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState("");
  const [samples, setSamples] = useState(false);

  async function submit(mode: "SAMPLES" | "SUBMIT" = "SUBMIT") {
    if (blocked) return;
    setRunning(true);
    setResult(null);
    setError("");
    setSamples(mode === "SAMPLES");
    try {
      const submission = await api.submit(problem.id, source, language, setStage, mode, battleId, eventId);
      setResult(submission);
      if (mode === "SUBMIT" || battleId || eventId) onSubmitted?.(submission);
    } catch (err) { setError(err instanceof Error ? err.message : "Could not submit code."); }
    finally { setStage(null); setRunning(false); }
  }

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      <div className="num flex shrink-0 items-center justify-between border-b border-line px-4 py-2.5 text-xs text-muted">
        <div className="flex items-center gap-3">
          <select aria-label="Language" value={language} onChange={(e) => onLanguageChange(e.target.value as Language)} disabled={running} className="h-7 pointer-coarse:h-9 rounded-sm border border-control bg-surface px-2 text-[12px] text-text hover:border-control-hi focus:border-accent focus:outline-none">
            {(Object.keys(languages) as Language[]).map((item) => <option key={item} value={item}>{languages[item].label}</option>)}
          </select>
          <span className="hidden sm:inline">{languages[language].file}</span>
        </div>
        <span>
          <span className="hidden sm:inline">Limit: </span>{problem.timeLimitMs / 1000}s / test &middot; {problem.memoryLimitMb}MB
        </span>
      </div>

      <div className="min-h-0 flex-1">
        {isTouch ? <TouchEditor key={language} value={source} onChange={onSourceChange} label={`${languages[language].label} code`} /> : <Suspense fallback={<EditorFallback />}>
          <MonacoEditor
            height="100%"
            language={languages[language].editor}
            value={source}
            onChange={(v) => onSourceChange(v ?? "")}
            beforeMount={(monaco) => monaco.editor.defineTheme("pattern-battle", THEME)}
            theme="pattern-battle"
            loading={<EditorFallback />}
            options={{
              fontFamily: "JetBrains Mono, ui-monospace, monospace",
              fontSize: preferences.editorFontSize,
              lineHeight: 1.85,
              minimap: { enabled: preferences.editorMinimap },
              scrollBeyondLastLine: false,
              padding: { top: 14, bottom: 14 },
              renderLineHighlight: "line",
              smoothScrolling: true,
              cursorBlinking: "smooth",
              automaticLayout: true,
              tabSize: preferences.editorTabSize,
              scrollbar: { verticalScrollbarSize: 10, horizontalScrollbarSize: 10 },
            }}
          />
        </Suspense>}
      </div>

      <div className="flex shrink-0 items-center justify-between gap-3 border-t border-line px-4 py-3">
        <span className="num hidden text-[11.5px] text-muted sm:inline">{problem.source === "DRAFT" ? "Draft · sample checks only" : "stdin / stdout"} &middot; {languages[language].label}</span>
        <div className="flex flex-1 items-center justify-end gap-2">
          <Button variant="secondary" size="sm" icon={<PlayIcon size={13} />} disabled={running || blocked} onClick={() => void submit("SAMPLES")}>
            Run samples
          </Button>
          {problem.source !== "DRAFT" && <Button size="sm" onClick={() => void submit()} disabled={blocked} loading={running}>Submit</Button>}
        </div>
      </div>

      {!session.canJudge && <p className="px-4 pb-3 text-xs text-muted">Private demo · Sign in with a verified email invited by the host to run code.</p>}
      {error && <p role="alert" className="border-t border-line px-4 py-3 text-sm text-danger">{error}</p>}
      {(stage || result) && (
        <div className={cn("shrink-0 border-t border-line px-4 py-3.5", compact && "py-3")}>
          {stage && !result && (
            <div className="flex items-center gap-2.5">
              <span className="size-3 animate-spin rounded-full border-2 border-accent border-t-transparent" />
              <VerdictLabel value={stage} />
              <span className="num ml-auto text-[11px] text-faint">
                {stage === "PENDING" ? "queued for a worker" : samples ? "running samples" : "running tests"}
              </span>
            </div>
          )}

          {result && (
            <div className="flex flex-col gap-2.5">
              {samples && <p className="text-xs text-muted">Sample run · does not count toward progress</p>}
              <div className="flex items-center gap-2">
                {result.verdict === "ACCEPTED" && (
                  <CheckIcon size={13} weight="bold" className="text-success" />
                )}
                <VerdictLabel value={result.verdict} />
                <span className="num ml-auto text-[11px] text-faint">
                  {result.testsPassed}/{result.totalTests} tests
                </span>
              </div>
              <div className="num flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted">
                <span title="Slowest test's elapsed time, including language startup and sandbox invocation">
                  Time (max test): {result.results?.length ? `${result.executionTimeMs}ms` : "Not run"}
                </span>
                <span title="Peak sandbox memory across tests, including the language runtime">
                  Peak memory: {result.memoryKb == null ? "Unavailable" : `${(result.memoryKb / 1024).toFixed(1)}MB`}
                </span>
              </div>
              {!samples && result.verdict === "ACCEPTED" && problem.referenceComplexity && (
                <p className="text-xs text-muted">
                  Reference solution · {problem.referenceComplexity.time} time · {problem.referenceComplexity.space} extra space
                </p>
              )}
              {result.results && (
                <div className="flex flex-wrap gap-1">
                  {result.results.map((t) => (
                    <span
                      key={t.index}
                      title={`Test ${t.index}${t.hidden ? " (hidden)" : ""} - ${t.timeMs}ms${t.memoryKb == null ? "" : ` / ${(t.memoryKb / 1024).toFixed(1)}MB`}`}
                      className={cn(
                        "h-1.5 flex-1 rounded-xs",
                        t.passed ? "bg-success/70" : "bg-danger/70",
                      )}
                    />
                  ))}
                </div>
              )}
              {(result.compileError || result.runtimeError) && <pre className="max-h-36 overflow-auto whitespace-pre-wrap text-xs text-danger">{result.compileError || result.runtimeError}</pre>}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function EditorFallback() {
  return (
    <div className="flex h-full flex-col gap-2 p-4">
      {[70, 55, 40, 62, 30].map((w, i) => (
        <Skeleton key={i} className="h-3" style={{ width: `${w}%` }} />
      ))}
    </div>
  );
}
