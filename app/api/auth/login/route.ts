import { NextResponse } from 'next/server';
import {
  isSecureRequest,
  parseCookieHeader,
  sessionCookieSpecs,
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
 * POST /api/auth/login — email + password sign-in on the server
 * (2026-12-24 cookie session). On success the session tokens go into
 * HttpOnly cookies; the response body carries only the public user
 * shape the UI needs. Failures return a coarse `code` so the page can
 * show its existing messages without learning whether the account
 * exists (same generic-error rule as before).
 */
export async function POST(req: Request) {
  const config = supabaseAuthConfig();
  if (!config) {
    return NextResponse.json({ error: 'not_configured' }, { status: 503 });
  }

  const body = (await req.json().catch(() => ({}))) as {
    email?: unknown;
    password?: unknown;
  };
  const email = typeof body.email === 'string' ? body.email.trim() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  if (!email || !password) {
    return NextResponse.json({ error: 'invalid' }, { status: 400 });
  }

  pruneRateLimitBuckets();
  const limit = checkRateLimit(
    `auth-login:${clientIp(req)}:${email.toLowerCase()}`,
    10,
    5 * 60_000
  );
  if (!limit.allowed) {
    return NextResponse.json({ error: 'rate_limited' }, { status: 429 });
  }

  const { client } = createAuthClient(config);
  let data, error;
  try {
    ({ data, error } = await client.auth.signInWithPassword({
      email,
      password,
    }));
  } catch {
    return NextResponse.json({ error: 'network' }, { status: 503 });
  }

  if (error || !data.session || !data.user) {
    const message = (error?.message ?? '').toLowerCase();
    const code = message.includes('email not confirmed')
      ? 'email_not_confirmed'
      : error?.status === 429 ||
          message.includes('rate limit') ||
          message.includes('too many')
        ? 'rate_limited'
        : message.includes('fetch') || message.includes('network')
          ? 'network'
          : 'invalid';
    return NextResponse.json(
      { error: code },
      { status: code === 'rate_limited' ? 429 : code === 'network' ? 503 : 401 }
    );
  }

  const existingNames = new Set(
    parseCookieHeader(req.headers.get('cookie')).keys()
  );
  const response = NextResponse.json(
    {
      user: {
        id: data.user.id,
        email: data.user.email ?? null,
        created_at: data.user.created_at,
      },
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
  return applyCookieSpecs(
    response,
    sessionCookieSpecs(data.session, existingNames),
    isSecureRequest(req.headers)
  );
}
