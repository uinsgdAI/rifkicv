import { createRemoteJWKSet, jwtVerify } from 'jose';
import type { WorkerEnv } from './db-types';

const encoder = new TextEncoder();

export interface AuthResult {
  authenticated: boolean;
  email: string;
  mode: 'cloudflare-access' | 'local-session';
}

function getAllowList(env: WorkerEnv): string[] {
  const raw = env.ADMIN_EMAILS || 'rfkaryan@gmail.com';
  return raw
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

/**
 * Generates or retrieves an in-memory fallback HMAC secret for local dev sessions
 * when ADMIN_SESSION_SECRET is not explicitly configured.
 */
let ephemeralSecret: string | null = null;
function getSessionSecret(env: WorkerEnv): string {
  if (env.ADMIN_SESSION_SECRET && env.ADMIN_SESSION_SECRET.length >= 16) {
    return env.ADMIN_SESSION_SECRET;
  }
  if (!ephemeralSecret) {
    const bytes = new Uint8Array(32);
    crypto.getRandomValues(bytes);
    ephemeralSecret = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  }
  return ephemeralSecret;
}

async function hmacSign(payload: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(payload));
  return btoa(String.fromCharCode(...new Uint8Array(sig)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function toBase64Url(input: string): string {
  return btoa(unescape(encodeURIComponent(input)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function fromBase64Url(input: string): string {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/');
  return decodeURIComponent(escape(atob(padded)));
}

export async function issueSessionToken(
  email: string,
  env: WorkerEnv
): Promise<string> {
  const header = toBase64Url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const exp = Math.floor(Date.now() / 1000) + 60 * 60 * 8; // 8 hours
  const payload = toBase64Url(JSON.stringify({ email, exp }));
  const sig = await hmacSign(`${header}.${payload}`, getSessionSecret(env));
  return `${header}.${payload}.${sig}`;
}

export async function verifySessionToken(
  token: string,
  env: WorkerEnv
): Promise<{ email: string } | null> {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, payload, sig] = parts;
  const expected = await hmacSign(`${header}.${payload}`, getSessionSecret(env));
  if (sig !== expected) return null;
  try {
    const parsed = JSON.parse(fromBase64Url(payload)) as { email?: string; exp?: number };
    if (!parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) return null;
    if (!parsed.email) return null;
    return { email: parsed.email };
  } catch {
    return null;
  }
}

/**
 * PBKDF2-SHA256 password hash compatible with both Web Crypto (Cloudflare Workers) and Node.
 */
export async function hashPasscode(passcode: string): Promise<string> {
  const saltBytes = new Uint8Array(16);
  crypto.getRandomValues(saltBytes);
  const saltHex = Array.from(saltBytes, (b) => b.toString(16).padStart(2, '0')).join('');
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(passcode),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const derived = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBytes,
      iterations: 100_000,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  const hashHex = Array.from(new Uint8Array(derived), (b) =>
    b.toString(16).padStart(2, '0')
  ).join('');
  return `pbkdf2$${saltHex}$${hashHex}`;
}

export async function verifyPasscodeHash(
  passcode: string,
  stored: string
): Promise<boolean> {
  const parts = stored.split('$');
  if (parts.length !== 3 || parts[0] !== 'pbkdf2') return false;
  const [, saltHex, expectedHex] = parts;
  const saltBytes = new Uint8Array(
    saltHex.match(/.{1,2}/g)?.map((byte) => parseInt(byte, 16)) || []
  );
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(passcode),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const derived = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBytes,
      iterations: 100_000,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  const actualHex = Array.from(new Uint8Array(derived), (b) =>
    b.toString(16).padStart(2, '0')
  ).join('');
  if (actualHex.length !== expectedHex.length) return false;
  let diff = 0;
  for (let i = 0; i < actualHex.length; i++) {
    diff |= actualHex.charCodeAt(i) ^ expectedHex.charCodeAt(i);
  }
  return diff === 0;
}

const jwksCache = new Map<string, ReturnType<typeof createRemoteJWKSet>>();

function getJwks(teamDomain: string) {
  const normalized = teamDomain.replace(/\/$/, '');
  if (!jwksCache.has(normalized)) {
    jwksCache.set(
      normalized,
      createRemoteJWKSet(new URL(`${normalized}/cdn-cgi/access/certs`))
    );
  }
  return jwksCache.get(normalized)!;
}

export function extractAccessJwtFromRequest(req: Request): string | null {
  const headerToken = req.headers.get('cf-access-jwt-assertion');
  if (headerToken) return headerToken.trim();
  const cookieHeader = req.headers.get('cookie');
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(';')) {
    const [k, ...rest] = part.trim().split('=');
    if (k === 'CF_Authorization') {
      return decodeURIComponent(rest.join('='));
    }
  }
  return null;
}

export async function authenticateAdminRequest(
  req: Request,
  env: WorkerEnv
): Promise<AuthResult | null> {
  const allowList = getAllowList(env);

  // 1. Production / Cloudflare Access path: ALWAYS validate Cf-Access-Jwt-Assertion
  // whenever TEAM_DOMAIN and POLICY_AUD are configured.
  if (env.TEAM_DOMAIN && env.POLICY_AUD) {
    const cfToken = extractAccessJwtFromRequest(req);
    if (!cfToken) return null;
    try {
      const normalizedDomain = env.TEAM_DOMAIN.replace(/\/$/, '');
      const jwks = getJwks(normalizedDomain);
      const { payload } = await jwtVerify(cfToken, jwks, {
        issuer: normalizedDomain,
        audience: env.POLICY_AUD,
      });
      const email = String(payload.email || '').toLowerCase();
      if (!email || (allowList.length > 0 && !allowList.includes(email))) {
        return null;
      }
      return {
        authenticated: true,
        email,
        mode: 'cloudflare-access',
      };
    } catch {
      return null;
    }
  }

  // 2. Local / standalone preview path: requires Authorization: Bearer <signed-session-jwt>
  const authHeader = req.headers.get('authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  const verified = await verifySessionToken(token, env);
  if (!verified) return null;
  const email = verified.email.toLowerCase();
  if (allowList.length > 0 && !allowList.includes(email)) {
    return null;
  }
  return {
    authenticated: true,
    email,
    mode: 'local-session',
  };
}
