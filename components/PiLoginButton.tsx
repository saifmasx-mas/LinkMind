'use client';

import React, { useState } from 'react';
import { authenticatePi, isPiAvailable } from '@/lib/pi';
import type { Language } from '@/lib/translations';

// PI NETWORK (2026-12-06 — نسخة Pi Next): زر «الدخول عبر Pi» يظهر
// مباشرة بعد زر Google في صفحتي الدخول والتسجيل. Google يبقى طريق
// الدخول الأساسي؛ زر Pi يصادق عبر Pi ويربط الهوية بحساب Supabase
// عندما يكون المستخدم مسجلاً دخوله، وإلا يعرض اسم مستخدم Pi بعد
// المصادقة. الدخول بـ Pi وحده (بدون Google) يتطلب رمز Supabase
// مخصصاً — خارج نطاق هذه النسخة.
export default function PiLoginButton({
  lang,
  userId,
}: {
  lang: Language;
  userId?: string | null;
}) {
  const [busy, setBusy] = useState(false);
  const [piUsername, setPiUsername] = useState<string | null>(null);
  const [message, setMessage] = useState('');

  const tr = (ar: string, trText: string, en: string) =>
    lang === 'ar' ? ar : lang === 'tr' ? trText : en;

  const handlePiLogin = async () => {
    setMessage('');
    if (!isPiAvailable()) {
      setMessage(
        tr(
          'افتح التطبيق من متصفح Pi لتسجيل الدخول عبر Pi.',
          'Pi ile giriş için uygulamayı Pi Browser üzerinden açın.',
          'Open the app from Pi Browser to sign in with Pi.'
        )
      );
      return;
    }
    setBusy(true);
    try {
      const auth = await authenticatePi();
      setPiUsername(auth.user.username);
      if (userId) {
        await fetch('/api/pi/link', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ accessToken: auth.accessToken, userId }),
        }).catch(() => {
          // الربط أفضل جهد: المصادقة نفسها نجحت حتى لو تعذّر الربط.
        });
      } else {
        try {
          sessionStorage.setItem('linkmind-pi-username', auth.user.username);
        } catch {
          // التخزين المحلي قد يكون محظوراً؛ ليس خطأً فادحاً.
        }
      }
      setMessage(
        tr(
          `تم التحقق من حساب Pi الخاص بك: @${auth.user.username}`,
          `Pi hesabınız doğrulandı: @${auth.user.username}`,
          `Your Pi account is verified: @${auth.user.username}`
        )
      );
    } catch (err) {
      // (2026-12-09 — تشخيص خطأ الدخول): الخطأ الحقيقي كان يُبتلع هنا
      // وتظهر رسالة عامة فقط، فلا أحد يعرف سبب الفشل. الآن يُعرض سبب
      // الخطأ نفسه بعد الرسالة، ويُسجَّل في وحدة تحكم المتصفح.
      console.error('Pi login failed:', err);
      const reason = (err instanceof Error ? err.message : String(err)).slice(0, 200);
      setMessage(
        tr(
          `تعذّر تسجيل الدخول عبر Pi. (السبب: ${reason})`,
          `Pi ile giriş başarısız oldu. (Neden: ${reason})`,
          `Pi sign-in failed. (Reason: ${reason})`
        )
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <button
        type="button"
        onClick={handlePiLogin}
        disabled={busy}
        className="w-full bg-[#2a1650] hover:bg-[#3b1d7a] text-amber-300 border border-amber-400/60 font-bold py-3 rounded-xl flex items-center justify-center gap-2.5 transition cursor-pointer shadow-lg disabled:opacity-60"
      >
        <span className="text-lg leading-none font-black">π</span>
        <span>
          {busy
            ? tr(
                'جارٍ الاتصال بـ Pi…',
                'Pi bağlantısı kuruluyor…',
                'Connecting to Pi…'
              )
            : tr('الدخول عبر Pi', 'Pi ile Giriş Yap', 'Sign in with Pi')}
        </span>
      </button>
      {piUsername && (
        <p className="text-center text-xs text-amber-300/90 mt-2">
          {tr(
            `حساب Pi: @${piUsername}`,
            `Pi hesabı: @${piUsername}`,
            `Pi account: @${piUsername}`
          )}
        </p>
      )}
      {message && (
        <p className="text-center text-xs text-purple-200/70 mt-2">{message}</p>
      )}
    </div>
  );
}
