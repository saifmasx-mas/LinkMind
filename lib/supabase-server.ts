import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { NextResponse } from 'next/server';
import type { CookieSpec } from '@/lib/session-cookie';

// Server-side Supabase Auth client for the HttpOnly-cookie session
// (2026-12-24). Every auth action (login, signup, Google OAuth, email
// confirmation, password reset) runs here on the server; the browser
// only ever receives HttpOnly cookies, never the tokens themselves.
//
// PKCE: OAuth and email links return a `code` that can only be
// exchanged with the code verifier generated when the flow started.
// The verifier is captured from the client's storage adapter and kept
// in its own HttpOnly cookie (lib/session-cookie.ts) until the
// callback exchanges the code.

export function supabaseAuthConfig(): { url: string; anonKey: string } | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!url || !anonKey) return null;
  return { url, anonKey };
}

export interface AuthClientHandle {
  client: SupabaseClient;
  /** Verifier generated during this request (OAuth/signup/reset). */
  capturedVerifier: () => string | null;
}

export function createAuthClient(
  config: { url: string; anonKey: string },
  verifierFromCookie?: string | null
): AuthClientHandle {
  const store = new Map<string, string>();
  let captured: string | null = null;

  const client = createClient(config.url, config.anonKey, {
    auth: {
      flowType: 'pkce',
      // persistSession must stay true or auth-js ignores the custom
      // storage adapter (and with it the PKCE verifier capture). The
      // adapter is a per-request in-memory map, so nothing actually
      // persists beyond this request except what we copy to cookies.
      persistSession: true,
      autoRefreshToken: false,
      detectSessionInUrl: false,
      storage: {
        getItem: (key: string) => {
          const value = store.get(key);
          if (value !== undefined) return value;
          // The exchange looks up `sb-<ref>-auth-token-code-verifier`;
          // answer with the verifier cookie whatever the exact key is.
          if (key.includes('code-verifier') && verifierFromCookie) {
            return verifierFromCookie;
          }
          return null;
        },
        setItem: (key: string, value: string) => {
          store.set(key, value);
          // Verifier slots and the legacy key end in `-code-verifier`;
          // the flow index (`-flows-code-verifier`, an array) must not
          // overwrite the captured verifier.
          if (
            typeof value === 'string' &&
            key.endsWith('-code-verifier') &&
            !key.includes('-flows-')
          ) {
            captured = value;
          }
        },
        removeItem: (key: string) => {
          store.delete(key);
        },
      },
    },
  });

  return { client, capturedVerifier: () => captured };
}

/** Public origin of the incoming request (proxy-aware). */
export function requestOrigin(req: Request): string {
  const proto =
    req.headers.get('x-forwarded-proto')?.split(',')[0].trim() ||
    new URL(req.url).protocol.replace(':', '');
  const host =
    req.headers.get('x-forwarded-host')?.split(',')[0].trim() ||
    req.headers.get('host') ||
    new URL(req.url).host;
  return `${proto}://${host}`;
}

/** Client IP for rate limiting (first x-forwarded-for hop). */
export function clientIp(req: Request): string {
  return (
    req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown'
  );
}

/** Set HttpOnly session cookies on a response. */
export function applyCookieSpecs(
  response: NextResponse,
  specs: CookieSpec[],
  secure: boolean
): NextResponse {
  for (const spec of specs) {
    response.cookies.set(spec.name, spec.value, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: spec.maxAge,
      secure,
    });
  }
  return response;
}
