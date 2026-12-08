import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { get, post } from '../services/api';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    get('/auth/me').then((r) => setUser(r.data)).catch(() => setUser(null)).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const onExpired = () => { setUser((u) => { if (u) toast.error('Your session expired. Please log in again.'); return null; }); };
    window.addEventListener('auth:expired', onExpired);
    return () => window.removeEventListener('auth:expired', onExpired);
  }, []);

  const login = useCallback(async (body) => { const r = await post('/auth/login', body); setUser(r.data); return r.data; }, []);
  const register = useCallback(async (body) => { const r = await post('/auth/register', body); setUser(r.data); return r.data; }, []);
  const google = useCallback(async (credential) => { const r = await post('/auth/google', { credential }); setUser(r.data); return r.data; }, []);
  const logout = useCallback(async () => { try { await post('/auth/logout'); } finally { setUser(null); } }, []);

  const value = useMemo(() => ({ user, loading, login, register, google, logout, isAdmin: user?.role === 'admin' }), [user, loading, login, register, google, logout]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
