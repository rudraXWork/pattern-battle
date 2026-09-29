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
} from "./types";

/*
  Mock content for development only. Every problem title here is a placeholder
  standing in for Engineek-authored content - the real statements, samples and
  tests come from the problems/ packages once content review lands. Nothing in
  this file is sourced from another platform.
*/

export const patterns: Pattern[] = [
  { id: "p-arrays", slug: "arrays", name: "Arrays", blurb: "Indexing, scanning and in-place work.", status: "MASTERED", solved: 10, total: 10, requires: [], x: 0, y: 220 },
  { id: "p-strings", slug: "strings", name: "Strings", blurb: "Character scans, building and parsing.", status: "MASTERED", solved: 10, total: 10, requires: ["p-arrays"], x: 200, y: 120, milestone: "Fundamentals" },
  { id: "p-two-pointers", slug: "two-pointers", name: "Two Pointers", blurb: "Converging and trailing index pairs.", status: "IN_PROGRESS", solved: 2, total: 10, requires: ["p-arrays"], x: 200, y: 320 },
  { id: "p-sliding-window", slug: "sliding-window", name: "Sliding Window", blurb: "Maintain a running window over a sequence.", status: "AVAILABLE", solved: 0, total: 10, requires: ["p-two-pointers"], x: 400, y: 320 },
  { id: "p-hashing", slug: "hashmap-hashset", name: "HashMap & HashSet", blurb: "Constant-time lookup to trade space for time.", status: "AVAILABLE", solved: 0, total: 10, requires: ["p-strings"], x: 400, y: 120 },
  { id: "p-recursion", slug: "recursion-backtracking", name: "Recursion & Backtracking", blurb: "Self-similar problems and search with undo.", status: "LOCKED", solved: 0, total: 10, requires: ["p-hashing"], x: 620, y: 60, milestone: "Thinking recursively" },
  { id: "p-linked-lists", slug: "linked-lists", name: "Linked Lists", blurb: "Pointer surgery without index access.", status: "LOCKED", solved: 0, total: 10, requires: ["p-two-pointers"], x: 620, y: 240 },
  { id: "p-stacks", slug: "stacks", name: "Stacks", blurb: "Last in, first out, and monotonic tricks.", status: "LOCKED", solved: 0, total: 10, requires: ["p-linked-lists"], x: 620, y: 400 },
  { id: "p-queues", slug: "queues-deques", name: "Queues & Deques", blurb: "Order-preserving buffers and both-end access.", status: "LOCKED", solved: 0, total: 10, requires: ["p-stacks"], x: 820, y: 400 },
  { id: "p-binary-search", slug: "binary-search", name: "Binary Search", blurb: "Halving a sorted or monotonic search space.", status: "LOCKED", solved: 0, total: 10, requires: ["p-sliding-window"], x: 820, y: 240, milestone: "Log-time thinking" },
  { id: "p-sorting", slug: "sorting-intervals-greedy", name: "Sorting, Intervals & Greedy", blurb: "Order first, then take the locally best step.", status: "LOCKED", solved: 0, total: 10, requires: ["p-binary-search"], x: 1020, y: 240 },
  { id: "p-trees", slug: "trees-bst", name: "Trees & BST", blurb: "Traversals and ordered hierarchies.", status: "LOCKED", solved: 0, total: 10, requires: ["p-recursion"], x: 820, y: 60 },
  { id: "p-heap", slug: "heap-priority-queue", name: "Heap & Priority Queue", blurb: "Always reach the smallest or largest first.", status: "LOCKED", solved: 0, total: 10, requires: ["p-trees"], x: 1020, y: 60 },
  { id: "p-graphs", slug: "graphs", name: "Graphs", blurb: "Nodes, edges, traversal and shortest paths.", status: "LOCKED", solved: 0, total: 10, requires: ["p-trees", "p-queues"], x: 1220, y: 160, milestone: "Serious territory" },
  { id: "p-dp", slug: "dynamic-programming", name: "Dynamic Programming", blurb: "Overlapping subproblems, remembered.", status: "LOCKED", solved: 0, total: 10, requires: ["p-graphs", "p-sorting"], x: 1420, y: 240, milestone: "The final climb" },
];

const statement = `You are given an array of integers and a target value.

Return the pair of indices whose values meet the checkpoint condition
described below, or an empty array when no such pair exists.

### Input format

The first line contains two integers, n and target.
The second line contains n space-separated integers.

### Output format

Two space-separated indices in increasing order, or an empty line.

### Constraints

- 2 <= n <= 200000
- -10^9 <= a[i] <= 10^9
- The answer is unique when it exists.`;

function problem(
  id: string,
  title: string,
  patternId: string,
  patternName: string,
  difficulty: Problem["difficulty"],
  solves: number,
  acceptance: number,
  solvedByMe: boolean,
  xp: number,
  attempts = 0,
): Problem {
  return {
    id,
    slug: title.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
    title,
    patternId,
    patternName,
    difficulty,
    solves,
    acceptance,
    solvedByMe,
    bookmarked: false,
    attempts,
    timeLimitMs: 2000,
    memoryLimitMb: 256,
    statementMd: statement,
    samples: [
      { input: "5 9\n2 7 11 15 1", expected: "0 1", explanation: "The values at indices 0 and 1 meet the condition." },
      { input: "3 6\n3 2 4", expected: "1 2" },
    ],
    hints: [
      "What can you say about the pair once the array is sorted?",
      "If one pointer moves right, what does that do to the running sum?",
      "Both pointers only ever move inward, so the scan is linear.",
    ],
    xp,
    source: "OWN",
  };
}

