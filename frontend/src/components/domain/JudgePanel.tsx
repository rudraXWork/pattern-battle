import { lazy, Suspense, useState } from "react";
import { CheckIcon, PlayIcon } from "@phosphor-icons/react";
import { cn } from "@/lib/cn";
import { Button, Skeleton, VerdictLabel } from "@/components/ui";
import { api } from "@/data/api";
import { useAppState } from "@/data/store";
import type { Problem, Submission, Verdict } from "@/data/types";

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
  source,
  onSourceChange,
  onSubmitted,
  compact = false,
}: {
  problem: Problem;
  source: string;
  onSourceChange: (next: string) => void;
  onSubmitted?: (submission: Submission) => void;
  compact?: boolean;
}) {
  const { preferences } = useAppState();
  const [stage, setStage] = useState<Verdict | null>(null);
  const [result, setResult] = useState<Submission | null>(null);
  const [running, setRunning] = useState(false);

  async function submit() {
    setRunning(true);
    setResult(null);
    const submission = await api.submit(problem.id, source, setStage);
    setResult(submission);
    setStage(null);
    setRunning(false);
    onSubmitted?.(submission);
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="num flex shrink-0 items-center justify-between border-b border-line px-4 py-2.5 text-xs text-muted">
        <span>{fileName(problem.title)}</span>
        <span className="hidden sm:block">
          {problem.timeLimitMs / 1000}s &middot; {problem.memoryLimitMb}MB
        </span>
      </div>

      <div className="min-h-0 flex-1">
        <Suspense fallback={<EditorFallback />}>
          <MonacoEditor
            height="100%"
            defaultLanguage="java"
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
        </Suspense>
      </div>

      <div className="flex shrink-0 items-center justify-between gap-3 border-t border-line px-4 py-3">
        <span className="num text-[11.5px] text-muted">stdin / stdout &middot; Java</span>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" icon={<PlayIcon size={13} />} disabled={running}>
            Run samples
          </Button>
          <Button size="sm" onClick={submit} loading={running}>
            Submit
          </Button>
        </div>
      </div>

      {(stage || result) && (
        <div className={cn("shrink-0 border-t border-line px-4 py-3.5", compact && "py-3")}>
          {stage && !result && (
            <div className="flex items-center gap-2.5">
              <span className="size-3 animate-spin rounded-full border-2 border-accent border-t-transparent" />
              <VerdictLabel value={stage} />
              <span className="num ml-auto text-[11px] text-faint">
                {stage === "PENDING" ? "queued for a worker" : "running hidden tests"}
              </span>
            </div>
          )}

          {result && (
            <div className="flex flex-col gap-2.5">
              <div className="flex items-center gap-2">
                {result.verdict === "ACCEPTED" && (
                  <CheckIcon size={13} weight="bold" className="text-success" />
                )}
                <VerdictLabel value={result.verdict} />
                <span className="num ml-auto text-[11px] text-faint">
                  {result.testsPassed}/{result.totalTests} &middot; {result.executionTimeMs}ms
                </span>
              </div>
              {result.results && (
                <div className="flex flex-wrap gap-1">
                  {result.results.map((t) => (
                    <span
                      key={t.index}
                      title={`Test ${t.index}${t.hidden ? " (hidden)" : ""} - ${t.timeMs}ms`}
                      className={cn(
                        "h-1.5 flex-1 rounded-xs",
                        t.passed ? "bg-success/70" : "bg-danger/70",
                      )}
                    />
                  ))}
                </div>
              )}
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

function fileName(title: string) {
  return `${title.replace(/[^A-Za-z0-9]/g, "")}.java`;
}
