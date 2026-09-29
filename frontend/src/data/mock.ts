import type {
  Achievement,
  ActivityEntry,
  Language,
  Battle,
  OrgEvent,
  Pattern,
  Problem,
  Submission,
  Thread,
  UserStats,
} from "./types";
import { bank } from "./bank";

/*
  Mock content for development only. Problems come from bank.ts, a placeholder
  bank (5 per pattern) that the content team's own problems will replace.
  Popularity numbers and "solved" flags below are fake demo state.
*/

export const patterns: Pattern[] = [
  { id: "p-arrays", slug: "arrays", name: "Arrays", blurb: "Indexing, scanning and in-place work.", status: "MASTERED", solved: 5, total: 5, requires: [], x: 0, y: 220 },
  { id: "p-strings", slug: "strings", name: "Strings", blurb: "Character scans, building and parsing.", status: "MASTERED", solved: 5, total: 5, requires: ["p-arrays"], x: 200, y: 120, milestone: "Fundamentals" },
  { id: "p-two-pointers", slug: "two-pointers", name: "Two Pointers", blurb: "Converging and trailing index pairs.", status: "IN_PROGRESS", solved: 2, total: 5, requires: ["p-arrays"], x: 200, y: 320 },
  { id: "p-sliding-window", slug: "sliding-window", name: "Sliding Window", blurb: "Maintain a running window over a sequence.", status: "AVAILABLE", solved: 0, total: 5, requires: ["p-two-pointers"], x: 400, y: 320 },
  { id: "p-hashing", slug: "hashmap-hashset", name: "HashMap & HashSet", blurb: "Constant-time lookup to trade space for time.", status: "AVAILABLE", solved: 0, total: 5, requires: ["p-strings"], x: 400, y: 120 },
  { id: "p-recursion", slug: "recursion-backtracking", name: "Recursion & Backtracking", blurb: "Self-similar problems and search with undo.", status: "LOCKED", solved: 0, total: 5, requires: ["p-hashing"], x: 620, y: 60, milestone: "Thinking recursively" },
  { id: "p-linked-lists", slug: "linked-lists", name: "Linked Lists", blurb: "Pointer surgery without index access.", status: "LOCKED", solved: 0, total: 5, requires: ["p-two-pointers"], x: 620, y: 240 },
  { id: "p-stacks", slug: "stacks", name: "Stacks", blurb: "Last in, first out, and monotonic tricks.", status: "LOCKED", solved: 0, total: 5, requires: ["p-linked-lists"], x: 620, y: 400 },
  { id: "p-queues", slug: "queues-deques", name: "Queues & Deques", blurb: "Order-preserving buffers and both-end access.", status: "LOCKED", solved: 0, total: 5, requires: ["p-stacks"], x: 820, y: 400 },
  { id: "p-binary-search", slug: "binary-search", name: "Binary Search", blurb: "Halving a sorted or monotonic search space.", status: "LOCKED", solved: 0, total: 5, requires: ["p-sliding-window"], x: 820, y: 240, milestone: "Log-time thinking" },
  { id: "p-sorting", slug: "sorting-intervals-greedy", name: "Sorting, Intervals & Greedy", blurb: "Order first, then take the locally best step.", status: "LOCKED", solved: 0, total: 5, requires: ["p-binary-search"], x: 1020, y: 240 },
  { id: "p-trees", slug: "trees-bst", name: "Trees & BST", blurb: "Traversals and ordered hierarchies.", status: "LOCKED", solved: 0, total: 5, requires: ["p-recursion"], x: 820, y: 60 },
  { id: "p-heap", slug: "heap-priority-queue", name: "Heap & Priority Queue", blurb: "Always reach the smallest or largest first.", status: "LOCKED", solved: 0, total: 5, requires: ["p-trees"], x: 1020, y: 60 },
  { id: "p-graphs", slug: "graphs", name: "Graphs", blurb: "Nodes, edges, traversal and shortest paths.", status: "LOCKED", solved: 0, total: 5, requires: ["p-trees", "p-queues"], x: 1220, y: 160, milestone: "Serious territory" },
  { id: "p-dp", slug: "dynamic-programming", name: "Dynamic Programming", blurb: "Overlapping subproblems, remembered.", status: "LOCKED", solved: 0, total: 5, requires: ["p-graphs", "p-sorting"], x: 1420, y: 240, milestone: "The final climb" },
];

