import type { Metadata, Viewport } from 'next';
import { headers } from 'next/headers';
import { Tajawal } from 'next/font/google';
import Script from 'next/script';
import './globals.css';
import PiBadge from '@/components/PiBadge';

// التصميم (2026-11-24): خط عربي مخصص (Tajawal) يُستضاف محلياً عبر
// next/font، فلا يحتاج اتصالاً خارجياً وقت التشغيل ويحترم سياسة
// font-src 'self' في next.config.ts.
const tajawal = Tajawal({
  subsets: ['arabic', 'latin'],
  weight: ['400', '500', '700', '800'],
  variable: '--font-tajawal',
  display: 'swap',
});

export const viewport: Viewport = {
  themeColor: '#0d071c',
  width: 'device-width',
  initialScale: 1,
  // maximumScale: 1 was removed: it prevented pinch-to-zoom (accessibility).
};

export const metadata: Metadata = {
  title: 'LinkMind | ذاكرتك الثانية الذكية',
  description: 'حوّل الروابط والفيديوهات والكتب إلى ملخصات وخطوات عملية بالذكاء الاصطناعي',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'LinkMind',
  },
  icons: {
    icon: '/icon-512.png',
    apple: '/icon-192.png',
  },
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // CSP nonce (2026-12-24): middleware mints a per-request nonce;
  // reading headers() renders per request so the nonce in the HTML
  // matches the CSP header, and the Pi SDK script below carries it.
  // This is what lets script-src drop 'unsafe-inline'.
  const nonce = (await headers()).get('x-nonce') ?? undefined;
  // التصميم (2026-11-24): الاتجاه واللغة الافتراضيان عربيان؛ يحدّثهما
  // app/page.tsx من جهة العميل عند تبديل اللغة.
  // ملاحظة: صنف الخط يوضع على <html> لا على <body>، لأن متغير
  // --font-sans في @theme يُحسب على :root ويحتاج --font-tajawal
  // معرّفاً هناك، وإلا صار الخط غير صالح وقت الحساب.
  return (
    <html lang="ar" dir="rtl" className={tajawal.variable}>
      <body className="bg-[#070410] text-white antialiased font-sans">
        {/* PI NETWORK (2026-12-06 — نسخة Pi Next): سكربت Pi SDK +
            علامة مائية π مغبّشة + شارة Pi ثابتة عبر كل الصفحات.
            الشعار والألوان الأصلية كما هي تماماً. */}
        <Script src="https://sdk.minepi.com/pi-sdk.js" strategy="afterInteractive" nonce={nonce} />
        <div className="pi-watermark" aria-hidden="true">
          π
        </div>
        <div className="pi-badge-fixed">
          <PiBadge />
        </div>
        {children}
      </body>
    </html>
  );
}
