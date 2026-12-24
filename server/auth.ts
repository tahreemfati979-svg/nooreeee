import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import {
  checkLoginRateLimit,
  claimInitialAdminCredential,
  clearLoginRateLimit,
  createSessionRecord,
  deleteSessionByTokenHash,
  getSavedAdminCredential,
  getSessionByTokenHash,
  logActivity,
  recordFailedLoginAttempt,
  updateSavedAdminPassword,
} from './db.ts';
import { changePasswordSchema, loginSchema, setupAdminSchema } from './validators.ts';

export const SESSION_COOKIE_NAME = 'noore_admin_session';
export const SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours
export const INVALID_LOGIN_MESSAGE = 'Invalid email or password.';

// Pre-computed dummy bcrypt hash (random unused value) for constant-time rejection when email doesn't match
const DUMMY_BCRYPT_HASH = bcrypt.hashSync(crypto.randomBytes(24).toString('hex'), 10);

export interface AdminSessionContext {
  tokenHash: string;
  email: string;
  csrfToken: string;
  expiresAt: number;
}

declare global {
  namespace Express {
    interface Request {
      adminSession?: AdminSessionContext;
    }
  }
}

function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value, 'utf8').digest('hex');
}

function safeEqualStrings(a: string, b: string): boolean {
  const digestA = crypto.createHash('sha256').update(a, 'utf8').digest();
  const digestB = crypto.createHash('sha256').update(b, 'utf8').digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const cookies: Record<string, string> = {};
  if (!cookieHeader) return cookies;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    try {
      cookies[key] = decodeURIComponent(val);
    } catch {
      cookies[key] = val;
    }
  }
  return cookies;
}