export const problems: Problem[] = [
  problem("q1", "Checkpoint Pair", "p-two-pointers", "Two Pointers", "EASY", 6214, 68.2, true, 40),
  problem("q2", "Container Yield", "p-two-pointers", "Two Pointers", "MEDIUM", 3082, 47.1, true, 70),
  problem("q3", "Priority Filter", "p-two-pointers", "Two Pointers", "MEDIUM", 2190, 41.8, false, 70, 2),
  problem("q4", "Merge Boundary", "p-two-pointers", "Two Pointers", "HARD", 874, 24.3, false, 110),
  problem("q5", "Sorted Merge Gap", "p-two-pointers", "Two Pointers", "EASY", 5003, 72.6, false, 40),
  problem("q6", "Trailing Window Sum", "p-sliding-window", "Sliding Window", "EASY", 4410, 70.1, false, 40),
  problem("q7", "Longest Clean Run", "p-sliding-window", "Sliding Window", "MEDIUM", 2755, 44.9, false, 70),
  problem("q8", "Budget Window", "p-sliding-window", "Sliding Window", "MEDIUM", 1980, 39.4, false, 70),
  problem("q9", "Anagram Buckets", "p-hashing", "HashMap & HashSet", "EASY", 5821, 74.8, false, 40),
  problem("q10", "Duplicate Within K", "p-hashing", "HashMap & HashSet", "MEDIUM", 2301, 46.2, false, 70),
  problem("q11", "Reverse In Place", "p-strings", "Strings", "EASY", 7702, 81.4, true, 40),
  problem("q12", "Token Compaction", "p-strings", "Strings", "MEDIUM", 1644, 38.7, false, 70),
  problem("q13", "Rotate Segment", "p-arrays", "Arrays", "EASY", 8120, 77.3, true, 40),
  problem("q14", "Prefix Balance", "p-arrays", "Arrays", "MEDIUM", 2890, 43.5, true, 70),
  problem("q15", "Partition Cost", "p-arrays", "Arrays", "HARD", 690, 21.9, false, 110),
];

export const submissions: Submission[] = [
  {
    id: "s1",
    problemId: "q2",
    problemTitle: "Container Yield",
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
    problemId: "q3",
    problemTitle: "Priority Filter",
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
    problemId: "q3",
    problemTitle: "Priority Filter",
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
  // keep in step with `problems` below: 5 of 15 carry solvedByMe
  solved: 5,
  totalProblems: 15,
  accuracy: 61.4,
  reputation: 148,
  rank: 412,
  rankTotal: 5840,
  byDifficulty: {
    EASY: { solved: 3, total: 6 },
    MEDIUM: { solved: 2, total: 7 },
    HARD: { solved: 0, total: 2 },
  },
  weakPatterns: [
    { patternId: "p-two-pointers", name: "Two Pointers", accuracy: 38.5 },
    { patternId: "p-sliding-window", name: "Sliding Window", accuracy: 0 },
  ],
};

export const activity: ActivityEntry[] = [
  { id: "a1", kind: "SOLVED", label: "Container Yield", detail: "Accepted on attempt 2", at: "2026-09-14T09:12:00Z", xp: 70 },
  { id: "a2", kind: "BATTLE_WON", label: "Beat arjun-k", detail: "Two Pointers, 3 problems", at: "2026-09-13T18:30:00Z", xp: 120 },
  { id: "a3", kind: "BADGE", label: "Seven day streak", detail: "Practised every day this week", at: "2026-09-13T06:02:00Z" },
  { id: "a4", kind: "ANSWER_ACCEPTED", label: "Answer accepted", detail: "Why does my two pointer loop skip the last pair?", at: "2026-09-12T20:15:00Z", xp: 25 },
  { id: "a5", kind: "SOLVED", label: "Prefix Balance", detail: "Accepted on attempt 1", at: "2026-09-12T11:44:00Z", xp: 70 },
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
      { id: "q1", title: "Checkpoint Pair", difficulty: "EASY" },
      { id: "q3", title: "Priority Filter", difficulty: "MEDIUM" },
      { id: "q4", title: "Merge Boundary", difficulty: "HARD" },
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
    title: "Time limit exceeded on Priority Filter but my solution is O(n log n)",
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

export const starterJava = `import java.io.*;
import java.util.*;

class Solution {
    public static void main(String[] args) throws IOException {
        BufferedReader in = new BufferedReader(new InputStreamReader(System.in));
        StringTokenizer st = new StringTokenizer(in.readLine());
        int n = Integer.parseInt(st.nextToken());
        int target = Integer.parseInt(st.nextToken());

        int[] a = new int[n];
        st = new StringTokenizer(in.readLine());
        for (int i = 0; i < n; i++) {
            a[i] = Integer.parseInt(st.nextToken());
        }

        // two pointer scan
        System.out.println();
    }
}
`;
