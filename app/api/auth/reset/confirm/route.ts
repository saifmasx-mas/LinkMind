import { NextResponse } from 'next/server';
import {
  clearPkceCookieSpec,
  isSecureRequest,
  parseCookieHeader,
  PKCE_COOKIE,
  sessionCookieSpecs,
  type SessionTokens,
} from '@/lib/session-cookie';
import {
  applyCookieSpecs,
  clientIp,
  createAuthClient,
  supabaseAuthConfig,
} from '@/lib/supabase-server';
import { checkRateLimit, pruneRateLimitBuckets } from '@/lib/rate-limit';

export const runtime = 'nodejs';

/**
 * POST /api/auth/reset/confirm — set the new password on the server
 * (2026-12-24 cookie session). Two link shapes are accepted:
 * - PKCE: { code, password } — the code from the email link plus the
 *   verifier cookie set when the reset was requested.
 * - Legacy implicit: { access_token, refresh_token, password } — old
 *   reset emails sent before this migration carry tokens in the URL
 *   fragment; they expire within the hour, and accepting them here
 *   keeps those links working exactly once, into HttpOnly cookies.
 * On success the recovery session becomes the normal cookie session.
 */
export async function POST(req: Request) {
  const config = supabaseAuthConfig();
  if (!config) {
    return NextResponse.json({ error: 'not_configured' }, { status: 503 });
  }

  const body = (await req.json().catch(() => ({}))) as {
    code?: unknown;
    access_token?: unknown;
    refresh_token?: unknown;
    password?: unknown;
  };
  const password = typeof body.password === 'string' ? body.password : '';
  if (password.length < 8) {
    return NextResponse.json({ error: 'password_too_short' }, { status: 400 });
  }

  pruneRateLimitBuckets();
  const limit = checkRateLimit(
    `auth-reset-confirm:${clientIp(req)}`,
    10,
    5 * 60_000
  );
  if (!limit.allowed) {
    return NextResponse.json({ error: 'rate_limited' }, { status: 429 });
  }

  const cookies = parseCookieHeader(req.headers.get('cookie'));
  const verifier = cookies.get(PKCE_COOKIE) ?? null;
  const { client } = createAuthClient(config, verifier);

  let session: SessionTokens | null = null;
  try {
    if (typeof body.code === 'string' && body.code) {
      const { data, error } = await client.auth.exchangeCodeForSession(
        body.code
      );
      if (error || !data.session) throw new Error('exchange failed');
      session = data.session;
    } else if (
      typeof body.access_token === 'string' &&
      typeof body.refresh_token === 'string'
    ) {
      const { data, error } = await client.auth.setSession({
        access_token: body.access_token,
        refresh_token: body.refresh_token,
      });
      if (error || !data.session) throw new Error('session invalid');
      session = data.session;
    } else {
      return NextResponse.json({ error: 'invalid' }, { status: 400 });
    }

    const { error: updateError } = await client.auth.updateUser({ password });
    if (updateError) throw new Error('update failed');
  } catch {
    return NextResponse.json({ error: 'reset_failed' }, { status: 400 });
  }

  const secure = isSecureRequest(req.headers);
  const response = NextResponse.json(
    { ok: true },
    { headers: { 'Cache-Control': 'no-store' } }
  );
  return applyCookieSpecs(
    response,
    [
      ...sessionCookieSpecs(session, new Set(cookies.keys())),
      clearPkceCookieSpec(),
    ],
    secure
  );
}
