import { NextResponse } from 'next/server';
import { recordSecurityEvent } from '@/lib/security-alert';

// PI NETWORK (2026-12-06 — نسخة Pi Next): ربط هوية Pi بحساب Supabase.
// يتحقق من الـ accessToken عبر GET /v2/me (لا يثق بما يرسله المتصفح
// وحده) ويعيد اسم مستخدم Pi الموثّق. بلا PI_API_KEY: 503 — التحقق من
// Platform API يحتاج مفتاح الخادم.
// ملاحظة: حفظ pi_username في قاعدة البيانات يحتاج عموداً جديداً في
// user_profiles (ترحيل لاحق بقرار سيف)؛ حتى ذلك الحين يُعاد الاسم
// الموثّق للمتصفح ويُحفظ في sessionStorage من زر الدخول.
const PI_API_BASE = 'https://api.minepi.com/v2';

export async function POST(req: Request) {
  try {
    const apiKey = process.env.PI_API_KEY?.trim();
    if (!apiKey) {
      return NextResponse.json(
        { error: 'Pi is not configured yet' },
        { status: 503 }
      );
    }
    const { accessToken, userId } = (await req.json().catch(() => ({}))) as {
      accessToken?: unknown;
      userId?: unknown;
    };
    if (
      !accessToken ||
      typeof accessToken !== 'string' ||
      !userId ||
      typeof userId !== 'string'
    ) {
      return NextResponse.json(
        { error: 'Missing accessToken or userId' },
        { status: 400 }
      );
    }

    const meRes = await fetch(`${PI_API_BASE}/me`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!meRes.ok) {
      await recordSecurityEvent({
        event: 'pi_token_invalid',
        route: '/api/pi/link',
        severity: 'warn',
      });
      return NextResponse.json(
        { error: 'Invalid Pi token' },
        { status: 401 }
      );
    }
    const me = (await meRes.json()) as { username?: string; uid?: string };
    if (!me.username) {
      return NextResponse.json(
        { error: 'Invalid Pi user' },
        { status: 401 }
      );
    }

    return NextResponse.json({ ok: true, piUsername: me.username });
  } catch (error) {
    console.error('Pi link error:', error);
    return NextResponse.json({ error: 'Link failed' }, { status: 500 });
  }
}
