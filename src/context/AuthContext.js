import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { clearAuth, loadAuth, saveAuth, setInvalidTokenHandler, wpRequest } from '../services/api';
import { WP_CUSTOM_URL, WP_JWT_URL } from '../services/wordpress';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(() => loadAuth());
  // Dok se token iz localStorage-a ne provjeri na serveru, ne znamo je li korisnik zaista prijavljen.
  const [checking, setChecking] = useState(() => Boolean(loadAuth()?.token));

  const logout = useCallback(() => {
    clearAuth();
    setAuth(null);
  }, []);

  // api.js nas obavijesti kad poslužitelj odbije token (jwt_auth_invalid_token).
  useEffect(() => {
    setInvalidTokenHandler(() => {
      logout();
      if (window.location.pathname !== '/anmelden') {
        window.location.assign('/anmelden');
      }
    });
  }, [logout]);

  // Pri pokretanju: provjeri token i osvježi ulogu / potvrdu e-maila.
  useEffect(() => {
    const stored = loadAuth();
    if (!stored?.token) return undefined;
    let cancelled = false;
    (async () => {
      try {
        await wpRequest(`${WP_JWT_URL}/token/validate`, { method: 'POST' });
        const me = await wpRequest(`${WP_CUSTOM_URL}/me`);
        if (cancelled) return;
        const next = { ...stored, displayName: me.displayName, role: me.role, emailVerified: me.emailVerified };
        saveAuth(next);
        setAuth(next);
      } catch (err) {
        if (!cancelled && (err.status === 401 || err.status === 403)) logout();
      } finally {
        if (!cancelled) setChecking(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [logout]);

  /** Prijava: e-mail (ili korisničko ime vlasnice) + lozinka. Baca ApiError. */
  const login = useCallback(async (username, password) => {
    const data = await wpRequest(`${WP_JWT_URL}/token`, { method: 'POST', body: { username, password }, auth: false });
    const next = {
      token: data.token,
      displayName: data.userDisplayName,
      role: data.role,
      emailVerified: data.emailVerified,
    };
    saveAuth(next);
    setAuth(next);
    return next;
  }, []);

  /** Ponovno čita ulogu i potvrdu e-maila (npr. nakon potvrde e-maila u drugoj kartici). */
  const refresh = useCallback(async () => {
    const stored = loadAuth();
    if (!stored?.token) return null;
    const me = await wpRequest(`${WP_CUSTOM_URL}/me`);
    const next = { ...stored, displayName: me.displayName, role: me.role, emailVerified: me.emailVerified };
    saveAuth(next);
    setAuth(next);
    return next;
  }, []);

  const value = useMemo(
    () => ({
      token: auth?.token || null,
      displayName: auth?.displayName || '',
      role: auth?.role || null,
      emailVerified: Boolean(auth?.emailVerified),
      isLoggedIn: Boolean(auth?.token),
      checking,
      login,
      logout,
      refresh,
    }),
    [auth, checking, login, logout, refresh],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