const patternName = (id: string) => patterns.find((p) => p.id === id)?.name ?? id;

// demo state: Arrays and Strings done, first two Two Pointers problems done
const solvedIds = new Set(["q1", "q2", "q3", "q4", "q5", "q6", "q7", "q8", "q9", "q10", "q11", "q12"]);
const fakeSolves = { EASY: 6000, MEDIUM: 2800, HARD: 900 };
const fakeAcceptance = { EASY: 71.4, MEDIUM: 45.2, HARD: 23.8 };

export const problems: Problem[] = bank.map((b, i) => ({
  ...b,
  slug: b.title.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
  patternName: patternName(b.patternId),
  solves: fakeSolves[b.difficulty] - i * 37,
  acceptance: fakeAcceptance[b.difficulty],
  solvedByMe: solvedIds.has(b.id),
  bookmarked: false,
  attempts: b.id === "q14" ? 2 : 0,
  timeLimitMs: 2000,
  memoryLimitMb: 256,
  source: "OWN",
}));

export const submissions: Submission[] = [
  {
    id: "s1",
    problemId: "q12",
    problemTitle: "Sorted Pair Sum",
    language: "JAVA",
    sourceCode: "class Solution { }",
    verdict: "ACCEPTED",
    testsPassed: 12,
    totalTests: 12,
    executionTimeMs: 84,
    memoryKb: 41200,
    createdAt: "2026-09-14T09:12:00Z",
  },
  {
    id: "s2",
    problemId: "q14",
    problemTitle: "Widest Container",
    language: "JAVA",
    sourceCode: "class Solution { }",
    verdict: "WRONG_ANSWER",
    testsPassed: 9,
    totalTests: 14,
    executionTimeMs: 61,
    memoryKb: 39800,
    createdAt: "2026-09-14T08:41:00Z",
  },
  {
    id: "s3",
    problemId: "q14",
    problemTitle: "Widest Container",
    language: "JAVA",
    sourceCode: "class Solution { }",
    verdict: "TIME_LIMIT_EXCEEDED",
    testsPassed: 7,
    totalTests: 14,
    executionTimeMs: 2000,
    memoryKb: 40100,
    createdAt: "2026-09-13T21:03:00Z",
  },
];

export const userStats: UserStats = {
  username: "roshannair",
  displayName: "Roshan",
  level: 4,
  xp: 620,
  xpToNext: 1000,
  streakDays: 7,
  // keep in step with solvedIds above: 12 of 75 solved
  solved: 12,
  totalProblems: 75,
  accuracy: 61.4,
  reputation: 148,
  rank: 412,
  rankTotal: 5840,
  byDifficulty: {
    EASY: { solved: 7, total: 26 },
    MEDIUM: { solved: 5, total: 39 },
    HARD: { solved: 0, total: 10 },
  },
  weakPatterns: [
    { patternId: "p-two-pointers", name: "Two Pointers", accuracy: 38.5 },
    { patternId: "p-sliding-window", name: "Sliding Window", accuracy: 0 },
  ],
};

export const activity: ActivityEntry[] = [
  { id: "a1", kind: "SOLVED", label: "Sorted Pair Sum", detail: "Accepted on attempt 2", at: "2026-09-14T09:12:00Z", xp: 70 },
  { id: "a2", kind: "BATTLE_WON", label: "Beat arjun-k", detail: "Two Pointers, 3 problems", at: "2026-09-13T18:30:00Z", xp: 120 },
  { id: "a3", kind: "BADGE", label: "Seven day streak", detail: "Practised every day this week", at: "2026-09-13T06:02:00Z" },
  { id: "a4", kind: "ANSWER_ACCEPTED", label: "Answer accepted", detail: "Why does my two pointer loop skip the last pair?", at: "2026-09-12T20:15:00Z", xp: 25 },
  { id: "a5", kind: "SOLVED", label: "Product of the Others", detail: "Accepted on attempt 1", at: "2026-09-12T11:44:00Z", xp: 70 },
];

