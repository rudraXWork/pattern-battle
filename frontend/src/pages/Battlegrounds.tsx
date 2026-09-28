import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CopySimpleIcon, PlusIcon, SwordIcon, UsersThreeIcon } from "@phosphor-icons/react";
import { Page, PageHeader } from "@/components/layout/AppShell";
import {
  Avatar,
  Button,
  DifficultyLabel,
  EmptyState,
  Field,
  Input,
  Modal,
  Panel,
  PanelHeader,
  Segmented,
  Select,
  StatTile,
  Tag,
} from "@/components/ui";
import { api } from "@/data/api";
import { cn } from "@/lib/cn";
import type { Battle, Difficulty, Pattern } from "@/data/types";

export function Battlegrounds() {
  const navigate = useNavigate();
  const [battles, setBattles] = useState<Battle[]>([]);
  const [patterns, setPatterns] = useState<Pattern[]>([]);
  const [createOpen, setCreateOpen] = useState(false);
  const [joinCode, setJoinCode] = useState("");
  const [joinError, setJoinError] = useState("");

  useEffect(() => {
    void api.getBattles().then(setBattles);
    void api.getPatterns().then(setPatterns);
  }, []);

  function join() {
    if (!/^[A-Za-z]{4}-\d{4}$/.test(joinCode.trim())) {
      setJoinError("Room codes look like TWPT-4417.");
      return;
    }
    setJoinError("");
    navigate(`/battlegrounds/${battles[0]?.id ?? "b1"}`);
  }

  return (
    <Page>
      <PageHeader
        title="Battlegrounds"
        subtitle="Same problems, same clock, up to four people. Rooms are private and the code is the invite."
        action={
          <Button icon={<PlusIcon size={14} weight="bold" />} onClick={() => setCreateOpen(true)}>
            Create room
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="flex flex-col gap-6">
          <Panel flush>
            <PanelHeader title="Your rooms" />
            {battles.length === 0 ? (
              <EmptyState
                icon={<SwordIcon size={26} />}
                title="No rooms yet"
                body="Create one and send the code to up to three friends. Everyone gets the same unseen problems at the same moment."
                action={<Button size="sm" onClick={() => setCreateOpen(true)}>Create room</Button>}
              />
            ) : (
              battles.map((b) => (
                <button
                  key={b.id}
                  onClick={() => navigate(`/battlegrounds/${b.id}`)}
                  className="rule flex w-full items-center gap-4 px-4 py-3.5 text-left transition-colors last:border-0 hover:bg-surface"
                >
                  <span className="flex -space-x-2">
                    {b.players.slice(0, 4).map((p) => (
                      <Avatar key={p.id} name={p.name} size={26} accent={p.isYou} className="ring-2 ring-panel" />
                    ))}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13.5px] text-text-hi">{b.patternName}</span>
                    <span className="block truncate text-[11.5px] text-muted">
                      {b.problemCount} problems &middot; {b.durationMin} min &middot;{" "}
                      {b.players.length}/4 joined
                    </span>
                  </span>
                  <span className="num shrink-0 text-[11.5px] text-faint">{b.code}</span>
                  <span
                    className={cn(
                      "num rounded-xs border px-2 py-0.5 text-[10px]",
                      b.state === "LOBBY"
                        ? "border-accent/40 text-accent"
                        : "border-control text-muted",
                    )}
                  >
                    {b.state}
                  </span>
                </button>
              ))
            )}
          </Panel>

          <div className="grid gap-3 sm:grid-cols-3">
            <StatTile label="Battles won" value="9" footer="of 14 played" />
            <StatTile label="Reputation" value={<span className="num">148</span>} footer="+32 this week" />
            <StatTile label="Best streak" value="4" suffix="wins" />
          </div>
        </div>

        <div className="flex flex-col gap-6">
          <Panel>
            <p className="mb-3 text-[13px] font-semibold text-text-hi">Join with a code</p>
            <div className="flex flex-col gap-3">
              <Input
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                placeholder="TWPT-4417"
                className="num tracking-[0.12em]"
                error={joinError}
              />
              <Button variant="secondary" full onClick={join}>
                Join room
              </Button>
            </div>
          </Panel>

          <Panel flush>
            <PanelHeader title="How scoring works" />
            <div className="flex flex-col gap-2.5 p-4 text-[12.5px] leading-relaxed text-muted">
              <p>
                Every accepted problem scores its base points. Ties break on submission time, so a
                faster Accepted always outranks a slower one.
              </p>
              <p>
                Hints are allowed in battle but deduct from that problem&rsquo;s score. Scores are
                computed server side from the judge verdicts, never in the browser.
              </p>
              <p>Reputation moves only in ranked rooms, and never below zero.</p>
            </div>
          </Panel>
        </div>
      </div>

      <CreateRoomModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        patterns={patterns}
        onCreate={() => {
          setCreateOpen(false);
          navigate(`/battlegrounds/${battles[0]?.id ?? "b1"}`);
        }}
      />
    </Page>
  );
}

