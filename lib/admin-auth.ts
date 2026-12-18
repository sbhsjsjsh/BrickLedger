import crypto from 'node:crypto';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { NextRequest } from 'next/server';

const PRIMARY_AUTH_FILE = path.join(process.cwd(), 'data', 'admin-auth.json');
const FALLBACK_AUTH_FILE = path.join(os.tmpdir(), 'brickledger-data', 'admin-auth.json');

async function resolveAuthFile(): Promise<string> {
  const primaryDir = path.dirname(PRIMARY_AUTH_FILE);
  try {
    await fs.mkdir(primaryDir, { recursive: true });
    await fs.access(primaryDir, fs.constants.W_OK);
    return PRIMARY_AUTH_FILE;
  } catch {
    await fs.mkdir(path.dirname(FALLBACK_AUTH_FILE), { recursive: true });
    return FALLBACK_AUTH_FILE;
  }
}

interface StoredAdminHash {
  salt: string;
  hash: string;
  claimedAt: string;
}

const EPHEMERAL_FALLBACK_SECRET = crypto.randomBytes(32).toString('hex');

function getSessionSecret(): string {
  const configured = process.env.ADMIN_SESSION_SECRET?.trim();
  if (configured && configured.length >= 16) return configured;
  return EPHEMERAL_FALLBACK_SECRET;
}

function getEnvAdminPassword(): string {
  return (process.env.ADMIN_PASSWORD || '').trim();
}

async function readStoredHash(): Promise<StoredAdminHash | null> {
  for (const candidate of [PRIMARY_AUTH_FILE, FALLBACK_AUTH_FILE]) {
    try {
      const raw = await fs.readFile(candidate, 'utf8');
      const parsed = JSON.parse(raw) as StoredAdminHash;
      if (parsed.salt && parsed.hash) return parsed;
    } catch {
      // try next path
    }
  }
  return null;
}

export async function getAdminAuthStatus(): Promise<{
  envConfigured: boolean;
  needsSetup: boolean;
}> {
  const envPass = getEnvAdminPassword();
  if (envPass.length > 0) {
    return { envConfigured: true, needsSetup: false };
  }
  const stored = await readStoredHash();
  return { envConfigured: false, needsSetup: stored === null };
}

export async function claimInitialAdminPassword(password: string): Promise<void> {
  const status = await getAdminAuthStatus();
  if (status.envConfigured) {
    throw new Error('Admin password is already managed by server environment configuration.');
  }
  if (!status.needsSetup) {
    throw new Error('Admin passcode has already been claimed.');
  }
  if (password.length < 6) {
    throw new Error('Passcode must be at least 6 characters.');
  }

  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  const payload: StoredAdminHash = {
    salt,
    hash: derived,
    claimedAt: new Date().toISOString(),
  };

  const authFile = await resolveAuthFile();
  await fs.mkdir(path.dirname(authFile), { recursive: true });
  const handle = await fs.open(authFile, 'wx');
  try {
    await handle.writeFile(JSON.stringify(payload, null, 2), 'utf8');
  } finally {
    await handle.close();
  }
}

export async function verifyAdminPassword(candidate: string): Promise<boolean> {
  if (!candidate) return false;

  const envPass = getEnvAdminPassword();
  if (envPass.length > 0) {
    const candidateBuf = Buffer.from(candidate, 'utf8');
    const expectedBuf = Buffer.from(envPass, 'utf8');
    const candidateDigest = crypto.createHash('sha256').update(candidateBuf).digest();
    const expectedDigest = crypto.createHash('sha256').update(expectedBuf).digest();
    return (
      candidateBuf.length === expectedBuf.length &&
      crypto.timingSafeEqual(candidateDigest, expectedDigest)
    );
  }

  const stored = await readStoredHash();
  if (!stored) return false;

  const derived = crypto.scryptSync(candidate, stored.salt, 64);
  const expected = Buffer.from(stored.hash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function issueAdminToken(): { token: string; expiresAt: number } {
  const expiresAt = Date.now() + 12 * 60 * 60 * 1000;
  const nonce = crypto.randomBytes(16).toString('hex');
  const payload = Buffer.from(JSON.stringify({ exp: expiresAt, nonce, role: 'admin' })).toString(
    'base64url'
  );
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payload)
    .digest('base64url');
  return { token: `${payload}.${sig}`, expiresAt };
}

export function verifyAdminToken(token: string | null | undefined): boolean {
  if (!token) return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  if (!payload || !sig) return false;

  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payload)
    .digest('base64url');

  const sigBuf = Buffer.from(sig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return false;
  }

  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      exp?: number;
      role?: string;
    };
    return decoded.role === 'admin' && typeof decoded.exp === 'number' && decoded.exp > Date.now();
  } catch {
    return false;
  }
}

export function requireAdminBearer(req: NextRequest): boolean {
  const authHeader = req.headers.get('authorization') || '';
  if (!authHeader.startsWith('Bearer ')) return false;
  const token = authHeader.slice(7).trim();
  return verifyAdminToken(token);
}
