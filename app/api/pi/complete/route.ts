import { NextResponse } from 'next/server';
import { recordSecurityEvent } from '@/lib/security-alert';
import { PI_PLANS, type PiPlanId } from '@/lib/pi';
import { createSupabaseAdminClient } from '@/lib/supabase-admin';
import { getAuthenticatedUserId } from '@/lib/auth';

// PI NETWORK (2026-12-06 — نسخة Pi Next): إكمال دفعة Pi بعد أن يوقّع
// المستخدم المعاملة في محفظته. يتحقق أولاً عبر Platform API أن الدفعة
// تخص تطبيقنا وبالمبلغ الصحيح وأنها لم تُكمل من قبل، ثم يكملها مع txid،
// وبعد نجاح الإكمال فقط يمنح الرصيد/الباقة. بلا PI_API_KEY: 503.
// ملاحظة أمان (2026-12-24): المنح يتطلب هوية مزدوجة — جلسة Supabase
// صالحة تحدد حساب LinkMind، ورمز Pi يُتحقق منه عبر /v2/me ويجب أن
// يطابق صاحب الدفعة user_uid. لا يُقبل userId من المتصفح أبداً،
// والمنح ذري عبر grant_pi_credits فلا يتكرر لنفس الدفعة أبداً.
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

    // هوية مزدوجة قبل أي إكمال أو منح: جلسة Supabase أولاً.
    const userId = await getAuthenticatedUserId(req);
    if (!userId) {
      return NextResponse.json(
        { error: 'Sign in before paying with Pi' },
        { status: 401 }
      );
    }

    const { paymentId, txid, plan, piAccessToken } = (await req
      .json()
      .catch(() => ({}))) as {
      paymentId?: unknown;
      txid?: unknown;
      plan?: unknown;
      piAccessToken?: unknown;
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
    if (!piAccessToken || typeof piAccessToken !== 'string') {
      return NextResponse.json(
        { error: 'Missing Pi access token' },
        { status: 401 }
      );
    }
    const planId: PiPlanId = plan === 'creators' ? 'creators' : 'student';
    const expected = PI_PLANS[planId];

    // تحقق من هوية Pi: الرمز يجب أن يعود لمستخدم Pi حقيقي، وسنقارن
    // uid بصاحب الدفعة بعد جلبها.
    const meRes = await fetch(`${PI_API_BASE}/me`, {
      headers: { Authorization: `Bearer ${piAccessToken}` },
    });
    if (!meRes.ok) {
      return NextResponse.json(
        { error: 'Invalid Pi token' },
        { status: 401 }
      );
    }
    const me = (await meRes.json()) as { uid?: string };
    if (!me.uid) {
      return NextResponse.json(
        { error: 'Invalid Pi user' },
        { status: 401 }
      );
    }

    // 1) تحقق من الدفعة: المبلغ + الخطة + صاحبها + أنها لم تُكمل.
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
    if (payment.user_uid !== me.uid) {
      await recordSecurityEvent({
        event: 'pi_owner_mismatch',
        route: '/api/pi/complete',
        severity: 'high',
      });
      // الدفعة ليست لهذا المستخدم: لا إكمال ولا منح.
      return NextResponse.json(
        { error: 'Payment does not belong to this Pi account' },
        { status: 403 }
      );
    }
    if (
      typeof payment.amount === 'number' &&
      payment.amount !== expected.pi
    ) {
      await recordSecurityEvent({
        event: 'pi_amount_mismatch',
        route: '/api/pi/complete',
        severity: 'high',
      });
      return NextResponse.json(
        { error: 'Amount mismatch' },
        { status: 400 }
      );
    }
    if (payment.metadata?.plan && payment.metadata.plan !== planId) {
      await recordSecurityEvent({
        event: 'pi_plan_mismatch',
        route: '/api/pi/complete',
        severity: 'high',
      });
      return NextResponse.json({ error: 'Plan mismatch' }, { status: 400 });
    }

    // 2) أكمل الدفعة على Platform API مع txid (إن لم تكن مكتملة).
    if (!payment.status?.developer_completed) {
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
    }

    // 3) امنح الرصيد/الباقة ذرياً — مرة واحدة فقط لكل دفعة، حتى مع
    // إعادة المحاولة أو طلبين متزامنين. المنح لحساب الجلسة فقط.
    const admin = createSupabaseAdminClient();
    const { data: granted, error: grantError } = await admin.rpc(
      'grant_pi_credits',
      {
        p_payment_id: paymentId,
        p_user_id: userId,
        p_pi_uid: me.uid,
        p_plan_id: planId,
        p_credits: expected.credits,
      }
    );
    if (grantError) {
      console.error('Pi grant failed:', grantError.message);
      return NextResponse.json(
        {
          ok: true,
          credited: false,
          note: 'Payment completed; credit grant needs review.',
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      ok: true,
      credited: granted === true,
      note:
        granted === true
          ? undefined
          : 'Payment already credited earlier.',
    });
  } catch (error) {
    console.error('Pi complete error:', error);
    return NextResponse.json({ error: 'Complete failed' }, { status: 500 });
  }
}
