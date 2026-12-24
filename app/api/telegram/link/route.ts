import { createHash, randomBytes } from 'node:crypto';
import { NextResponse } from 'next/server';
import { getAuthenticatedUserId } from '@/lib/auth';
import { createSupabaseAdminClient } from '@/lib/supabase-admin';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  // HttpOnly cookie session (2026-12-24): identity comes from the
  // server-set cookie, verified with Supabase in lib/auth.ts.
  const userId = await getAuthenticatedUserId(request);
  if (!userId) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const botUsername = process.env.TELEGRAM_BOT_USERNAME?.trim();
  if (!botUsername || !/^[A-Za-z0-9_]{5,32}$/.test(botUsername)) {
    return NextResponse.json({ error: 'Telegram bot is not configured' }, { status: 503 });
  }

  try {
    const token = randomBytes(32).toString('base64url');
    const tokenHash = createHash('sha256').update(token).digest('hex');
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();
    const admin = createSupabaseAdminClient();
    const { error: insertError } = await admin.from('telegram_link_tokens').insert({
      token_hash: tokenHash,
      user_id: userId,
      expires_at: expiresAt,
    });

    if (insertError) {
      console.error('Failed to create Telegram link token:', insertError.message);
      return NextResponse.json({ error: 'Could not create Telegram link' }, { status: 500 });
    }

    return NextResponse.json(
      { url: `https://t.me/${botUsername}?start=${token}` },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    console.error('Telegram link setup failed:', error);
    return NextResponse.json({ error: 'Telegram link is unavailable' }, { status: 503 });
  }
}
