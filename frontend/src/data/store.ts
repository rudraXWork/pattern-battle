import { useSyncExternalStore } from "react";
import * as mock from "./mock";
import { clearToken, setToken, type AuthResponse } from "./auth";
import type {
  AppNotification,
  OrgEvent,
  Preferences,
  Session,
  Thread,
  UserProfile,
} from "./types";

/**
 * Session store.
 *
 * Anything a user CREATES or CHANGES while using the app lives here: posted
 * doubts, hosted events, notification read state, preferences, profile edits.
 * `mock.ts` stays the immutable seed; this is the mutable layer on top.
 *
 * It persists to localStorage so a refresh does not throw away what you just
 * posted. That persistence is a DEVELOPMENT SHIM standing in for the database:
 * when the Spring Boot endpoints land, delete `persist()` and `hydrate()` and
 * the `STORAGE_KEY` constant, and `api.ts` writes through to the server instead,
 * then updates this store. Every component reading it keeps working unchanged.
 */

const STORAGE_KEY = "pattern-battle:session:v1";

export interface Toast {
  id: string;
  title: string;
  body?: string;
  tone: "default" | "success";
}

interface State {
  threads: Thread[];
  events: OrgEvent[];
  notifications: AppNotification[];
  preferences: Preferences;
  profile: UserProfile;
  session: Session;
  /** transient, never persisted */
  toasts: Toast[];
}

function seedNotifications(): AppNotification[] {
  return [
    {
      id: "n1",
      kind: "BATTLE_INVITE",
      title: "Arjun invited you to a battle",
      body: "Two Pointers · 3 problems · 30 minutes",
      at: "2026-09-15T07:10:00Z",
      read: false,
      href: "/battlegrounds/b1",
    },
    {
      id: "n2",
      kind: "ANSWER",
      title: "New answer on your question",
      body: "Priya answered \"Time limit exceeded on Widest Container\"",
      at: "2026-09-15T05:42:00Z",
      read: false,
      href: "/doubts/t2",
    },
    {
      id: "n3",
      kind: "EVENT",
      title: "Autumn Sprint starts in 3 days",
      body: "VIT Coding Club · you are registered",
      at: "2026-09-14T14:00:00Z",
      read: true,
      href: "/events",
    },
    {
      id: "n4",
      kind: "ACHIEVEMENT",
      title: "Seven day streak",
      body: "You practised every day this week",
      at: "2026-09-13T06:02:00Z",
      read: true,
    },
    {
      id: "n5",
      kind: "VERDICT",
      title: "Accepted: Sorted Pair Sum",
      body: "12 of 12 tests passed in 84ms",
      at: "2026-09-14T09:12:00Z",
      read: true,
      href: "/questions/q12",
    },
  ];
}

const initialState: State = {
  threads: mock.threads,
  events: mock.events,
  notifications: seedNotifications(),
  preferences: {
    editorFontSize: 12.5,
    editorTabSize: 4,
    editorMinimap: false,
    notifyBattleInvites: true,
    notifyAnswers: true,
    notifyEvents: true,
    publicProfile: true,
  },
  profile: {
    displayName: mock.userStats.displayName,
    username: mock.userStats.username,
    bio: "Second year, working through the roadmap one pattern at a time.",
    college: "",
    githubHandle: "",
  },
  session: { status: "anonymous", userId: null, email: null },
  toasts: [],
};

/** Dev shim - see the note at the top of this file. */
function hydrate(): State {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return initialState;
    const saved = JSON.parse(raw) as Partial<State>;
    return {
      threads: saved.threads ?? initialState.threads,
      events: saved.events ?? initialState.events,
      notifications: saved.notifications ?? initialState.notifications,
      // merge so preferences added in a later build still get their default
      preferences: { ...initialState.preferences, ...saved.preferences },
      profile: { ...initialState.profile, ...saved.profile },
      session: saved.session ?? initialState.session,
      toasts: [],
    };
  } catch {
    return initialState;
  }
}

function persist() {
  try {
    // toasts are transient UI, they must never come back on reload
    const { toasts: _toasts, ...persistable } = state;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(persistable));
  } catch {
    // private mode, quota, or storage disabled - the app still works in memory
  }
}

let state: State = hydrate();

const listeners = new Set<() => void>();

/** Replaces the snapshot object so useSyncExternalStore sees a new reference. */
function set(patch: Partial<State>) {
  state = { ...state, ...patch };
  persist();
  listeners.forEach((l) => l());
}

function nowIso() {
  return new Date().toISOString();
}

function id(prefix: string) {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
}

