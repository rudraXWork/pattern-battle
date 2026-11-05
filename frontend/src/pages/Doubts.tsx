import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeftIcon,
  CaretUpIcon,
  ChatCircleIcon,
  CheckCircleIcon,
  FlagIcon,
  MagnifyingGlassIcon,
  ShieldCheckIcon,
} from "@phosphor-icons/react";
import { Page, PageHeader } from "@/components/layout/AppShell";
import {
  Avatar,
  Button,
  ButtonLink,
  EmptyState,
  Input,
  Modal,
  Panel,
  Segmented,
  Tag,
  Textarea,
} from "@/components/ui";
import { api } from "@/data/api";
import { useAppState } from "@/data/store";
import { cn } from "@/lib/cn";
import { relativeTime, thousands } from "@/lib/format";
import type { Thread, ThreadState } from "@/data/types";

type Filter = "all" | "open" | "answered" | "mine";

const stateMeta: Record<ThreadState, { label: string; className: string }> = {
  OPEN: { label: "Open", className: "text-muted" },
  ANSWERED: { label: "Answered", className: "text-success" },
  UNDER_REVIEW: { label: "Under review", className: "text-warn" },
};

export function Doubts() {
  const { threads, profile } = useAppState();
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [askOpen, setAskOpen] = useState(false);

  const filtered = useMemo(() => {
    let list = threads;
    if (filter === "open") list = list.filter((t) => t.state === "OPEN");
    if (filter === "answered") list = list.filter((t) => t.state === "ANSWERED");
    if (filter === "mine") list = list.filter((t) => t.author.handle === profile.username);
    if (query.trim()) {
      const q = query.toLowerCase();
      list = list.filter(
        (t) => t.title.toLowerCase().includes(q) || t.tags.some((tag) => tag.includes(q)),
      );
    }
    return list;
  }, [threads, filter, query, profile.username]);

  const allTags = useMemo(
    () => Array.from(new Set(threads.flatMap((t) => t.tags))).slice(0, 10),
    [threads],
  );

  return (
    <Page>
      <PageHeader
        title="Doubts"
        subtitle="Ask about a problem, an approach, or why your complexity analysis does not match the judge. Answers are voted on and the asker marks what worked."
        action={<Button onClick={() => setAskOpen(true)}>Ask a question</Button>}
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search questions and tags"
              icon={<MagnifyingGlassIcon size={14} />}
              className="w-full sm:w-72"
            />
            <Segmented
              value={filter}
              onChange={setFilter}
              options={[
                { value: "all", label: "All" },
                { value: "open", label: "Unanswered" },
                { value: "answered", label: "Answered" },
                { value: "mine", label: "Mine" },
              ]}
            />
          </div>

          <Panel flush>
            {filtered.length === 0 ? (
              <EmptyState
                icon={<ChatCircleIcon size={26} />}
                title="Nothing here yet"
                body="Be the first to ask. Questions with a concrete code detail get answered fastest."
                action={<Button size="sm" onClick={() => setAskOpen(true)}>Ask a question</Button>}
              />
            ) : (
              filtered.map((t) => <ThreadRow key={t.id} thread={t} />)
            )}
          </Panel>
        </div>

        <div className="flex flex-col gap-4">
          <Panel>
            <p className="mb-3 text-[13px] font-semibold text-text-hi">Popular tags</p>
            <div className="flex flex-wrap gap-1.5">
              {allTags.map((tag) => (
                <Tag key={tag} onClick={() => setQuery(tag)}>
                  {tag}
                </Tag>
              ))}
            </div>
          </Panel>

          <Panel>
            <div className="mb-2.5 flex items-center gap-2">
              <ShieldCheckIcon size={15} className="text-accent" />
              <p className="text-[13px] font-semibold text-text-hi">House rules</p>
            </div>
            <ul className="flex flex-col gap-2 text-[12.5px] leading-relaxed text-muted">
              <li>Post the code and the input you tested, not just the symptom.</li>
              <li>No full solutions to unsolved problems in a live battle.</li>
              <li>
                Disagree with the approach, not the person. Reported posts go to a human reviewer
                before anything is removed.
              </li>
            </ul>
          </Panel>
        </div>
      </div>

      <AskModal open={askOpen} onClose={() => setAskOpen(false)} />
    </Page>
  );
}

