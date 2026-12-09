import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'إنشاء حساب | LinkMind',
  description:
    'أنشئ حسابك في LinkMind: احفظ روابطك وكتبك واحصل على ملخصات وخطوات عملية بالذكاء الاصطناعي، وابحث في مكتبتك من أي جهاز.',
  alternates: { canonical: '/signup' },
  openGraph: {
    title: 'إنشاء حساب | LinkMind',
    description:
      'أنشئ حسابك في LinkMind واحفظ روابطك وكتبك في مكتبة سحابية ذكية مع ملخصات بالذكاء الاصطناعي.',
    url: 'https://link-mind-bay.vercel.app/signup',
    siteName: 'LinkMind',
    locale: 'ar',
    type: 'website',
  },
};

export default function SignupLayout({ children }: { children: React.ReactNode }) {
  return children;
}
