import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { CalendarBlankIcon, TicketIcon, UsersIcon } from "@phosphor-icons/react";
import { Page, PageHeader } from "@/components/layout/AppShell";
import {
  Button,
  EmptyState,
  Field,
  Input,
  Modal,
  Panel,
  ProgressLine,
  Segmented,
  Select,
  Tag,
  Textarea,
} from "@/components/ui";
import { api } from "@/data/api";
import { useAppState } from "@/data/store";
import { cn } from "@/lib/cn";
import { dateTime, duration, relativeTime } from "@/lib/format";
import type { EventKind, OrgEvent, Problem } from "@/data/types";

const kindLabel: Record<EventKind, string> = {
  CONTEST: "Contest",
  HACKATHON: "Hackathon",
  WORKSHOP: "Workshop",
  DSA_SESSION: "DSA session",
  COMPANY_CHALLENGE: "Company challenge",
  MEETUP: "Meetup",
};

type Filter = "all" | "registered" | "contests" | "hiring";

export function Events() {
  const { events } = useAppState();
  const [filter, setFilter] = useState<Filter>("all");
  const [hostOpen, setHostOpen] = useState(false);

  const filtered = useMemo(() => {
    if (filter === "registered") return events.filter((e) => e.registered);
    if (filter === "contests") return events.filter((e) => e.kind === "CONTEST" || e.kind === "HACKATHON");
    if (filter === "hiring") return events.filter((e) => e.kind === "COMPANY_CHALLENGE");
    return events;
  }, [events, filter]);

  const featured = filtered[0];
  const rest = filtered.slice(1);

  function toggleRegister(id: string) {
    void api.setEventRegistration(id);
  }

  return (
    <Page>
      <PageHeader
        title="Events"
        subtitle="Contests, workshops and hiring challenges run by clubs, companies and communities on the platform."
        action={
          <Segmented
            value={filter}
            onChange={setFilter}
            options={[
              { value: "all", label: "All" },
              { value: "registered", label: "Registered" },
              { value: "contests", label: "Contests" },
              { value: "hiring", label: "Hiring" },
            ]}
          />
        }
      />

      {filtered.length === 0 ? (
        <Panel>
          <EmptyState
            icon={<CalendarBlankIcon size={26} />}
            title="Nothing scheduled in this view"
            body="Try another filter, or host something yourself."
            action={
              <Button size="sm" onClick={() => setHostOpen(true)}>
                Host an event
              </Button>
            }
          />
        </Panel>
      ) : (
        <div className="flex flex-col gap-6">
          {featured && <FeaturedEvent event={featured} onToggle={() => toggleRegister(featured.id)} />}

          {rest.length > 0 && (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {rest.map((e) => (
                <EventCard key={e.id} event={e} onToggle={() => toggleRegister(e.id)} />
              ))}
            </div>
          )}
        </div>
      )}

      <Panel className="mt-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-[14px] font-semibold text-text-hi">Running something yourself?</p>
            <p className="mt-1 max-w-xl text-[12.5px] leading-relaxed text-muted">
              Clubs and companies can host on the platform with their own question set, a projector
              scoreboard and exportable results.
            </p>
          </div>
          <Button variant="secondary" onClick={() => setHostOpen(true)}>
            Host an event
          </Button>
        </div>
      </Panel>

      <HostEventModal open={hostOpen} onClose={() => setHostOpen(false)} />
    </Page>
  );
}

function HostEventModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { profile } = useAppState();
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState<EventKind>("CONTEST");
  const [hostName, setHostName] = useState("");
  const [hostType, setHostType] = useState<OrgEvent["host"]["type"]>("CLUB");
  const [startsAt, setStartsAt] = useState(defaultStart());
  const [durationMin, setDurationMin] = useState("120");
  const [seats, setSeats] = useState("100");
  const [summary, setSummary] = useState("");
  const [tags, setTags] = useState("");
  const [bank, setBank] = useState<Problem[]>([]);
  const [chosen, setChosen] = useState<string[]>([]);
  const [freezeMin, setFreezeMin] = useState("15");
  const [requireApproval, setRequireApproval] = useState(false);
  const navigate = useNavigate();
  const runsCode = kind === "CONTEST" || kind === "HACKATHON" || kind === "COMPANY_CHALLENGE";
  useEffect(() => {
    if (open && !bank.length) void api.getProblems().then((all) => setBank(all.filter((p) => p.source === "OWN"))).catch(() => {});
  }, [open, bank.length]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  function reset() {
    setTitle("");
    setSummary("");
    setTags("");
    setChosen([]);
    setErrors({});
  }

  async function create() {
    const next: Record<string, string> = {};
    if (title.trim().length < 8) next.title = "Give the event a title people can recognise.";
    if (summary.trim().length < 20) next.summary = "Say what happens, in a sentence or two.";
    if (!startsAt) next.startsAt = "Pick a start date and time.";
    if (Number(seats) < 2) next.seats = "At least two seats.";
    if (runsCode && chosen.length && Number(freezeMin) >= Number(durationMin)) next.freezeMin = "The freeze must be shorter than the contest.";
    setErrors(next);
    if (Object.keys(next).length) return;

    setSaving(true);
    try { const created = await api.createEvent({
      title: title.trim(),
      kind,
      host: {
        name: hostName.trim() || profile.displayName,
        type: hostType,
        initials: initialsOf(hostName.trim() || profile.displayName),
      },
      startsAt: new Date(startsAt).toISOString(),
      durationMin: Number(durationMin),
      seats: Number(seats),
      summary: summary.trim(),
      tags: tags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 5),
      ...(runsCode && chosen.length ? { problems: chosen.map((id) => ({ id })), freezeMin: Number(freezeMin) || 0, requireApproval } : {}),
    });
    reset();
    onClose();
    if (runsCode && chosen.length) navigate(`/events/${created.id}/manage`);
    } catch (err) { setErrors({ title: err instanceof Error ? err.message : "Could not create event." }); }
    finally { setSaving(false); }
  }

  return (
    <Modal
      open={open}
      onClose={() => {
        reset();
        onClose();
      }}
      title="Host an event"
      description="It appears in the events list straight away. Add questions to run it as a live contest with a leaderboard, organizer controls and a projector reveal."
      width={560}
      footer={
        <>
          <Button
            variant="ghost"
            onClick={() => {
              reset();
              onClose();
            }}
          >
            Cancel
          </Button>
          <Button onClick={create} loading={saving}>
            Create event
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <Input
          label="Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Autumn Sprint: Two Pointers"
          error={errors.title}
        />

        <Field label="Type">
          <Select
            value={kind}
            onChange={(next) => next && setKind(next)}
            options={(Object.keys(kindLabel) as EventKind[]).map((k) => ({
              value: k,
              label: kindLabel[k],
            }))}
            width={512}
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Hosted by"
            value={hostName}
            onChange={(e) => setHostName(e.target.value)}
            placeholder={profile.displayName}
            helper="Your club, company or community"
          />
          <Field label="Organiser type">
            <Segmented
              value={hostType}
              onChange={setHostType}
              options={[
                { value: "CLUB", label: "Club" },
                { value: "COMPANY", label: "Company" },
                { value: "COMMUNITY", label: "Community" },
              ]}
            />
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <Input
            label="Starts"
            type="datetime-local"
            value={startsAt}
            onChange={(e) => setStartsAt(e.target.value)}
            error={errors.startsAt}
            className="sm:col-span-1"
          />
          <Input
            label="Minutes"
            type="number"
            min={15}
            value={durationMin}
            onChange={(e) => setDurationMin(e.target.value)}
          />
          <Input
            label="Seats"
            type="number"
            min={2}
            value={seats}
            onChange={(e) => setSeats(e.target.value)}
            error={errors.seats}
          />
        </div>

        <Textarea
          label="Summary"
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
          placeholder="Who it is for, what gets covered, and how it is scored."
          error={errors.summary}
        />

        {runsCode && (
          <div className="flex flex-col gap-3 rounded-sm border border-line p-3">
            <div>
              <p className="text-[13px] font-medium text-text-hi">Run it as a coding contest</p>
              <p className="text-[12px] text-muted">Pick the questions. Leave empty to list the event without running it here. Points: easy 100, medium 200, hard 300; you can change them later.</p>
            </div>
            {bank.length === 0 && <p className="text-[12px] text-muted">Loading graded questions…</p>}
            {bank.map((p) => (
              <label key={p.id} className="flex items-center gap-2.5 text-[13px] text-text">
                <input type="checkbox" checked={chosen.includes(p.id)} onChange={(e) => setChosen(e.target.checked ? [...chosen, p.id] : chosen.filter((id) => id !== p.id))} className="h-4 w-4 accent-[var(--color-accent)]" />
                {p.title}<span className="text-[11px] text-muted">{p.difficulty.toLowerCase()} · {p.patternName}</span>
              </label>
            ))}
            {chosen.length > 0 && (
              <div className="grid gap-3 sm:grid-cols-2">
                <Input label="Freeze last (minutes)" type="number" min={0} value={freezeMin} onChange={(e) => setFreezeMin(e.target.value)} error={errors.freezeMin} helper="0 for no freeze" />
                <label className="flex items-start gap-2.5 pt-6 text-[13px] text-text"><input type="checkbox" checked={requireApproval} onChange={(e) => setRequireApproval(e.target.checked)} className="mt-0.5 h-4 w-4 accent-[var(--color-accent)]" />Approve each registration</label>
              </div>
            )}
          </div>
        )}

        <Input
          label="Tags"
          value={tags}
          onChange={(e) => setTags(e.target.value)}
          placeholder="Two Pointers, Beginner friendly"
          helper="Up to five, comma separated."
        />
      </div>
    </Modal>
  );
}

