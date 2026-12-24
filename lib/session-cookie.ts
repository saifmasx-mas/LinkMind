// Server-side session cookies (2026-12-24, Saif approved the full plan).
//
// The Supabase session no longer lives in browser localStorage where any
// injected script could read it. The access + refresh tokens are stored
// in HttpOnly cookies set by our own server routes (app/api/auth/*), so
// JavaScript in the page can never read them. The middleware refreshes
// the access token from the refresh cookie before it expires.
//
// This file is pure and edge-safe (middleware imports it): no Node APIs,
// no imports at all. scripts/security-tests.mjs unit-tests it directly.

export const ACCESS_COOKIE = 'lm-access';
export const REFRESH_COOKIE = 'lm-refresh';
export const PKCE_COOKIE = 'lm-pkce';

// A cookie value above ~4 KB is dropped by browsers. Supabase access
// tokens are usually ~1 KB, but a Google profile can push them higher,
// so long values are split across `name`, `name.1`, `name.2`, ...
const CHUNK_SIZE = 3000;

// The refresh cookie rolls forward on every middleware refresh; 30 days
// of inactivity ends the session (the user simply signs in again).
export const REFRESH_COOKIE_MAX_AGE = 30 * 24 * 60 * 60;
// PKCE verifier only has to survive the OAuth / email-link round trip.
export const PKCE_COOKIE_MAX_AGE = 24 * 60 * 60;

export interface SessionTokens {
  access_token: string;
  refresh_token: string;
  expires_in?: number;
}

/** Parse a Cookie request header into a name -> value map. */
export function parseCookieHeader(
  header: string | null | undefined
): Map<string, string> {
  const cookies = new Map<string, string>();
  if (!header) return cookies;
  for (const part of header.split(';')) {
    const eq = part.indexOf('=');
    if (eq <= 0) continue;
    const name = part.slice(0, eq).trim();
    const raw = part.slice(eq + 1).trim();
    if (!name) continue;
    try {
      cookies.set(name, decodeURIComponent(raw));
    } catch {
      cookies.set(name, raw);
    }
  }
  return cookies;
}

function chunkNames(base: string, count: number): string[] {
  const names = [base];
  for (let i = 1; i < count; i += 1) names.push(`${base}.${i}`);
  return names;
}

/** Names in `cookies` that belong to a chunked cookie family. */
export function familyNames(
  cookies: Map<string, string>,
  base: string
): string[] {
  return [...cookies.keys()].filter(
    (name) => name === base || name.startsWith(`${base}.`)
  );
}

/** Reassemble a possibly chunked cookie value, or null when absent. */
export function readChunkedCookie(
  cookies: Map<string, string>,
  base: string
): string | null {
  const first = cookies.get(base);
  if (first === undefined) return null;
  let value = first;
  for (let i = 1; ; i += 1) {
    const next = cookies.get(`${base}.${i}`);
    if (next === undefined) break;
    value += next;
  }
  return value || null;
}

export function readSessionTokens(
  cookies: Map<string, string>
): { accessToken: string | null; refreshToken: string | null } {
  return {
    accessToken: readChunkedCookie(cookies, ACCESS_COOKIE),
    refreshToken: readChunkedCookie(cookies, REFRESH_COOKIE),
  };
}

function buildSetCookie(
  name: string,
  value: string,
  maxAge: number,
  secure: boolean
): string {
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    'Path=/',
    `Max-Age=${maxAge}`,
    'HttpOnly',
    'SameSite=Lax',
  ];
  if (secure) parts.push('Secure');
  return parts.join('; ');
}

export interface CookieSpec {
  name: string;
  value: string;
  maxAge: number;
}

function chunkedCookieSpecs(
  base: string,
  value: string,
  maxAge: number,
  existingNames: ReadonlySet<string>
): CookieSpec[] {
  const chunks: string[] = [];
  for (let i = 0; i < value.length; i += CHUNK_SIZE) {
    chunks.push(value.slice(i, i + CHUNK_SIZE));
  }
  if (chunks.length === 0) chunks.push('');
  const names = chunkNames(base, chunks.length);
  const specs = names.map((name, i) => ({
    name,
    value: chunks[i],
    maxAge,
  }));
  // Clear stale chunks from a previous, longer value so a shorter new
  // token can never be reassembled with leftover tail chunks.
  for (const name of existingNames) {
    if (
      (name === base || name.startsWith(`${base}.`)) &&
      !names.includes(name)
    ) {
      specs.push({ name, value: '', maxAge: 0 });
    }
  }
  return specs;
}

