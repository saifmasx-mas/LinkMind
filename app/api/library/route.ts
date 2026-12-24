import { NextResponse } from 'next/server';
import { getAuthenticatedUserId } from '@/lib/auth';
import { createSupabaseAdminClient } from '@/lib/supabase-admin';
import { checkRateLimit, pruneRateLimitBuckets } from '@/lib/rate-limit';

export const runtime = 'nodejs';

/**
 * /api/library — the signed-in user's bookmarks + credit profile
 * (2026-12-24 cookie session, plan step 3). These reads/deletes used
 * to run from the browser with the localStorage session token; now
 * the browser holds no token, so they run here, scoped to the user
 * the HttpOnly cookie verifies. Only the columns the UI uses are
 * returned — same list as the old browser query.
 */
export async function GET(req: Request) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) {
    return NextResponse.json(
      { error: 'Authentication required' },
      { status: 401 }
    );
  }

  pruneRateLimitBuckets();
  const limit = checkRateLimit(`library:${userId}`, 120, 60_000);
  if (!limit.allowed) {
    return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
  }

  let admin;
  try {
    admin = createSupabaseAdminClient();
  } catch {
    return NextResponse.json(
      { error: 'Supabase is not configured' },
      { status: 503 }
    );
  }

  const [bookmarksResult, profileResult] = await Promise.all([
    admin
      .from('bookmarks')
      .select(
        'id, url, title, summary, category, image_url, checklist, embedding, created_at'
      )
      .eq('user_id', userId)
      .order('created_at', { ascending: false }),
    admin
      .from('user_profiles')
      .select('credits, plan_type')
      .eq('user_id', userId)
      .maybeSingle(),
  ]);

  if (bookmarksResult.error) {
    console.error('Library load failed:', bookmarksResult.error.message);
    return NextResponse.json(
      { error: 'Could not load library' },
      { status: 500 }
    );
  }

  return NextResponse.json(
    {
      bookmarks: bookmarksResult.data ?? [],
      profile: profileResult.data ?? null,
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}

export async function DELETE(req: Request) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) {
    return NextResponse.json(
      { error: 'Authentication required' },
      { status: 401 }
    );
  }

  const id = new URL(req.url).searchParams.get('id') ?? '';
  if (!/^[0-9a-fA-F-]{36}$/.test(id)) {
    return NextResponse.json({ error: 'Invalid id' }, { status: 400 });
  }

  pruneRateLimitBuckets();
  const limit = checkRateLimit(`library-delete:${userId}`, 60, 60_000);
  if (!limit.allowed) {
    return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
  }

  let admin;
  try {
    admin = createSupabaseAdminClient();
  } catch {
    return NextResponse.json(
      { error: 'Supabase is not configured' },
      { status: 503 }
    );
  }

  // Scoped to the owner: another user's row can never be deleted,
  // even if row-level security were misconfigured.
  const { data, error } = await admin
    .from('bookmarks')
    .delete()
    .eq('id', id)
    .eq('user_id', userId)
    .select('id');
  if (error) {
    console.error('Bookmark delete failed:', error.message);
    return NextResponse.json({ error: 'Could not delete' }, { status: 500 });
  }

  return NextResponse.json(
    { ok: true, deleted: (data ?? []).length },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
