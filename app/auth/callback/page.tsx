'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Sparkles } from 'lucide-react';

// Cookie session (2026-12-24): Google sign-in and email confirmation
// land here with a PKCE `code`. The code is forwarded to the server
// route, which holds the verifier in an HttpOnly cookie, exchanges
// the code, sets the HttpOnly session cookies and redirects home.
// Legacy links sent before the migration carry tokens in the URL
// fragment instead; those are handed to /api/auth/adopt once, which
// verifies them and stores them in HttpOnly cookies.
export default function AuthCallback() {
  const router = useRouter();
  const [error, setError] = useState('');
  // In StrictMode the effect runs twice in development; forwarding the
  // same code twice would fail the second exchange. Guard it.
  const didRun = useRef(false);

  useEffect(() => {
    if (didRun.current) return;
    didRun.current = true;

    const url = new URL(window.location.href);
    const code = url.searchParams.get('code');
    if (code) {
      window.location.replace(
        `/api/auth/callback?code=${encodeURIComponent(code)}`
      );
      return;
    }

    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const accessToken = hash.get('access_token');
    const refreshToken = hash.get('refresh_token');
    if (accessToken && refreshToken) {
      // Clear the tokens from the address bar before anything else.
      window.history.replaceState(null, '', window.location.pathname);
      fetch('/api/auth/adopt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          access_token: accessToken,
          refresh_token: refreshToken,
        }),
      })
        .then((res) => {
          if (res.ok) {
            router.replace('/');
          } else {
            setError('تعذر إكمال تسجيل الدخول. حاول مرة أخرى.');
          }
        })
        .catch(() => setError('تعذر إكمال تسجيل الدخول. حاول مرة أخرى.'));
      return;
    }

    setError('تعذر إكمال تسجيل الدخول. حاول مرة أخرى.');
  }, [router]);

  return (
    <main className="min-h-screen flex items-center justify-center px-4">
      <div className="text-center">
        {error ? (
          <p className="text-sm text-rose-300">{error}</p>
        ) : (
          <Sparkles className="w-8 h-8 text-indigo-500 animate-spin mx-auto" />
        )}
      </div>
    </main>
  );
}
