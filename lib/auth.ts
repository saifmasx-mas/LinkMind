import { createClient } from '@supabase/supabase-js';
import {
  parseCookieHeader,
  readSessionTokens,
} from '@/lib/session-cookie';

/**
 * Authenticated user from the HttpOnly session cookie
 * (2026-12-24 cookie-session migration). The access token never
 * reaches browser JavaScript any more; API routes read it from the
 * cookie the server set at login. A Bearer header is deliberately NOT
 * accepted: a token copied out of an old localStorage session must not
 * keep working. API routes must never trust a `userId` from the body.
 *
 * The middleware refreshes the cookie before the access token expires,
 * so by the time a route runs the token here is current. The token is
 * still verified with Supabase on every call — the cookie is only
 * transport, never proof by itself.
 */
export interface SessionUser {
  id: string;
  email: string | null;
  created_at: string;
}

export function accessTokenFromRequest(req: Request): string | null {
  const cookies = parseCookieHeader(req.headers.get('cookie'));
  return readSessionTokens(cookies).accessToken;
}

export async function getAuthenticatedUser(
  req: Request
): Promise<SessionUser | null> {
  const accessToken = accessTokenFromRequest(req);
  if (!accessToken) return null;

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!supabaseUrl || !anonKey) return null;

  const authClient = createClient(supabaseUrl, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data, error } = await authClient.auth.getUser(accessToken);
  if (error || !data.user) return null;
  return {
    id: data.user.id,
    email: data.user.email ?? null,
    created_at: data.user.created_at,
  };
}

export async function getAuthenticatedUserId(
  req: Request
): Promise<string | null> {
  const user = await getAuthenticatedUser(req);
  return user?.id ?? null;
}
