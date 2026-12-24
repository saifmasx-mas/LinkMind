import { NextResponse } from 'next/server';
import { isSecureRequest, pkceCookieSpec } from '@/lib/session-cookie';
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
 * POST /api/auth/reset — send the password-reset email from the server
 * (2026-12-24 cookie session). The PKCE verifier is kept in an
 * HttpOnly cookie so /api/auth/reset/confirm can exchange the code in
 * the email link. The answer is always { ok: true } for a well-formed
 * email: whether the account exists is never revealed.
 */
export async function POST(req: Request) {
  const config = supabaseAuthConfig();
  if (!config) {
    return NextResponse.json({ error: 'not_configured' }, { status: 503 });
  }

  const body = (await req.json().catch(() => ({}))) as { email?: unknown };
  const email = typeof body.email === 'string' ? body.email.trim() : '';
  if (!email || !email.includes('@')) {
    return NextResponse.json({ error: 'invalid' }, { status: 400 });
  }

  pruneRateLimitBuckets();
  const limit = checkRateLimit(
    `auth-reset:${clientIp(req)}:${email.toLowerCase()}`,
    5,
    60 * 60_000
  );
  if (!limit.allowed) {
    return NextResponse.json({ error: 'rate_limited' }, { status: 429 });
  }

  const { client, capturedVerifier } = createAuthClient(config);
  try {
    await client.auth.resetPasswordForEmail(email, {
      redirectTo: `${requestOrigin(req)}/auth/reset-password`,
    });
  } catch {
    // Generic answer either way; the page shows its usual message.
  }

  const response = NextResponse.json(
    { ok: true },
    { headers: { 'Cache-Control': 'no-store' } }
  );
  const verifier = capturedVerifier();
  if (verifier) {
    applyCookieSpecs(
      response,
      [pkceCookieSpec(verifier)],
      isSecureRequest(req.headers)
    );
  }
  return response;
}
