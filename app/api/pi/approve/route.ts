import { NextResponse } from 'next/server';
import { recordSecurityEvent } from '@/lib/security-alert';
import { PI_PLANS, type PiPlanId } from '@/lib/pi';

// PI NETWORK (2026-12-06 — نسخة Pi Next): موافقة الخادم على دفعة Pi.
// يتحقق من الخطة والمبلغ من جدول ثابت على الخادم (لا يثق أبداً بما
// يرسله المتصفح)، ثم يوافق عبر Platform API بمفتاح الخادم PI_API_KEY
// الذي لا يظهر أبداً في كود الواجهة. بلا مفتاح: 503 — الدفع الحقيقي
// يبدأ بعد أن يسجّل سيف التطبيق في Pi Developer Portal.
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
    const { paymentId, plan } = (await req.json().catch(() => ({}))) as {
      paymentId?: unknown;
      plan?: unknown;
    };
    if (!paymentId || typeof paymentId !== 'string') {
      return NextResponse.json(
        { error: 'Missing paymentId' },
        { status: 400 }
      );
    }
    const planId: PiPlanId = plan === 'creators' ? 'creators' : 'student';
    const expected = PI_PLANS[planId];

    // تحقق أولاً من أن الدفعة موجودة وتخص تطبيقنا وبالمبلغ الصحيح،
    // قبل الموافقة عليها.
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
    };
    if (
      typeof payment.amount === 'number' &&
      payment.amount !== expected.pi
    ) {
      await recordSecurityEvent({
        event: 'pi_amount_mismatch',
        route: '/api/pi/approve',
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
        route: '/api/pi/approve',
        severity: 'high',
      });
      return NextResponse.json({ error: 'Plan mismatch' }, { status: 400 });
    }

    const approveRes = await fetch(
      `${PI_API_BASE}/payments/${paymentId}/approve`,
      {
        method: 'POST',
        headers: { Authorization: `Key ${apiKey}` },
      }
    );
    if (!approveRes.ok) {
      console.error('Pi approve failed:', approveRes.status);
      return NextResponse.json(
        { error: 'Approve failed' },
        { status: 502 }
      );
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Pi approve error:', error);
    return NextResponse.json({ error: 'Approve failed' }, { status: 500 });
  }
}
