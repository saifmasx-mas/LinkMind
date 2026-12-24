import { NextResponse, type NextRequest } from 'next/server';
import { buildContentSecurityPolicy } from '@/lib/csp';
import {
  checkRequestOrigin,
  corsAllowOrigin,
} from '@/lib/request-guard';
import { logSecurityEvent } from '@/lib/security-log';
import {
  ACCESS_COOKIE,
  clearSessionCookieSpecs,
  familyNames,
  isSecureRequest,
  jwtExpiresAt,
  parseCookieHeader,
  readSessionTokens,
  REFRESH_COOKIE,
  refreshSessionTokens,
  sessionCookieSpecs,
  type CookieSpec,
} from '@/lib/session-cookie';

// Security middleware (2026-12-24 re-audit, items 7 + 8 + 10):
// 1. Fresh CSP nonce per request — script-src drops 'unsafe-inline'
//    (see lib/csp.ts). The nonce travels in the x-nonce request header
//    so Next stamps it on its own inline scripts.
// 2. Explicit Origin check on state-changing /api/* calls: a foreign
//    browser origin is refused with 403 before the route runs. With
//    the cookie session this is also the CSRF defence.
// 3. CORS answers echo only allowlisted origins, never '*' (Vercel
//    was adding `Access-Control-Allow-Origin: *` to static pages).
// 4. HttpOnly cookie session (2026-12-24, approved plan step 2): when
//    the access-token cookie is missing or about to expire, the
//    refresh cookie is exchanged at Supabase, the request's cookie
//    header is updated so route handlers see the fresh token, and the
//    browser receives rotated HttpOnly cookies. A rejected refresh
//    token clears the cookies (signed out, safely); a network blip
//    leaves them untouched for the next request.
const CANONICAL_ORIGIN = 'https://www.mylinkmind.com';
const IS_PI_COPY = false;

// Auth routes manage their own cookies; the Telegram webhook is
// server-to-server and carries no session. Refreshing there could
// rotate the refresh token underneath a login/callback exchange.
function sessionRefreshApplies(pathname: string): boolean {
  // /api/auth/session is read-only, so refreshing there is safe and
  // keeps a long-lived tab's identity check working after expiry.
  if (pathname === '/api/auth/session') return true;
  return !pathname.startsWith('/api/auth/') && pathname !== '/api/telegram';
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const decision = checkRequestOrigin({
    method: request.method,
    pathname,
    origin: request.headers.get('origin'),
    host: request.headers.get('host'),
    secFetchSite: request.headers.get('sec-fetch-site'),
  });
  if (!decision.allowed) {
    logSecurityEvent({
      event: 'origin_blocked',
      route: pathname,
      severity: 'warn',
      detail: decision.reason,
    });
    return NextResponse.json({ error: 'Forbidden origin' }, { status: 403 });
  }

  const nonce = Buffer.from(crypto.randomUUID()).toString('base64');
  const csp = buildContentSecurityPolicy(nonce, { pi: IS_PI_COPY });

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-nonce', nonce);
  requestHeaders.set('Content-Security-Policy', csp);

  const cookieSpecs: CookieSpec[] = [];
  let cookieSecure = true;
  if (sessionRefreshApplies(pathname)) {
    const cookies = parseCookieHeader(request.headers.get('cookie'));
    const { accessToken, refreshToken } = readSessionTokens(cookies);
    if (refreshToken) {
      const expiresAt = accessToken ? jwtExpiresAt(accessToken) : null;
      const needsRefresh =
        !accessToken ||
        expiresAt === null ||
        expiresAt < Math.floor(Date.now() / 1000) + 60;
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
      const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
      if (needsRefresh && supabaseUrl && anonKey) {
        const result = await refreshSessionTokens(
          supabaseUrl,
          anonKey,
          refreshToken
        );
        const secure = isSecureRequest(request.headers);
        cookieSecure = secure;
        const existingNames = new Set(cookies.keys());
        if (result.ok) {
          cookieSpecs.push(
            ...sessionCookieSpecs(result.session, existingNames)
          );
          // Route handlers must see the fresh token in this request.
          for (const name of [
            ...familyNames(cookies, ACCESS_COOKIE),
            ...familyNames(cookies, REFRESH_COOKIE),
          ]) {
            cookies.delete(name);
          }
          cookies.set(ACCESS_COOKIE, result.session.access_token);
          cookies.set(REFRESH_COOKIE, result.session.refresh_token);
          requestHeaders.set(
            'cookie',
            [...cookies.entries()]
              .map(([name, value]) => `${name}=${encodeURIComponent(value)}`)
              .join('; ')
          );
        } else if (result.invalid) {
          cookieSpecs.push(...clearSessionCookieSpecs(existingNames));
          for (const name of [
            ...familyNames(cookies, ACCESS_COOKIE),
            ...familyNames(cookies, REFRESH_COOKIE),
          ]) {
            cookies.delete(name);
          }
          requestHeaders.set(
            'cookie',
            [...cookies.entries()]
              .map(([name, value]) => `${name}=${encodeURIComponent(value)}`)
              .join('; ')
          );
        }
        // Network/5xx failure: keep cookies, proceed; the route's own
        // verification decides, and the next request retries refresh.
      }
    }
  }

  const response = NextResponse.next({
    request: { headers: requestHeaders },
  });
  response.headers.set('Content-Security-Policy', csp);
  response.headers.set(
    'Access-Control-Allow-Origin',
    corsAllowOrigin(request.headers.get('origin'), CANONICAL_ORIGIN)
  );
  response.headers.append('Vary', 'Origin');
  // response.cookies.set (not a raw Set-Cookie append, which Next
  // drops on middleware pass-through responses) so the browser
  // actually receives the rotated HttpOnly session cookies.
  for (const spec of cookieSpecs) {
    response.cookies.set(spec.name, spec.value, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: spec.maxAge,
      secure: cookieSecure,
    });
  }
  return response;
}

export const config = {
  matcher: [
    // Everything except static assets and public files with an
    // extension (they need no nonce and no Origin guard).
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|gif|svg|ico|webp|txt|xml|json|webmanifest)$).*)',
  ],
};