function stripWrappingQuotes(value: string): string {
  const trimmed = value.trim();
  if (
    trimmed.length >= 2 &&
    ((trimmed.startsWith('"') && trimmed.endsWith('"')) ||
      (trimmed.startsWith("'") && trimmed.endsWith("'")))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

const BCRYPT_HASH_RE = /^\$2[aby]\$\d{2}\$.{53}$/;
const BCRYPT_PREFIX_RE = /^\$2[aby]\$/;
let cachedDerivedSecretKey = '';
let cachedDerivedBcryptHash = '';

function getEnvAdminCredentials(): { email: string; passwordHash: string; isMalformedBcrypt: boolean } | null {
  const email = stripWrappingQuotes(process.env.ADMIN_EMAIL || '').toLowerCase();
  const rawHash = stripWrappingQuotes(process.env.ADMIN_PASSWORD_HASH || '').replace(/\\\$/g, '$');
  if (!email || !rawHash) return null;

  if (BCRYPT_HASH_RE.test(rawHash)) {
    return { email, passwordHash: rawHash, isMalformedBcrypt: false };
  }

  // Reject truncated/corrupted bcrypt hashes so nobody can accidentally log in with a partial hash string
  if (BCRYPT_PREFIX_RE.test(rawHash)) {
    return { email, passwordHash: '', isMalformedBcrypt: true };
  }

  // If the admin entered a direct password in ADMIN_PASSWORD_HASH instead of a pre-computed hash,
  // derive a salted bcrypt hash once in memory and always verify with constant-time bcrypt.compare.
  const secretKey = sha256Hex(rawHash);
  if (secretKey !== cachedDerivedSecretKey || !cachedDerivedBcryptHash) {
    cachedDerivedBcryptHash = bcrypt.hashSync(rawHash, 10);
    cachedDerivedSecretKey = secretKey;
  }
  return { email, passwordHash: cachedDerivedBcryptHash, isMalformedBcrypt: false };
}

export function getAdminAuthStatus(): { envConfigured: boolean; needsSetup: boolean } {
  const envCreds = getEnvAdminCredentials();
  if (envCreds) {
    return { envConfigured: true, needsSetup: false };
  }
  const saved = getSavedAdminCredential();
  return { envConfigured: false, needsSetup: !saved };
}

export function verifySameOrigin(req: Request): boolean {
  const origin = req.get('origin');
  if (!origin) return true; // Non-browser clients without Origin rely on cookie/CSRF header
  try {
    const originHost = new URL(origin).host.toLowerCase();
    const forwardedHost = (req.get('x-forwarded-host') || '').split(',')[0]?.trim().toLowerCase();
    const directHost = (req.get('host') || '').trim().toLowerCase();
    if (originHost && (originHost === forwardedHost || originHost === directHost)) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

function setSessionCookie(res: Response, rawToken: string, maxAgeSec: number) {
  const cookie = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(rawToken)}`,
    'Path=/',
    `Max-Age=${maxAgeSec}`,
    'HttpOnly',
    'Secure',
    'SameSite=None',
    'Partitioned',
  ].join('; ');
  res.setHeader('Set-Cookie', cookie);
}

function clearSessionCookie(res: Response) {
  const cookie = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'Max-Age=0',
    'HttpOnly',
    'Secure',
    'SameSite=None',
    'Partitioned',
  ].join('; ');
  res.setHeader('Set-Cookie', cookie);
}

function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim().slice(0, 64);
  }
  return (req.ip || req.socket.remoteAddress || 'unknown').slice(0, 64);
}

function issueSession(res: Response, email: string): { csrfToken: string; expiresAt: number } {
  const rawToken = crypto.randomBytes(32).toString('base64url');
  const tokenHash = sha256Hex(rawToken);
  const csrfToken = crypto.randomBytes(24).toString('base64url');
  const expiresAt = Date.now() + SESSION_TTL_MS;

  createSessionRecord({ tokenHash, email, csrfToken, expiresAt });
  setSessionCookie(res, rawToken, Math.floor(SESSION_TTL_MS / 1000));
  return { csrfToken, expiresAt };
}

export function resolveSessionFromRequest(req: Request): AdminSessionContext | null {
  const cookies = parseCookies(req.headers.cookie);
  const rawToken = cookies[SESSION_COOKIE_NAME];
  if (!rawToken) return null;
  const tokenHash = sha256Hex(rawToken);
  return getSessionByTokenHash(tokenHash);
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const session = resolveSessionFromRequest(req);
  if (!session) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  req.adminSession = session;
  next();
}

export function requireCsrf(req: Request, res: Response, next: NextFunction) {
  if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') {
    next();
    return;
  }
  if (!verifySameOrigin(req)) {
    res.status(403).json({ error: 'Cross-origin request blocked.' });
    return;
  }
  const session = req.adminSession;
  if (!session) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const csrfHeader = (req.get('x-csrf-token') || '').trim();
  if (!csrfHeader || !safeEqualStrings(csrfHeader, session.csrfToken)) {
    res.status(403).json({ error: 'Invalid or missing CSRF token. Please refresh and try again.' });
    return;
  }
  next();
}

export function handleGetSession(req: Request, res: Response) {
  res.setHeader('Cache-Control', 'no-store');
  const status = getAdminAuthStatus();
  const session = resolveSessionFromRequest(req);
  if (!session) {
    res.json({
      authenticated: false,
      envConfigured: status.envConfigured,
      needsSetup: status.needsSetup,
      user: null,
      csrfToken: null,
      expiresAt: null,
    });
    return;
  }
  res.json({
    authenticated: true,
    envConfigured: status.envConfigured,
    needsSetup: false,
    user: { email: session.email },
    csrfToken: session.csrfToken,
    expiresAt: session.expiresAt,
  });
}

export async function handleSetupAdmin(req: Request, res: Response) {
  res.setHeader('Cache-Control', 'no-store');
  if (!verifySameOrigin(req) || req.get('x-requested-with') !== 'XMLHttpRequest') {
    res.status(403).json({ error: 'Request blocked by security check.' });
    return;
  }
  const status = getAdminAuthStatus();
  if (status.envConfigured || !status.needsSetup) {
    res.status(409).json({ error: 'Admin account is already configured.' });
    return;
  }
  const parsed = setupAdminSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Please provide a valid email and strong password.' });
    return;
  }
  const email = parsed.data.email.trim().toLowerCase();
  const passwordHash = await bcrypt.hash(parsed.data.password, 10);
  const claimed = claimInitialAdminCredential(email, passwordHash);
  if (!claimed) {
    res.status(409).json({ error: 'Admin account is already configured.' });
    return;
  }
  const { csrfToken, expiresAt } = issueSession(res, email);
  logActivity(email, 'admin_setup', 'auth', email, 'Completed initial admin account setup');
  res.status(201).json({
    authenticated: true,
    envConfigured: false,
    needsSetup: false,
    user: { email },
    csrfToken,
    expiresAt,
  });
}

export async function handleLogin(req: Request, res: Response) {
  res.setHeader('Cache-Control', 'no-store');
  if (!verifySameOrigin(req) || req.get('x-requested-with') !== 'XMLHttpRequest') {
    res.status(403).json({ error: 'Request blocked by security check.' });
    return;
  }

  const ip = getClientIp(req);
  const ipKey = `ip:${ip}`;
  const ipLimit = checkLoginRateLimit(ipKey);
  if (!ipLimit.allowed) {
    const mins = Math.max(1, Math.ceil(ipLimit.retryAfterSec / 60));
    res.status(429).json({
      error: `Too many failed login attempts. Please try again in ${mins} minute${mins === 1 ? '' : 's'}.`,
    });
    return;
  }

  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    recordFailedLoginAttempt(ipKey);
    res.status(401).json({ error: INVALID_LOGIN_MESSAGE });
    return;
  }

  const inputEmail = parsed.data.email.trim().toLowerCase();
  const emailKey = `email:${inputEmail}`;
  const emailLimit = checkLoginRateLimit(emailKey);
  if (!emailLimit.allowed) {
    const mins = Math.max(1, Math.ceil(emailLimit.retryAfterSec / 60));
    res.status(429).json({
      error: `Too many failed login attempts. Please try again in ${mins} minute${mins === 1 ? '' : 's'}.`,
    });
    return;
  }

  const envCreds = getEnvAdminCredentials();
  if (envCreds?.isMalformedBcrypt) {
    res.status(500).json({
      error: 'ADMIN_PASSWORD_HASH appears to be a truncated or invalid bcrypt hash. Please paste the full 60-character hash (starting with $2a$, $2b$, or $2y$) in Settings > Secrets.',
    });
    return;
  }
  const activeCreds = envCreds || getSavedAdminCredential();
  if (!activeCreds) {
    res.status(403).json({ error: 'Admin account has not been initialized yet.' });
    return;
  }

  const emailMatches = safeEqualStrings(inputEmail, activeCreds.email.trim().toLowerCase());
  const hashToCheck = emailMatches ? activeCreds.passwordHash : DUMMY_BCRYPT_HASH;
  let passwordMatches = false;
  try {
    passwordMatches = await bcrypt.compare(parsed.data.password, hashToCheck);
  } catch {
    passwordMatches = false;
  }

  if (!emailMatches || !passwordMatches) {
    recordFailedLoginAttempt(ipKey);
    recordFailedLoginAttempt(emailKey);
    logActivity(inputEmail, 'login_failed', 'auth', '', `Failed sign-in attempt from ${ip}`);
    res.status(401).json({ error: INVALID_LOGIN_MESSAGE });
    return;
  }

  clearLoginRateLimit(ipKey);
  clearLoginRateLimit(emailKey);

  const { csrfToken, expiresAt } = issueSession(res, activeCreds.email.trim().toLowerCase());
  logActivity(activeCreds.email.trim().toLowerCase(), 'login', 'auth', '', 'Signed in to Admin Dashboard');

  res.json({
    authenticated: true,
    envConfigured: Boolean(envCreds),
    needsSetup: false,
    user: { email: activeCreds.email.trim().toLowerCase() },
    csrfToken,
    expiresAt,
  });
}

export function handleLogout(req: Request, res: Response) {
  res.setHeader('Cache-Control', 'no-store');
  if (!verifySameOrigin(req)) {
    res.status(403).json({ error: 'Cross-origin request blocked.' });
    return;
  }
  const session = resolveSessionFromRequest(req);
  if (session) {
    const csrfHeader = (req.get('x-csrf-token') || '').trim();
    if (csrfHeader && !safeEqualStrings(csrfHeader, session.csrfToken)) {
      res.status(403).json({ error: 'Invalid CSRF token.' });
      return;
    }
    deleteSessionByTokenHash(session.tokenHash);
    logActivity(session.email, 'logout', 'auth', '', 'Signed out from Admin Dashboard');
  }
  clearSessionCookie(res);
  res.json({ ok: true });
}

export async function handleChangePassword(req: Request, res: Response) {
  const session = req.adminSession;
  if (!session) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  if (getEnvAdminCredentials()) {
    res.status(400).json({
      error: 'Admin password is managed by ADMIN_PASSWORD_HASH environment variable. Update it in Settings > Secrets.',
    });
    return;
  }
  const parsed = changePasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid password payload.' });
    return;
  }
  const saved = getSavedAdminCredential();
  if (!saved) {
    res.status(404).json({ error: 'Admin credentials not found.' });
    return;
  }
  const matches = await bcrypt.compare(parsed.data.currentPassword, saved.passwordHash);
  if (!matches) {
    res.status(401).json({ error: 'Current password is incorrect.' });
    return;
  }
  const newHash = await bcrypt.hash(parsed.data.newPassword, 10);
  updateSavedAdminPassword(newHash);
  logActivity(session.email, 'password_changed', 'auth', session.email, 'Updated admin account password');
  res.json({ ok: true, message: 'Password updated successfully.' });
}
