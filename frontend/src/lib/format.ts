export function compact(n: number): string {
  return new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(n);
}

export function thousands(n: number): string {
  return new Intl.NumberFormat("en").format(n);
}

export function relativeTime(iso: string): string {
  const then = new Date(iso).getTime();
  const diffMin = Math.round((then - Date.now()) / 60000);
  const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  const abs = Math.abs(diffMin);
  if (abs < 60) return rtf.format(diffMin, "minute");
  if (abs < 60 * 24) return rtf.format(Math.round(diffMin / 60), "hour");
  return rtf.format(Math.round(diffMin / (60 * 24)), "day");
}

export function dateTime(iso: string): string {
  return new Date(iso).toLocaleString("en", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function duration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  if (minutes % 60 === 0) return `${minutes / 60} hr`;
  if (minutes >= 1440) return `${Math.round(minutes / 1440)} days`;
  return `${Math.floor(minutes / 60)} hr ${minutes % 60} min`;
}

export function clock(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

/** Contest clock: "5:09" or "1:05:09". */
export function clockTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}` : `${m}:${String(r).padStart(2, "0")}`;
}

/** A rating as chess sites show it: "1500?" while still provisional. */
export function ratingLabel(rating: number, provisional: boolean): string {
  return `${rating}${provisional ? "?" : ""}`;
}

/** "+12", "−8" or "±0" */
export function signed(n: number): string {
  return n > 0 ? `+${n}` : n < 0 ? `\u2212${-n}` : "\u00b10";
}
