import crypto from 'crypto';
import type { NextFunction, Request, Response } from 'express';
import { getAdminCredentialByUsername, getFirstAdminUsername } from './store.ts';
import { sendOtpViaTelegram } from './telegramBot.ts';

const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16
    ? process.env.SESSION_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

interface PendingChallenge {
  challengeId: string;
  username: string;
  code: string;
  expiresAt: number;
}

const challenges = new Map<string, PendingChallenge>();
const revokedTokens = new Set<string>();

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf-8');
  const bufB = Buffer.from(b, 'utf-8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function getEnvAdminConfig(): { username: string; passcode: string } | null {
  const passcode = process.env.ADMIN_PASSCODE?.trim();
  if (!passcode) return null;
  const username = process.env.ADMIN_USERNAME?.trim() || 'admin';
  return { username, passcode };
}

export async function getAuthStatus(): Promise<{ needsSetup: boolean; configuredUsername: string | null }> {
  const envAdmin = getEnvAdminConfig();
  if (envAdmin) {
    return { needsSetup: false, configuredUsername: envAdmin.username };
  }
  return {
    needsSetup: false,
    configuredUsername: await getFirstAdminUsername(),
  };
}

export async function verifyCredentialsAndCreateChallenge(
  username: string,
  password: string
): Promise<{ ok: boolean; challengeId?: string; statusCode?: number; error?: string }> {
  const cleanUser = username.trim();
  const envAdmin = getEnvAdminConfig();

  let verified = false;
  if (envAdmin) {
    verified = safeEqual(cleanUser, envAdmin.username) && safeEqual(password, envAdmin.passcode);
  } else {
    const cred = await getAdminCredentialByUsername(cleanUser);
    if (!cred) {
      return { ok: false, statusCode: 401, error: 'Invalid username or password.' };
    }
    const candidateHash = hashPassword(password, cred.salt);
    verified =
      safeEqual(cleanUser, cred.username) &&
      safeEqual(candidateHash, cred.hash);
  }

  if (!verified) {
    return { ok: false, statusCode: 401, error: 'Invalid username or password.' };
  }

  // Clean expired challenges
  const now = Date.now();
  for (const [id, ch] of challenges.entries()) {
    if (ch.expiresAt < now) {
      challenges.delete(id);
    }
  }

  const challengeId = crypto.randomBytes(16).toString('hex');
  const code = String(crypto.randomInt(100000, 999999));
  challenges.set(challengeId, {
    challengeId,
    username: cleanUser,
    code,
    expiresAt: now + 5 * 60 * 1000,
  });

  const delivery = await sendOtpViaTelegram(cleanUser, code);
  if (!delivery.sent) {
    challenges.delete(challengeId);
    return {
      ok: false,
      statusCode: 503,
      error: delivery.error || 'Unable to send OTP to Telegram.',
    };
  }

  console.info(
    `[WEB MANAGEMENT OTP] Operator "${cleanUser}" confirmation code delivered via Telegram (${delivery.recipientCount} chat(s)).`
  );
  return {
    ok: true,
    challengeId,
  };
}

function signToken(payloadObj: { username: string; role: string; exp: number; jti: string }): string {
  const payload = Buffer.from(JSON.stringify(payloadObj), 'utf-8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifyToken(token: string): { username: string; role: string; jti: string } | null {
  if (!token || revokedTokens.has(token)) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  if (!safeEqual(sig, expectedSig)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as {
      username: string;
      role: string;
      exp: number;
      jti: string;
    };
    if (!parsed.exp || Date.now() > parsed.exp) return null;
    return { username: parsed.username, role: parsed.role, jti: parsed.jti };
  } catch {
    return null;
  }
}

export function verifyChallengeCode(
  challengeId: string,
  code: string
): { ok: boolean; token?: string; user?: { username: string; role: string }; error?: string } {
  const ch = challenges.get(challengeId);
  if (!ch) {
    return { ok: false, error: 'Confirmation session expired. Please log in again.' };
  }
  if (Date.now() > ch.expiresAt) {
    challenges.delete(challengeId);
    return { ok: false, error: 'Confirmation code expired. Please log in again.' };
  }
  if (!safeEqual(code.trim(), ch.code)) {
    return { ok: false, error: 'Incorrect confirmation code.' };
  }
  challenges.delete(challengeId);

  const token = signToken({
    username: ch.username,
    role: 'Administrator',
    exp: Date.now() + 12 * 60 * 60 * 1000,
    jti: crypto.randomBytes(12).toString('hex'),
  });

  return {
    ok: true,
    token,
    user: { username: ch.username, role: 'Administrator' },
  };
}

export function revokeSessionToken(token: string): void {
  if (token) revokedTokens.add(token);
}

export interface AuthenticatedRequest extends Request {
  user?: { username: string; role: string; jti: string };
  token?: string;
}

export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const token = authHeader.slice(7).trim();
  const decoded = verifyToken(token);
  if (!decoded) {
    res.status(401).json({ error: 'Session expired or invalid.' });
    return;
  }
  req.user = decoded;
  req.token = token;
  next();
}
