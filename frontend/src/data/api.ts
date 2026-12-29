import { request, getToken, ApiError } from './http';
import { store } from './store';
import * as auth from './auth';
import { practiceList } from './leetcode';
import type { GlobalLeaderboard, Achievement, ActivityEntry, AppNotification, Battle, EventDetail, EventParticipant, EventStandings, Language, Leaderboard, RatingChange, OrgEvent, Pattern, Preferences, Problem, Submission, Thread, UserProfile, UserStats, Verdict } from './types';
const body = (value: unknown) => JSON.stringify(value);
const pathId = (id: string) => encodeURIComponent(id);
async function account() {
  if (!getToken()) return;
  store.load(await request<{ profile: UserProfile; preferences: Preferences; notifications: AppNotification[] }>('/account'));
}
async function refreshCommunity() {
  const [threads, events] = await Promise.all([request<Thread[]>('/threads'), request<OrgEvent[]>('/events')]);
  store.load({ threads, events });
}
async function signedIn(result: auth.AuthResponse) {
  store.startSession(result);
  await Promise.all([account(), refreshCommunity(), api.getStats()]);
  return result;
}
export const starterJava = `import java.io.*;
import java.util.*;

public class Main {
    public static void main(String[] args) throws Exception {
        Scanner sc = new Scanner(new BufferedInputStream(System.in));
        // Read the input and print your answer.
    }
}
`;
export const starters: Record<Language, string> = {
  JAVA: starterJava,
  PYTHON: `import sys

def main():
    data = sys.stdin.read().split()
    # Read the input and print your answer.

if __name__ == "__main__":
    main()
`,
  CPP: `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    // Read the input and print your answer.
    return 0;
}
`,
};
export const api = {
  async bootstrap() {
    await request('/health');
    if (getToken()) {
      try { const user = await auth.me(); store.startSession({ token: getToken()!, user }); }
      catch (err) { if (!(err instanceof ApiError) || err.status !== 401) throw err; store.endSession(); }
    }
    await Promise.all([account(), refreshCommunity(), api.getStats()]);
  },
  getPatterns: () => request<Pattern[]>('/patterns'),
  getPattern: async (id: string) => (await api.getPatterns()).find((p) => p.id === id),
  async getProblems(patterns?: Pattern[]) {
    const [local, map] = await Promise.all([request<Problem[]>('/problems'), patterns ?? api.getPatterns()]);
    return practiceList(map, local);
  },
  async getProblem(id: string) {
    if (id.startsWith('lc-') || id.startsWith('gfg-')) {
      const link = practiceList(await api.getPatterns(), []).find(p => p.id === id);
      if (link) return link;
    }
    return request<Problem>(`/problems/${pathId(id)}`);
  },
  getSubmissions: () => request<Submission[]>('/submissions'),
  async getStats() { const stats = await request<UserStats>('/stats'); store.load({ stats }); return stats; },
  getActivity: () => request<ActivityEntry[]>('/activity'),
  getAchievements: () => request<Achievement[]>('/achievements'),
  getBattles: () => store.snapshot().session.status === 'authenticated' ? request<Battle[]>('/battles') : Promise.resolve<Battle[]>([]),
  getBattle: (id: string) => request<Battle>(`/battles/${pathId(id)}`),
  battleOptions: () => request<Pick<Problem, 'id' | 'title' | 'patternId' | 'patternName'>[]>('/battles/options'),
  exitLobby: (id: string, action: 'close' | 'leave') => request<void>(`/battles/${pathId(id)}/${action}`, { method: 'POST' }),
  createBattle: (selection: { problemId: string } | { patternId: string; problemCount: number }, durationMin: number, ranked = false) => request<Battle>('/battles', { method: 'POST', body: body({ ...selection, durationMin, ranked }) }),
  getLeaderboard: (limit = 50) => request<Leaderboard>(`/leaderboard?limit=${limit}`),
  getGlobalLeaderboard: (limit = 50) => request<GlobalLeaderboard>(`/leaderboard/global?limit=${limit}`),
  getRatingHistory: () => request<RatingChange[]>('/ratings/history'),
  joinBattle: (code: string) => request<Battle>('/battles/join', { method: 'POST', body: body({ code }) }),
  reportBattleFocus: (id: string, reason: 'fullscreen' | 'away') => request<void>(`/battles/${pathId(id)}/focus`, { method: 'POST', body: body({ reason }), keepalive: true }),
  setBattleReady: (id: string, ready: boolean) => request<Battle>(`/battles/${pathId(id)}/ready`, { method: 'PUT', body: body({ ready }) }),
  startBattle: (id: string) => request<Battle>(`/battles/${pathId(id)}/start`, { method: 'POST' }),
  getBattleProblem: (id: string, problemId: string) => request<Problem>(`/battles/${pathId(id)}/problem?problemId=${pathId(problemId)}`),
  getBattleSubmissions: (id: string) => request<Submission[]>(`/battles/${pathId(id)}/submissions`),
  revealBattleHint: (id: string, revealed: number, problemId: string) => request<Battle>(`/battles/${pathId(id)}/hints`, { method: 'POST', body: body({ revealed, problemId }) }),
  getEvents: () => request<OrgEvent[]>('/events'),
  getEvent: (id: string) => request<EventDetail>(`/events/${pathId(id)}`),
  getEventStandings: (id: string) => request<EventStandings>(`/events/${pathId(id)}/standings`),
  /** What participants see (frozen), even when the organizer asks: used by the projector. */
  getEventStandingsPublic: (id: string) => request<EventStandings>(`/events/${pathId(id)}/standings?view=public`),
  getEventProblem: (id: string, problemId: string) => request<Problem>(`/events/${pathId(id)}/problems/${pathId(problemId)}`),
  cancelEvent: async (id: string) => { await request<void>(`/events/${pathId(id)}`, { method: 'DELETE' }); await refreshCommunity(); },
  getEventSubmissions: (id: string) => request<Submission[]>(`/events/${pathId(id)}/submissions`),
  async registerForEvent(id: string, registered: boolean) { const event = await request<EventDetail>(`/events/${pathId(id)}/registration`, { method: 'PUT', body: body({ registered }) }); await refreshCommunity(); return event; },
  /** Organizer clock and results controls. */
  eventAction: (id: string, action: 'start' | 'pause' | 'resume' | 'extend' | 'end' | 'confirm' | 'publish', payload?: { minutes: number }) =>
    request<EventDetail>(`/events/${pathId(id)}/${action}`, { method: 'POST', body: body(payload ?? {}) }),
  setEventConfig: (id: string, config: { problems?: { id: string; points?: number }[]; freezeMin?: number; requireApproval?: boolean }) =>
    request<EventDetail>(`/events/${pathId(id)}/config`, { method: 'PUT', body: body(config) }),
  getEventParticipants: (id: string) => request<EventParticipant[]>(`/events/${pathId(id)}/participants`),
  setParticipantStatus: (id: string, userId: string, status: 'APPROVED' | 'REMOVED' | 'DISQUALIFIED', reason?: string) =>
    request<void>(`/events/${pathId(id)}/participants/${pathId(userId)}`, { method: 'PUT', body: body({ status, reason }) }),
  getParticipantSubmissions: (id: string, userId: string) => request<(Submission & { eventSec: number | null })[]>(`/events/${pathId(id)}/participants/${pathId(userId)}/submissions`),
  /** Downloads the results CSV with the session token (a plain link cannot send it). */
  async exportEvent(id: string) {
    const res = await fetch(`${import.meta.env.VITE_API_BASE ?? '/api'}/events/${pathId(id)}/export`, { headers: { Authorization: `Bearer ${getToken() ?? ''}` } });
    if (!res.ok) throw new Error((await res.json().catch(() => ({}))).message ?? 'Could not export results.');
    const name = /filename="([^"]+)"/.exec(res.headers.get('Content-Disposition') ?? '')?.[1] ?? 'results.csv';
    const url = URL.createObjectURL(await res.blob());
    const a = Object.assign(document.createElement('a'), { href: url, download: name });
    document.body.append(a); a.click(); a.remove(); URL.revokeObjectURL(url);
  },
  getThreads: () => request<Thread[]>('/threads'),
  getThread: async (id: string) => (await api.getThreads()).find((t) => t.id === id),
  auth: {
    social: async (code?: string) => signedIn(await auth.social(code)),
    register: async (input: auth.RegisterInput) => signedIn(await auth.register(input)),
    login: async (input: auth.LoginInput) => signedIn(await auth.login(input)),
    continueAsGuest: async () => signedIn(await auth.guest()),
    requestDeletion: () => request<void>('/account/deletion-code', { method: 'POST' }),
    async deleteAccount(code: string, marketing: boolean) {
      const id = store.snapshot().session.userId;
      await request<void>('/account', { method: 'DELETE', body: body({ code, marketing }) });
      for (const key of Object.keys(localStorage)) {
        if (['draft', 'event', 'battle'].some(kind => key.startsWith('pattern-battle:' + kind + ':' + id + ':'))) {
          localStorage.removeItem(key);
        }
      }
      sessionStorage.removeItem('pb-return');
      store.endSession();
      window.location.replace('/');
    },
    async logout() { try { await auth.logout(); } finally { store.endSession(); } },
    me: auth.me,
  },
  async updateProfile(patch: Partial<UserProfile>) { const profile = await request<UserProfile>('/account/profile', { method: 'PATCH', body: body(patch) }); store.load({ profile }); },
  async updatePreferences(patch: Partial<Preferences>) {
    try { const preferences = await request<Preferences>('/account/preferences', { method: 'PATCH', body: body(patch) }); store.load({ preferences }); }
    catch (err) { api.showError(err); }
  },
  async markNotificationRead(id?: string) {
    try { const notifications = await request<AppNotification[]>('/notifications/read', { method: 'PATCH', body: body({ id }) }); store.load({ notifications }); }
    catch (err) { api.showError(err); }
  },
  bookmark: (id: string, bookmarked: boolean) => request(`/problems/${pathId(id)}/bookmark`, { method: 'PUT', body: body({ bookmarked }) }),
  revealHint: (id: string, revealed: number) => request<{ revealed: number; hints: string[] }>(`/problems/${pathId(id)}/hints`, { method: 'POST', body: body({ revealed }) }),
  async createThread(input: { title: string; body: string; tags: string[] }) { const thread = await request<Thread>('/threads', { method: 'POST', body: body(input) }); await refreshCommunity(); store.pushToast({ title: 'Question posted', tone: 'success' }); return thread; },
  async postAnswer(id: string, text: string) { await request(`/threads/${pathId(id)}/answers`, { method: 'POST', body: body({ body: text }) }); await refreshCommunity(); },
  async acceptAnswer(id: string, answerId: string) { await request(`/threads/${pathId(id)}/answers/${pathId(answerId)}/accept`, { method: 'POST' }); await refreshCommunity(); },
  async vote(kind: 'threads' | 'answers', id: string, value: number) {
    try { await request(`/${kind}/${pathId(id)}/vote`, { method: 'PUT', body: body({ value }) }); await refreshCommunity(); }
    catch (err) { api.showError(err); }
  },
  report: (id: string, reason: string) => request(`/threads/${pathId(id)}/reports`, { method: 'POST', body: body({ reason }) }),
  async createEvent(input: Omit<OrgEvent, 'id' | 'registered' | 'seatsTaken'> & { problems?: { id: string; points?: number }[]; freezeMin?: number; requireApproval?: boolean }) { const event = await request<OrgEvent>('/events', { method: 'POST', body: body(input) }); await refreshCommunity(); return event; },
  async setEventRegistration(id: string) {
    try { const event = store.snapshot().events.find((e) => e.id === id); await request(`/events/${pathId(id)}/registration`, { method: 'PUT', body: body({ registered: !event?.registered }) }); await Promise.all([refreshCommunity(),account()]); }
    catch (err) { api.showError(err); }
  },
  showError(err: unknown) { store.pushToast({ title: err instanceof Error ? err.message : 'The request failed.', tone: 'default' }); },
  async submit(problemId: string, sourceCode: string, language: Language, onStage?: (verdict: Verdict) => void, mode: 'SAMPLES' | 'SUBMIT' = 'SUBMIT', battleId?: string, eventId?: string): Promise<Submission> {
    let job = await request<Submission>('/submissions', { method: 'POST', body: body({ problemId, sourceCode, language, mode, battleId, eventId }) });
    const deadline = Date.now() + 180000;
    while (job.verdict === 'PENDING' || job.verdict === 'RUNNING') {
      onStage?.(job.verdict);
      if (Date.now() > deadline) throw new Error('The judge is taking longer than expected. Check submission history for the result.');
      await new Promise((resolve) => setTimeout(resolve, battleId || eventId ? 1500 : 750));
      job = await request<Submission>(`/submissions/${job.id}`);
    }
    await Promise.all([account(), api.getStats()]);
    return job;
  },
};