function ThreadRow({ thread }: { thread: Thread }) {
  const meta = stateMeta[thread.state];
  return (
    <Link
      to={`/doubts/${thread.id}`}
      className="rule flex gap-4 px-4 py-4 transition-colors last:border-0 hover:bg-surface"
    >
      <div className="num flex w-14 shrink-0 flex-col items-end gap-1 pt-0.5 text-[11px] text-muted">
        <span className="text-[13px] text-text">{thread.votes}</span>
        <span>votes</span>
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate text-[13.5px] font-medium text-text-hi">{thread.title}</p>
        <p className="mt-1 line-clamp-2 text-[12.5px] leading-relaxed text-muted">{thread.body}</p>
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          {thread.tags.map((tag) => (
            <Tag key={tag}>{tag}</Tag>
          ))}
          <span className="num ml-auto text-[11px] text-faint">
            {thread.author.name} &middot; {relativeTime(thread.at)}
          </span>
        </div>
      </div>

      <div className="hidden w-20 shrink-0 flex-col items-end gap-1 text-right sm:flex">
        <span
          className={cn(
            "num text-[11px]",
            thread.answers.some((a) => a.accepted) ? "text-success" : meta.className,
          )}
        >
          {thread.answers.length} {thread.answers.length === 1 ? "answer" : "answers"}
        </span>
        <span className="num text-[11px] text-faint">{thousands(thread.views)} views</span>
      </div>
    </Link>
  );
}

function AskModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [tags, setTags] = useState("");
  const [errors, setErrors] = useState<{ title?: string; body?: string }>({});
  const [posting, setPosting] = useState(false);

  function reset() {
    setTitle("");
    setBody("");
    setTags("");
    setErrors({});
  }

  async function post() {
    const next: typeof errors = {};
    if (title.trim().length < 15)
      next.title = "Give the question a real title, at least 15 characters.";
    if (body.trim().length < 20)
      next.body = "Add enough detail that someone can answer without guessing.";
    setErrors(next);
    if (Object.keys(next).length) return;

    setPosting(true);
    try { const thread = await api.createThread({
      title,
      body,
      tags: tags
        .split(",")
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean)
        .slice(0, 5),
    });
    reset();
    onClose();
    navigate(`/doubts/${thread.id}`);
    } catch (err) { setErrors({ title: err instanceof Error ? err.message : "Could not post question." }); }
    finally { setPosting(false); }
  }

  return (
    <Modal
      open={open}
      onClose={() => {
        reset();
        onClose();
      }}
      title="Ask a question"
      description="Specific questions with code get answered. Vague ones get closed."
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
          <Button onClick={post} loading={posting}>
            Post question
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <Input
          label="Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="What exactly is going wrong?"
          error={errors.title}
          helper="Write it as a question someone could answer without opening your editor."
        />
        <Textarea
          label="Details"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="What you tried, the input that breaks it, and what you expected instead."
          className="min-h-36"
          error={errors.body}
        />
        <Input
          label="Tags"
          value={tags}
          onChange={(e) => setTags(e.target.value)}
          placeholder="two-pointers, java"
          helper="Up to five, comma separated."
        />
      </div>
    </Modal>
  );
}

