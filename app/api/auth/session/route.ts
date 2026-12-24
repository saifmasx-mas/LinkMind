import { NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/auth';

export const runtime = 'nodejs';

/**
 * GET /api/auth/session — who is signed in, per the HttpOnly cookie
 * (2026-12-24 cookie session). The page asks this instead of reading
 * a token from localStorage. Returns { user: null } when signed out
 * or when the cookie does not verify — the page then shows the login
 * card, which is the safe failure shape.
 */
export async function GET(req: Request) {
  const user = await getAuthenticatedUser(req);
  return NextResponse.json(
    { user },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
