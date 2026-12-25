import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CheckIcon, LockSimpleIcon } from "@phosphor-icons/react";
import { cn } from "@/lib/cn";
import { roadmapCount } from "@/data/leetcode";
import type { Pattern } from "@/data/types";

/**
 * Journey map.
 *
 * Performance notes, because this is the page most likely to get slow:
 * - pan and zoom write a CSS transform to a ref'd node. No React state is
 *   touched while the pointer is down, so there are zero re-renders per frame.
 * - edges are one static SVG in map space, transformed by the same parent, so
 *   panning never re-lays-out the path geometry.
 * - nodes are plain absolutely-positioned divs. 15 nodes today, and the layout
 *   cost stays flat because nothing re-measures on transform.
 */

const NODE_W = 168;
const NODE_H = 72;
const MIN_SCALE = 0.45;
const MAX_SCALE = 1.6;

interface Props {
  patterns: Pattern[];
  onOpen: (pattern: Pattern) => void;
}

export function RoadmapMap({ patterns, onOpen }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const view = useRef({ x: 40, y: 20, scale: 1 });
  const drag = useRef<{ active: boolean; startX: number; startY: number; originX: number; originY: number }>({
    active: false,
    startX: 0,
    startY: 0,
    originX: 0,
    originY: 0,
  });
  const [hovered, setHovered] = useState<Pattern | null>(null);
  const [zoomLabel, setZoomLabel] = useState(100);

  const bounds = useMemo(() => {
    const xs = patterns.map((p) => p.x);
    const ys = patterns.map((p) => p.y);
    return {
      w: Math.max(...xs) + NODE_W + 160,
      h: Math.max(...ys) + NODE_H + 160,
    };
  }, [patterns]);

  const apply = useCallback(() => {
    const el = stageRef.current;
    if (!el) return;
    const { x, y, scale } = view.current;
    el.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${scale})`;
  }, []);

  /**
   * Fit the whole graph on first paint and on resize, so nobody has to hunt for
   * the far end of the map. Measured once per resize, never per frame.
   */
  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;

    const fit = () => {
      const { width, height } = wrap.getBoundingClientRect();
      if (!width || !height) return;
      const pad = 48;
      const scale = Math.min(
        MAX_SCALE,
        Math.max(MIN_SCALE, Math.min((width - pad * 2) / bounds.w, (height - pad * 2) / bounds.h)),
      );
      view.current = {
        scale,
        x: (width - bounds.w * scale) / 2,
        y: (height - bounds.h * scale) / 2,
      };
      apply();
      setZoomLabel(Math.round(scale * 100));
    };

    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(wrap);
    return () => observer.disconnect();
  }, [apply, bounds.w, bounds.h]);

  const onPointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest("[data-node]")) return;
    drag.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      originX: view.current.x,
      originY: view.current.y,
    };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    wrapRef.current?.classList.add("cursor-grabbing");
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!drag.current.active) return;
    view.current.x = drag.current.originX + (e.clientX - drag.current.startX);
    view.current.y = drag.current.originY + (e.clientY - drag.current.startY);
    apply();
  };

  const endDrag = () => {
    drag.current.active = false;
    wrapRef.current?.classList.remove("cursor-grabbing");
  };

  const onWheel = (e: React.WheelEvent) => {
    if (!e.ctrlKey && !e.metaKey) {
      // plain wheel pans, which is what people expect inside a page
      view.current.x -= e.deltaX;
      view.current.y -= e.deltaY;
      apply();
      return;
    }
    zoomAt(e.clientX, e.clientY, e.deltaY < 0 ? 1.08 : 0.92);
  };

  function zoomAt(clientX: number, clientY: number, factor: number) {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const rect = wrap.getBoundingClientRect();
    const px = clientX - rect.left;
    const py = clientY - rect.top;
    const next = Math.min(MAX_SCALE, Math.max(MIN_SCALE, view.current.scale * factor));
    const ratio = next / view.current.scale;
    view.current.x = px - (px - view.current.x) * ratio;
    view.current.y = py - (py - view.current.y) * ratio;
    view.current.scale = next;
    apply();
    setZoomLabel(Math.round(next * 100));
  }

  function reset() {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const { width, height } = wrap.getBoundingClientRect();
    const pad = 48;
    const scale = Math.min(
      MAX_SCALE,
      Math.max(MIN_SCALE, Math.min((width - pad * 2) / bounds.w, (height - pad * 2) / bounds.h)),
    );
    view.current = {
      scale,
      x: (width - bounds.w * scale) / 2,
      y: (height - bounds.h * scale) / 2,
    };
    apply();
    setZoomLabel(Math.round(scale * 100));
  }

  const edges = useMemo(() => {
    const byId = new Map(patterns.map((p) => [p.id, p]));
    const list: { d: string; done: boolean; key: string }[] = [];
    for (const p of patterns) {
      for (const reqId of p.requires) {
        const from = byId.get(reqId);
        if (!from) continue;
        const x1 = from.x + NODE_W;
        const y1 = from.y + NODE_H / 2;
        const x2 = p.x;
        const y2 = p.y + NODE_H / 2;
        const mid = (x1 + x2) / 2;
        list.push({
          key: `${from.id}-${p.id}`,
          d: `M ${x1} ${y1} C ${mid} ${y1}, ${mid} ${y2}, ${x2} ${y2}`,
          done: from.status === "MASTERED",
        });
      }
    }
    return list;
  }, [patterns]);

  return (
    <div
      ref={wrapRef}
      className="relative h-full w-full cursor-grab touch-none overflow-hidden rounded-md border border-line-strong bg-surface select-none"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onWheel={onWheel}
    >
      {/* static dotted ground, painted once */}
      <div
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{
          backgroundImage: "radial-gradient(var(--color-line) 1px, transparent 1px)",
          backgroundSize: "26px 26px",
        }}
      />

      <div
        ref={stageRef}
        className="absolute top-0 left-0 origin-top-left will-change-transform"
        style={{ width: bounds.w, height: bounds.h }}
      >
        <svg
          width={bounds.w}
          height={bounds.h}
          className="pointer-events-none absolute top-0 left-0"
          aria-hidden
        >
          {edges.map((e) => (
            <path
              key={e.key}
              d={e.d}
              fill="none"
              strokeWidth={e.done ? 1.75 : 1.25}
              stroke={e.done ? "var(--color-accent)" : "var(--color-control)"}
              strokeOpacity={e.done ? 0.55 : 1}
              strokeDasharray={e.done ? undefined : "4 5"}
            />
          ))}
        </svg>

        {patterns.map((p) => (
          <Node
            key={p.id}
            pattern={p}
            onOpen={() => onOpen(p)}
            onHover={setHovered}
          />
        ))}
      </div>

      <MapControls zoom={zoomLabel} onZoom={(f) => {
        const r = wrapRef.current?.getBoundingClientRect();
        if (r) zoomAt(r.left + r.width / 2, r.top + r.height / 2, f);
      }} onReset={reset} />

      {hovered && <HoverCard pattern={hovered} />}
    </div>
  );
}

function Node({
  pattern,
  onOpen,
  onHover,
}: {
  pattern: Pattern;
  onOpen: () => void;
  onHover: (p: Pattern | null) => void;
}) {
  const locked = pattern.status === "LOCKED";
  const done = pattern.status === "MASTERED";
  const current = pattern.status === "IN_PROGRESS";
  const pct = pattern.total ? pattern.solved / pattern.total : 0;

  return (
    <div
      data-node
      role="button"
      tabIndex={locked ? -1 : 0}
      aria-disabled={locked}
      onClick={() => !locked && onOpen()}
      onKeyDown={(e) => {
        if (!locked && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          onOpen();
        }
      }}
      onMouseEnter={() => onHover(pattern)}
      onMouseLeave={() => onHover(null)}
      className={cn(
        "absolute flex flex-col justify-between rounded-md border p-3 transition-colors duration-150",
        locked
          ? "cursor-not-allowed border-line bg-panel/40 text-dim"
          : "cursor-pointer bg-panel hover:border-control-hi",
        done && "border-accent/35",
        current && "border-accent shadow-[0_0_0_3px_var(--color-accent-weak)]",
        !done && !current && !locked && "border-line-strong",
      )}
      style={{ left: pattern.x, top: pattern.y, width: NODE_W, height: NODE_H }}
    >
      <div className="flex items-start justify-between gap-2">
        <span
          className={cn(
            "text-[13px] leading-tight font-semibold",
            locked ? "text-dim" : current ? "text-text-hi" : "text-text",
          )}
        >
          {pattern.name}
        </span>
        {done && <CheckIcon size={13} weight="bold" className="mt-0.5 shrink-0 text-accent" />}
        {locked && <LockSimpleIcon size={12} className="mt-0.5 shrink-0 text-dim" />}
      </div>

      <div className="flex items-center gap-2">
        <div className="h-0.5 flex-1 bg-line">
          <div
            className={cn("h-full", done ? "bg-accent/60" : "bg-accent")}
            style={{ width: `${pct * 100}%` }}
          />
        </div>
        <span className={cn("num text-[10.5px]", locked ? "text-dim" : "text-faint")}>
          {roadmapCount(pattern.id)} questions
        </span>
      </div>
    </div>
  );
}

function HoverCard({ pattern }: { pattern: Pattern }) {
  return (
    <div className="pointer-events-none absolute bottom-3 left-3 max-w-xs rounded-md border border-line-strong bg-raised px-3.5 py-3">
      <p className="text-[13px] font-semibold text-text-hi">{pattern.name}</p>
      <p className="mt-1 text-[12px] leading-relaxed text-muted">{pattern.blurb}</p>
      <p className="num mt-2 text-[11px] text-faint">
        {pattern.status === "LOCKED"
          ? "Locked - finish the pattern before it"
          : `${pattern.solved} of ${pattern.total} graded solved`}
        {pattern.milestone && ` · ${pattern.milestone}`}
      </p>
    </div>
  );
}

function MapControls({
  zoom,
  onZoom,
  onReset,
}: {
  zoom: number;
  onZoom: (factor: number) => void;
  onReset: () => void;
}) {
  return (
    <div className="absolute top-3 right-3 flex items-center gap-1 rounded-md border border-line-strong bg-panel p-1">
      <button
        onClick={() => onZoom(0.85)}
        className="grid size-7 place-items-center rounded-sm text-muted transition-colors hover:bg-raised hover:text-text"
        aria-label="Zoom out"
      >
        &minus;
      </button>
      <button
        onClick={onReset}
        className="num min-w-12 rounded-sm px-1 py-1 text-[11px] text-muted transition-colors hover:bg-raised hover:text-text"
        aria-label="Reset view"
      >
        {zoom}%
      </button>
      <button
        onClick={() => onZoom(1.18)}
        className="grid size-7 place-items-center rounded-sm text-muted transition-colors hover:bg-raised hover:text-text"
        aria-label="Zoom in"
      >
        +
      </button>
    </div>
  );
}
