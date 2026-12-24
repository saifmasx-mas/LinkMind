'use client';

import React, { useState } from 'react';
import {
  PI_PLANS,
  isPiAvailable,
  initPi,
  authenticatePiForPayment,
} from '@/lib/pi';
import type { Language } from '@/lib/translations';

// PI NETWORK (2026-12-06 — نسخة Pi Next): زر «شراء بـ Pi» في نافذة
// الأسعار — وهو زر الشراء الرئيسي (Buy) في كل بطاقة. يعمل فقط داخل
// Pi Browser؛ الدفع Mainnet أساسي (حساب سيف موثّق KYC) وTestnet بديل
// عبر NEXT_PUBLIC_PI_NETWORK=testnet.
// تدفق الدفع: authenticatePiForPayment ← createPayment ←
// onReadyForServerApproval → POST /api/pi/approve ←
// onReadyForServerCompletion → POST /api/pi/complete (يمنح الرصيد بعد
// تأكيد الدفع فقط).
export default function PiPayButton({
  plan,
  lang,
  userId: _userId,
}: {
  plan: 'student' | 'creators';
  lang: Language;
  userId?: string | null;
}) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  const tr = (ar: string, trText: string, en: string) =>
    lang === 'ar' ? ar : lang === 'tr' ? trText : en;

  // تنسيق زر الشراء الرئيسي البارز (متدرج) حسب الباقة — نفس تنسيق
  // الزر البارز الذي كان في بطاقة كل باقة.
  const primaryClass =
    plan === 'student'
      ? 'bg-gradient-to-r from-purple-600 to-fuchsia-600 text-white font-bold'
      : 'bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 text-[#180a2e] font-extrabold';

  const handlePay = async () => {
    setMessage('');
    if (!isPiAvailable()) {
      setMessage(
        tr(
          'افتح التطبيق من متصفح Pi للدفع بعملة Pi.',
          'Pi ile ödemek için uygulamayı Pi Browser üzerinden açın.',
          'Open the app from Pi Browser to pay with Pi.'
        )
      );
      return;
    }
    const details = PI_PLANS[plan];
    setBusy(true);
    // (2026-12-08): صلاحية الدفع (payments) تُطلب هنا فقط، قبل الدفع
    // مباشرة — لا تُطلب عند تسجيل الدخول، حتى لا تُفشل المصادقة
    // كاملة بسبب المحفظة. إذا فشلت المصادقة هنا، يُوقف الدفع دون
    // استدعاء createPayment.
    // (2026-12-24 أمان): المنح يتطلب جلسة LinkMind + هوية Pi معاً.
    // بلا جلسة لا يبدأ الدفع أصلاً حتى لا يدفع المستخدم بلا رصيد.
    // جلسة Cookie (2026-12-24): نسأل الخادم عن صاحب الكوكي المحمي
    // بدل قراءة رمز من تخزين المتصفح؛ وإكمال الدفع يعتمد الكوكي نفسه.
    const sessionRes = await fetch('/api/auth/session').catch(() => null);
    const sessionData = (await sessionRes?.json().catch(() => ({}))) as {
      user?: unknown;
    };
    if (!sessionData?.user) {
      setMessage(
        tr(
          'سجّل دخولك أولاً، ثم ادفع بـ Pi حتى يُضاف الرصيد لحسابك.',
          'Önce giriş yapın, sonra kredinin hesabınıza eklenmesi için Pi ile ödeyin.',
          'Sign in first, then pay with Pi so the credits reach your account.'
        )
      );
      setBusy(false);
      return;
    }
    let piAccessToken = '';
    try {
      const auth = await authenticatePiForPayment();
      piAccessToken = auth.accessToken;
    } catch (err) {
      // (2026-12-09 — تشخيص خطأ الدفع): مثل زر الدخول، يُعرض سبب
      // الخطأ الحقيقي بدل الرسالة العامة فقط.
      console.error('Pi payment auth failed:', err);
      const reason = (err instanceof Error ? err.message : String(err)).slice(0, 200);
      setBusy(false);
      setMessage(
        tr(
          `حدث خطأ أثناء الدفع. (السبب: ${reason})`,
          `Ödeme sırasında bir hata oluştu. (Neden: ${reason})`,
          `An error occurred during payment. (Reason: ${reason})`
        )
      );
      return;
    }
    initPi();
    window.Pi!.createPayment(
      {
        amount: details.pi,
        memo: details.memo,
        metadata: { plan },
      },
      {
        onReadyForServerApproval: (paymentId: string) => {
          fetch('/api/pi/approve', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ paymentId, plan }),
          }).catch(() => {
            // الموافقة من الخادم ضرورية لإكمال الدفع؛ أي فشل هنا
            // يظهر للمستخدم عبر onError من الـ SDK.
          });
        },
        onReadyForServerCompletion: (paymentId: string, txid: string) => {
          fetch('/api/pi/complete', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ paymentId, txid, plan, piAccessToken }),
          })
            .then(async (res) => {
              const data = (await res.json().catch(() => ({}))) as {
                ok?: boolean;
              };
              if (res.ok && data.ok) {
                setMessage(
                  tr(
                    'تم الدفع بنجاح! تمت إضافة رصيدك.',
                    'Ödeme başarılı! Krediniz eklendi.',
                    'Payment successful! Your credits were added.'
                  )
                );
              } else {
                setMessage(
                  tr(
                    'تم الدفع لكن تأكيد الرصيد يحتاج مراجعة. تواصل مع الدعم.',
                    'Ödeme alındı ancak kredi onayı inceleme gerektiriyor. Destek ile iletişime geçin.',
                    'Payment received but credit confirmation needs review. Please contact support.'
                  )
                );
              }
            })
            .catch(() => {
              setMessage(
                tr(
                  'تم الدفع لكن تعذّر تأكيد الرصيد. تواصل مع الدعم.',
                  'Ödeme alındı ancak kredi onayı doğrulanamadı. Destek ile iletişime geçin.',
                  'Payment received but credit confirmation failed. Please contact support.'
                )
              );
            })
            .finally(() => setBusy(false));
        },
        onCancel: () => {
          setBusy(false);
          setMessage(
            tr('ألغيت عملية الدفع.', 'Ödeme iptal edildi.', 'Payment cancelled.')
          );
        },
        onError: (error: Error) => {
          // (2026-12-09 — تشخيص خطأ الدفع): يُعرض سبب خطأ الـ SDK نفسه.
          console.error('Pi payment failed:', error);
          const reason = (error instanceof Error ? error.message : String(error)).slice(0, 200);
          setBusy(false);
          setMessage(
            tr(
              `حدث خطأ أثناء الدفع. (السبب: ${reason})`,
              `Ödeme sırasında bir hata oluştu. (Neden: ${reason})`,
              `An error occurred during payment. (Reason: ${reason})`
            )
          );
        },
      }
    );
  };

  return (
    <div>
      <button
        type="button"
        onClick={handlePay}
        disabled={busy}
        className={`block w-full text-center ${primaryClass} py-2.5 rounded-xl text-sm transition hover:opacity-90 cursor-pointer disabled:opacity-60`}
      >
        {busy
          ? tr('جارٍ معالجة الدفع…', 'Ödeme işleniyor…', 'Processing payment…')
          : `π ${tr('شراء', 'Satın Al', 'Buy')}`}
      </button>
      {message && (
        <p className="text-center text-xs text-purple-200/70 mt-2">{message}</p>
      )}
    </div>
  );
}
