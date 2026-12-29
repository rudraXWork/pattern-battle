import { useEffect, useState } from "react";
import { CheckIcon, LockSimpleIcon, MedalIcon, PencilSimpleIcon } from "@phosphor-icons/react";
import { Page, PageHeader } from "@/components/layout/AppShell";
import {
  Avatar,
  Button,
  DifficultyLabel,
  Input,
  Modal,
  Panel,
  ProgressLine,
  SectionTitle,
  StatTile,
  Textarea,
} from "@/components/ui";
import { api } from "@/data/api";
import { useAppState } from "@/data/store";
import { cn } from "@/lib/cn";
import { ratingLabel, relativeTime, thousands } from "@/lib/format";
import type { Achievement, ActivityEntry, Difficulty, UserStats } from "@/data/types";

export function Profile() {
  const { profile, threads } = useAppState();
  const [stats, setStats] = useState<UserStats | null>(null);
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [activity, setActivity] = useState<ActivityEntry[]>([]);
  const [editOpen, setEditOpen] = useState(false);

  useEffect(() => {
    void api.getStats().then(setStats);
    void api.getAchievements().then(setAchievements);
    void api.getActivity().then(setActivity);
  }, []);

  const myThreads = threads.filter((t) => t.author.handle === profile.username);
  const myAnswers = threads.reduce(
    (n, t) => n + t.answers.filter((a) => a.author.handle === profile.username).length,
    0,
  );

  return (
    <Page className="max-w-5xl">
      <PageHeader
        title="Profile"
        action={
          <Button
            variant="secondary"
            icon={<PencilSimpleIcon size={14} />}
            onClick={() => setEditOpen(true)}
          >
            Edit profile
          </Button>
        }
      />

      <Panel className="flex flex-col gap-5 sm:flex-row sm:items-start">
        <Avatar name={profile.displayName} accent size={64} />
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-bold tracking-[-0.01em] text-text-hi">
            {profile.displayName}
          </h2>
          <p className="num text-[12px] text-muted">@{profile.username}</p>
          {profile.bio && (
            <p className="mt-3 max-w-xl text-[13.5px] leading-relaxed text-text">{profile.bio}</p>
          )}
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[12.5px] text-muted">
            {profile.college && <span>{profile.college}</span>}
            {profile.githubHandle && <span className="num">github.com/{profile.githubHandle}</span>}
            {stats && (
              <span className="num">
                {stats.rank ? `global rank #${thousands(stats.rank)} of ${thousands(stats.rankTotal)} · ${thousands(stats.points)} points` : "not globally ranked yet"}
              </span>
            )}
            {stats && (
              <span className="num">
                rating {ratingLabel(stats.rating, stats.ratingProvisional)} · {stats.ratedGames} ranked {stats.ratedGames === 1 ? "game" : "games"}
              </span>
            )}
          </div>
        </div>
      </Panel>

      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-5">
        {stats && (
          <>
            <StatTile label="Solved" value={<span className="num">{stats.solved}</span>} suffix={`/ ${stats.totalProblems}`} progress={stats.solved / stats.totalProblems} />
            <StatTile label={`Level ${stats.level}`} value={<span className="num">{thousands(stats.xp)}</span>} suffix="XP" progress={stats.xp / stats.xpToNext} />
            <StatTile label="Streak" value={stats.streakDays} suffix="days" />
            <StatTile label="Accuracy" value={<span className="num">{stats.accuracy.toFixed(1)}%</span>} />
            <StatTile label="Reputation" value={<span className="num">{stats.reputation}</span>} footer={`${myThreads.length} asked · ${myAnswers} answered`} className="col-span-2 lg:col-span-1" />
          </>
        )}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <div>
          <SectionTitle>By difficulty</SectionTitle>
          <Panel className="flex flex-col gap-4">
            {stats &&
              (Object.entries(stats.byDifficulty) as [Difficulty, { solved: number; total: number }][]).map(
                ([key, v]) => (
                  <div key={key} className="flex flex-col gap-1.5">
                    <div className="flex items-baseline justify-between">
                      <DifficultyLabel value={key} />
                      <span className="num text-[12px] text-text">
                        {v.solved}
                        <span className="text-faint">/{v.total}</span>
                      </span>
                    </div>
                    <ProgressLine
                      value={v.total ? v.solved / v.total : 0}
                      tone={key === "EASY" ? "success" : key === "MEDIUM" ? "warn" : "accent"}
                    />
                  </div>
                ),
              )}
          </Panel>
        </div>

        <div>
          <SectionTitle>Achievements</SectionTitle>
          <Panel flush>
            {achievements.map((a) => (
              <div
                key={a.id}
                className={cn(
                  "rule flex items-start gap-3 px-4 py-3 last:border-0",
                  !a.earnedAt && "opacity-50",
                )}
              >
                {a.earnedAt ? (
                  <MedalIcon size={15} className="mt-0.5 shrink-0 text-accent" />
                ) : (
                  <LockSimpleIcon size={14} className="mt-0.5 shrink-0 text-dim" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] text-text">{a.name}</p>
                  <p className="text-[11.5px] text-muted">{a.description}</p>
                </div>
                {a.earnedAt && (
                  <span className="num shrink-0 text-[10.5px] text-faint">
                    {relativeTime(a.earnedAt)}
                  </span>
                )}
              </div>
            ))}
          </Panel>
        </div>
      </div>

      <div className="mt-8">
        <SectionTitle>Recent activity</SectionTitle>
        <Panel flush>
          {activity.map((e) => (
            <div key={e.id} className="rule flex items-center gap-3 px-4 py-3 last:border-0">
              <CheckIcon size={13} weight="bold" className="shrink-0 text-success" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] text-text">{e.label}</span>
                <span className="block truncate text-[11.5px] text-muted">{e.detail}</span>
              </span>
              <span className="num shrink-0 text-[11px] text-faint">{relativeTime(e.at)}</span>
            </div>
          ))}
        </Panel>
      </div>

      {myThreads.length > 0 && (
        <div className="mt-8">
          <SectionTitle>Your questions</SectionTitle>
          <Panel flush>
            {myThreads.map((t) => (
              <a
                key={t.id}
                href={`/doubts/${t.id}`}
                className="rule flex items-center gap-3 px-4 py-3 transition-colors last:border-0 hover:bg-surface"
              >
                <span className="min-w-0 flex-1 truncate text-[13px] text-text">{t.title}</span>
                <span className="num shrink-0 text-[11px] text-faint">
                  {t.answers.length} {t.answers.length === 1 ? "answer" : "answers"}
                </span>
              </a>
            ))}
          </Panel>
        </div>
      )}

      <EditProfileModal open={editOpen} onClose={() => setEditOpen(false)} />
    </Page>
  );
}

function EditProfileModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { profile } = useAppState();
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [bio, setBio] = useState(profile.bio);
  const [college, setCollege] = useState(profile.college);
  const [githubHandle, setGithubHandle] = useState(profile.githubHandle);
  const [error, setError] = useState("");

  // re-sync when the modal reopens
  useEffect(() => {
    if (!open) return;
    setDisplayName(profile.displayName);
    setBio(profile.bio);
    setCollege(profile.college);
    setGithubHandle(profile.githubHandle);
    setError("");
  }, [open, profile]);

  async function save() {
    if (displayName.trim().length < 2) {
      setError("Your display name needs at least two characters.");
      return;
    }
    try { await api.updateProfile({
      displayName: displayName.trim(),
      bio: bio.trim(),
      college: college.trim(),
      githubHandle: githubHandle.trim().replace(/^@/, ""),
    });
    onClose(); } catch (err) { setError(err instanceof Error ? err.message : "Could not save profile."); }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Edit profile"
      description="This is what other players see in rooms and on your answers."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={save}>Save changes</Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <Input
          label="Display name"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          error={error}
        />
        <Textarea
          label="Bio"
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          placeholder="A line about where you are in the roadmap."
          className="min-h-20"
        />
        <Input label="College or company" value={college} onChange={(e) => setCollege(e.target.value)} />
        <Input
          label="GitHub handle"
          value={githubHandle}
          onChange={(e) => setGithubHandle(e.target.value)}
          placeholder="roshannair-04"
        />
      </div>
    </Modal>
  );
}
