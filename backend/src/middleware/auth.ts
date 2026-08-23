// ============================================================================
// SENTIO TRADE — AUTH MIDDLEWARE & UTILITIES
// JWT-based authentication with bcrypt password hashing.
// ============================================================================

import { type Request, type Response, type NextFunction } from 'express';
import { config } from '../config/index.js';
import { queryOne } from '../config/database.js';

// Simple JWT implementation using built-in crypto (no jsonwebtoken dep needed)
import crypto from 'crypto';

interface JWTPayload {
  userId: string;
  email: string;
  tier: string;
  iat: number;
  exp: number;
}

export function signJWT(payload: Omit<JWTPayload, 'iat' | 'exp'>): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const now = Math.floor(Date.now() / 1000);
  const expiresIn = parseDuration(config.auth.jwtExpiresIn);

  const body = Buffer.from(JSON.stringify({
    ...payload,
    iat: now,
    exp: now + expiresIn,
  })).toString('base64url');

  const signature = crypto
    .createHmac('sha256', config.auth.jwtSecret)
    .update(`${header}.${body}`)
    .digest('base64url');

  return `${header}.${body}.${signature}`;
}

export function verifyJWT(token: string): JWTPayload | null {
  try {
    const [header, body, signature] = token.split('.');
    const expectedSig = crypto
      .createHmac('sha256', config.auth.jwtSecret)
      .update(`${header}.${body}`)
      .digest('base64url');

    if (signature !== expectedSig) return null;

    const payload = JSON.parse(Buffer.from(body, 'base64url').toString()) as JWTPayload;
    if (payload.exp < Math.floor(Date.now() / 1000)) return null;

    return payload;
  } catch {
    return null;
  }
}

// Simple password hashing using PBKDF2
export async function hashPassword(password: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const salt = crypto.randomBytes(16).toString('hex');
    crypto.pbkdf2(password, salt, 100000, 64, 'sha512', (err, derivedKey) => {
      if (err) return reject(err);
      resolve(`${salt}:${derivedKey.toString('hex')}`);
    });
  });
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  return new Promise((resolve, reject) => {
    const [salt, hash] = stored.split(':');
    crypto.pbkdf2(password, salt, 100000, 64, 'sha512', (err, derivedKey) => {
      if (err) return reject(err);
      const testHash = derivedKey.toString('hex');
      resolve(crypto.timingSafeEqual(Buffer.from(hash), Buffer.from(testHash)));
    });
  });
}

/**
 * Express middleware: attaches `req.user` if a valid JWT is in the Authorization header.
 * Does NOT block unauthenticated requests (use `requireAuth` for that).
 */
export function authMiddleware(req: Request, _res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith('Bearer ')) {
    const token = authHeader.slice(7);
    const payload = verifyJWT(token);
    if (payload) {
      (req as any).user = payload;
    }
  }
  next();
}

/**
 * Express middleware: blocks unauthenticated requests with 401.
 */
export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  if (!(req as any).user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  next();
}

function parseDuration(duration: string): number {
  const match = duration.match(/^(\d+)([smhd])$/);
  if (!match) return 7 * 86400; // default 7 days
  const val = parseInt(match[1]);
  switch (match[2]) {
    case 's': return val;
    case 'm': return val * 60;
    case 'h': return val * 3600;
    case 'd': return val * 86400;
    default: return 7 * 86400;
  }
}
