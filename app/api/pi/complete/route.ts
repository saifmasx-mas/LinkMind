import { NextResponse } from 'next/server';
import { PI_PLANS, type PiPlanId } from '@/lib/pi';
import { createSupabaseAdminClient } from '@/lib/supabase-admin';

// PI NETWORK (2026-12-06 — نسخة Pi Next): إكمال دفعة Pi بعد أن يوقّع
// المستخدم المعاملة في محفظته. يتحقق أولاً عبر Platform API أن الدفعة
// تخص تطبيقنا وبالمبلغ الصحيح وأنها لم تُكمل من قبل، ثم يكملها مع txid،
// وبعد نجاح الإكمال فقط يمنح الرصيد/الباقة. بلا PI_API_KEY: 503.
// ملاحظة أمان: الرصيد يُمنح مرة واحدة فقط لكل paymentId — دفعة مكتملة
// مسبقاً تُعاد «ناجحة» دون منح رصيد ثانٍ.
const PI_API_BASE = 'https://api.minepi.com/v2';

export async function POST(req: Request) {
  try {
    const apiKey = process.env.PI_API_KEY?.trim();
    if (!apiKey) {
      return NextResponse.json(
        { error: 'Pi payments are not configured yet' },
        { status: 503 }
      );
    }
    const { paymentId, txid, plan, userId } = (await req.json().catch(
      () => ({})
    )) as {
      paymentId?: unknown;
      txid?: unknown;
      plan?: unknown;
      userId?: unknown;
    };
    if (
      !paymentId ||
      typeof paymentId !== 'string' ||
      !txid ||
      typeof txid !== 'string'
    ) {
      return NextResponse.json(
        { error: 'Missing paymentId or txid' },
        { status: 400 }
      );
    }
    const planId: PiPlanId = plan === 'creators' ? 'creators' : 'student';
    const expected = PI_PLANS[planId];

    // 1) تحقق من الدفعة: المبلغ + الخطة + أنها لم تُكمل من قبل.
    const checkRes = await fetch(`${PI_API_BASE}/payments/${paymentId}`, {
      headers: { Authorization: `Key ${apiKey}` },
    });
    if (!checkRes.ok) {
      return NextResponse.json(
        { error: 'Payment not found' },
        { status: 502 }
      );
    }
    const payment = (await checkRes.json()) as {
      amount?: number;
      metadata?: { plan?: string };
      status?: { developer_completed?: boolean };
      user_uid?: string;
    };
    if (
      typeof payment.amount === 'number' &&
      payment.amount !== expected.pi
    ) {
      return NextResponse.json(
        { error: 'Amount mismatch' },
        { status: 400 }
      );
    }
    if (payment.metadata?.plan && payment.metadata.plan !== planId) {
      return NextResponse.json({ error: 'Plan mismatch' }, { status: 400 });
    }
    if (payment.status?.developer_completed) {
      // اكتملت من قبل (إعادة محاولة من المتصفح): لا رصيد ثانٍ.
      return NextResponse.json({
        ok: true,
        credited: false,
        note: 'Payment already completed.',
      });
    }

    // 2) أكمل الدفعة على Platform API مع txid.
    const completeRes = await fetch(
      `${PI_API_BASE}/payments/${paymentId}/complete`,
      {
        method: 'POST',
        headers: {
          Authorization: `Key ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ txid }),
      }
    );
    if (!completeRes.ok) {
      console.error('Pi complete failed:', completeRes.status);
      return NextResponse.json(
        { error: 'Complete failed' },
        { status: 502 }
      );
    }

    // 3) امنح الرصيد/الباقة — فقط بعد نجاح الإكمال.
    if (!userId || typeof userId !== 'string') {
      // الدفعة اكتملت على Pi لكن لا يوجد مستخدم لربط الرصيد به:
      // تُسجَّل للمراجعة اليدوية بدل خسارة الدفع.
      console.warn(
        'Pi payment completed without userId:',
        paymentId,
        'pi user_uid:',
        payment.user_uid
      );
      return NextResponse.json({
        ok: true,
        credited: false,
        note: 'Payment completed; no user to credit yet.',
      });
    }

    const admin = createSupabaseAdminClient();
    const { data: profile } = await admin
      .from('user_profiles')
      .select('credits')
      .eq('user_id', userId)
      .maybeSingle();
    const current = (profile?.credits as number | undefined) ?? 0;

    if (planId === 'creators') {
      await admin
        .from('user_profiles')
        .update({ plan_type: 'pro', updated_at: new Date().toISOString() })
        .eq('user_id', userId);
    } else {
      await admin
        .from('user_profiles')
        .update({
          credits: current + expected.credits,
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', userId);
    }

    return NextResponse.json({ ok: true, credited: true });
  } catch (error) {
    console.error('Pi complete error:', error);
    return NextResponse.json({ error: 'Complete failed' }, { status: 500 });
  }
}
