import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { Router } from 'express';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const USERS_FILE = path.join(DATA_DIR, 'auth-users.json');
const SESSIONS_FILE = path.join(DATA_DIR, 'auth-sessions.json');
const SESSION_COOKIE = 'freductive_session';
const SESSION_MAX_AGE = 30 * 24 * 60 * 60 * 1000;

const ensureDataDirectory = () => {
  fs.mkdirSync(DATA_DIR, { recursive: true });
};

const readJson = (filePath, fallback) => {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') return fallback;
    throw error;
  }
};

const writeJson = (filePath, value) => {
  ensureDataDirectory();
  const temporaryFile = `${filePath}.${process.pid}.tmp`;
  fs.writeFileSync(temporaryFile, JSON.stringify(value, null, 2));
  fs.renameSync(temporaryFile, filePath);
};

let users = readJson(USERS_FILE, []);
let sessions = readJson(SESSIONS_FILE, {});

const hashPassword = (password, salt) =>
  new Promise((resolve, reject) => {
    crypto.scrypt(password, salt, 64, (error, derivedKey) => {
      if (error) reject(error);
      else resolve(derivedKey.toString('hex'));
    });
  });

const createSession = (userId) => {
  const id = crypto.randomBytes(32).toString('hex');
  sessions[id] = { userId, expiresAt: Date.now() + SESSION_MAX_AGE };
  writeJson(SESSIONS_FILE, sessions);
  return id;
};

const getCookie = (request, name) => {
  const cookies = request.headers.cookie?.split(';') || [];
  for (const cookie of cookies) {
    const [key, ...value] = cookie.trim().split('=');
    if (key === name) return decodeURIComponent(value.join('='));
  }
  return undefined;
};

const setSessionCookie = (request, response, sessionId) => {
  response.cookie(SESSION_COOKIE, sessionId, {
    httpOnly: true,
    sameSite: 'lax',
    secure: Boolean(request.secure),
    maxAge: SESSION_MAX_AGE,
    path: '/',
  });
};

const clearSessionCookie = (request, response) => {
  response.clearCookie(SESSION_COOKIE, {
    httpOnly: true,
    sameSite: 'lax',
    secure: Boolean(request.secure),
    path: '/',
  });
};

const getSessionUser = (request) => {
  const sessionId = getCookie(request, SESSION_COOKIE);
  const session = sessionId ? sessions[sessionId] : undefined;
  if (!session || session.expiresAt <= Date.now()) {
    if (sessionId && sessions[sessionId]) {
      delete sessions[sessionId];
      writeJson(SESSIONS_FILE, sessions);
    }
    return null;
  }
  return users.find((user) => user.id === session.userId) || null;
};

const publicUser = (user) => ({ id: user.id, name: user.name, email: user.email });

export function createAuthRouter() {
  const router = Router();
  router.use((request, response, next) => {
    response.setHeader('Cache-Control', 'no-store');
    next();
  });

  router.get('/me', (request, response) => {
    const user = getSessionUser(request);
    response.json({ user: user ? publicUser(user) : null });
  });

  router.post('/signup', async (request, response) => {
    try {
      const name = String(request.body?.name || '').trim();
      const email = String(request.body?.email || '').trim().toLowerCase();
      const password = String(request.body?.password || '');
      if (name.length < 2 || !email || password.length < 8) {
        return response.status(400).json({ error: 'Enter a name, valid email, and an 8-character password.' });
      }
      if (users.some((user) => user.email === email)) {
        return response.status(409).json({ error: 'An account with this email already exists.' });
      }

      const salt = crypto.randomBytes(16).toString('hex');
      const passwordHash = await hashPassword(password, salt);
      const user = {
        id: crypto.randomUUID(),
        name,
        email,
        passwordSalt: salt,
        passwordHash,
      };
      users.push(user);
      writeJson(USERS_FILE, users);
      setSessionCookie(request, response, createSession(user.id));
      return response.status(201).json({ user: publicUser(user) });
    } catch (error) {
      console.error('Signup failed:', error);
      return response.status(500).json({ error: 'Account creation failed. Please try again.' });
    }
  });

  router.post('/signin', async (request, response) => {
    try {
      const email = String(request.body?.email || '').trim().toLowerCase();
      const password = String(request.body?.password || '');
      const user = users.find((candidate) => candidate.email === email);
      if (!user) return response.status(401).json({ error: 'No account found for this email.' });

      const passwordHash = await hashPassword(password, user.passwordSalt);
      const validPassword = crypto.timingSafeEqual(
        Buffer.from(passwordHash, 'hex'),
        Buffer.from(user.passwordHash, 'hex'),
      );
      if (!validPassword) return response.status(401).json({ error: 'Incorrect email or password.' });

      setSessionCookie(request, response, createSession(user.id));
      return response.json({ user: publicUser(user) });
    } catch (error) {
      console.error('Signin failed:', error);
      return response.status(500).json({ error: 'Sign-in failed. Please try again.' });
    }
  });

  router.post('/signout', (request, response) => {
    const sessionId = getCookie(request, SESSION_COOKIE);
    if (sessionId && sessions[sessionId]) {
      delete sessions[sessionId];
      writeJson(SESSIONS_FILE, sessions);
    }
    clearSessionCookie(request, response);
    response.json({ ok: true });
  });

  return router;
}
