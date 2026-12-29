/**
 * Domain types.
 *
 * These mirror the Step 3 models in docs/plan.md (Pattern, Problem, TestCase,
 * Submission) plus the Phase 1B / roadmap concepts the UI needs. The Express backend returns these shapes through `api.ts`.
 */

export type Difficulty = "EASY" | "MEDIUM" | "HARD";
export type Language = "JAVA" | "PYTHON" | "CPP";
export type ProblemSource = "OWN" | "DRAFT" | "LEETCODE" | "GFG";

export type Verdict =
  | "ACCEPTED"
  | "WRONG_ANSWER"
  | "COMPILATION_ERROR"
  | "RUNTIME_ERROR"
  | "TIME_LIMIT_EXCEEDED"
  | "MEMORY_LIMIT_EXCEEDED"
  | "JUDGE_ERROR"
  | "PENDING"
  | "RUNNING";

export type PatternStatus = "LOCKED" | "AVAILABLE" | "IN_PROGRESS" | "MASTERED";

export interface Pattern {
  id: string;
  slug: string;
  name: string;
  /** one line the roadmap node tooltip shows */
  blurb: string;
  status: PatternStatus;
  solved: number;
  total: number;
  /** ids of patterns that must be done first, drives the map edges */
  requires: string[];
  /** position on the roadmap map, in map units */
  x: number;
  y: number;
  /** milestone shown on the path after this pattern */
  milestone?: string;
}

export interface Problem {
  id: string;
  slug: string;
  title: string;
  patternId: string;
  patternName: string;
  difficulty: Difficulty;
  /** how many people have solved it, shown in the console table */
  solves: number;
  acceptance: number;
  solvedByMe: boolean;
  bookmarked: boolean;
  attempts: number;
  referenceComplexity?: { time: string; space: string };
  timeLimitMs: number;
  memoryLimitMb: number;
  statementMd: string;
  samples: TestCase[];
  /** only the hints you have revealed; the server never sends the rest */
  hints: string[];
  /** how many hints exist in total */
  hintCount?: number;
  hintsRevealed?: number;
  xp: number;
  /** global ranking points for solving it with at most one hint; 0 when it cannot be graded */
  points: number;
  source: ProblemSource;
  roadmapDay?: number;
  externalUrl?: string;
  externalNumber?: number;
}

export interface TestCase {
  input: string;
  expected: string;
  explanation?: string;
}

export interface TestResult {
  index: number;
  passed: boolean;
  timeMs: number;
  memoryKb?: number | null;
  hidden: boolean;
}

export interface Submission {
  id: string;
  problemId: string;
  problemTitle: string;
  language: Language;
  sourceCode: string;
  battleId?: string | null;
  eventId?: string | null;
  verdict: Verdict;
  testsPassed: number;
  totalTests: number;
  executionTimeMs: number;
  memoryKb: number | null;
  createdAt: string;
  results?: TestResult[];
  compileError?: string;
  runtimeError?: string;
  mode?: "SAMPLES" | "SUBMIT";
}

export interface UserStats {
  username: string;
  displayName: string;
  level: number;
  xp: number;
  xpToNext: number;
  streakDays: number;
  solved: number;
  totalProblems: number;
  accuracy: number;
  reputation: number;
  /** global ranking points from solved questions */
  points: number;
  /** place in the global ranking, 0 before the first solve */
  rank: number;
  rankTotal: number;
  /** Glicko-2 battle rating, rounded. Starts at 1500. */
  rating: number;
  /** true while the rating is still uncertain (shown as "1500?") */
  ratingProvisional: boolean;
  ratedGames: number;
  /** position on the ranked ladder, 0 before the first ranked battle */
  ratingRank: number;
  ratingRankTotal: number;
  byDifficulty: Record<Difficulty, { solved: number; total: number }>;
  weakPatterns: { patternId: string; name: string; accuracy: number }[];
}

export interface ActivityEntry {
  id: string;
  kind: "SOLVED" | "BATTLE_WON" | "BATTLE_LOST" | "BADGE" | "ANSWER_ACCEPTED";
  label: string;
  detail: string;
  at: string;
  xp?: number;
}

export interface Achievement {
  id: string;
  name: string;
  description: string;
  earnedAt?: string;
}

export type BattleState =
  | "LOBBY"
  | "COUNTDOWN"
  | "LIVE"
  | "FINISHED";

export interface BattlePlayer {
  focusAlert?: { count: number; reason: 'fullscreen' | 'away'; at: string };
  id: string;
  name: string;
  handle: string;
  reputation: number;
  ready: boolean;
  isYou?: boolean;
  solvedCount: number;
  score: number;
  lastVerdict?: Verdict;
  elapsedSec: number | null;
  hintsRevealed?: number;
  /** rating going into the room, or after it once the room is rated */
  rating: number;
  ratingProvisional: boolean;
  /** set once a ranked room is rated */
  ratingChange: number | null;
}

export interface Battle {
  id: string;
  code: string;
  hostId: string;
  state: BattleState;
  /** ranked rooms move Glicko-2 ratings when they finish */
  ranked: boolean;
  /** ratings have been applied (or the room closed unrated because nobody solved) */
  rated: boolean;
  patternId: string;
  patternName: string;
  difficulty: Difficulty | "MIXED";
  problemCount: number;
  durationMin: number;
  startsInSec?: number;
  remainingSec?: number;
  serverNow: string;
  startsAt: string | null;
  endsAt: string | null;
  pendingSubmissions: number;
  winnerIds: string[];
  players: BattlePlayer[];
  problems: { id: string; title: string; difficulty: Difficulty; solved: boolean }[];
}

