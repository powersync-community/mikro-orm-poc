import React from 'react';

const AUTH_STORAGE_KEY = 'powersync-mikro-orm-auth';

export type AuthUser = {
  id: string;
  fullName: string;
  email: string;
  bio?: string;
  token: string;
  refreshToken: string;
};

type AuthContextValue = {
  user: AuthUser | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (values: { fullName: string; email: string; password: string }) => Promise<void>;
  signOut: () => void;
};

const AuthContext = React.createContext<AuthContextValue | undefined>(undefined);

export const BACKEND_URL = (import.meta.env.VITE_BACKEND_URL ?? 'http://localhost:3001').replace(/\/$/, '');

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = React.useState<AuthUser | null>(() => readStoredUser());
  const [isLoading, setIsLoading] = React.useState(() => Boolean(readStoredUser()?.refreshToken));

  const storeUser = React.useCallback((nextUser: AuthUser | null) => {
    if (nextUser) {
      window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(nextUser));
    } else {
      window.localStorage.removeItem(AUTH_STORAGE_KEY);
    }
    setUser(nextUser);
  }, []);

  const requestAuth = React.useCallback(async (path: string, body: Record<string, unknown>) => {
    const response = await fetch(`${BACKEND_URL}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data?.error ?? 'Authentication failed');
    }

    return data as AuthUser;
  }, []);

  const refreshSession = React.useCallback(
    async (refreshToken: string) => {
      const nextUser = await requestAuth('/user/refresh', { refreshToken });
      storeUser(nextUser);
      return nextUser;
    },
    [requestAuth, storeUser]
  );

  const authenticate = React.useCallback(async (path: string, body: Record<string, unknown>) => {
    setIsLoading(true);
    try {
      storeUser(await requestAuth(path, body));
    } finally {
      setIsLoading(false);
    }
  }, [requestAuth, storeUser]);

  React.useEffect(() => {
    const storedUser = readStoredUser();
    if (!storedUser?.refreshToken) {
      setIsLoading(false);
      return;
    }

    let cancelled = false;
    refreshSession(storedUser.refreshToken)
      .catch(() => {
        if (!cancelled) {
          storeUser(null);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [refreshSession, storeUser]);

  React.useEffect(() => {
    if (!user?.token || !user.refreshToken) {
      return;
    }

    const expiresAt = getTokenExpiresAt(user.token);
    if (!expiresAt) {
      return;
    }

    const refreshInMs = Math.max(30_000, expiresAt - Date.now() - 60_000);
    const timeout = window.setTimeout(() => {
      void refreshSession(user.refreshToken).catch(() => storeUser(null));
    }, refreshInMs);

    return () => window.clearTimeout(timeout);
  }, [refreshSession, storeUser, user?.refreshToken, user?.token]);

  const value = React.useMemo<AuthContextValue>(
    () => {
      const token = isLoading ? null : user?.token ?? null;

      return {
        user,
        token,
        isAuthenticated: Boolean(token),
        isLoading,
        signIn: (email, password) => authenticate('/user/sign-in', { email, password }),
        signUp: ({ fullName, email, password }) => authenticate('/user/sign-up', { fullName, email, password }),
        signOut: () => {
          storeUser(null);
        },
      };
    },
    [authenticate, isLoading, storeUser, user]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = React.useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}

function readStoredUser() {
  if (typeof window === 'undefined') {
    return null;
  }

  try {
    const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
    const user = raw ? (JSON.parse(raw) as Partial<AuthUser>) : null;
    if (!user?.token || !user.refreshToken) {
      window.localStorage.removeItem(AUTH_STORAGE_KEY);
      return null;
    }

    return user as AuthUser;
  } catch {
    window.localStorage.removeItem(AUTH_STORAGE_KEY);
    return null;
  }
}

function getTokenExpiresAt(token: string) {
  try {
    const [, payload] = token.split('.');
    if (!payload) {
      return undefined;
    }

    const normalized = payload.replace(/-/g, '+').replace(/_/g, '/');
    const padded = normalized.padEnd(normalized.length + ((4 - (normalized.length % 4)) % 4), '=');
    const decoded = JSON.parse(window.atob(padded)) as { exp?: number };
    return typeof decoded.exp === 'number' ? decoded.exp * 1000 : undefined;
  } catch {
    return undefined;
  }
}
