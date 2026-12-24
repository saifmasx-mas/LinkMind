import { NextResponse, type NextRequest } from 'next/server';
import { buildContentSecurityPolicy } from '@/lib/csp';
import {
  checkRequestOrigin,
  corsAllowOrigin,
} from '@/lib/request-guard';
import { logSecurityEvent } from '@/lib/security-log';

// Security middleware (2026-12-24 re-audit, items 7 + 8 + 10):
// 1. Fresh CSP nonce per request — script-src drops 'unsafe-inline'
//    (see lib/csp.ts). The nonce travels in the x-nonce request header
//    so Next stamps it on its own inline scripts.
// 2. Explicit Origin check on state-changing /api/* calls: a foreign
//    browser origin is refused with 403 before the route runs.
// 3. CORS answers echo only allowlisted origins, never '*' (Vercel
//    was adding `Access-Control-Allow-Origin: *` to static pages).
const CANONICAL_ORIGIN = 'https://www.mylinkmind.com';
const IS_PI_COPY = false;

export function middleware(request: NextRequest) {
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

  const response = NextResponse.next({
    request: { headers: requestHeaders },
  });
  response.headers.set('Content-Security-Policy', csp);
  response.headers.set(
    'Access-Control-Allow-Origin',
    corsAllowOrigin(request.headers.get('origin'), CANONICAL_ORIGIN)
  );
  response.headers.append('Vary', 'Origin');
  return response;
}

export const config = {
  matcher: [
    // Everything except static assets and public files with an
    // extension (they need no nonce and no Origin guard).
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|gif|svg|ico|webp|txt|xml|json|webmanifest)$).*)',
  ],
};
