'use client';

import React, { useState } from 'react';
import { PI_PLANS, isPiAvailable, initPi } from '@/lib/pi';
import type { Language } from '@/lib/translations';

// PI NETWORK (2026-12-06 — نسخة Pi Next): زر «ادفع بـ Pi» في نافذة
// الأسعار. يعمل فقط داخل Pi Browser؛ الدفع Mainnet أساسي (حساب سيف
// موثّق KYC) وTestnet بديل عبر NEXT_PUBLIC_PI_NETWORK=testnet.
// تدفق الدفع: createPayment ← onReadyForServerApproval →
// POST /api/pi/approve ← onReadyForServerCompletion →
// POST /api/pi/complete (يمنح الرصيد بعد تأكيد الدفع فقط).
export default function PiPayButton({
  plan,
  lang,
  userId,
}: {
  plan: 'student' | 'creators';
  lang: Language;
  userId?: string | null;
}) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  const tr = (ar: string, trText: string, en: string) =>
    lang === 'ar' ? ar : lang === 'tr' ? trText : en;

  const handlePay = () => {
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
            body: JSON.stringify({ paymentId, txid, plan, userId }),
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
        onError: () => {
          setBusy(false);
          setMessage(
            tr(
              'حدث خطأ أثناء الدفع. حاول مجدداً من متصفح Pi.',
              'Ödeme sırasında bir hata oluştu. Pi Browser üzerinden tekrar deneyin.',
              'An error occurred during payment. Please try again from Pi Browser.'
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
        className="block w-full text-center bg-[#2a1650] hover:bg-[#3b1d7a] border border-amber-400/60 text-amber-300 font-bold py-2.5 rounded-xl text-sm transition cursor-pointer disabled:opacity-60"
      >
        {busy
          ? tr('جارٍ معالجة الدفع…', 'Ödeme işleniyor…', 'Processing payment…')
          : `π ${tr('ادفع بـ Pi', 'Pi ile Öde', 'Pay with Pi')}`}
      </button>
      {message && (
        <p className="text-center text-xs text-purple-200/70 mt-2">{message}</p>
      )}
    </div>
  );
}