export function DoubtThread() {
  const { id = "" } = useParams();
  const { threads, profile } = useAppState();
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState("Spam or advertising");
  const [reply, setReply] = useState("");
  const [posting, setPosting] = useState(false);

  const thread = threads.find((t) => t.id === id) ?? null;
  const isAuthor = thread?.author.handle === profile.username;

  async function postAnswer() {
    if (!thread || reply.trim().length < 20) return;
    setPosting(true);
    try { await api.postAnswer(thread.id, reply); setReply(""); }
    catch (err) { api.showError(err); }
    finally { setPosting(false); }
  }

  if (!thread) {
    return (
      <Page>
        <EmptyState
          title="That question no longer exists"
          body="It may have been removed by a moderator, or the link is out of date."
          action={<ButtonLink to="/doubts">Back to doubts</ButtonLink>}
        />
      </Page>
    );
  }

  return (
    <Page className="max-w-4xl">
      <Link
        to="/doubts"
        className="mb-5 inline-flex items-center gap-1.5 text-[12.5px] text-muted transition-colors hover:text-text"
      >
        <ArrowLeftIcon size={13} />
        All doubts
      </Link>

      <h1 className="text-xl leading-snug font-bold tracking-[-0.01em] text-text-hi">
        {thread.title}
      </h1>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        {thread.tags.map((t) => (
          <Tag key={t}>{t}</Tag>
        ))}
        <span className="num ml-auto text-[11px] text-faint">
          asked {relativeTime(thread.at)} &middot; {thousands(thread.views)} views
        </span>
      </div>

      <Panel className="mt-5 flex gap-4">
        <VoteColumn votes={thread.votes} cast={thread.myVote ?? 0} onVote={(value) => void api.vote("threads", thread.id, value)} />
        <div className="min-w-0 flex-1">
          <p className="text-[13.5px] leading-relaxed text-text">{thread.body}</p>
          <div className="mt-4 flex items-center gap-3 border-t border-line pt-3">
            <Avatar name={thread.author.name} size={24} />
            <span className="text-[12.5px] text-text">{thread.author.name}</span>
            <span className="num text-[11px] text-faint">{thread.author.reputation} rep</span>
            <button
              onClick={() => setReportOpen(true)}
              className="ml-auto flex items-center gap-1.5 text-[11.5px] text-faint transition-colors hover:text-danger"
            >
              <FlagIcon size={12} />
              Report
            </button>
          </div>
        </div>
      </Panel>

      <h2 className="mt-8 mb-3 text-[15px] font-semibold text-text-hi">
        {thread.answers.length} {thread.answers.length === 1 ? "answer" : "answers"}
      </h2>

      <div className="flex flex-col gap-3">
        {thread.answers.map((a) => (
          <Panel
            key={a.id}
            className={cn("flex gap-4", a.accepted && "border-success/30")}
          >
            <VoteColumn votes={a.votes} accepted={a.accepted} cast={a.myVote ?? 0} onVote={(value) => void api.vote("answers", a.id, value)} />
            <div className="min-w-0 flex-1">
              {a.accepted && (
                <p className="mb-2 flex items-center gap-1.5 text-[11.5px] font-semibold text-success">
                  <CheckCircleIcon size={13} weight="fill" />
                  Accepted by the asker
                </p>
              )}
              {!a.accepted && isAuthor && (
                <button
                  onClick={() => { void api.acceptAnswer(thread.id, a.id).catch(api.showError); }}
                  className="mb-2 flex items-center gap-1.5 text-[11.5px] text-muted transition-colors hover:text-success"
                >
                  <CheckCircleIcon size={13} />
                  Accept this answer
                </button>
              )}
              <p className="text-[13.5px] leading-relaxed text-text">{a.body}</p>
              <div className="mt-4 flex items-center gap-3 border-t border-line pt-3">
                <Avatar name={a.author.name} size={24} />
                <span className="text-[12.5px] text-text">{a.author.name}</span>
                <span className="num text-[11px] text-faint">{a.author.reputation} rep</span>
                <span className="num ml-auto text-[11px] text-faint">{relativeTime(a.at)}</span>
              </div>
            </div>
          </Panel>
        ))}
      </div>

      <Panel className="mt-6">
        <p className="mb-3 text-[13px] font-semibold text-text-hi">Your answer</p>
        <Textarea
          value={reply}
          onChange={(e) => setReply(e.target.value)}
          placeholder="Explain the fix and why it works. Code blocks help."
        />
        <div className="mt-3 flex items-center justify-between gap-3">
          <p className="text-[11.5px] text-muted">
            Explain your reasoning clearly and keep replies respectful.
          </p>
          <Button
            size="sm"
            disabled={reply.trim().length < 20}
            loading={posting}
            onClick={postAnswer}
          >
            Post answer
          </Button>
        </div>
      </Panel>

      <Modal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        title="Report this post"
        description="Reports are saved for the team to review. Posts stay visible."
        footer={
          <>
            <Button variant="ghost" onClick={() => setReportOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={() => { void api.report(thread.id, reportReason).then(() => setReportOpen(false)).catch(api.showError); }}>
              Submit report
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-2">
          {[
            "Spam or advertising",
            "Harassment or personal attack",
            "Toxic or abusive language",
            "Off topic for this platform",
            "Low quality or misleading answer",
          ].map((reason) => (
            <label
              key={reason}
              className="flex cursor-pointer items-center gap-3 rounded-sm border border-line-strong bg-surface px-3 py-2.5 text-[13px] text-text transition-colors hover:border-control-hi"
            >
              <input type="radio" name="reason" checked={reportReason === reason} onChange={() => setReportReason(reason)} className="accent-[var(--color-accent)]" />
              {reason}
            </label>
          ))}
        </div>
      </Modal>
    </Page>
  );
}

function VoteColumn({ votes, accepted, cast, onVote }: { votes: number; accepted?: boolean; cast: number; onVote: (value: number) => void }) {
  function vote(dir: 1 | -1) { onVote(cast === dir ? 0 : dir); }

  return (
    <div className="flex w-9 shrink-0 flex-col items-center gap-1">
      <button
        onClick={() => vote(1)}
        aria-label="Upvote"
        className={cn(
          "rounded-sm p-1 transition-colors",
          cast === 1 ? "text-accent" : "text-faint hover:text-text",
        )}
      >
        <CaretUpIcon size={15} weight="bold" />
      </button>
      <span className={cn("num text-[13px]", accepted ? "text-success" : "text-text")}>{votes}</span>
      <button
        onClick={() => vote(-1)}
        aria-label="Downvote"
        className={cn(
          "rotate-180 rounded-sm p-1 transition-colors",
          cast === -1 ? "text-danger" : "text-faint hover:text-text",
        )}
      >
        <CaretUpIcon size={15} weight="bold" />
      </button>
    </div>
  );
}
