import { createContext, useContext, useMemo, useSyncExternalStore } from 'react';
import { api } from '../lib/api';
import { session } from '../lib/session';

const AuthContext = createContext(null);

/**
 * Gives components the signed-in user and auth actions. The data itself lives
 * in lib/session.js (so router middleware can read it too); this context
 * subscribes to it, so every component re-renders when the user changes.
 */
export function AuthProvider({ children }) {
  const { user, status } = useSyncExternalStore(session.subscribe, session.getState);

  const actions = useMemo(
    () => ({
      async login(credentials) {
        const result = await api.post('/auth/login', credentials);
        session.signIn(result);
        return result.user;
      },
      async signup(details) {
        const result = await api.post('/auth/register', details);
        session.signIn(result);
        return result.user;
      },
      async updateProfile(changes) {
        const { user: updated } = await api.patch('/users/me', changes);
        session.setUser(updated);
        return updated;
      },
      logout() {
        session.signOut();
      },
    }),
    []
  );

  const value = useMemo(() => ({ user, status, ...actions }), [user, status, actions]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
