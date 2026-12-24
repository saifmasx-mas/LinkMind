import { NextResponse } from 'next/server';
import {
  isSecureRequest,
  parseCookieHeader,
  pkceCookieSpec,
  sessionCookieSpecs,
  type CookieSpec,
} from '@/lib/session-cookie';
import {
  applyCookieSpecs,
  clientIp,
  createAuthClient,
  requestOrigin,
  supabaseAuthConfig,
} from '@/lib/supabase-server';
import { checkRateLimit, pruneRateLimitBuckets } from '@/lib/rate-limit';

export const runtime = 'nodejs';

/**
 * POST /api/auth/signup — account creation on the server
 * (2026-12-24 cookie session). When Supabase returns a session at once
 * it goes into HttpOnly cookies; otherwise the confirmation email
 * lands on /auth/callback and the PKCE verifier cookie set here lets
 * the server exchange its code. The response never reveals whether
 * the email was already registered (Supabase obfuscates that too).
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
  if (!email || password.length < 8) {
    return NextResponse.json({ error: 'invalid' }, { status: 400 });
  }

  pruneRateLimitBuckets();
  const limit = checkRateLimit(
    `auth-signup:${clientIp(req)}`,
    5,
    60 * 60_000
  );
  if (!limit.allowed) {
    return NextResponse.json({ error: 'rate_limited' }, { status: 429 });
  }

  const { client, capturedVerifier } = createAuthClient(config);
  let data, error;
  try {
    ({ data, error } = await client.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: `${requestOrigin(req)}/auth/callback` },
    }));
  } catch {
    return NextResponse.json({ error: 'network' }, { status: 503 });
  }

  if (error) {
    const message = error.message.toLowerCase();
    const rateLimited =
      error.status === 429 ||
      message.includes('rate limit') ||
      message.includes('too many');
    return NextResponse.json(
      { error: rateLimited ? 'rate_limited' : 'signup_failed' },
      { status: rateLimited ? 429 : 400 }
    );
  }

  const secure = isSecureRequest(req.headers);
  const cookieSpecs: CookieSpec[] = [];
  const verifier = capturedVerifier();
  if (verifier) cookieSpecs.push(pkceCookieSpec(verifier));
  if (data.session) {
    const existingNames = new Set(
      parseCookieHeader(req.headers.get('cookie')).keys()
    );
    cookieSpecs.push(...sessionCookieSpecs(data.session, existingNames));
  }

  const response = NextResponse.json(
    {
      session: Boolean(data.session),
      user: data.user
        ? {
            id: data.user.id,
            email: data.user.email ?? null,
            created_at: data.user.created_at,
          }
        : null,
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
  return applyCookieSpecs(response, cookieSpecs, secure);
}
