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
 * POST /api/auth/adopt — move a legacy implicit-flow session (tokens
 * in the URL fragment of an email link sent before the 2026-12-24
 * cookie migration) into HttpOnly cookies, once. The access token is
 * verified with Supabase before anything is stored, and the Origin
 * guard in middleware already refuses cross-site POSTs, so another
 * site cannot plant a session in a visitor's browser. New links use
 * PKCE codes and never pass through here.
 */
export async function POST(req: Request) {
  const config = supabaseAuthConfig();
  if (!config) {
    return NextResponse.json({ error: 'not_configured' }, { status: 503 });
  }

  const body = (await req.json().catch(() => ({}))) as {
    access_token?: unknown;
    refresh_token?: unknown;
  };
  if (
    typeof body.access_token !== 'string' ||
    typeof body.refresh_token !== 'string' ||
    !body.access_token ||
    !body.refresh_token
  ) {
    return NextResponse.json({ error: 'invalid' }, { status: 400 });
  }

  pruneRateLimitBuckets();
  const limit = checkRateLimit(`auth-adopt:${clientIp(req)}`, 10, 5 * 60_000);
  if (!limit.allowed) {
    return NextResponse.json({ error: 'rate_limited' }, { status: 429 });
  }

  const { client } = createAuthClient(config);
  const { data, error } = await client.auth.getUser(body.access_token);
  if (error || !data.user) {
    return NextResponse.json({ error: 'invalid' }, { status: 401 });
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
    sessionCookieSpecs(
      {
        access_token: body.access_token,
        refresh_token: body.refresh_token,
      },
      existingNames
    ),
    isSecureRequest(req.headers)
  );
}