function CreateRoomModal({
  open,
  onClose,
  patterns,
  onCreate,
}: {
  open: boolean;
  onClose: () => void;
  patterns: Pattern[];
  onCreate: () => void;
}) {
  const [pattern, setPattern] = useState<string | null>("p-two-pointers");
  const [difficulty, setDifficulty] = useState<Difficulty | "MIXED">("MIXED");
  const [count, setCount] = useState("3");
  const [minutes, setMinutes] = useState("30");

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Create a room"
      description="Four settings, then send the code. Everything else has a sensible default."
      width={480}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={onCreate} icon={<SwordIcon size={14} />}>
            Create room
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <Field label="Pattern">
          <Select
            value={pattern}
            onChange={setPattern}
            options={patterns
              .filter((p) => p.status !== "LOCKED")
              .map((p) => ({ value: p.id, label: p.name }))}
            placeholder="Any pattern"
            width={432}
          />
        </Field>

        <Field label="Difficulty">
          <Segmented
            value={difficulty}
            onChange={setDifficulty}
            options={[
              { value: "MIXED", label: "Mixed" },
              { value: "EASY", label: "Easy" },
              { value: "MEDIUM", label: "Medium" },
              { value: "HARD", label: "Hard" },
            ]}
          />
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Problems">
            <Segmented
              value={count}
              onChange={setCount}
              options={[
                { value: "1", label: "1" },
                { value: "3", label: "3" },
                { value: "5", label: "5" },
              ]}
            />
          </Field>
          <Field label="Time limit">
            <Segmented
              value={minutes}
              onChange={setMinutes}
              options={[
                { value: "15", label: "15m" },
                { value: "30", label: "30m" },
                { value: "60", label: "60m" },
              ]}
            />
          </Field>
        </div>

        <div className="flex items-start gap-2.5 rounded-md border border-line-strong bg-surface p-3">
          <UsersThreeIcon size={15} className="mt-0.5 shrink-0 text-muted" />
          <p className="text-[12.5px] leading-relaxed text-muted">
            Free rooms hold four people. Problems nobody in the room has seen are preferred, so the
            start is fair.
          </p>
        </div>
      </div>
    </Modal>
  );
}

/** Lobby, live battle and result, all in one route driven by battle state. */
export function BattleRoom() {
  const [battle, setBattle] = useState<Battle | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    void api.getBattles().then((b) => setBattle(b[0] ?? null));
  }, []);

  if (!battle) return null;

  const you = battle.players.find((p) => p.isYou);

  return (
    <Page>
      <PageHeader
        title={`${battle.patternName} room`}
        subtitle={`${battle.problemCount} problems · ${battle.durationMin} minutes · everyone starts together`}
        action={
          <button
            onClick={() => {
              void navigator.clipboard?.writeText(battle.code);
              setCopied(true);
              setTimeout(() => setCopied(false), 1600);
            }}
            className="flex items-center gap-2 rounded-sm border border-control px-3 py-2 transition-colors hover:border-control-hi"
          >
            <span className="num text-[13px] tracking-[0.12em] text-text-hi">{battle.code}</span>
            <CopySimpleIcon size={13} className="text-muted" />
            <span className="text-[11.5px] text-muted">{copied ? "Copied" : "Copy"}</span>
          </button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <Panel flush>
          <PanelHeader title="Problems" />
          {battle.problems.map((p, i) => (
            <div key={p.id} className="rule flex items-center gap-3 px-4 py-3.5 last:border-0">
              <span className="num w-5 text-[11px] text-dim">{i + 1}</span>
              <span className="flex-1 text-[13.5px] text-text">{p.title}</span>
              <DifficultyLabel value={p.difficulty} />
              <span className="num w-20 text-right text-[11px] text-faint">not started</span>
            </div>
          ))}
          <div className="border-t border-line p-4">
            <Button full disabled={battle.players.some((p) => !p.ready)}>
              {battle.players.some((p) => !p.ready)
                ? `Waiting for ${battle.players.filter((p) => !p.ready).length} player`
                : "Start battle"}
            </Button>
          </div>
        </Panel>

        <div className="flex flex-col gap-6">
          <Panel flush>
            <PanelHeader
              title={`Players ${battle.players.length}/4`}
              action={<Tag>Free room</Tag>}
            />
            {battle.players.map((p) => (
              <div key={p.id} className="rule flex items-center gap-3 px-4 py-3 last:border-0">
                <Avatar name={p.name} size={28} accent={p.isYou} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] text-text-hi">
                    {p.name}
                    {p.isYou && <span className="ml-1.5 text-[11px] text-muted">you</span>}
                  </span>
                  <span className="num block text-[11px] text-muted">{p.reputation} rep</span>
                </span>
                <span
                  className={cn(
                    "num text-[10.5px]",
                    p.ready ? "text-success" : "text-muted",
                  )}
                >
                  {p.ready ? "READY" : "WAITING"}
                </span>
              </div>
            ))}
            {Array.from({ length: 4 - battle.players.length }, (_, i) => (
              <div key={i} className="rule flex items-center gap-3 px-4 py-3 last:border-0 opacity-50">
                <span className="size-7 rounded-full border border-dashed border-control" />
                <span className="text-[13px] text-muted">Open slot</span>
              </div>
            ))}
          </Panel>

          {you && (
            <Panel>
              <p className="mb-3 text-[13px] font-semibold text-text-hi">Your standing</p>
              <div className="flex items-center justify-between text-[13px]">
                <span className="text-muted">Reputation at stake</span>
                <span className="num text-accent">+18 / -12</span>
              </div>
            </Panel>
          )}
        </div>
      </div>
    </Page>
  );
}
