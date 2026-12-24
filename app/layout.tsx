import type { Metadata, Viewport } from 'next';
import { headers } from 'next/headers';
import { Tajawal } from 'next/font/google';
import './globals.css';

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
  metadataBase: new URL('https://www.mylinkmind.com'),
  title: 'LinkMind | ذاكرتك الثانية الذكية',
  description: 'حوّل الروابط والفيديوهات والكتب إلى ملخصات وخطوات عملية بالذكاء الاصطناعي',
  keywords: [
    'تلخيص الروابط',
    'تلخيص الكتب',
    'تلخيص فيديو يوتيوب',
    'ملخصات بالذكاء الاصطناعي',
    'حفظ الروابط',
    'مكتبة سحابية',
    'LinkMind',
  ],
  alternates: {
    canonical: '/',
  },
  openGraph: {
    title: 'LinkMind | ذاكرتك الثانية الذكية',
    description: 'حوّل الروابط والفيديوهات والكتب إلى ملخصات وخطوات عملية بالذكاء الاصطناعي',
    url: 'https://www.mylinkmind.com',
    siteName: 'LinkMind',
    locale: 'ar',
    type: 'website',
    images: [
      {
        url: '/icon-512.png',
        width: 512,
        height: 512,
        alt: 'LinkMind',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'LinkMind | ذاكرتك الثانية الذكية',
    description: 'حوّل الروابط والفيديوهات والكتب إلى ملخصات وخطوات عملية بالذكاء الاصطناعي',
    images: ['/icon-512.png'],
  },
  robots: {
    index: true,
    follow: true,
  },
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
  // CSP nonce (2026-12-24): middleware mints a per-request nonce and
  // Next stamps it on its inline scripts. Reading headers() here makes
  // pages render per request so the nonce in the HTML always matches
  // the Content-Security-Policy header of the same response — a
  // prerendered page would carry a stale nonce and its scripts would
  // be blocked. This is what lets script-src drop 'unsafe-inline'.
  await headers();
  // التصميم (2026-11-24): الاتجاه واللغة الافتراضيان عربيان؛ يحدّثهما
  // app/page.tsx من جهة العميل عند تبديل اللغة.
  // ملاحظة: صنف الخط يوضع على <html> لا على <body>، لأن متغير
  // --font-sans في @theme يُحسب على :root ويحتاج --font-tajawal
  // معرّفاً هناك، وإلا صار الخط غير صالح وقت الحساب.
  return (
    <html lang="ar" dir="rtl" className={tajawal.variable}>
      <body className="bg-[#070410] text-white antialiased font-sans">
        {children}
      </body>
    </html>
  );
}
