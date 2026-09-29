/**
 * The single seam between the UI and the backend.
 *
 * Right now every function resolves from the mock module after a short delay so
 * loading states are real. When Spring Boot exposes the Step 3 endpoints, each
 * body becomes a fetch against the same shape:
 *
 *   GET  /api/patterns
 *   GET  /api/patterns/{id}/problems
 *   GET  /api/problems/{id}
 *   POST /api/submissions
 *   GET  /api/submissions/{id}
 *
 * No component imports from `mock.ts` directly - that keeps the swap to one file.
 */
import * as mock from "./mock";
import { leetcodeProblems } from "./leetcode";
import { store } from "./store";
import * as auth from "./auth";
import type {
  Achievement,
  ActivityEntry,
  Battle,
  OrgEvent,
  Pattern,
  Problem,
  Submission,
  Thread,
  UserStats,
  Verdict,
} from "./types";

const LATENCY = 220;

/*
  Our own problems first, then LeetCode practice links. When the backend lands
  the link-out rows can come from the same endpoint (plan.md: room_problems has a
  source column), or stay a static list - either way only this line changes.
*/
const allProblems: Problem[] = [...mock.problems, ...leetcodeProblems];

function delay<T>(value: T, ms = LATENCY): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(value), ms));
}

export const api = {
  getPatterns: (): Promise<Pattern[]> => delay(mock.patterns),

  getPattern: (id: string): Promise<Pattern | undefined> =>
    delay(mock.patterns.find((p) => p.id === id)),

  getProblems: (): Promise<Problem[]> => delay(allProblems),

  getProblemsByPattern: (patternId: string): Promise<Problem[]> =>
    delay(allProblems.filter((p) => p.patternId === patternId)),

  getProblem: (id: string): Promise<Problem | undefined> =>
    delay(allProblems.find((p) => p.id === id)),

  /**
   * Auth. Thin pass-through so components never import `auth.ts` directly and
   * the store is always updated in one place after a successful call.
   */
  auth: {
    register: async (input: auth.RegisterInput) => {
      const result = await auth.register(input);
      store.startSession(result);
      return result;
    },
    login: async (input: auth.LoginInput) => {
      const result = await auth.login(input);
      store.startSession(result);
      return result;
    },
    continueAsGuest: () => store.startGuestSession(),
    logout: async () => {
      await auth.logout();
      store.endSession();
    },
    me: auth.me,
  },

  /**
   * Stats are per-user data the backend owns. Until it does, the seeded numbers
   * stand in, but the identity comes from whoever is actually signed in.
   */
  getStats: (): Promise<UserStats> => {
    const { profile } = store.snapshot();
    return delay({
      ...mock.userStats,
      displayName: profile.displayName,
      username: profile.username,
    });
  },

  getActivity: (): Promise<ActivityEntry[]> => delay(mock.activity),

  getAchievements: (): Promise<Achievement[]> => delay(mock.achievements),

  getSubmissions: (): Promise<Submission[]> => delay(mock.submissions),

  getBattles: (): Promise<Battle[]> => delay(mock.battles),

  getBattle: (id: string): Promise<Battle | undefined> =>
    delay(mock.battles.find((b) => b.id === id)),

  getEvents: (): Promise<OrgEvent[]> => delay(store.snapshot().events),

  getThreads: (): Promise<Thread[]> => delay(store.snapshot().threads),

  getThread: (id: string): Promise<Thread | undefined> =>
    delay(store.snapshot().threads.find((t) => t.id === id)),

  /*
    Writes. Each one is a POST/PATCH when the backend lands; the store update
    that follows is what makes every open view refresh, so that line stays.
  */

  createThread: async (input: { title: string; body: string; tags: string[] }) => {
    await delay(null, 320);
    return store.addThread(input);
  },

  postAnswer: async (threadId: string, body: string) => {
    await delay(null, 320);
    store.addAnswer(threadId, body);
  },

  acceptAnswer: async (threadId: string, answerId: string) => {
    await delay(null, 200);
    store.acceptAnswer(threadId, answerId);
  },

  createEvent: async (input: Omit<OrgEvent, "id" | "registered" | "seatsTaken">) => {
    await delay(null, 360);
    return store.addEvent(input);
  },

  setEventRegistration: async (eventId: string) => {
    await delay(null, 180);
    store.toggleEventRegistration(eventId);
  },

  /**
   * POST /api/submissions then poll GET /api/submissions/{id}.
   * The judge is asynchronous by design, so the UI must handle PENDING/RUNNING.
   */
  submit: async (
    problemId: string,
    sourceCode: string,
    onStage?: (verdict: Verdict) => void,
  ): Promise<Submission> => {
    const problem = mock.problems.find((p) => p.id === problemId);
    onStage?.("PENDING");
    await delay(null, 400);
    onStage?.("RUNNING");
    await delay(null, 900);

    const totalTests = 12;
    // deterministic-ish outcome so the demo is stable: empty body fails
    const looksEmpty = !/\S/.test(sourceCode.replace(/\/\/.*$/gm, "").replace(/[{}();\s]|import|class|public|static|void|main|String|args/g, ""));
    const verdict: Verdict = looksEmpty ? "WRONG_ANSWER" : "ACCEPTED";
    const testsPassed = verdict === "ACCEPTED" ? totalTests : 9;

    return {
      id: `s${Date.now()}`,
      problemId,
      problemTitle: problem?.title ?? "Unknown",
      language: "JAVA",
      sourceCode,
      verdict,
      testsPassed,
      totalTests,
      executionTimeMs: verdict === "ACCEPTED" ? 84 : 61,
      memoryKb: 41200,
      createdAt: new Date().toISOString(),
      results: Array.from({ length: totalTests }, (_, i) => ({
        index: i + 1,
        passed: i < testsPassed,
        timeMs: 40 + ((i * 7) % 45),
        hidden: i >= 2,
      })),
    };
  },
};
