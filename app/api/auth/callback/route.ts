import { NextResponse } from 'next/server';
import {
  clearPkceCookieSpec,
  isSecureRequest,
  parseCookieHeader,
  PKCE_COOKIE,
  sessionCookieSpecs,
} from '@/lib/session-cookie';
import {
  applyCookieSpecs,
  createAuthClient,
  requestOrigin,
  supabaseAuthConfig,
} from '@/lib/supabase-server';

export const runtime = 'nodejs';

/**
 * GET /api/auth/callback?code=... — exchange an OAuth / email
 * confirmation code on the server (2026-12-24 cookie session). The
 * /auth/callback page forwards the code here; the PKCE verifier comes
 * from its HttpOnly cookie, and the resulting session is stored in
 * HttpOnly cookies before redirecting home. Any failure lands back on
 * the login page with a generic flag — never a raw Supabase message.
 */
export async function GET(req: Request) {
  const origin = requestOrigin(req);
  const config = supabaseAuthConfig();
  const code = new URL(req.url).searchParams.get('code');
  if (!config || !code) {
    return NextResponse.redirect(`${origin}/?auth_error=1`);
  }

  const cookies = parseCookieHeader(req.headers.get('cookie'));
  const verifier = cookies.get(PKCE_COOKIE) ?? null;
  const { client } = createAuthClient(config, verifier);

  let data, error;
  try {
    ({ data, error } = await client.auth.exchangeCodeForSession(code));
  } catch {
    return NextResponse.redirect(`${origin}/?auth_error=1`);
  }
  if (error || !data.session) {
    return NextResponse.redirect(`${origin}/?auth_error=1`);
  }

  const secure = isSecureRequest(req.headers);
  const response = NextResponse.redirect(`${origin}/`);
  return applyCookieSpecs(
    response,
    [
      ...sessionCookieSpecs(data.session, new Set(cookies.keys())),
      clearPkceCookieSpec(),
    ],
    secure
  );
}
