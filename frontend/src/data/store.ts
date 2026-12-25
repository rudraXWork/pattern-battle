import { useSyncExternalStore } from 'react';
import { clearToken, setToken, type AuthResponse } from './auth';
import type { AppNotification, OrgEvent, Preferences, Session, Thread, UserProfile, UserStats } from './types';
export interface Toast { id: string; title: string; body?: string; tone: 'default' | 'success' }
interface State {
  threads: Thread[]; events: OrgEvent[]; notifications: AppNotification[];
  preferences: Preferences; profile: UserProfile; session: Session;
  stats: UserStats | null; toasts: Toast[];
}
const initial: State = {
  threads: [], events: [], notifications: [], stats: null, toasts: [],
  preferences: { editorFontSize: 12.5, editorTabSize: 4, editorMinimap: false, notifyBattleInvites: true, notifyAnswers: true, notifyEvents: true, publicProfile: true },
  profile: { displayName: 'Guest', username: 'guest', bio: '', college: '', githubHandle: '' },
  session: { status: 'anonymous', canJudge: false, userId: null, email: null },
};
let state: State = { ...initial };
const listeners = new Set<() => void>();
function set(patch: Partial<State>) { state = { ...state, ...patch }; listeners.forEach((fn) => fn()); }
export const store = {
  subscribe(fn: () => void) { listeners.add(fn); return () => { listeners.delete(fn); }; },
  snapshot: () => state,
  load: set,
  startSession(auth: AuthResponse) {
    setToken(auth.token);
    set({ ...initial, session: { status: auth.user.guest ? 'guest' : 'authenticated', userId: auth.user.id, canJudge: auth.user.canJudge, email: auth.user.email }, profile: { ...initial.profile, displayName: auth.user.displayName, username: auth.user.username } });
  },
  endSession() { clearToken(); set({ ...initial }); },
  pushToast(toast: Omit<Toast, 'id'>) { set({ toasts: [...state.toasts, { ...toast, id: crypto.randomUUID() }] }); },
  dismissToast(id: string) { set({ toasts: state.toasts.filter((t) => t.id !== id) }); },
};
window.addEventListener('pattern-battle:unauthorized', () => store.endSession());
export function useAppState() { return useSyncExternalStore(store.subscribe, store.snapshot, store.snapshot); }
