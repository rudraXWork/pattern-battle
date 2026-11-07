import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { DownloadSimpleIcon, PauseIcon, PlayIcon, ProjectorScreenIcon, SealCheckIcon, StopIcon } from "@phosphor-icons/react";
import { Page, PageHeader } from "@/components/layout/AppShell";
import { Button, ButtonLink, EmptyState, ErrorState, Input, Modal, Panel, Skeleton, Tabs, VerdictLabel } from "@/components/ui";
import { ContestStateBadge, StandingsTable, useContestClock } from "@/components/domain/EventStandings";
import { useEvent } from "./EventDetail";
import { api } from "@/data/api";
import { clockTime, relativeTime } from "@/lib/format";
import { cn } from "@/lib/cn";
import type { EventDetail, EventParticipant, Problem, RegistrationStatus, Submission } from "@/data/types";

type Confirm = { title: string; body: string; action: (reason: string) => Promise<unknown>; danger?: boolean; reason?: boolean };

const statusTone: Record<RegistrationStatus, string> = {
  PENDING: "text-warn", APPROVED: "text-success", REMOVED: "text-muted", DISQUALIFIED: "text-danger",
};

export function EventManage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const { event, setEvent, standings, error, refresh } = useEvent(id);
  const [participants, setParticipants] = useState<EventParticipant[] | null>(null);
  const [tab, setTab] = useState<"participants" | "standings" | "setup">("participants");
  const [busy, setBusy] = useState("");
  const [actionError, setActionError] = useState("");
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  const clock = useContestClock(event?.contest);

  const loadParticipants = () => api.getEventParticipants(id).then(setParticipants).catch((err) => setActionError(err.message));
  useEffect(() => {
    void loadParticipants();
    const t = setInterval(() => void loadParticipants(), 5000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (error && !event) return <Page><ErrorState body={error} onRetry={() => void refresh()} /></Page>;
  if (!event) return <Page><Skeleton className="h-40" /></Page>;
  if (!event.isOrganizer) return <Page><EmptyState title="Only the organizer can manage this event" action={<ButtonLink to={`/events/${id}`}>Back to the event</ButtonLink>} /></Page>;
  if (!event.contest) return <Page><EmptyState title="This event has no questions" body="Add questions when you create a contest to run it here." /></Page>;
  const contest = event.contest;
  const state = contest.state;

  async function run(label: string, fn: () => Promise<EventDetail | void>) {
    setBusy(label); setActionError("");
    try { const next = await fn(); if (next) setEvent(next); await Promise.all([refresh(), loadParticipants()]); }
    catch (err) { setActionError(err instanceof Error ? err.message : "That did not work."); }
    finally { setBusy(""); }
  }
  const act = (action: Parameters<typeof api.eventAction>[1], payload?: { minutes: number }) => run(action, () => api.eventAction(id, action, payload));
  const pendingCount = participants?.filter((p) => p.status === "PENDING").length ?? 0;
  const approvedCount = participants?.filter((p) => p.status === "APPROVED").length ?? 0;
  const judging = standings?.rows.reduce((n, r) => n + r.cells.reduce((m, c) => m + c.pending, 0), 0) ?? 0;

  return (
    <Page>
      <PageHeader
        title={`Manage · ${event.title}`}
        subtitle={`${approvedCount} approved${pendingCount ? ` · ${pendingCount} waiting for approval` : ""} · ${event.seats} seats`}
        action={<div className="flex gap-2">
          <ButtonLink to={`/events/${id}`} variant="secondary">Participant view</ButtonLink>
          <ButtonLink to={`/events/${id}/projector`} icon={<ProjectorScreenIcon size={14} />}>Open projector</ButtonLink>
        </div>}
      />
      {actionError && <p role="alert" className="mb-3 text-sm text-danger">{actionError}</p>}

      <Panel className="mb-4">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <ContestStateBadge state={state} />
          <div>
            <p className="num text-3xl font-semibold text-text-hi">{state === "SCHEDULED" ? clockTime(contest.totalSec) : clockTime(clock.remainingSec)}</p>
            <p className="text-xs text-muted">{state === "SCHEDULED" ? "contest length" : `remaining · ${clockTime(clock.elapsedSec)} elapsed${contest.extraMin ? ` · +${contest.extraMin} min added` : ""}`}</p>
          </div>
          {contest.freezeStartSec !== null && <p className={cn("text-[13px]", clock.frozen ? "text-warn" : "text-muted")}>{clock.frozen ? "Leaderboard frozen for participants" : `Freezes at ${clockTime(contest.freezeStartSec)}`}</p>}
          <div className="ml-auto flex flex-wrap gap-2">
            {state === "SCHEDULED" && <Button variant="danger" loading={busy === "cancel"} onClick={() => setConfirm({ title: "Cancel this event?", body: "The event and its registrations are deleted, registrants are notified, and its questions go back to practice. This cannot be undone.", danger: true, action: async () => { setBusy("cancel"); try { await api.cancelEvent(id); navigate("/events"); } catch (err) { setActionError(err instanceof Error ? err.message : "Could not cancel the event."); setBusy(""); } } })}>Cancel event</Button>}
            {state === "SCHEDULED" && <Button icon={<PlayIcon size={14} weight="fill" />} loading={busy === "start"} disabled={!approvedCount} onClick={() => setConfirm({ title: "Start the contest?", body: `${approvedCount} approved participants get the questions immediately. Questions and rules lock, and registration closes.`, action: () => act("start") })}>Start contest</Button>}
            {state === "LIVE" && <Button variant="secondary" icon={<PauseIcon size={14} weight="fill" />} loading={busy === "pause"} onClick={() => void act("pause")}>Pause</Button>}
            {state === "PAUSED" && <Button icon={<PlayIcon size={14} weight="fill" />} loading={busy === "resume"} onClick={() => void act("resume")}>Resume</Button>}
            {(state === "LIVE" || state === "PAUSED") && <>
              <Button variant="secondary" loading={busy === "extend"} onClick={() => void act("extend", { minutes: 5 })}>+5 min</Button>
              <Button variant="secondary" loading={busy === "extend"} onClick={() => void act("extend", { minutes: 15 })}>+15 min</Button>
              <Button variant="secondary" icon={<StopIcon size={14} weight="fill" />} onClick={() => setConfirm({ title: "End the contest now?", body: "Submissions close immediately. Anything already submitted is still judged.", danger: true, action: () => act("end") })}>End now</Button>
            </>}
            {state === "ENDED" && <Button icon={<SealCheckIcon size={14} />} loading={busy === "confirm"} disabled={judging > 0} onClick={() => setConfirm({ title: "Confirm the final results?", body: "Check the standings and disqualifications first. After confirming, participants can no longer be changed. Results stay hidden from participants until you publish them or run the projector reveal.", action: () => act("confirm") })}>{judging ? `Judging ${judging}…` : "Confirm results"}</Button>}
            {state === "CONFIRMED" && <>
              <ButtonLink to={`/events/${id}/projector`} icon={<ProjectorScreenIcon size={14} />}>Reveal on projector</ButtonLink>
              <Button variant="secondary" loading={busy === "publish"} onClick={() => setConfirm({ title: "Publish without the reveal?", body: "Everyone sees the final standings and winners right away.", action: () => act("publish") })}>Publish now</Button>
            </>}
            {state !== "SCHEDULED" && <Button variant="secondary" icon={<DownloadSimpleIcon size={14} />} loading={busy === "export"} onClick={() => void run("export", () => api.exportEvent(id))}>Export CSV</Button>}
          </div>
        </div>
        {state === "ENDED" && <p className="mt-3 text-[13px] text-text">Review the standings below, disqualify anyone if needed, then confirm. Participants still see the frozen leaderboard.</p>}
        {state === "PUBLISHED" && <p className="mt-3 text-[13px] text-text">Results are published. Participants were notified.</p>}
      </Panel>

      <Tabs
        value={tab}
        onChange={setTab}
        className="mb-4"
        options={[
          { value: "participants", label: "Participants", count: participants?.length },
          { value: "standings", label: "Live standings" },
          ...(state === "SCHEDULED" ? [{ value: "setup" as const, label: "Questions and rules" }] : []),
        ]}
      />

      {tab === "participants" && <Participants eventId={id} event={event} list={participants} busy={busy} onAction={(p, status) => {
        if (status === "DISQUALIFIED") return setConfirm({ title: `Disqualify ${p.name}?`, body: "They drop to the bottom of the standings without a rank and can no longer submit. You can reinstate them until results are confirmed.", danger: true, reason: true, action: (reason) => run("p", () => api.setParticipantStatus(id, p.id, "DISQUALIFIED", reason)) });
        if (status === "REMOVED") return setConfirm({ title: `Remove ${p.name}?`, body: "Their seat is freed. They cannot register again for this event.", danger: true, action: () => run("p", () => api.setParticipantStatus(id, p.id, "REMOVED")) });
        void run("p", () => api.setParticipantStatus(id, p.id, status));
      }} />}
      {tab === "standings" && <Panel>{standings ? <StandingsTable standings={standings} /> : <Skeleton className="h-40" />}<p className="mt-3 text-xs text-muted">You see every result as it happens, including the freeze. Participants see the frozen view.</p></Panel>}
      {tab === "setup" && state === "SCHEDULED" && <Setup event={event} onSaved={(next) => { setEvent(next); void refresh(); }} />}

      <ConfirmDialog confirm={confirm} onClose={() => setConfirm(null)} />
    </Page>
  );
}

function ConfirmDialog({ confirm, onClose }: { confirm: Confirm | null; onClose: () => void }) {
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { setReason(""); }, [confirm]);
  if (!confirm) return null;
  return (
    <Modal open onClose={onClose} title={confirm.title} description={confirm.body} footer={<>
      <Button variant="ghost" onClick={onClose}>Cancel</Button>
      <Button variant={confirm.danger ? "danger" : "primary"} loading={busy} disabled={confirm.reason && reason.trim().length < 3} onClick={async () => { setBusy(true); await confirm.action(reason.trim()); setBusy(false); onClose(); }}>Confirm</Button>
    </>}>
      {confirm.reason ? <Input label="Reason (shown to the participant)" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Shared code with another participant" maxLength={300} autoFocus /> : <span />}
    </Modal>
  );
}

function Participants({ eventId, event, list, busy, onAction }: { eventId: string; event: EventDetail; list: EventParticipant[] | null; busy: string; onAction: (p: EventParticipant, status: "APPROVED" | "REMOVED" | "DISQUALIFIED") => void }) {
  const [open, setOpen] = useState<string | null>(null);
  const state = event.contest!.state;
  const locked = state === "CONFIRMED" || state === "PUBLISHED";
  const started = state !== "SCHEDULED";
  const problems = event.contest!.problems;
  if (!list) return <Skeleton className="h-40" />;
  if (!list.length) return <Panel><EmptyState title="No registrations yet" body="Share the event page. Registrations appear here as they come in." /></Panel>;
  return (
    <Panel flush className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="text-xs text-muted"><tr><th className="p-3">Participant</th><th className="p-3">Status</th><th className="p-3 text-right">Rank</th><th className="p-3 text-right">Score</th><th className="p-3">Registered</th><th className="p-3 text-right">Actions</th></tr></thead>
        <tbody>
          {list.map((p) => (
            <ParticipantRow key={p.id} p={p} eventId={eventId} problems={problems} expanded={open === p.id} onToggle={() => setOpen(open === p.id ? null : p.id)}>
              {!locked && p.status === "PENDING" && state !== "ENDED" && <Button size="sm" disabled={!!busy} onClick={() => onAction(p, "APPROVED")}>Approve</Button>}
              {!locked && (p.status === "PENDING" || (p.status === "APPROVED" && !started)) && <Button size="sm" variant="ghost" disabled={!!busy} onClick={() => onAction(p, "REMOVED")}>Remove</Button>}
              {!locked && p.status === "REMOVED" && !started && <Button size="sm" variant="ghost" disabled={!!busy} onClick={() => onAction(p, "APPROVED")}>Restore</Button>}
              {!locked && p.status === "APPROVED" && started && <Button size="sm" variant="ghost" disabled={!!busy} onClick={() => onAction(p, "DISQUALIFIED")}>Disqualify</Button>}
              {!locked && p.status === "DISQUALIFIED" && <Button size="sm" variant="ghost" disabled={!!busy} onClick={() => onAction(p, "APPROVED")}>Reinstate</Button>}
            </ParticipantRow>
          ))}
        </tbody>
      </table>
    </Panel>
  );
}

function ParticipantRow({ p, eventId, problems, expanded, onToggle, children }: { p: EventParticipant; eventId: string; problems: { id: string; title: string; points: number }[]; expanded: boolean; onToggle: () => void; children: React.ReactNode }) {
  const [subs, setSubs] = useState<(Submission & { eventSec: number | null })[] | null>(null);
  useEffect(() => { if (expanded) void api.getParticipantSubmissions(eventId, p.id).then(setSubs).catch(() => setSubs([])); }, [expanded, eventId, p.id]);
  return (
    <>
      <tr className="border-t border-line">
        <td className="p-3"><button onClick={onToggle} className="text-left hover:text-accent" aria-expanded={expanded}><span className="font-medium">{p.name}</span><span className="block text-[11px] text-muted">@{p.handle}{p.college ? ` · ${p.college}` : ""}</span></button><a href={`mailto:${p.email}`} className="block text-[11px] text-muted hover:text-accent">{p.email}</a></td>
        <td className={cn("p-3 text-xs font-medium", statusTone[p.status])}>{p.status.toLowerCase()}{p.reason ? <span className="block font-normal text-muted">{p.reason}</span> : null}</td>
        <td className="num p-3 text-right">{p.status === "DISQUALIFIED" ? "DQ" : p.rank ?? "—"}</td>
        <td className="num p-3 text-right">{p.score}</td>
        <td className="p-3 text-xs text-muted">{relativeTime(p.registeredAt)}</td>
        <td className="p-3"><div className="flex justify-end gap-1.5">{children}<Button size="sm" variant="ghost" onClick={onToggle}>{expanded ? "Hide record" : "Record"}</Button></div></td>
      </tr>
      {expanded && (
        <tr><td colSpan={6} className="bg-surface p-4">
          <div className="mb-3 flex flex-wrap gap-3">
            {problems.map((q, i) => {
              const c = p.cells.find((x) => x.problemId === q.id);
              return <div key={q.id} className="rounded-sm border border-line px-3 py-2 text-xs"><span className="text-muted">Q{i + 1} {q.title}</span><span className={cn("num ml-2 font-semibold", c?.solvedSec != null ? "text-success" : "text-muted")}>{c?.solvedSec != null ? `solved ${clockTime(c.solvedSec)}` : "unsolved"}</span><span className="num ml-2 text-muted">{c?.attempts ?? 0} tries</span></div>;
            })}
          </div>
          {!subs ? <Skeleton className="h-16" /> : !subs.length ? <p className="text-xs text-muted">No submissions.</p> : subs.filter((s) => s.mode !== "SAMPLES").map((s) => (
            <details key={s.id} className="rule py-2 text-xs">
              <summary className="flex cursor-pointer flex-wrap items-center gap-3"><span className="num text-muted">{s.eventSec != null ? clockTime(s.eventSec) : ""}</span><span>{s.problemTitle}</span><VerdictLabel value={s.verdict} /><span className="num text-muted">{s.language}</span></summary>
              <pre className="mt-2 max-h-56 overflow-auto whitespace-pre-wrap rounded-sm bg-bg p-3">{s.sourceCode}</pre>
            </details>
          ))}
        </td></tr>
      )}
    </>
  );
}

function Setup({ event, onSaved }: { event: EventDetail; onSaved: (e: EventDetail) => void }) {
  const contest = event.contest!;
  const [bank, setBank] = useState<Problem[]>([]);
  const [chosen, setChosen] = useState(() => contest.problems.map((p) => ({ id: p.id, points: p.points })));
  const [freezeMin, setFreezeMin] = useState(String(contest.freezeMin));
  const [requireApproval, setRequireApproval] = useState(contest.requireApproval);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => { void api.getProblems().then((all) => setBank(all.filter((p) => p.source === "OWN"))); }, []);
  async function save() {
    setSaving(true); setError("");
    try { onSaved(await api.setEventConfig(event.id, { problems: chosen, freezeMin: Number(freezeMin) || 0, requireApproval })); }
    catch (err) { setError(err instanceof Error ? err.message : "Could not save."); }
    finally { setSaving(false); }
  }
  return (
    <Panel className="flex max-w-2xl flex-col gap-4">
      <div>
        <p className="mb-2 text-sm font-medium text-text-hi">Questions</p>
        <p className="mb-3 text-xs text-muted">Only graded questions with hidden tests can be used. Points default by difficulty (100 / 200 / 300).</p>
        {bank.map((p) => {
          const pick = chosen.find((c) => c.id === p.id);
          return (
            <label key={p.id} className="rule flex items-center gap-3 py-2 text-sm">
              <input type="checkbox" checked={!!pick} onChange={(e) => setChosen(e.target.checked ? [...chosen, { id: p.id, points: { EASY: 100, MEDIUM: 200, HARD: 300 }[p.difficulty] }] : chosen.filter((c) => c.id !== p.id))} className="h-4 w-4 accent-[var(--color-accent)]" />
              <span className="flex-1">{p.title} <span className="text-xs text-muted">· {p.difficulty.toLowerCase()} · {p.patternName}</span></span>
              {pick && <input type="number" min={1} max={10000} value={pick.points} aria-label={`Points for ${p.title}`} onChange={(e) => setChosen(chosen.map((c) => c.id === p.id ? { ...c, points: Number(e.target.value) } : c))} className="num h-8 w-20 rounded-sm border border-control bg-surface px-2 text-right" />}
            </label>
          );
        })}
      </div>
      <Input label="Freeze the leaderboard for the last (minutes)" type="number" min={0} value={freezeMin} onChange={(e) => setFreezeMin(e.target.value)} helper="0 turns the freeze off. Participants see ? for anything submitted after the freeze until you reveal the results." />
      <label className="flex items-start gap-3 text-sm"><input type="checkbox" checked={requireApproval} onChange={(e) => setRequireApproval(e.target.checked)} className="mt-1 h-4 w-4 accent-[var(--color-accent)]" /><span>Approve each registration<span className="block text-xs text-muted">Registrations wait for you in Participants before they can compete.</span></span></label>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      <div><Button loading={saving} disabled={!chosen.length} onClick={() => void save()}>Save</Button></div>
    </Panel>
  );
}