export interface LeaderboardEntry {
  rank: number;
  id: string;
  name: string;
  handle: string;
  rating: number;
  provisional: boolean;
  ratedGames: number;
}

export interface Leaderboard {
  players: LeaderboardEntry[];
  total: number;
  me: LeaderboardEntry | null;
}

export interface GlobalEntry {
  rank: number;
  id: string;
  name: string;
  /** empty when the player keeps their profile private */
  handle: string;
  points: number;
  solved: number;
}

export interface GlobalLeaderboard {
  players: GlobalEntry[];
  total: number;
  me: GlobalEntry | null;
}

export interface RatingChange {
  battleId: string;
  code: string;
  problemTitle: string;
  place: number;
  players: number;
  ratingBefore: number;
  ratingAfter: number;
  change: number;
  at: string;
}

export type EventKind =
  | "CONTEST"
  | "HACKATHON"
  | "WORKSHOP"
  | "DSA_SESSION"
  | "COMPANY_CHALLENGE"
  | "MEETUP";

export interface OrgEvent {
  id: string;
  title: string;
  kind: EventKind;
  host: { name: string; type: "CLUB" | "COMPANY" | "COMMUNITY"; initials: string };
  startsAt: string;
  durationMin: number;
  registered: boolean;
  seats: number;
  seatsTaken: number;
  prize?: string;
  summary: string;
  tags: string[];
  registrationStatus?: RegistrationStatus | null;
  isOrganizer?: boolean;
  /** set when the event runs a coding contest */
  contestState?: ContestState | null;
  problemCount?: number;
}

export type RegistrationStatus = "PENDING" | "APPROVED" | "REMOVED" | "DISQUALIFIED";
export type ContestState = "SCHEDULED" | "LIVE" | "PAUSED" | "ENDED" | "CONFIRMED" | "PUBLISHED";

export interface EventProblem {
  id: string;
  title: string;
  difficulty: Difficulty;
  points: number;
}

export interface Contest {
  state: ContestState;
  elapsedSec: number;
  totalSec: number;
  remainingSec: number;
  /** contest second at which the leaderboard freezes, null without a freeze */
  freezeStartSec: number | null;
  frozen: boolean;
  endsAt: string | null;
  serverNow: string;
  freezeMin: number;
  requireApproval: boolean;
  extraMin: number;
  startedAt: string | null;
  confirmedAt: string | null;
  publishedAt: string | null;
  problemCount: number;
  /** empty until you are allowed to see the questions */
  problems: EventProblem[];
}

export interface EventDetail extends OrgEvent {
  registrationReason: string | null;
  contest: Contest | null;
}

export interface StandingCell {
  problemId: string;
  solvedSec: number | null;
  attempts: number;
  pending: number;
  /** submissions hidden by the leaderboard freeze */
  frozen: number;
}

export interface StandingRow {
  id: string;
  name: string;
  handle: string;
  college: string;
  status: RegistrationStatus;
  /** organizer only */
  reason?: string | null;
  rank: number | null;
  score: number;
  solved: number;
  lastSolveSec: number | null;
  disqualified: boolean;
  isYou?: boolean;
  cells: StandingCell[];
}

export interface EventStandings {
  problems: { id: string; title: string; points: number }[];
  rows: StandingRow[];
  frozen: boolean;
  final: boolean;
  winners: string[];
}

export interface EventParticipant {
  id: string;
  name: string;
  handle: string;
  email: string;
  college: string;
  status: RegistrationStatus;
  reason: string | null;
  registeredAt: string;
  rank: number | null;
  score: number;
  solved: number;
  lastSolveSec: number | null;
  cells: StandingCell[];
}

export type NotificationKind =
  | "BATTLE_INVITE"
  | "ANSWER"
  | "EVENT"
  | "ACHIEVEMENT"
  | "VERDICT";

export interface AppNotification {
  id: string;
  kind: NotificationKind;
  title: string;
  body: string;
  at: string;
  read: boolean;
  /** where clicking it takes you, when there is somewhere to go */
  href?: string;
  /** set on event reminders so cancelling a registration can clear them */
  eventId?: string;
}

export interface Preferences {
  editorFontSize: number;
  editorTabSize: number;
  editorMinimap: boolean;
  notifyBattleInvites: boolean;
  notifyAnswers: boolean;
  notifyEvents: boolean;
  publicProfile: boolean;
}

export interface UserProfile {
  displayName: string;
  username: string;
  bio: string;
  college: string;
  githubHandle: string;
}

/**
 * anonymous  - never signed in, gets bounced to /login
 * guest      - chose "look around first", can browse, cannot be credited
 * authenticated - holds a token from the backend
 */
export type SessionStatus = "anonymous" | "guest" | "authenticated";

export interface Session {
  status: SessionStatus;
  canJudge: boolean;
  userId: string | null;
  email: string | null;
}

export type ThreadState = "OPEN" | "ANSWERED" | "UNDER_REVIEW";

export interface Answer {
  id: string;
  author: { name: string; handle: string; reputation: number };
  body: string;
  votes: number;
  myVote?: number;
  accepted: boolean;
  at: string;
  flagged?: boolean;
}

export interface Thread {
  id: string;
  title: string;
  body: string;
  author: { name: string; handle: string; reputation: number };
  tags: string[];
  votes: number;
  myVote?: number;
  views: number;
  state: ThreadState;
  at: string;
  answers: Answer[];
}
