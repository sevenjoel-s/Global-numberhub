import fs from 'node:fs';
import path from 'node:path';
import { initializeApp, getApps } from 'firebase-admin/app';
import { getAuth, type DecodedIdToken } from 'firebase-admin/auth';
import type { Request, Response, NextFunction } from 'express';
import { hashApiKey } from './crypto.ts';

const firebaseConfig = JSON.parse(
  fs.readFileSync(path.resolve(process.cwd(), 'firebase-applet-config.json'), 'utf8')
) as { projectId: string };

if (!getApps().length) {
  initializeApp({
    projectId: firebaseConfig.projectId,
  });
}

export const adminAuth = getAuth();

export const BOOTSTRAPPED_ADMIN_EMAIL = 'sevenjoel326@gmail.com';

export interface AuthRequest extends Request {
  user?: DecodedIdToken;
  apiClient?: {
    ownerId: string;
    keyPrefix: string;
    scopes: string[];
  };
}

// Sliding-window rate limiter per IP / identifier
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

export function rateLimit(maxRequests: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const key = `${req.ip || 'unknown'}:${req.baseUrl}${req.path}`;
    const now = Date.now();
    const entry = rateBuckets.get(key);
    if (!entry || now > entry.resetAt) {
      rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }
    if (entry.count >= maxRequests) {
      return res.status(429).json({
        error: 'Rate limit exceeded. Please wait before sending more requests.',
        retryAfterSec: Math.ceil((entry.resetAt - now) / 1000),
      });
    }
    entry.count += 1;
    next();
  };
}

export async function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required. Missing Bearer token.' });
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    return res.status(401).json({ error: 'Authentication required. Empty token.' });
  }
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    if (!decoded.email_verified) {
      return res.status(403).json({ error: 'Verified email address is required for this action.' });
    }
    req.user = decoded;
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired authentication token.' });
  }
}

export function requireAdmin(req: AuthRequest, res: Response, next: NextFunction) {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required.' });
  }
  if (req.user.email !== BOOTSTRAPPED_ADMIN_EMAIL || !req.user.email_verified) {
    return res.status(403).json({ error: 'Administrator privileges required.' });
  }
  next();
}

// In-memory runtime registry for active developer API keys minted via authenticated session
interface RegisteredApiKey {
  ownerId: string;
  keyPrefix: string;
  keyHash: string;
  scopes: string[];
  rateLimitPerMin: number;
  revoked: boolean;
}

const activeApiKeys = new Map<string, RegisteredApiKey>();

export function registerDeveloperApiKey(record: RegisteredApiKey) {
  activeApiKeys.set(record.keyHash, record);
}

export function revokeDeveloperApiKey(keyHash: string, ownerId: string): boolean {
  const existing = activeApiKeys.get(keyHash);
  if (!existing || existing.ownerId !== ownerId) return false;
  existing.revoked = true;
  return true;
}

export function requireDeveloperApiKey(requiredScope: string) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    const rawKey = (req.headers['x-api-key'] as string | undefined)?.trim();
    if (!rawKey) {
      return res.status(401).json({ error: 'Missing X-API-Key header.' });
    }
    const keyHash = hashApiKey(rawKey);
    const record = activeApiKeys.get(keyHash);
    if (!record || record.revoked) {
      return res.status(401).json({ error: 'Invalid or revoked API key.' });
    }
    if (!record.scopes.includes(requiredScope) && !record.scopes.includes('*')) {
      return res.status(403).json({ error: `API key missing required scope: ${requiredScope}` });
    }
    req.apiClient = {
      ownerId: record.ownerId,
      keyPrefix: record.keyPrefix,
      scopes: record.scopes,
    };
    next();
  };
}