export const achievements: Achievement[] = [
  { id: "ac1", name: "Seven day streak", description: "Practise on seven consecutive days.", earnedAt: "2026-09-13T06:02:00Z" },
  { id: "ac2", name: "First blood", description: "Win your first battle.", earnedAt: "2026-09-10T17:20:00Z" },
  { id: "ac3", name: "Arrays cleared", description: "Master every problem in Arrays.", earnedAt: "2026-09-08T14:05:00Z" },
  { id: "ac4", name: "No hints needed", description: "Solve ten problems without opening a hint." },
];

export const battles: Battle[] = [
  {
    id: "b1",
    code: "TWPT-4417",
    hostId: "u1",
    state: "LOBBY",
    patternId: "p-two-pointers",
    patternName: "Two Pointers",
    difficulty: "MIXED",
    problemCount: 3,
    durationMin: 30,
    players: [
      { id: "u1", name: "Roshan", handle: "roshannair", reputation: 148, ready: true, isYou: true, solvedCount: 0, score: 0 },
      { id: "u2", name: "Arjun", handle: "arjun-k", reputation: 212, ready: true, solvedCount: 0, score: 0 },
      { id: "u3", name: "Meera", handle: "meera.dev", reputation: 96, ready: false, solvedCount: 0, score: 0 },
    ],
    problems: [
      { id: "q11", title: "Clean Palindrome", difficulty: "EASY" },
      { id: "q14", title: "Widest Container", difficulty: "MEDIUM" },
      { id: "q15", title: "Trapped Rain", difficulty: "HARD" },
    ],
  },
];

export const events: OrgEvent[] = [
  {
    id: "e1",
    title: "Autumn Sprint: Two Pointers and Windows",
    kind: "CONTEST",
    host: { name: "VIT Coding Club", type: "CLUB", initials: "VC" },
    startsAt: "2026-09-18T13:30:00Z",
    durationMin: 120,
    registered: true,
    seats: 200,
    seatsTaken: 147,
    prize: "Top 3 get mentorship sessions",
    summary: "A two hour contest across the first four patterns, run for the campus club with a live projector scoreboard.",
    tags: ["Two Pointers", "Sliding Window", "Beginner friendly"],
  },
  {
    id: "e2",
    title: "Graph Algorithms Workshop",
    kind: "WORKSHOP",
    host: { name: "Chennai Dev Circle", type: "COMMUNITY", initials: "CD" },
    startsAt: "2026-09-21T11:00:00Z",
    durationMin: 90,
    registered: false,
    seats: 80,
    seatsTaken: 31,
    summary: "Walkthrough of traversal patterns with live problem solving, aimed at people who have finished trees.",
    tags: ["Graphs", "Live coding"],
  },
  {
    id: "e3",
    title: "Backend Hiring Challenge",
    kind: "COMPANY_CHALLENGE",
    host: { name: "Northwind Systems", type: "COMPANY", initials: "NS" },
    startsAt: "2026-09-25T04:30:00Z",
    durationMin: 180,
    registered: false,
    seats: 500,
    seatsTaken: 288,
    prize: "Interview fast-track for the top 25",
    summary: "Three problems drawn from the platform bank, scored on correctness first and runtime second.",
    tags: ["Hiring", "Mixed difficulty"],
  },
  {
    id: "e4",
    title: "Weekend Hackathon: Build a Judge",
    kind: "HACKATHON",
    host: { name: "Engineek", type: "COMPANY", initials: "EK" },
    startsAt: "2026-10-03T03:00:00Z",
    durationMin: 2880,
    registered: false,
    seats: 120,
    seatsTaken: 44,
    summary: "48 hours to build a sandboxed code runner. Teams of up to four, judged on isolation and throughput.",
    tags: ["Systems", "Teams of 4"],
  },
];

