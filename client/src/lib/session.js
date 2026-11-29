import { api, setUnauthorizedHandler } from './api';
import { storage } from './storage';

/**
 * The signed-in user, kept outside React on purpose: React Router middleware
 * runs before any component renders, so it needs to read the session without
 * hooks. AuthContext subscribes to this store to give components the same data.
 */
let state = { status: 'idle', user: null };
const listeners = new Set();

function set(next) {
  state = { ...state, ...next };
  listeners.forEach((fn) => fn());
}

export const session = {
  getState: () => state,

  subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },

  // First navigation: turn a saved token back into a user (once per page load).
  async restore() {
    if (state.status !== 'idle') return;
    if (!storage.getToken()) {
      set({ status: 'ready' });
      return;
    }
    set({ status: 'loading' });
    try {
      const { user } = await api.get('/auth/me');
      set({ status: 'ready', user });
    } catch {
      storage.setToken(null);
      set({ status: 'ready', user: null });
    }
  },

  signIn({ token, user }) {
    storage.setToken(token);
    set({ status: 'ready', user });
  },

  setUser(user) {
    set({ user });
  },

  signOut() {
    storage.setToken(null);
    set({ status: 'ready', user: null });
  },
};

// Any 401 from the API (expired or revoked token) ends the session.
setUnauthorizedHandler(() => {
  if (state.user) session.signOut();
});
