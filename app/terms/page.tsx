'use client';
import React, { useState } from 'react';

// شروط استخدام LinkMind (2026-12-17): صفحة ثابتة بالعربي والإنجليزي،
// بنفس هوية الموقع البنفسجية الداكنة والذهبية دون أي تغيير تصميم.
const AR: [string, string][] = [
  ['كيف يعمل LinkMind', 'LinkMind مكتبتك الذكية: تحفظ الروابط (يوتيوب، مقالات، منشورات) والكتب (PDF وWord)، والذكاء الاصطناعي يلخصها لك إلى أفكار وخطوات عملية قابلة للبحث والتصدير.'],
  ['الملخصات بالذكاء الاصطناعي', 'الملخصات مولّدة آلياً وقد تحتوي أخطاء أو نقصاً، خصوصاً إذا كان المحتوى الأصلي ناقصاً أو محمياً. راجع المصدر الأصلي قبل الاعتماد على أي ملخص في قرار مهم.'],
  ['حقوق المحتوى', 'أنت مسؤول عن المحتوى الذي تحفظه وترفعه، وعن امتلاكك حق استخدامه. لا ترفع كتباً أو مواد لا تملك حقها بقصد إعادة توزيعها، ولا تستخدم الخدمة بما يخالف القانون أو حقوق الغير.'],
  ['الحساب', 'حسابك شخصي، وأنت مسؤول عن كلمة مرورك وعن كل نشاط يتم عبر حسابك. أخبرنا فوراً إذا شككت باختراق حسابك.'],
  ['الرصيد المجاني التجريبي', 'كل حساب جديد يحصل على 10 شروحات مجانية في مرحلة التجربة الحالية. قد يتغير هذا العدد عند الإطلاق الرسمي، ولا يمسّ التغيير رصيداً اشتريته.'],
  ['باقة الطلاب', 'باقة الطلاب: 50 شرحاً مقابل 5 دولارات، تُخصم وحدة واحدة عند كل حفظ وتلخيص ناجح، والرصيد لا تنتهي صلاحيته. إذا تعذّر جلب محتوى الرابط أو فشلت المعالجة، لا يُخصم من رصيدك.'],
  ['باقة صنّاع المحتوى والمدربين', 'باقة صنّاع المحتوى والمدربين: 12 دولاراً شهرياً مقابل عدد غير محدود من الشروحات والكتب خلال شهر الاشتراك، مع تصدير PDF وNotion وربط بوت تيليجرام. لا يتجدد الاشتراك تلقائياً حالياً؛ تجدده بنفسك كل شهر.'],
  ['الدفع حالياً', 'بوابة الدفع الإلكتروني غير مفعّلة بعد. الشراء حالياً يدوي: تتواصل معنا عبر واتساب أو تيليجرام من أزرار الباقات، تدفع بالطريقة المتفق عليها، ونفعّل باقتك يدوياً بعد تأكيد الدفع. لا ترسل بيانات بطاقتك في المحادثة أبداً.'],
  ['الدفع عبر Shopier عند تفعيله', 'عند تفعيل الدفع عبر Shopier، ستدفع بالبطاقة في صفحة Shopier نفسها، وبيانات بطاقتك لا تمر بموقعنا ولا نحفظها، وتُفعَّل باقتك بعد التحقق من الدفع. أسعار الباقات بالدولار الأمريكي كما هو مذكور أعلاه، وسيُعلن السعر النهائي قبل الدفع.'],
  ['الاسترداد', 'إذا دفعت ولم تُفعَّل باقتك، أو حدث خطأ من عندنا، تسترد المبلغ كاملاً. راسلنا على saif@mylinkmind.com وسنعيد المبلغ بطريقة الدفع نفسها قدر الإمكان. الرصيد المستعمل لا يُسترد.'],
  ['الخصوصية', 'نحفظ بريدك ومحفوظاتك وملخصاتك لتشغيل حسابك ومكتبتك، ولا نبيع بياناتك. روابطك وكتبك خاصة بك ولا تظهر لغيرك.'],
  ['إيقاف الخدمة أو الحساب', 'قد نوقف حساباً يسيء استخدام الخدمة أو يخالف هذه الشروط، وقد تتوقف الخدمة مؤقتاً للصيانة أو لأسباب تقنية.'],
  ['التواصل', 'لأي سؤال عن هذه الشروط أو باقتك راسلنا على saif@mylinkmind.com. إذا غيّرنا شرطاً مهماً سنحدّث هذه الصفحة، ومتابعتك استخدام الموقع بعد التحديث تعني موافقتك على الشروط الجديدة.'],
];
const EN: [string, string][] = [
  ['How LinkMind works', 'LinkMind is your smart library: save links (YouTube, articles, posts) and books (PDF and Word), and AI summarizes them into searchable, exportable ideas and steps.'],
  ['AI summaries', 'Summaries are generated automatically and may contain errors or gaps, especially when the original content is incomplete or restricted. Check the original source before relying on a summary for an important decision.'],
  ['Content rights', 'You are responsible for the content you save and upload and for having the right to use it. Do not upload books or material you do not have rights to in order to redistribute them, and do not use the service unlawfully or to infringe others\u2019 rights.'],
  ['Your account', 'Your account is personal. You are responsible for your password and all activity under your account. Tell us immediately if you suspect a compromise.'],
  ['Free demo credits', 'Every new account receives 10 free summaries during the current demo phase. This number may change at official launch; changes never affect credits you bought.'],
  ['Student Pack', 'Student Pack: 50 summaries for $5. One credit is deducted per successful save and summary, and credits never expire. If a link cannot be fetched or processing fails, no credit is deducted.'],
  ['Creators & Coaches plan', 'Creators & Coaches: $12 per month for unlimited summaries and books during the subscription month, with PDF/Notion export and Telegram bot linking. It does not auto-renew at present; you renew it yourself each month.'],
  ['Payment today', 'Online card payment is not active yet. Buying is manual: contact us on WhatsApp or Telegram from the plan buttons, pay by the agreed method, and we activate your plan manually after confirming payment. Never send card details in chat.'],
  ['Shopier payment when activated', 'When Shopier payment is activated, you will pay by card on Shopier\u2019s own page; card data never passes through our site and we do not store it, and your plan activates after payment verification. Plan prices are in US dollars as stated above, and the final price will be shown before payment.'],
  ['Refunds', 'If you paid and your plan was not activated, or we made an error, you receive a full refund. Contact us at saif@mylinkmind.com and we will refund you via the original payment method where possible. Used credits are not refundable.'],
  ['Privacy', 'We store your email, saved items and summaries to run your account and library, and we do not sell your data. Your links and books are private to you.'],
  ['Suspension and downtime', 'We may suspend accounts that abuse the service or break these terms, and the service may pause for maintenance or technical reasons.'],
  ['Contact', 'For questions about these terms or your plan, email saif@mylinkmind.com. If we change an important term we will update this page; continued use after an update means you accept the new terms.'],
];

