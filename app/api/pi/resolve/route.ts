import { NextResponse } from 'next/server';
import { PI_PLANS, PI_LEGACY_STUDENT_PI, type PiPlanId } from '@/lib/pi';
import { createSupabaseAdminClient } from '@/lib/supabase-admin';

// PI NETWORK (2026-12-08 — نسخة Pi Next): حل دفعة Pi غير مكتملة
// وجدها الـ SDK عند المصادقة أو عند بدء دفعة جديدة
// (onIncompletePaymentFound). يقرأ الحالة الحقيقية للدفعة من
// Platform API أولاً، ثم:
//  - إن كانت لها معاملة بلوكتشين (txid) ولم تُكمل من قبل: يكملها
//    عبر POST /payments/{id}/complete، ويمنح الرصيد/الباقة إن توفر
//    userId (وإلا تُسجَّل للمراجعة اليدوية، كما في /api/pi/complete)؛
//  - إن لم تُرسل معاملة بعد (الحالة الأرجح لدفعة 2026-12-08 الساعة
//    01:24، إذ فشلت الموافقة 503 قبل أن تظهر شاشة المحفظة): يلغيها
//    عبر POST /payments/{id}/cancel فلا تعود تحجب الدخول والدفع.
// المبلغ القديم 0.00001592 Pi (باقة الطلاب 5$ قبل PR #39) مقبول هنا
// ويُعامل كباقة الطلاب (50 رصيداً)؛ المدفوعات الجديدة تستخدم أسعار
// PI_PLANS الحالية فقط. بلا PI_API_KEY: 503.
const PI_API_BASE = 'https://api.minepi.com/v2';

// يحدد الباقة من المبلغ، مع قبول المبلغ القديم لباقة الطلاب.
// يعيد null عندما لا يطابق المبلغ أي باقة معروفة، أو عندما تخالف
// خطة metadata الباقة المستنتجة من المبلغ.
function planFromAmount(
  amount: unknown,
  metaPlan: unknown
): PiPlanId | null {
  if (typeof amount !== 'number') return null;
  const matches = (v: number) => Math.abs(amount - v) < 1e-9;
  let plan: PiPlanId | null = null;
  if (matches(PI_PLANS.student.pi) || matches(PI_LEGACY_STUDENT_PI)) {
    plan = 'student';
  } else if (matches(PI_PLANS.creators.pi)) {
    plan = 'creators';
  } else {
    return null;
  }
  if (typeof metaPlan === 'string' && metaPlan !== plan) return null;
  return plan;
}

export async function POST(req: Request) {
  try {
    const apiKey = process.env.PI_API_KEY?.trim();
    if (!apiKey) {
      return NextResponse.json(
        { error: 'Pi payments are not configured yet' },
        { status: 503 }
      );
    }
    const { payment, userId } = (await req.json().catch(() => ({}))) as {
      payment?: { identifier?: unknown };
      userId?: unknown;
    };
    const paymentId = payment?.identifier;
    if (!paymentId || typeof paymentId !== 'string') {
      return NextResponse.json(
        { error: 'Missing payment identifier' },
        { status: 400 }
      );
    }

    // 1) الحالة الحقيقية من Platform API (لا نثق بما أرسله المتصفح).
    const checkRes = await fetch(`${PI_API_BASE}/payments/${paymentId}`, {
      headers: { Authorization: `Key ${apiKey}` },
    });
    if (!checkRes.ok) {
      return NextResponse.json(
        { error: 'Payment not found' },
        { status: 502 }
      );
    }
    const current = (await checkRes.json()) as {
      amount?: number;
      metadata?: { plan?: string };
      status?: {
        developer_completed?: boolean;
        cancelled?: boolean;
        user_cancelled?: boolean;
      };
      transaction?: { txid?: string } | null;
      user_uid?: string;
    };
    if (current.status?.developer_completed) {
      return NextResponse.json({ ok: true, action: 'already-completed' });
    }
    if (current.status?.cancelled || current.status?.user_cancelled) {
      return NextResponse.json({ ok: true, action: 'already-cancelled' });
    }

    const txid = current.transaction?.txid;
    if (txid && typeof txid === 'string') {
      // 2أ) لها معاملة: أكملها. المبلغ يجب أن يطابق باقة معروفة
      // (ومنها المبلغ القديم) قبل الإكمال ومنح الرصيد.
      const planId = planFromAmount(current.amount, current.metadata?.plan);
      if (!planId) {
        return NextResponse.json(
          { error: 'Amount mismatch' },
          { status: 400 }
        );
      }
      const expected = PI_PLANS[planId];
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
        console.error('Pi resolve complete failed:', completeRes.status);
        return NextResponse.json(
          { error: 'Complete failed' },
          { status: 502 }
        );
      }
      if (!userId || typeof userId !== 'string') {
        // الدفعة اكتملت على Pi لكن لا يوجد مستخدم لربط الرصيد به:
        // تُسجَّل للمراجعة اليدوية بدل خسارة الدفع.
        console.warn(
          'Pi incomplete payment completed without userId:',
          paymentId,
          'amount:',
          current.amount,
          'pi user_uid:',
          current.user_uid
        );
        return NextResponse.json({
          ok: true,
          action: 'completed',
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
      const currentCredits = (profile?.credits as number | undefined) ?? 0;
      if (planId === 'creators') {
        await admin
          .from('user_profiles')
          .update({
            plan_type: 'pro',
            updated_at: new Date().toISOString(),
          })
          .eq('user_id', userId);
      } else {
        await admin
          .from('user_profiles')
          .update({
            credits: currentCredits + expected.credits,
            updated_at: new Date().toISOString(),
          })
          .eq('user_id', userId);
      }
      return NextResponse.json({ ok: true, action: 'completed', credited: true });
    }

    // 2ب) بلا معاملة: ألغِ الدفعة العالقة حتى لا تحجب الدخول والدفع.
    const cancelRes = await fetch(
      `${PI_API_BASE}/payments/${paymentId}/cancel`,
      {
        method: 'POST',
        headers: { Authorization: `Key ${apiKey}` },
      }
    );
    if (!cancelRes.ok) {
      console.error('Pi resolve cancel failed:', cancelRes.status);
      return NextResponse.json({ error: 'Cancel failed' }, { status: 502 });
    }
    return NextResponse.json({ ok: true, action: 'cancelled' });
  } catch (error) {
    console.error('Pi resolve error:', error);
    return NextResponse.json({ error: 'Resolve failed' }, { status: 500 });
  }
}