/** Cookies that store a full session (access + refresh). */
export function sessionCookieSpecs(
  session: SessionTokens,
  existingNames: ReadonlySet<string> = new Set()
): CookieSpec[] {
  const accessMaxAge =
    typeof session.expires_in === 'number' && session.expires_in > 0
      ? session.expires_in
      : 3600;
  return [
    ...chunkedCookieSpecs(
      ACCESS_COOKIE,
      session.access_token,
      accessMaxAge,
      existingNames
    ),
    ...chunkedCookieSpecs(
      REFRESH_COOKIE,
      session.refresh_token,
      REFRESH_COOKIE_MAX_AGE,
      existingNames
    ),
  ];
}

/** Set-Cookie header strings for a session (tests / plain responses). */
export function sessionCookieHeaders(
  session: SessionTokens,
  secure: boolean,
  existingNames: ReadonlySet<string> = new Set()
): string[] {
  return sessionCookieSpecs(session, existingNames).map((spec) =>
    buildSetCookie(spec.name, spec.value, spec.maxAge, secure)
  );
}

/** Cookies that erase the session (logout / dead refresh). */
export function clearSessionCookieSpecs(
  existingNames: ReadonlySet<string>
): CookieSpec[] {
  const specs: CookieSpec[] = [];
  for (const base of [ACCESS_COOKIE, REFRESH_COOKIE]) {
    const names = new Set([base, ...existingNames]);
    for (const name of names) {
      if (name === base || name.startsWith(`${base}.`)) {
        specs.push({ name, value: '', maxAge: 0 });
      }
    }
  }
  return specs;
}

export function clearSessionCookieHeaders(
  existingNames: ReadonlySet<string>,
  secure: boolean
): string[] {
  return clearSessionCookieSpecs(existingNames).map((spec) =>
    buildSetCookie(spec.name, spec.value, spec.maxAge, secure)
  );
}

export function pkceCookieSpec(verifier: string): CookieSpec {
  return { name: PKCE_COOKIE, value: verifier, maxAge: PKCE_COOKIE_MAX_AGE };
}

export function clearPkceCookieSpec(): CookieSpec {
  return { name: PKCE_COOKIE, value: '', maxAge: 0 };
}

/**
 * Expiry (unix seconds) from a JWT payload, without verifying the
 * signature — used only to decide when to refresh. The token itself is
 * always verified by Supabase before any route trusts it.
 */
export function jwtExpiresAt(token: string): number | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  try {
    const payload = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = payload + '='.repeat((4 - (payload.length % 4)) % 4);
    const json =
      typeof atob === 'function'
        ? atob(padded)
        : Buffer.from(padded, 'base64').toString('utf8');
    const claims = JSON.parse(json) as { exp?: unknown };
    return typeof claims.exp === 'number' ? claims.exp : null;
  } catch {
    return null;
  }
}

/**
 * Secure cookies everywhere except plain-http localhost development,
 * where the browser would refuse to store them at all.
 */
export function isSecureRequest(headers: {
  get(name: string): string | null;
}): boolean {
  const proto = headers.get('x-forwarded-proto');
  if (proto) return proto.split(',')[0].trim() === 'https';
  const host = headers.get('host') ?? '';
  return !(
    host.startsWith('localhost') ||
    host.startsWith('127.') ||
    host.startsWith('[::1]')
  );
}

export type RefreshResult =
  | { ok: true; session: SessionTokens }
  | { ok: false; invalid: boolean };

/**
 * Exchange the refresh token for a fresh session at Supabase Auth.
 * `invalid: true` means Supabase rejected the refresh token itself
 * (revoked/expired) — the cookies should be cleared. A network or 5xx
 * failure is `invalid: false`: keep the cookies and let the next
 * request try again instead of logging the user out on a blip.
 */
export async function refreshSessionTokens(
  supabaseUrl: string,
  anonKey: string,
  refreshToken: string
): Promise<RefreshResult> {
  let res: Response;
  try {
    res = await fetch(
      `${supabaseUrl.replace(/\/$/, '')}/auth/v1/token?grant_type=refresh_token`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: anonKey,
          Authorization: `Bearer ${anonKey}`,
        },
        body: JSON.stringify({ refresh_token: refreshToken }),
      }
    );
  } catch {
    return { ok: false, invalid: false };
  }
  if (!res.ok) {
    return { ok: false, invalid: res.status === 400 || res.status === 401 };
  }
  const data = (await res.json().catch(() => null)) as {
    access_token?: unknown;
    refresh_token?: unknown;
    expires_in?: unknown;
  } | null;
  if (
    !data ||
    typeof data.access_token !== 'string' ||
    typeof data.refresh_token !== 'string'
  ) {
    return { ok: false, invalid: false };
  }
  return {
    ok: true,
    session: {
      access_token: data.access_token,
      refresh_token: data.refresh_token,
      expires_in:
        typeof data.expires_in === 'number' ? data.expires_in : undefined,
    },
  };
}