export const store = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },

  snapshot(): State {
    return state;
  },

  addThread(input: { title: string; body: string; tags: string[] }): Thread {
    const thread: Thread = {
      id: id("t"),
      title: input.title.trim(),
      body: input.body.trim(),
      author: {
        name: state.profile.displayName,
        handle: state.profile.username,
        reputation: mock.userStats.reputation,
      },
      tags: input.tags,
      votes: 0,
      views: 1,
      state: "OPEN",
      at: nowIso(),
      answers: [],
    };
    set({
      threads: [thread, ...state.threads],
      toasts: [
        ...state.toasts,
        { id: id("toast"), title: "Question posted", body: thread.title, tone: "success" },
      ],
    });
    return thread;
  },

  addAnswer(threadId: string, body: string) {
    set({
      threads: state.threads.map((t) =>
        t.id !== threadId
          ? t
          : {
              ...t,
              state: t.state === "OPEN" ? "ANSWERED" : t.state,
              answers: [
                ...t.answers,
                {
                  id: id("an"),
                  author: {
                    name: state.profile.displayName,
                    handle: state.profile.username,
                    reputation: mock.userStats.reputation,
                  },
                  body: body.trim(),
                  votes: 0,
                  accepted: false,
                  at: nowIso(),
                },
              ],
            },
      ),
      toasts: [...state.toasts, { id: id("toast"), title: "Answer posted", tone: "success" }],
    });
  },

  acceptAnswer(threadId: string, answerId: string) {
    set({
      threads: state.threads.map((t) =>
        t.id !== threadId
          ? t
          : {
              ...t,
              state: "ANSWERED",
              answers: t.answers.map((a) => ({ ...a, accepted: a.id === answerId })),
            },
      ),
    });
  },

  addEvent(input: Omit<OrgEvent, "id" | "registered" | "seatsTaken">): OrgEvent {
    const event: OrgEvent = {
      ...input,
      id: id("e"),
      registered: true,
      seatsTaken: 1,
    };
    set({
      events: [event, ...state.events],
      notifications: [
        {
          id: id("n"),
          kind: "EVENT",
          title: "Your event is live",
          body: `${event.title} · ${event.host.name}`,
          at: nowIso(),
          read: false,
          href: "/events",
        },
        ...state.notifications,
      ],
      toasts: [
        ...state.toasts,
        { id: id("toast"), title: "Event created", body: event.title, tone: "success" },
      ],
    });
    return event;
  },

  toggleEventRegistration(eventId: string) {
    const event = state.events.find((e) => e.id === eventId);
    if (!event) return;
    const registering = !event.registered;

    const events = state.events.map((e) =>
      e.id !== eventId
        ? e
        : { ...e, registered: registering, seatsTaken: e.seatsTaken + (registering ? 1 : -1) },
    );

    if (!registering) {
      // cancelling should not leave a stale reminder sitting in the bell
      set({
        events,
        notifications: state.notifications.filter((n) => n.eventId !== eventId),
        toasts: [
          ...state.toasts,
          { id: id("toast"), title: "Registration cancelled", body: event.title, tone: "default" },
        ],
      });
      return;
    }

    set({
      events,
      notifications: [
        {
          id: id("n"),
          kind: "EVENT",
          title: "You are registered",
          body: `${event.title} · ${new Date(event.startsAt).toLocaleString("en", {
            weekday: "short",
            day: "numeric",
            month: "short",
            hour: "numeric",
            minute: "2-digit",
          })}`,
          at: nowIso(),
          read: false,
          href: "/events",
          eventId,
        },
        ...state.notifications,
      ],
      toasts: [
        ...state.toasts,
        {
          id: id("toast"),
          title: "You are registered",
          body: `We will remind you before ${event.title} starts.`,
          tone: "success",
        },
      ],
    });
  },

  pushToast(toast: Omit<Toast, "id">) {
    set({ toasts: [...state.toasts, { ...toast, id: id("toast") }] });
  },

  dismissToast(toastId: string) {
    set({ toasts: state.toasts.filter((t) => t.id !== toastId) });
  },

  markNotificationRead(notificationId: string) {
    set({
      notifications: state.notifications.map((n) =>
        n.id === notificationId ? { ...n, read: true } : n,
      ),
    });
  },

  markAllNotificationsRead() {
    set({ notifications: state.notifications.map((n) => ({ ...n, read: true })) });
  },

  updatePreferences(patch: Partial<Preferences>) {
    set({ preferences: { ...state.preferences, ...patch } });
  },

  updateProfile(patch: Partial<UserProfile>) {
    set({ profile: { ...state.profile, ...patch } });
  },

  /**
   * Called after a successful register or login. The profile shown across the
   * app comes from the signed-in user, which is why the dashboard stops saying
   * "Roshan" once somebody else signs up.
   */
  startSession(auth: AuthResponse) {
    setToken(auth.token);
    set({
      session: { status: "authenticated", userId: auth.user.id, email: auth.user.email },
      profile: {
        ...state.profile,
        displayName: auth.user.displayName,
        username: auth.user.username,
      },
    });
  },

  /** "Look around first, without an account" - can browse, cannot be credited. */
  startGuestSession() {
    set({
      session: { status: "guest", userId: null, email: null },
      profile: { ...state.profile, displayName: "Guest", username: "guest" },
    });
  },

  endSession() {
    clearToken();
    set({
      session: { status: "anonymous", userId: null, email: null },
      profile: initialState.profile,
      notifications: state.notifications.map((n) => ({ ...n, read: true })),
    });
  },

  /** Throws away everything posted locally and returns to the seeded content. */
  resetLocalData() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    // keep whoever is signed in; this clears content, not the session
    state = { ...initialState, session: state.session, profile: state.profile };
    persist();
    listeners.forEach((l) => l());
  },
};

/** Whole-state hook. Components destructure what they need. */
export function useAppState(): State {
  return useSyncExternalStore(store.subscribe, store.snapshot, store.snapshot);
}
