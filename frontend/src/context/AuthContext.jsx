import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { apiRequest, clearSession, getSession, saveSession } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => getSession());
  const [loading, setLoading] = useState(Boolean(getSession()?.token));

  useEffect(() => {
    let active = true;
    const current = getSession();
    if (!current?.token) {
      setLoading(false);
      return undefined;
    }
    apiRequest('/auth/me', { token: current.token })
      .then(({ user }) => {
        if (!active) return;
        const next = { token: current.token, user };
        saveSession(next);
        setSession(next);
      })
      .catch(() => {
        if (!active) return;
        clearSession();
        setSession(null);
      })
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, []);

  const signIn = useCallback((next) => {
    saveSession(next);
    setSession(next);
  }, []);

  const signOut = useCallback(async () => {
    const current = session;
    clearSession();
    setSession(null);
    if (current?.token) await apiRequest('/auth/logout', { method: 'POST', token: current.token });
  }, [session]);

  const value = useMemo(() => ({ session, user: session?.user || null, token: session?.token || null, loading, signIn, signOut }), [session, loading, signIn, signOut]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider.');
  return value;
}
