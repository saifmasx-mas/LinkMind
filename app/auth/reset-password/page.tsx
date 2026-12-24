'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Lock } from 'lucide-react';

// Cookie session (2026-12-24): the reset email lands here with a PKCE
// `code` (legacy links: tokens in the URL fragment). The new password
// is posted to the server, which exchanges the code with the verifier
// cookie, updates the password and sets the HttpOnly session cookies.
// Page JavaScript never holds a session token.
export default function ResetPassword() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const recovery = useRef<{
    code?: string;
    access_token?: string;
    refresh_token?: string;
  }>({});

  useEffect(() => {
    const url = new URL(window.location.href);
    const code = url.searchParams.get('code');
    if (code) {
      recovery.current = { code };
      return;
    }
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const accessToken = hash.get('access_token');
    const refreshToken = hash.get('refresh_token');
    if (accessToken && refreshToken) {
      recovery.current = {
        access_token: accessToken,
        refresh_token: refreshToken,
      };
      // Clear the tokens from the address bar right away.
      window.history.replaceState(null, '', window.location.pathname);
    }
  }, []);

  const handleUpdate = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setMessage('');
    if (password.length < 8) {
      setError('يجب أن تتكون كلمة المرور من 8 أحرف على الأقل.');
      return;
    }
    if (!recovery.current.code && !recovery.current.access_token) {
      setError(
        'رابط إعادة التعيين غير صالح أو منتهي. اطلب رابطاً جديداً من صفحة الدخول.'
      );
      return;
    }

    setBusy(true);
    const res = await fetch('/api/auth/reset/confirm', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...recovery.current, password }),
    }).catch(() => null);
    setBusy(false);

    if (!res || !res.ok) {
      setError(
        'تعذر تحديث كلمة المرور. قد يكون الرابط منتهياً — اطلب رابطاً جديداً من صفحة الدخول.'
      );
      return;
    }

    setMessage('تم تحديث كلمة المرور بنجاح.');
    setTimeout(() => router.replace('/'), 1200);
  };

  return (
    <main className="min-h-screen flex items-center justify-center px-4">
      <form onSubmit={handleUpdate} className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-8 shadow-2xl">
        <div className="flex justify-center mb-4">
          <div className="bg-indigo-600/20 p-3 rounded-2xl border border-indigo-500/30">
            <Lock className="w-7 h-7 text-indigo-400" />
          </div>
        </div>
        <h1 className="text-2xl font-bold text-center text-white mb-6">تعيين كلمة مرور جديدة</h1>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300 text-center">
            {error}
          </div>
        )}
        {message && (
          <div className="mb-4 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 text-center">
            {message}
          </div>
        )}

        <input
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="كلمة المرور الجديدة (8 أحرف على الأقل)"
          className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500"
        />
        <button
          type="submit"
          disabled={busy}
          className="w-full mt-4 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white font-semibold py-3 rounded-xl transition cursor-pointer"
        >
          تحديث كلمة المرور
        </button>
      </form>
    </main>
  );
}
