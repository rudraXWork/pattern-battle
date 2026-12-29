import { useEffect, useRef } from "react";
import { useAppState } from "@/data/store";

const KEYS = ["(", ")", "{", "}", "[", "]", ";", ":", "=", "<", ">", "+", "-", "*", "/", "%", "&", "|", "!", '"', "'", ",", ".", "_", "#"];
// Phone keyboards swap in typographic punctuation, which no compiler accepts.
const plain = (text: string) => text.replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/\u2014/g, "--");

/**
 * Code editor for touch screens. Monaco does not support mobile browsers, so this is a native
 * textarea: the phone's own selection, paste and undo work, and a key row supplies the symbols
 * that are buried in phone keyboards.
 */
export function TouchEditor({ value, onChange, label }: { value: string; onChange: (next: string) => void; label: string }) {
  const { preferences } = useAppState();
  const area = useRef<HTMLTextAreaElement>(null);
  const gutter = useRef<HTMLDivElement>(null);
  const indent = " ".repeat(preferences.editorTabSize);
  const lines = value.split("\n").length;

  // execCommand is the one way to edit a textarea that keeps the browser's undo history.
  function insert(text: string) {
    const el = area.current!;
    el.focus();
    if (document.execCommand("insertText", false, text)) return;
    el.setRangeText(text, el.selectionStart, el.selectionEnd, "end");
    onChange(el.value);
  }
  function move(by: number) {
    const el = area.current!;
    el.focus();
    const at = Math.max(0, Math.min(el.value.length, (by < 0 ? el.selectionStart : el.selectionEnd) + by));
    el.setSelectionRange(at, at);
  }

  const insertRef = useRef(insert);
  insertRef.current = insert;
  useEffect(() => {
    const el = area.current!;
    function before(e: InputEvent) {
      if (!e.cancelable || e.isComposing) return;
      if (e.inputType === "insertLineBreak") {
        const line = el.value.slice(el.value.lastIndexOf("\n", el.selectionStart - 1) + 1, el.selectionStart);
        const lead = line.match(/^[ \t]*/)![0] + (/[{:([]\s*$/.test(line) ? indent : "");
        if (!lead) return;
        e.preventDefault();
        insertRef.current("\n" + lead);
      } else if (e.inputType === "insertText" && e.data && plain(e.data) !== e.data) {
        e.preventDefault();
        insertRef.current(plain(e.data));
      }
    }
    el.addEventListener("beforeinput", before);
    return () => el.removeEventListener("beforeinput", before);
  }, [indent]);

  const key = "num grid h-10 min-w-10 shrink-0 place-items-center rounded-sm border border-control bg-panel px-2 text-[15px] text-text active:bg-raised";
  // Keeping the mouse event from moving focus stops the phone keyboard closing on every tap.
  const hold = (e: React.MouseEvent) => e.preventDefault();
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex shrink-0 gap-1.5 overflow-x-auto border-b border-line px-2 py-1.5 [scrollbar-width:none]" role="toolbar" aria-label="Code keys" onMouseDown={hold}>
        <button type="button" className={key} onClick={() => insert(indent)}>Tab</button>
        <button type="button" className={key} aria-label="Move left" onClick={() => move(-1)}>&larr;</button>
        <button type="button" className={key} aria-label="Move right" onClick={() => move(1)}>&rarr;</button>
        {KEYS.map((k) => <button type="button" key={k} className={key} onClick={() => insert(k)}>{k}</button>)}
      </div>
      <div className="num flex min-h-0 flex-1 text-[16px] leading-[1.6]">
        <div ref={gutter} aria-hidden className="shrink-0 overflow-hidden py-3 pr-2 pl-2 text-right text-faint select-none">
          {Array.from({ length: lines }, (_, i) => <div key={i}>{i + 1}</div>)}
          <div className="h-10" />
        </div>
        <textarea
          ref={area}
          aria-label={label}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onScroll={(e) => { gutter.current!.scrollTop = e.currentTarget.scrollTop; }}
          wrap="off"
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          className="min-w-0 flex-1 resize-none overflow-auto bg-bg px-3 py-3 whitespace-pre text-text outline-none"
          style={{ tabSize: preferences.editorTabSize }}
        />
      </div>
    </div>
  );
}
