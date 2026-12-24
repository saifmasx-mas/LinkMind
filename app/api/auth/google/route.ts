import { NextResponse } from 'next/server';
import { isSecureRequest, pkceCookieSpec } from '@/lib/session-cookie';
import {
  applyCookieSpecs,
  createAuthClient,
  requestOrigin,
  supabaseAuthConfig,
} from '@/lib/supabase-server';

export const runtime = 'nodejs';

/**
 * GET /api/auth/google — start Google sign-in on the server
 * (2026-12-24 cookie session). The PKCE verifier is generated here
 * and kept in an HttpOnly cookie; Google returns to /auth/callback
 * with a code that only the server can exchange (see
 * app/api/auth/callback). The redirect target is the same
 * /auth/callback already allowlisted in Supabase, so no dashboard
 * change is needed.
 */
export async function GET(req: Request) {
  const config = supabaseAuthConfig();
  const origin = requestOrigin(req);
  if (!config) {
    return NextResponse.redirect(`${origin}/?auth_error=1`);
  }

  const { client, capturedVerifier } = createAuthClient(config);
  const { data, error } = await client.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: `${origin}/auth/callback`,
      skipBrowserRedirect: true,
    },
  });

  if (error || !data.url) {
    return NextResponse.redirect(`${origin}/?auth_error=1`);
  }

  const response = NextResponse.redirect(data.url);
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
