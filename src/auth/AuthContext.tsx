import React, { createContext, useContext, useMemo, useState } from 'react';

export type AuthUser = {
  id: string;
  name: string;
  email: string;
};

type StoredUser = AuthUser & {
  passwordSalt: string;
  passwordHash: string;
};

type AuthContextValue = {
  user: AuthUser | null;
  signUp: (name: string, email: string, password: string) => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => void;
};

const USERS_KEY = 'freductive-auth-users';
const SESSION_KEY = 'freductive-auth-session';
const AuthContext = createContext<AuthContextValue | null>(null);

const getStoredUsers = (): StoredUser[] => {
  const rawUsers = localStorage.getItem(USERS_KEY);
  if (!rawUsers) return [];

  const parsedUsers: unknown = JSON.parse(rawUsers);
  if (!Array.isArray(parsedUsers)) throw new Error('Saved account data could not be read.');
  return parsedUsers as StoredUser[];
};

const saveStoredUsers = (users: StoredUser[]) => {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
};

const bytesToHex = (bytes: ArrayBuffer) =>
  Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, '0')).join('');

const hashPassword = async (password: string, salt: string) => {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  const derived = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      hash: 'SHA-256',
      iterations: 100000,
      salt: encoder.encode(salt),
    },
    key,
    256,
  );
  return bytesToHex(derived);
};

const getSessionUser = (): AuthUser | null => {
  try {
    const session = localStorage.getItem(SESSION_KEY);
    return session ? (JSON.parse(session) as AuthUser) : null;
  } catch {
    return null;
  }
};

const createId = () => {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
};

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(getSessionUser);

  const signUp = async (name: string, email: string, password: string) => {
    const normalizedEmail = email.trim().toLowerCase();
    const normalizedName = name.trim();
    if (!normalizedName || !normalizedEmail || !password) throw new Error('All account fields are required.');

    const users = getStoredUsers();
    if (users.some((storedUser) => storedUser.email === normalizedEmail)) {
      throw new Error('An account with this email already exists.');
    }

    const passwordSalt = createId();
    const passwordHash = await hashPassword(password, passwordSalt);
    const newUser: StoredUser = {
      id: createId(),
      name: normalizedName,
      email: normalizedEmail,
      passwordSalt,
      passwordHash,
    };
    saveStoredUsers([...users, newUser]);

    const sessionUser = { id: newUser.id, name: newUser.name, email: newUser.email };
    try {
      localStorage.setItem(SESSION_KEY, JSON.stringify(sessionUser));
    } catch {
      throw new Error('The account was created, but the sign-in session could not be saved.');
    }
    setUser(sessionUser);
  };

  const signIn = async (email: string, password: string) => {
    const normalizedEmail = email.trim().toLowerCase();
    const storedUser = getStoredUsers().find((candidate) => candidate.email === normalizedEmail);
    if (!storedUser) throw new Error('No account found for this email.');

    const passwordHash = await hashPassword(password, storedUser.passwordSalt);
    if (passwordHash !== storedUser.passwordHash) throw new Error('Incorrect email or password.');

    const sessionUser = { id: storedUser.id, name: storedUser.name, email: storedUser.email };
    try {
      localStorage.setItem(SESSION_KEY, JSON.stringify(sessionUser));
    } catch {
      throw new Error('Account verified, but the sign-in session could not be saved.');
    }
    setUser(sessionUser);
  };

  const signOut = () => {
    localStorage.removeItem(SESSION_KEY);
    setUser(null);
  };

  const value = useMemo(() => ({ user, signUp, signIn, signOut }), [user]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
