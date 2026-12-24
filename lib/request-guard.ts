// Explicit Origin / Sec-Fetch-Site check for state-changing API calls
// (2026-12-24 security re-audit, items 8 + 10).
//
// The API authenticates with a Bearer token (not a cookie), so classic
// CSRF is already hard. This is defence in depth: a browser POST whose
// Origin is a different site is refused outright, and CORS answers only
// ever echo an allowlisted origin — never '*' (Vercel was adding
// `Access-Control-Allow-Origin: *` to the static pages).
//
// Pure functions, covered by scripts/security-tests.mjs. Edge-safe:
// middleware imports this file, so no Node APIs.

/** Origins allowed to call the API cross-origin (our own domains). */
export const ALLOWED_ORIGINS: ReadonlySet<string> = new Set([
  'https://www.mylinkmind.com',
  'https://mylinkmind.com',
  'https://pi.mylinkmind.com',
  'https://link-mind-bay.vercel.app',
  'https://link-mind-pi.vercel.app',
]);

// Pi Browser loads the app from a *.pinet.com address and the Pi SDK
// talks to *.minepi.com; both suffixes are Pi-operated.
const ALLOWED_ORIGIN_SUFFIXES = ['.pinet.com', '.minepi.com'];

/**
 * Server-to-server webhooks have no browser Origin and authenticate by
 * their own secret header instead (Telegram webhook secret token).
 */
export const ORIGIN_EXEMPT_PATHS: ReadonlySet<string> = new Set([
  '/api/telegram',
]);

export function isAllowlistedOrigin(origin: string): boolean {
  if (ALLOWED_ORIGINS.has(origin)) return true;
  try {
    const { protocol, hostname } = new URL(origin);
    if (protocol !== 'https:') return false;
    return ALLOWED_ORIGIN_SUFFIXES.some((suffix) =>
      hostname.endsWith(suffix)
    );
  } catch {
    return false;
  }
}

export interface OriginCheckInput {
  method: string;
  pathname: string;
  origin: string | null;
  host: string | null;
  secFetchSite: string | null;
}

export type OriginDecision =
  | { allowed: true }
  | { allowed: false; reason: 'cross_site_fetch' | 'foreign_origin' };

/**
 * Decide whether a request may proceed.
 * - Only state-changing methods on /api/* are guarded; reads pass.
 * - The Telegram webhook is exempt (secret-header authenticated).
 * - A browser that says Sec-Fetch-Site: cross-site is refused.
 * - No Origin header (curl, server calls): allowed — authentication
 *   still applies in the route itself. Browsers always send Origin
 *   on POST, so a missing one is not a browser CSRF shape.
 * - Origin present: allowed only when it is the same host the request
 *   was made to, or an allowlisted own-domain origin.
 */
export function checkRequestOrigin(input: OriginCheckInput): OriginDecision {
  const method = input.method.toUpperCase();
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
    return { allowed: true };
  }
  if (!input.pathname.startsWith('/api/')) return { allowed: true };
  if (ORIGIN_EXEMPT_PATHS.has(input.pathname)) return { allowed: true };

  if (!input.origin) {
    // No Origin but the browser says cross-site: refuse. No Origin and
    // no fetch metadata is a server call; route auth still applies.
    if (input.secFetchSite === 'cross-site') {
      return { allowed: false, reason: 'cross_site_fetch' };
    }
    return { allowed: true };
  }

  try {
    const originUrl = new URL(input.origin);
    if (input.host && originUrl.host === input.host) {
      return { allowed: true };
    }
  } catch {
    return { allowed: false, reason: 'foreign_origin' };
  }

  // Our own domains (incl. Pi Browser's pinet address) may call
  // cross-origin; Sec-Fetch-Site: cross-site is expected there.
  if (isAllowlistedOrigin(input.origin)) return { allowed: true };
  if (input.secFetchSite === 'cross-site') {
    return { allowed: false, reason: 'cross_site_fetch' };
  }
  return { allowed: false, reason: 'foreign_origin' };
}

/**
 * The Access-Control-Allow-Origin value to answer with: echo the
 * caller's origin only when allowlisted, otherwise the site's own
 * canonical origin (which no foreign page can read). Never '*'.
 */
export function corsAllowOrigin(
  origin: string | null,
  canonicalOrigin: string
): string {
  if (origin && isAllowlistedOrigin(origin)) return origin;
  return canonicalOrigin;
}