export const threads: Thread[] = [
  {
    id: "t1",
    title: "Why does my two pointer loop skip the last valid pair?",
    body: "My loop condition is `while (lo < hi)` and I move both pointers inward on a match, but the final pair never gets checked on odd length inputs. Is the invariant wrong or is it the increment order?",
    author: { name: "Meera", handle: "meera.dev", reputation: 96 },
    tags: ["two-pointers", "java", "loops"],
    votes: 14,
    views: 231,
    state: "ANSWERED",
    at: "2026-09-12T19:02:00Z",
    answers: [
      {
        id: "an1",
        author: { name: "Roshan", handle: "roshannair", reputation: 148 },
        body: "The invariant is fine. The issue is that you move both pointers on a match, which skips the pair formed by the new lo with the old hi. Move one pointer per iteration and decide which one from the comparison, not from the match.",
        votes: 21,
        accepted: true,
        at: "2026-09-12T20:15:00Z",
      },
      {
        id: "an2",
        author: { name: "Arjun", handle: "arjun-k", reputation: 212 },
        body: "Adding to the accepted answer: print lo and hi each iteration on a length 5 input. You will see the gap close by two in one step, which is exactly the pair you lose.",
        votes: 6,
        accepted: false,
        at: "2026-09-12T21:40:00Z",
      },
    ],
  },
  {
    id: "t2",
    title: "Time limit exceeded on Widest Container but my solution is O(n log n)",
    body: "I sort first and then do a single scan, which should be well inside the limit. Is the bottleneck `Scanner` on large inputs?",
    author: { name: "Karthik", handle: "kar.tk", reputation: 44 },
    tags: ["performance", "java", "io"],
    votes: 9,
    views: 118,
    state: "ANSWERED",
    at: "2026-09-13T08:20:00Z",
    answers: [
      {
        id: "an3",
        author: { name: "Priya", handle: "priya-s", reputation: 380 },
        body: "Almost certainly IO. `Scanner` is slow at 200k tokens. Swap to `BufferedReader` with a `StringTokenizer` and the same algorithm usually drops from around 2s to under 300ms.",
        votes: 17,
        accepted: true,
        at: "2026-09-13T09:05:00Z",
      },
    ],
  },
  {
    id: "t3",
    title: "How should I decide between a set and a sorted scan for duplicate detection?",
    body: "Both are linear-ish for my case and I keep flip-flopping. What is the reasoning that generalises rather than memorising the two cases?",
    author: { name: "Dev", handle: "devanshu", reputation: 71 },
    tags: ["hashing", "sorting", "complexity"],
    votes: 22,
    views: 402,
    state: "OPEN",
    at: "2026-09-14T06:10:00Z",
    answers: [],
  },
  {
    id: "t4",
    title: "Is it normal to need hints on every Medium at first?",
    body: "Two weeks in and I open a hint on nearly every Medium problem. Wondering whether to slow down and redo Easy, or push through.",
    author: { name: "Sana", handle: "sana.w", reputation: 18 },
    tags: ["learning", "practice"],
    votes: 31,
    views: 690,
    state: "UNDER_REVIEW",
    at: "2026-09-14T15:44:00Z",
    answers: [
      {
        id: "an4",
        author: { name: "Arjun", handle: "arjun-k", reputation: 212 },
        body: "Completely normal. The useful signal is whether you need the hint for the same reason twice. If it is always the same blind spot, go back a pattern. If the blind spot moves, keep going.",
        votes: 12,
        accepted: false,
        at: "2026-09-14T16:20:00Z",
      },
    ],
  },
];

/** starter code per language; the editor keeps a separate draft for each */
export const starters: Record<Language, string> = {
  JAVA: `import java.io.*;
import java.util.*;

class Solution {
    public static void main(String[] args) throws IOException {
        BufferedReader in = new BufferedReader(new InputStreamReader(System.in));
        PrintWriter out = new PrintWriter(new BufferedWriter(new OutputStreamWriter(System.out)));

        // read the input described in the statement, e.g.
        // StringTokenizer st = new StringTokenizer(in.readLine());
        // int n = Integer.parseInt(st.nextToken());

        out.flush();
    }
}
`,
  PYTHON: `import sys


def main():
    data = sys.stdin.read().split()
    # read the input described in the statement, e.g.
    # n = int(data[0])


main()
`,
  CPP: `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    // read the input described in the statement, e.g.
    // int n; cin >> n;

    return 0;
}
`,
};