function defaultStart() {
  const d = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  d.setMinutes(0, 0, 0);
  // datetime-local wants local time without a zone suffix
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function initialsOf(name: string) {
  return name
    .split(/[\s.-]+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}

/** The main button on an event card: register, or go to the contest/console depending on state. */
function EventAction({ event, onToggle, size, full }: { event: OrgEvent; onToggle: () => void; size?: "sm"; full?: boolean }) {
  const navigate = useNavigate();
  const go = () => navigate(event.isOrganizer && event.contestState ? `/events/${event.id}/manage` : `/events/${event.id}`);
  if (event.isOrganizer && event.contestState) return <Button size={size} full={full} onClick={go}>Manage</Button>;
  if (event.contestState && event.contestState !== "SCHEDULED") {
    const label = event.contestState === "PUBLISHED" ? "Results" : event.registrationStatus === "APPROVED" && (event.contestState === "LIVE" || event.contestState === "PAUSED") ? "Enter contest" : "Leaderboard";
    return <Button size={size} full={full} variant={label === "Enter contest" ? "primary" : "secondary"} onClick={go}>{label}</Button>;
  }
  // Contest registration happens on the event page, where people see what is shared with the organizer.
  if (event.contestState === "SCHEDULED" && !event.registered && event.registrationStatus !== "REMOVED") return <Button size={size} full={full} onClick={go}>Register</Button>;
  if (event.registrationStatus === "PENDING") return <Button size={size} full={full} variant="secondary" onClick={onToggle}>Pending approval · cancel</Button>;
  if (event.registrationStatus === "REMOVED") return <Button size={size} full={full} variant="secondary" disabled>Not admitted</Button>;
  return <Button size={size} full={full} variant={event.registered ? "secondary" : "primary"} onClick={onToggle}>{event.registered ? (full ? "Registered, cancel" : "Registered") : "Register"}</Button>;
}

function HostMark({ event, size = 38 }: { event: OrgEvent; size?: number }) {
  return (
    <span
      className={cn(
        "grid shrink-0 place-items-center rounded-md border font-bold",
        event.host.type === "COMPANY"
          ? "border-accent/30 bg-accent/10 text-accent"
          : "border-line-strong bg-surface text-text",
      )}
      style={{ width: size, height: size, fontSize: size * 0.34 }}
      aria-hidden
    >
      {event.host.initials}
    </span>
  );
}

function FeaturedEvent({ event, onToggle }: { event: OrgEvent; onToggle: () => void }) {
  return (
    <Panel flush className="overflow-hidden">
      <div className="grid lg:grid-cols-[1.5fr_1fr]">
        <div className="flex flex-col gap-4 p-5 lg:p-6">
          <div className="flex items-center gap-3">
            <HostMark event={event} />
            <div className="min-w-0">
              <p className="truncate text-[13px] text-text">{event.host.name}</p>
              <p className="num text-[11px] text-muted">
                {kindLabel[event.kind]} &middot; {event.host.type.toLowerCase()}
              </p>
            </div>
          </div>

          <h2 className="text-xl leading-snug font-bold tracking-[-0.01em] text-text-hi">
            <Link to={`/events/${event.id}`} className="hover:text-accent">{event.title}</Link>
          </h2>
          <p className="max-w-xl text-[13px] leading-relaxed text-muted">{event.summary}</p>

          <div className="flex flex-wrap gap-1.5">
            {event.tags.map((t) => (
              <Tag key={t}>{t}</Tag>
            ))}
          </div>
        </div>

        <div className="flex flex-col justify-between gap-5 border-line bg-surface p-5 lg:border-l lg:p-6">
          <div className="flex flex-col gap-3">
            <Detail icon={<CalendarBlankIcon size={14} />} label={dateTime(event.startsAt)} />
            <Detail icon={<TicketIcon size={14} />} label={`${duration(event.durationMin)} long`} />
            <Detail
              icon={<UsersIcon size={14} />}
              label={`${event.seatsTaken} of ${event.seats} seats taken`}
            />
            {event.prize && (
              <p className="border-t border-line pt-3 text-[12.5px] text-text">{event.prize}</p>
            )}
          </div>

          <div className="flex flex-col gap-3">
            <ProgressLine value={event.seatsTaken / event.seats} />
            <EventAction event={event} onToggle={onToggle} full />
            <p className="num text-center text-[11px] text-faint">
              {event.contestState && event.contestState !== "SCHEDULED"
                ? { LIVE: "live now", PAUSED: "paused", ENDED: "ended · results pending", CONFIRMED: "ended · results pending", PUBLISHED: "results are out" }[event.contestState]
                : `starts ${relativeTime(event.startsAt)}`}
            </p>
          </div>
        </div>
      </div>
    </Panel>
  );
}

function EventCard({ event, onToggle }: { event: OrgEvent; onToggle: () => void }) {
  return (
    <Panel className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <HostMark event={event} size={32} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[12.5px] text-text">{event.host.name}</p>
          <p className="num text-[10.5px] text-muted">{kindLabel[event.kind]}</p>
        </div>
      </div>

      <div className="flex-1">
        <h3 className="text-[14px] leading-snug font-semibold text-text-hi"><Link to={`/events/${event.id}`} className="hover:text-accent">{event.title}</Link></h3>
        <p className="mt-2 line-clamp-3 text-[12.5px] leading-relaxed text-muted">{event.summary}</p>
      </div>

      <div className="flex flex-col gap-2.5 border-t border-line pt-3.5">
        <p className="num text-[11.5px] text-muted">{dateTime(event.startsAt)}</p>
        <ProgressLine value={event.seatsTaken / event.seats} />
        <div className="flex items-center justify-between gap-3">
          <span className="num text-[11px] text-faint">
            {event.seats - event.seatsTaken} seats left
          </span>
          <EventAction event={event} onToggle={onToggle} size="sm" />
        </div>
      </div>
    </Panel>
  );
}

function Detail({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <p className="flex items-center gap-2.5 text-[12.5px] text-text">
      <span className="text-muted">{icon}</span>
      {label}
    </p>
  );
}