export default function TermsPage() {
  const [lang, setLang] = useState<'ar' | 'en'>('ar');
  const items = lang === 'ar' ? AR : EN;
  return (
    <main dir={lang === 'ar' ? 'rtl' : 'ltr'} className="min-h-screen bg-[#0d071c] text-purple-100 px-4 py-10">
      <div className="max-w-3xl mx-auto bg-gradient-to-b from-[#1a0d38] to-[#0d061f] border border-amber-400/40 rounded-3xl p-6 sm:p-8">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-extrabold text-white">{lang === 'ar' ? 'شروط استخدام LinkMind' : 'LinkMind Terms of Use'}</h1>
          <button onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')} className="text-sm font-bold text-amber-300 border border-amber-400/50 rounded-xl px-3 py-1.5 cursor-pointer">
            {lang === 'ar' ? 'English' : 'العربية'}
          </button>
        </div>
        <p className="text-sm text-purple-200/85 mb-6">
          {lang === 'ar' ? 'قبل أن تسجل وتشتري، اقرأ هذه الشروط البسيطة حتى تعرف كيف يعمل الموقع وما الذي توافق عليه.' : 'Before you register and buy, read these simple terms so you know how the site works and what you agree to.'}
        </p>
        <ol className="space-y-5 list-decimal ps-5">
          {items.map(([title, body]) => (
            <li key={title}>
              <h2 className="font-bold text-amber-300 mb-1">{title}</h2>
              <p className="text-sm leading-relaxed text-purple-100/90">{body}</p>
            </li>
          ))}
        </ol>
        <a href="/" className="inline-block mt-8 text-sm font-bold text-amber-300 underline underline-offset-2">
          {lang === 'ar' ? 'العودة إلى LinkMind' : 'Back to LinkMind'}
        </a>
      </div>
    </main>
  );
}
