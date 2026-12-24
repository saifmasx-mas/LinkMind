import { NextResponse } from 'next/server';
import {
  clearPkceCookieSpec,
  clearSessionCookieSpecs,
  isSecureRequest,
  parseCookieHeader,
  readSessionTokens,
} from '@/lib/session-cookie';
import {
  applyCookieSpecs,
  supabaseAuthConfig,
} from '@/lib/supabase-server';

export const runtime = 'nodejs';

/**
 * POST /api/auth/logout — end the cookie session (2026-12-24).
 * Revokes this session's refresh token at Supabase (scope=local, so
 * other devices stay signed in) and clears the cookies either way:
 * the browser must end up logged out even if Supabase is unreachable.
 */
export async function POST(req: Request) {
  const config = supabaseAuthConfig();
  const cookies = parseCookieHeader(req.headers.get('cookie'));
  const { accessToken } = readSessionTokens(cookies);

  if (config && accessToken) {
    try {
      await fetch(
        `${config.url.replace(/\/$/, '')}/auth/v1/logout?scope=local`,
        {
          method: 'POST',
          headers: {
            apikey: config.anonKey,
            Authorization: `Bearer ${accessToken}`,
          },
        }
      );
    } catch {
      // Best effort: cookies are cleared regardless.
    }
  }

  const secure = isSecureRequest(req.headers);
  const response = NextResponse.json(
    { ok: true },
    { headers: { 'Cache-Control': 'no-store' } }
  );
  return applyCookieSpecs(
    response,
    [
      ...clearSessionCookieSpecs(new Set(cookies.keys())),
      clearPkceCookieSpec(),
    ],
    secure
  );
}
