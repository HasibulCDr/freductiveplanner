import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';

export type AuthUser = {
  id: string;
  name: string;
  email: string;
};

type AuthContextValue = {
  user: AuthUser | null;
  loading: boolean;
  signUp: (name: string, email: string, password: string) => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

const authApiUrl = (import.meta.env.VITE_AUTH_API_URL as string | undefined)?.replace(/\/$/, '') || '';

const request = async (path: string, body?: Record<string, string>) => {
  let response: Response;
  try {
    response = await fetch(`${authApiUrl}/api/auth${path}`, {
      method: body ? 'POST' : 'GET',
      headers: body ? { 'Content-Type': 'application/json', Accept: 'application/json' } : { Accept: 'application/json' },
      credentials: 'include',
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error(
        'Unable to reach the authentication server. On a phone, open the app using your computer\'s network address (not localhost), and make sure both devices are on the same Wi-Fi.',
      );
    }
    throw error;
  }
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error || 'Authentication request failed.');
  return payload;
};

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    request('/me')
      .then((payload) => {
        if (active) setUser(payload.user);
      })
      .catch(() => {
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const signUp = async (name: string, email: string, password: string) => {
    const payload = await request('/signup', { name, email, password });
    setUser(payload.user);
  };

  const signIn = async (email: string, password: string) => {
    const payload = await request('/signin', { email, password });
    setUser(payload.user);
  };

  const signOut = async () => {
    await request('/signout', {});
    setUser(null);
  };

  const value = useMemo(() => ({ user, loading, signUp, signIn, signOut }), [user, loading]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
