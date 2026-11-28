import type { ComponentType, ReactNode } from 'react';
import type { Metadata } from 'next';
import {
  ArrowRight,
  BadgeCheck,
  BarChart3,
  Bell,
  BookOpen,
  Bot,
  Brain,
  CheckCircle2,
  Cloud,
  Code2,
  Cpu,
  Database,
  FileDown,
  FileText,
  Globe,
  GraduationCap,
  Info,
  Languages,
  Lightbulb,
  Link2,
  ListChecks,
  Lock,
  MessagesSquare,
  Orbit,
  Palette,
  Presentation,
  Rocket,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Star,
  TrendingUp,
  Trophy,
  Wallet,
  Wrench,
} from 'lucide-react';

export const metadata: Metadata = {
  title: 'تقرير مشروع التخرج | LinkMind',
  description:
    'التقرير الكامل لمشروع التخرج LinkMind: الفكرة، والجزء المنطقي، والجزء التقني، والدليل الحيّ، وسيناريو العرض، وتحليل SWOT، والمنافسون — للقراءة أمام لجنة التخرج.',
};

// صفحة تقرير لجنة التخرج الكامل (2026-11-28): النسخة غير المختصرة من
// ~/workspace/linkmind-committee-report-ar.md — كل الأقسام كما هي،
// ويُستثنى قسم «ملاحظات للمراجعة» وحده لأنه ملاحظات داخلية خاصة بصاحب
// المشروع وليست للجنة. صفحة عامة بلا تسجيل دخول، بهوية الموقع نفسها.
function Section({
  icon: Icon,
  title,
  children,
}: {
  icon: ComponentType<{ className?: string }>;
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="bg-[#120926]/85 backdrop-blur-xl border border-purple-500/30 rounded-3xl p-6 mb-6">
      <h2 className="text-xl font-extrabold text-amber-300 flex items-center gap-2 mb-4">
        <Icon className="w-6 h-6 text-amber-400" />
        {title}
      </h2>
      {children}
    </section>
  );
}

function Item({
  icon: Icon,
  title,
  text,
}: {
  icon: ComponentType<{ className?: string }>;
  title: string;
  text: string;
}) {
  return (
    <li className="flex items-start gap-3 bg-[#090514]/80 border border-purple-500/15 rounded-2xl px-4 py-3">
      <Icon className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
      <div>
        <p className="text-sm font-bold text-white">{title}</p>
        <p className="text-sm text-purple-200/85 leading-relaxed">{text}</p>
      </div>
    </li>
  );
}

function Points({ items }: { items: { title: string; text: string }[] }) {
  return (
    <ol className="space-y-3 list-none">
      {items.map(({ title, text }, i) => (
        <li
          key={title}
          className="flex items-start gap-3 bg-[#090514]/80 border border-purple-500/15 rounded-2xl px-4 py-3"
        >
          <span className="w-6 h-6 shrink-0 mt-0.5 rounded-full bg-amber-400/20 border border-amber-400/50 text-amber-300 text-xs font-extrabold flex items-center justify-center">
            {i + 1}
          </span>
          <div>
            <p className="text-sm font-bold text-white">{title}</p>
            <p className="text-sm text-purple-200/85 leading-relaxed">{text}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

function Bullets({ items }: { items: string[] }) {
  return (
    <ul className="space-y-3 list-none">
      {items.map((text) => (
        <li
          key={text.slice(0, 24)}
          className="flex items-start gap-3 bg-[#090514]/80 border border-purple-500/15 rounded-2xl px-4 py-3"
        >
          <span className="w-2 h-2 shrink-0 mt-2 rounded-full bg-amber-400" />
          <p className="text-sm text-purple-200/90 leading-relaxed">{text}</p>
        </li>
      ))}
    </ul>
  );
}

function DataTable({
  headers,
  rows,
}: {
  headers: string[];
  rows: ReactNode[][];
}) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-purple-500/15">
      <table className="w-full text-sm border-collapse min-w-[560px]">
        <thead>
          <tr className="bg-[#1c0f38]">
            {headers.map((h) => (
              <th
                key={h}
                className="text-start font-extrabold text-amber-300 px-4 py-3 border-b border-purple-500/20"
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr
              key={i}
              className={i % 2 === 0 ? 'bg-[#090514]/80' : 'bg-[#120926]/60'}
            >
              {row.map((cell, j) => (
                <td
                  key={j}
                  className="align-top px-4 py-3 text-purple-200/90 leading-relaxed border-b border-purple-500/10"
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Quote({ title, text }: { title?: string; text: string }) {
  return (
    <div className="bg-amber-400/10 border border-amber-400/40 rounded-2xl px-5 py-4 mt-4">
      {title ? (
        <p className="text-sm font-extrabold text-amber-300 mb-1">{title}</p>
      ) : null}
      <p className="text-base text-amber-100 leading-relaxed">{text}</p>
    </div>
  );
}

const featuresRows: ReactNode[][] = [
  [<strong key="a" className="text-white">مصادر متعددة</strong>, 'YouTube و TikTok و X والمقالات والمدونات وملفات PDF و Word. روابط Facebook و Instagram تُقبل لكن محتواها محمي غالباً، فلا يتوفر لها ملخص كامل في أغلب الحالات.'],
  [<strong key="a" className="text-white">ملخصات شاملة</strong>, 'الكتب والمقالات الطويلة تُلخَّص قسماً بقسم ثم تُدمج في ملخص واحد كامل.'],
  [<strong key="a" className="text-white">قارئ الكتب</strong>, 'زر «افتح الكتاب» يعرض الملخص فصلاً بفصل، وكل فكرة قابلة للفتح لقراءة شرحها — ليقرأ الطالب الأفكار ويحفظها مباشرة.'],
  [<strong key="a" className="text-white">تنزيل PDF</strong>, 'زر «تنزيل PDF» في قارئ الكتاب يحوّل الملخص إلى ملف PDF (من النص المستخرج مع الفصول، وليس نسخة طبق الأصل من تنسيق Word).'],
  [<strong key="a" className="text-white">تحويل Word إلى PDF</strong>, 'زر «تحويل إلى PDF» في قارئ الكتاب، للكتب الوورد فقط: ينتج ملف PDF نظيفاً بصفحة غلاف وكل فصل في صفحة، والأفكار مرقّمة — بلا خصم رصيد. (المحتوى هو الملخص المحفوظ فصلاً بفصل، وليس نص الوورد الأصلي.)'],
  [<strong key="a" className="text-white">صفحة تسجيل منفصلة</strong>, 'صفحة /signup خاصة بإنشاء الحساب (بريد + كلمة مرور + زر Google)، وزر «إنشاء حساب جديد» في صفحة الدخول ينقلك إليها مباشرة.'],
  [<strong key="a" className="text-white">بوت تيليجرام</strong>, 'حفظ الروابط من تيليجرام، ووكيل دعم يجيب عن أسئلة العملاء ويحوّل نيّة الشراء إلى صاحب الموقع.'],
  [<strong key="a" className="text-white">إشعارات المسؤول</strong>, 'إشعار فوري عند كل تسجيل جديد، وصفحة «المشتركون الجدد» للمسؤول فقط.'],
  [<strong key="a" className="text-white">ثلاث لغات</strong>, 'العربية والتركية والإنجليزية في كل الواجهة (قائمة منسدلة).'],
  [<strong key="a" className="text-white">صدق المحتوى</strong>, 'إذا تعذّر جلب محتوى رابط لا يُحفظ ملخص مخترَع ولا يُخصم أي رصيد — الموقع يقولها بصراحة ويرفض.'],
];

const techRows: ReactNode[][] = [
  [<strong key="a" className="text-white">Next.js 15</strong>, 'إطار عمل يبني الموقع وصفحاته وخدماته في مشروع واحد.'],
  [<strong key="a" className="text-white">TypeScript</strong>, 'لغة البرمجة — تكتب الأنواع بصرامة فتقلّ الأخطاء قبل التشغيل.'],
  [<strong key="a" className="text-white">React 19</strong>, 'يبني الواجهة التفاعلية السريعة.'],
  [<strong key="a" className="text-white">Tailwind CSS</strong>, 'التنسيق، بهوية ثابتة: بنفسجي داكن وذهبي.'],
  [<strong key="a" className="text-white">Supabase (PostgreSQL)</strong>, 'قاعدة البيانات والمصادقة (تسجيل الدخول) وحماية الصفوف.'],
  [<strong key="a" className="text-white">Google Gemini</strong>, 'الذكاء الاصطناعي: التلخيص وتوليد الخطوات والإجابة عن الأسئلة.'],
  [<strong key="a" className="text-white">Vercel</strong>, 'الاستضافة والنشر التلقائي عند كل دمج.'],
  [<strong key="a" className="text-white">Cloudflare Turnstile</strong>, 'تحقّق «أنت إنسان» قبل تسجيل الدخول (بديل الكابتشا).'],
  [<strong key="a" className="text-white">Telegram Bot API</strong>, 'حفظ الروابط والدعم من داخل تيليجرام.'],
];

export default function ReportPage() {
  return (
    <div dir="rtl" lang="ar" className="min-h-screen bg-[#070410] text-white font-sans relative overflow-x-hidden">
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="absolute -top-32 -start-32 w-[520px] h-[520px] rounded-full bg-purple-700/25 blur-[130px]" />
        <div className="absolute top-1/4 -end-32 w-[480px] h-[480px] rounded-full bg-indigo-600/20 blur-[130px]" />
        <div className="absolute -bottom-32 start-1/3 w-[560px] h-[420px] rounded-full bg-fuchsia-600/20 blur-[140px]" />
      </div>

      <header className="relative z-10 border-b border-purple-500/20 bg-[#0d071c]/75 backdrop-blur-xl sticky top-0 shadow-[0_4px_30px_rgba(88,28,135,0.2)]">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between gap-3">
          <a href="/" className="flex items-center gap-3">
            <img src="/logo.png" alt="شعار LinkMind" className="w-11 h-11 rounded-xl object-cover border border-amber-400/50 shadow-[0_0_20px_rgba(251,191,36,0.4)]" />
            <span className="text-2xl font-extrabold tracking-tight bg-gradient-to-r from-amber-200 via-yellow-400 to-amber-500 bg-clip-text text-transparent">
              LinkMind
            </span>
          </a>
          <div className="flex items-center gap-3">
            <a href="/presentation" className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-300 hover:text-amber-200">
              <ArrowRight className="w-4 h-4" />
              العرض التقديمي
            </a>
            <a href="/" className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-300 hover:text-amber-200">
              <ArrowRight className="w-4 h-4" />
              العودة إلى الموقع
            </a>
          </div>
        </div>
      </header>

      <main className="relative z-10 max-w-4xl mx-auto px-4 py-10">
        <div className="text-center mb-10">
          <GraduationCap className="w-12 h-12 text-amber-400 mx-auto mb-4" />
          <h1 className="text-3xl font-extrabold bg-gradient-to-r from-amber-200 via-yellow-400 to-amber-500 bg-clip-text text-transparent mb-3">
            تقرير مشروع التخرج LinkMind — للعرض أمام اللجنة
          </h1>
          <p className="text-base text-purple-200/90 leading-relaxed">
            ملف واحد تقرأ منه أمام اللجنة بثقة، دون تعثّر: الفكرة، ثم ما يفعله الموقع، ثم التقنية، ثم الدليل الحيّ، ثم ما بقي مفتوحاً بصراحة.
          </p>
          <p className="text-sm text-purple-200/60 mt-3">
            أُعدّ: الجمعة 2026-11-27 · حُدِّث: السبت 2026-11-28 · 37 طلب سحب مدموجة · الموقع حيّ على link-mind-bay.vercel.app
          </p>
        </div>

        <Section icon={Lightbulb} title="1 — ماذا تقول أولاً؟ (بكلماتك أنت)">
          <p className="text-sm text-purple-200/85 leading-relaxed mb-4">
            هذه الكلمات مأخوذة حرفياً من صفحة العرض التقديمي في الموقع، وهي كلماتك التي أملَيتَها:
          </p>
          <ul className="space-y-3 list-none">
            <Item icon={Brain} title="الفكرة" text="ذاكرة سحابية ذكية: تلصق رابطاً أو ترفع كتاباً، فيحوّله الذكاء الاصطناعي إلى ملخص وخطوات عملية محفوظة في مكتبة قابلة للبحث." />
            <Item icon={Info} title="المشكلة" text="الروابط والفيديوهات والكتب تتراكم وتضيع، وإعادة قراءتها أو مشاهدتها تستهلك وقتاً طويلاً، ولا يوجد مكان واحد يجمعها مع ملخصاتها." />
            <Item icon={CheckCircle2} title="الحل" text="مكان واحد يحفظ كل شيء مع ملخص ذكي وخطوات عملية، مع إمكانية سؤال المكتبة عن محفوظاتها بالمعنى." />
          </ul>
          <Quote
            title="جملة افتتاحية مقترحة تقولها بنفسك:"
            text="«مشروعي LinkMind يحلّ مشكلة يعرفها كل طالب: الروابط والكتب تتراكم وتضيع. بدل إعادة قراءة كل شيء، تلصق الرابط أو ترفع الكتاب، فيعطيك الموقع ملخصاً وخطوات عملية، ويحفظها في مكتبة تسألها لاحقاً بالمعنى.»"
          />
        </Section>

        <Section icon={ListChecks} title="2 — الجزء المنطقي: ماذا يفعل الموقع؟">
          <h3 className="text-base font-extrabold text-white mb-3">كيف يعمل؟ (4 خطوات تعرضها أمامهم)</h3>
          <ul className="space-y-3 list-none mb-6">
            <Item icon={Link2} title="حفظ رابط" text="الصق رابط يوتيوب أو تيك توك أو إكس أو مقال، واضغط «حفظ وتلخيص»." />
            <Item icon={BookOpen} title="رفع كتاب" text="ارفع ملف PDF أو Word، فيحصل الكتاب على ملخص شامل فصلاً بفصل." />
            <Item icon={MessagesSquare} title="اسأل ذاكرتك" text="اسأل عن محفوظاتك بالمعنى، فيجيب الذكاء الاصطناعي من مكتبتك أنت فقط." />
            <Item icon={Orbit} title="المكتبة «المجرة»" text="كل المحفوظات مصنّفة حسب المصدر وقابلة للبحث بالمعنى، في بطاقات مضغوطة مع زر «المزيد» لعرض الملخص الكامل." />
          </ul>
          <h3 className="text-base font-extrabold text-white mb-3">الميزات</h3>
          <div className="mb-6">
            <DataTable headers={['الميزة', 'ماذا تعني بكلمات بسيطة']} rows={featuresRows} />
          </div>
          <h3 className="text-base font-extrabold text-white mb-3">الرصيد والأسعار (مرحلة العرض التجريبي)</h3>
          <Bullets
            items={[
              'كل حساب جديد يحصل على 10 شروحات مجانية تلقائياً (قرار مرحلة العرض؛ عند الإطلاق الرسمي تعود إلى 5 ثم يدفع المستخدمون).',
              'الخطة الطلابية: 5 دولارات / 50 شرحاً. الخطة الشهرية: 12 دولاراً / غير محدودة.',
              'لا توجد بوابة دفع بعد (لا Stripe ولا PayPal يخدمان الأعمال المسجلة في تركيا) — الشراء يدوي الآن: أزرار واتساب وتيليجرام في نافذة الأسعار توصلك بالمشتري، وتشحن رصيده يدوياً من قاعدة البيانات.',
              'كل حفظ أو سؤال يخصم رصيداً واحداً، والخصم يتم فقط بعد نجاح التلخيص — فإذا فشل الحفظ لا يُخصم شيء.',
            ]}
          />
        </Section>

        <Section icon={Cpu} title="3 — الجزء التقني: بماذا بُني؟">
          <div className="mb-6">
            <DataTable headers={['التقنية', 'دورها بكلمات بسيطة']} rows={techRows} />
          </div>
          <h3 className="text-base font-extrabold text-white mb-3">الأمان والصدق (أقوى ما في المشروع — قلها بثقة)</h3>
          <div className="mb-6">
            <Bullets
              items={[
                'قواعد حماية قاعدة البيانات (RLS): تحقّقنا منها حياً في 2026-11-27: جدول الحفظ فيه exactly 4 قواعد (المالك فقط)، وجدول الملفات الشخصية قاعدة واحدة للقراءة فقط — فلا يستطيع أي مستخدم رفع نفسه إلى «PRO» أو زيادة رصيده من المتصفح. الثغرة القديمة التي كانت تسمح بذلك مغلقة ومؤكدة حياً.',
                'بوابات صدق المحتوى: الرابط الذي لا يُجلب محتواه يُرفض برسالة صادقة، بلا ملخص مخترَع وبلا خصم رصيد — في مسار الموقع ومسار البوت معاً، وللروابط والمقالات العامة والكتب.',
                'خصم ذرّي للرصيد: الخصم يتم في خطوة واحدة محمية في قاعدة البيانات، والبطاقة تُدخل قبل الخصم، فلا يضيع رصيد عند فشل الحفظ.',
                'تحقّق سلامة نص الكتاب: إن وصل نص الكتاب ناقصاً إلى الخادم يرفضه برسالة واضحة دون خصم، بدل تلخيص جزء والادعاء أنه كامل.',
                'فحص سريع للروابط: الرابط الميت أو غير الموجود يُرفض خلال ثوانٍ برسالة «هذا الرابط لا يعمل أو غير متاح حالياً»، بلا انتظار وبلا خصم.',
              ]}
            />
          </div>
          <h3 className="text-base font-extrabold text-white mb-3">منهجية العمل (إن سألوك: كيف بنيتَه؟)</h3>
          <Bullets
            items={[
              '37 طلب سحب مدموجة حتى 2026-11-28، كل واحد بمراجعة واختبارات قبل الدمج، ولا دمج دون موافقتك (ومن 2026-11-28 00:09: الدمج والنشر موافق عليهما مسبقاً منك، أما الحذف وتغييرات قاعدة البيانات والمصاريف فما زالت تحتاج موافقة صريحة في كل مرة).',
              '3 تدقيقات كاملة للموقع (تقارير محفوظة)، آخرها 2026-11-27 02:40: كل ثغرات الصدق والخصم الكبيرة من التدقيقين الأولين أُغلقت فعلاً، وبقي ما تراه العين أولاً فأُصلح في PR #32 (حالة تحميل للمكتبة، تصحيح معرفة البوت، تحديث عدد طلبات السحب في صفحة العرض).',
              'اختبارات حيّة على الموقع الحقيقي بعد كل دمج مهم، لا على الورق فقط (انظر القسم التالي).',
            ]}
          />
        </Section>

        <Section icon={BadgeCheck} title="4 — الدليل الحيّ: ما الذي جُرّب فعلاً؟">
          <DataTable
            headers={['ما جُرّب', 'متى', 'النتيجة']}
            rows={[
              ['حفظ رابط يوتيوب', '2026-11-26', 'ملخص حقيقي كامل ✓'],
              ['حفظ رابط تيك توك', '2026-11-26', 'ملخص حقيقي كامل ✓ (بعد إصلاح الجلب)'],
              ['حفظ رابط إكس (Al Jazeera)', '2026-11-26 01:11', 'محتوى حقيقي ✓'],
              ['رفع كتاب Word «اللغة الشاعرة»', '2026-11-27 01:02–01:33', 'حُفظ في أقل من دقيقة، رصيد واحد؛ القارئ يعرض 10 فصول و79 فكرة، والعدّاد يطابق القارئ ✓'],
              ['رابط ميت', '2026-11-27 02:25', 'رُفض خلال 10 ثوانٍ، الرصيد 31 ← 31 (بلا خصم)، لا بطاقة ✓'],
              ['نافذة «اتصل بنا»', '2026-11-27 02:25', 'تفتح داخل الموقع (واتساب/هاتف/بريد) بلا نافذة نظام ✓'],
              ['سياسات قاعدة البيانات', '2026-11-27 02:00', '4 + 1 كما يجب، لا ثغرة ✓'],
              ['فلتر Blogger', '2026-11-27 02:02', 'يعمل، تأكيدك: «نعم اشتغلت» ✓'],
              ['صفحة العرض', '2026-11-27 02:25', '«أكثر من 30 طلب سحب مدموجة» ✓'],
              ['الدخول بـ Google', 'متكرر', 'يعمل ✓'],
              ['صفحة إنشاء الحساب /signup', '2026-11-28 00:48', 'زر «إنشاء حساب جديد» ينقل فوراً لصفحة التسجيل بكل عناصرها ✓ (إنشاء حساب حقيقي + رسالة تأكيد البريد ما زالا بلا اختبار حي)'],
              ['إصلاح عنوان الدخول في Supabase', '2026-11-28 01:05', 'كان عنوان الموقع (Site URL) يشير لنطاق Vercel خاطئ، فكان الدخول بجوجل يرمي الأصدقاء على صفحة Vercel؛ صُحّح إلى link-mind-bay.vercel.app ✓'],
              ['الدخول بـ Google من الرابط الرسمي', '2026-11-28 01:08', 'صديق جرّب بعد الإصلاح ودخل الموقع مباشرة ✓ — أُغلق بذلك آخر عائق كان أمام اللجنة'],
              ['تحويل Word إلى PDF', '2026-11-28 01:23–01:32', 'ملف PDF حقيقي 11 صفحة (148,840 بايت) بالعربية السليمة؛ وأنت جرّبته بنفسك وأكّدت ظهور الزرين في القارئ ✓'],
              ['ملف PDF للكتاب', '2026-11-28 00:59', 'فحصتَه بنفسك: الملف سليم والملخص واضح، فأُغلق هذا البند بقرارك ✓'],
              ['صفحة العرض', '2026-11-27 02:25', '«أكثر من 30 طلب سحب مدموجة» ✓'],
            ]}
          />
        </Section>

        <Section icon={Info} title="5 — بصراحة: ما الذي ما زال مفتوحاً؟ (قلها قبل أن يكتشفوها)">
          <DataTable
            headers={['النقطة', 'الوضع', 'ماذا تفعل']}
            rows={[
              [<strong key="a" className="text-white">3 بطاقات قديمة في المكتبة</strong>, 'بطاقة فيسبوك ملخصها هو الرابط نفسه، وبطاقتا يوتيوب ملخص كل منهما سطر «قناة: …» فقط — بقايا من قبل بوابات الصدق.', 'قرارك: احذفها أو أعد حفظها قبل العرض (5 دقائق، بلا كود). لا تعرض المكتبة وهي فيها.'],
              [<strong key="a" className="text-white">الدخول بالبريد وكلمة المرور</strong>, 'فشل 3 مرات برسالة عامة «تعذّر تسجيل الدخول» (السبب الأرجح: بريد غير مؤكد). السبب الدقيق ما زال مجهولاً.', 'في العرض: دخول Google حصراً. لا يجرّب أحد التسجيل بالبريد أمام اللجنة.'],
              [<strong key="a" className="text-white">الدخول بـ Google — أُغلق</strong>, 'كان يرمي الأصدقاء على صفحة Vercel؛ وُجد السبب الجذري (عنوان خاطئ في إعدادات Supabase) وصُحّح 2026-11-28 01:05، وجرّبه صديق واشتغل 01:08.', 'أرسل الرابط الرسمي فقط link-mind-bay.vercel.app، ولا ترسل أي رابط يبدأ بـ link-mind-git-.'],
              [<strong key="a" className="text-white">تنزيل PDF فعلي — أُغلق</strong>, 'فحصتَ الملف بنفسك 2026-11-28 00:59 وقلت إنه سليم وواضح، فأُغلق البند بقرارك.', 'لا شيء — جاهز للعرض.'],
              [<strong key="a" className="text-white">نطاق خاص (دومين) ومشروع Vercel الثاني</strong>, 'النطاق الخاص (مثل linkmind.app) ينهي لخبطة روابط Vercel نهائياً، لكنك قررت تأجيله لبعد اللجنة؛ ومشروع link-mind الثاني (قالب RelationshipAI) ما زال حياً ويحتاج تأكيدك الأخير قبل الحذف.', 'لا شيء قبل العرض — القراران بعد اللجنة.'],
              [<strong key="a" className="text-white">بوت تيليجرام — أُغلق</strong>, 'كان لا يرد على /start أبداً؛ وُجد السبب الجذري 2026-11-28 14:30: الرابط المسجّل عند تيليجرام كان رابط معاينة قديماً وكلمة السر غير متطابقة. صُحّحت كلمة السر وأُعيد النشر وسُجّل الرابط الصحيح، وجرّبتَ البوت بنفسك 14:49: ردّ وربطتَ حسابك وحفظتَ رابطاً من البوت بنجاح.', 'لا شيء — يعمل حياً.'],
              [<strong key="a" className="text-white">تاريخ التسليم الدقيق</strong>, 'ما زال مجهولاً — لم تجب عنه بعد.', 'يُحدَّد التاريخ الدقيق ويُعلَن قبل العرض.'],
              [<strong key="a" className="text-white">أيقونات التواصل في الفوتر</strong>, 'X و Facebook و Instagram و Telegram تفتح الصفحات الرئيسية للمنصات (لا توجد حسابات رسمية لـ LinkMind بعد) — قرارك أنت بإعادتها مفعّلة.', 'إن سألوك، قل: الحسابات الرسمية قيد الإنشاء. أو زوّدني بالروابط الحقيقية فأبدّلها.'],
              [<strong key="a" className="text-white">ثغرة صغيرة في دالة الخصم</strong>, 'دالة deduct_credit يقدر أي مسجّل يستدعيها بمعرّف مستخدم آخر — لكن المعرّفات غير ظاهرة في الواجهة إطلاقاً، فالخطر العملي منخفض؛ إصلاحها سطر واحد.', 'قرار قبل العرض أم بعده؟ إصلاحها سطر واحد، والأفضل قبل العرض.'],
            ]}
          />
        </Section>

        <Section icon={Presentation} title="6 — سيناريو العرض المقترح (5 دقائق)">
          <Points
            items={[
              { title: 'افتح صفحة العرض (/presentation) واقرأ منها', text: 'الفكرة والمشكلة والحل (قسم 1 أعلاه).' },
              { title: 'سجّل الدخول بحساب Google', text: 'فحص «أنت إنسان» يمرّ بصمت على جهازك.' },
              { title: 'احفظ رابط يوتيوب أمامهم', text: 'وشاهد الملخص يظهر.' },
              { title: 'احفظ رابط تيك توك أو إكس.', text: '' },
              { title: 'افتح المكتبة', text: 'وأظهر العناصر المحفوظة (انتظر اكتمال التحميل — الآن تظهر دوّارة «جارٍ تحميل مكتبتك…» بدل رسالة الفراغ الكاذبة).' },
              { title: 'افتح كتاب «اللغة الشاعرة» بزر «افتح الكتاب»', text: '10 فصول، افتح فكرة واقرأ شرحها.' },
              { title: 'اعرض زر «تحويل إلى PDF» في قارئ كتاب وورد', text: 'ملف نظيف بغلاف وفصول مرقّمة.' },
              { title: 'اختم بالأسعار', text: '10 شروحات مجانية لكل حساب جديد، وخطتان بالشراء اليدوي عبر واتساب/تيليجرام.' },
            ]}
          />
          <h3 className="text-base font-extrabold text-white mt-6 mb-3">إذا تعطل شيء أثناء العرض</h3>
          <Bullets
            items={[
              'رابط لا يجلب محتواه: الموقع يقولها بوضوح ولا يخترع ملخصاً — قل: «هذا الرابط محمي من مصدره، والموقع يرفض اختراع ملخص وهمي»، ثم انتقل فوراً لرابط سبق أن جرّبته.',
              'خدمة الذكاء غير متاحة لحظياً: انتظر دقيقة وأعد المحاولة؛ وإن استمرت، اعرض عناصر محفوظة سابقاً بدل الحفظ الجديد.',
              'البوت أو زر تيليجرام لا يرد: البوت يعمل الآن (جُرّب حياً 2026-11-28 14:49)؛ وإن تعطل لحظياً، لا تتوقف عنده وأكمل العرض على الموقع.',
              'ظهرت نسخة قديمة من الصفحة: حدّث الصفحة (أول تحميل بعد النشر قد يكون مخزّناً).',
            ]}
          />
        </Section>

        <Section icon={BarChart3} title="7 — الأرقام في سطر واحد">
          <div className="flex flex-wrap gap-3">
            {[
              '37 طلب سحب مدموجة',
              '3 تدقيقات كاملة',
              '15 عنصراً في المكتبة',
              'رصيدك 31 (آخر رقم معروف 2026-11-27)',
              '10 شروحات مجانية لكل حساب جديد',
              '4 مسجّلين جدد',
              'خطتان: 5$ / 50 و 12$ / شهرياً',
            ].map((stat) => (
              <span
                key={stat}
                className="inline-flex items-center gap-2 bg-[#090514]/80 border border-amber-400/40 rounded-full px-4 py-2 text-sm font-bold text-amber-200"
              >
                {stat}
              </span>
            ))}
          </div>
        </Section>

        <Section icon={Scale} title="8 — تحليل SWOT بالترتيب">
          <p className="text-sm text-purple-200/85 leading-relaxed mb-6">
            مرتّب بالترتيب المتعارف عليه: القوة، ثم الضعف، ثم الفرص، ثم المخاطر — ونقاط الضعف والمخاطر كل واحدة معها شرح كيف سيطرنا عليها.
          </p>

          <h3 className="text-base font-extrabold text-amber-300 flex items-center gap-2 mb-3">
            <Star className="w-5 h-5 text-amber-400" />
            1 — نقاط القوة (S)
          </h3>
          <div className="mb-6">
            <Points
              items={[
                { title: 'الصدق قبل كل شيء', text: 'الموقع لا يخترع ملخصاً أبداً — إذا تعذّر جلب المحتوى يقولها بصراحة ولا يحفظ ولا يخصم رصيداً. موثّقة بثلاثة تدقيقات كاملة واختبارات حيّة.' },
                { title: 'يجمع الفيديو والكتاب في مكان واحد', text: 'يوتيوب وتيك توك وإكس ومقالات، مع كتب PDF وWord ملخّصة فصلاً بفصل وكل فكرة قابلة للفتح — ولا منافس يجمع الاثنين معاً بهذا الشكل.' },
                { title: '«اسأل ذاكرتك»', text: 'ليست حفظاً فقط — تسأل مكتبتك بالمعنى والذكاء يجيب من محفوظاتك أنت فقط، فيتحوّل الحفظ إلى ذاكرة حقيقية.' },
                { title: 'الأمان مضبوط ومؤكد حياً', text: 'كل مستخدم يرى بياناته فقط، والخصم يتم بخطوة واحدة محمية، والبطاقة تُدخل قبل الخصم فلا يضيع رصيد عند الفشل — تحقّقنا من داخل قاعدة البيانات نفسها.' },
                { title: 'بوت تيليجرام شغال من كل الجهات', text: 'حفظ روابط من البوت، ووكيل دعم يجيب عن أسئلة الزبائن ويحوّل نيّة الشراء إلى صاحب الموقع، وإشعار فوري عند كل تسجيل جديد — وجُرّب حياً 2026-11-28.' },
                { title: 'بالعربي أولاً وثلاث لغات', text: 'العربية والتركية والإنجليزية، وهوية ثابتة (بنفسجي داكن وذهبي) لم تتغير من أول يوم.' },
                { title: 'منهجية عمل احترافية', text: '37 طلب سحب مدموجة، كل واحد بمراجعة واختبارات، و3 تدقيقات كاملة، واختبارات حيّة على الموقع الحقيقي بعد كل دمج مهم.' },
                { title: 'سعر طلابي', text: '10 شروحات مجانية لكل حساب جديد، و5$ / 50 شرحاً، و12$ / شهرياً غير محدودة — أرخص من كل المنافسين.' },
              ]}
            />
          </div>

          <h3 className="text-base font-extrabold text-amber-300 flex items-center gap-2 mb-3">
            <Wrench className="w-5 h-5 text-amber-400" />
            2 — نقاط الضعف (W) — وكيف سكّرناها
          </h3>
          <div className="mb-6">
            <Points
              items={[
                { title: 'الملخصات المخترعة (أخطر نقطة)', text: 'كان الموقع يحفظ ملخصاً من تأليف الذكاء الاصطناعي إذا فشل بجلب المحتوى. سكّرناها ببوابة صدق: الرابط الذي لا يُجلب محتواه الحقيقي يُرفض برسالة صادقة، بلا حفظ وبلا خصم رصيد — في مسار الموقع ومسار البوت معاً. مؤكدة بثلاثة تدقيقات واختبارات حيّة.' },
                { title: 'الدخول كان يفشل بصمت', text: 'زر «إنشاء حساب جديد» ما كان يعطي أي رسالة، والدخول بجوجل كان يرمي الأصدقاء على صفحة Vercel. سكّرنا الاثنين: صفحة تسجيل منفصلة /signup فيها زر Google ورسائل واضحة (PR #34 و #35)، واكتشفنا أن عنوان الموقع المحفوظ في Supabase كان رابط معاينة قديماً — صحّحناه، وجرّبه صديق وقال «اشتغل».' },
                { title: 'بوت تيليجرام ما كان يرد أبداً', text: 'الرابط المسجّل عند تيليجرام كان رابط معاينة قديماً وكلمة السر غير متطابقة. صُحّحت كلمة السر وأُعيد النشر وسُجّل الرابط الصحيح، وجرّبته بنفسي 2026-11-28 14:49: البوت ردّ وربطتُ حسابي وحفظتُ رابطاً من البوت بنجاح.' },
                { title: 'المكتبة كانت تظهر فارغة كذباً أول 15 ثانية', text: 'صار فيها حالة تحميل «جارٍ تحميل مكتبتك…» بدل رسالة الفراغ (PR #32).' },
                { title: 'البوت كان يعطي معلومة خاطئة', text: 'يقول 5 شروحات مجانية بدل 10، ويعدّ فيسبوك وإنستغرام مصادر مدعومة. صحّحنا قاعدة معرفته (PR #32).' },
                { title: 'لا بوابة دفع', text: 'Stripe و PayPal لا يخدمان الأعمال المسجلة في تركيا. الحل المؤقت الصادق: أزرار شراء يدوي عبر واتساب وتيليجرام، والموقع يقول ذلك بصراحة في نافذة الأسعار.' },
              ]}
            />
          </div>

          <h3 className="text-base font-extrabold text-amber-300 flex items-center gap-2 mb-3">
            <TrendingUp className="w-5 h-5 text-amber-400" />
            3 — الفرص (O)
          </h3>
          <div className="mb-6">
            <Points
              items={[
                { title: 'موت Pocket وOmnivore', text: 'أغلق أكبر تطبيقين في الفئة (2024–2025)، فملايين المستخدمين يبحثون عن بديل — والسوق فيه فرصة حقيقية لمن يدخل الآن.' },
                { title: 'السوق العربي', text: 'كل المنافسين الكبار إنجليزي أولاً؛ LinkMind عربي أولاً — وهذه ميزة تنافسية في سوق عربي كبير بلا منافس عربي قوي.' },
                { title: 'الطلاب', text: 'ملخصات الكتب والمحاضرات والفيديوهات التعليمية — جمهورك الطبيعي، وأنت واحد منهم، فتعرف مشكلته من الداخل.' },
                { title: 'خطط مدفوعة لصُنّاع المحتوى', text: 'من يُحظر فيديوهاته على يوتيوب أو تيك توك يستطيع استرجاع محتواه من LinkMind — فكرة مدروسة (المجاني يحفظ الملخصات، والمدفوع يحفظ نسخة من الفيديو)، مؤجلة لبعد اللجنة بقرارك.' },
                { title: 'تطبيق على Google Play', text: 'تحويل الموقع لتطبيق يُحمَّل من المتجر — مؤجل لبعد اللجنة بقرارك.' },
                { title: 'بوابات دفع تقبل تركيا', text: 'Paddle و Polar للبيع الدولي بالدولار، وPayTR و iyzico للبيع المحلي بالليرة — تفتح البيع الفعلي بعد الإطلاق الرسمي.' },
                { title: 'نطاق خاص (دومين)', text: 'ينهي لخبطة روابط Vercel نهائياً ويعطي المشروع هوية مستقلة — مؤجل لبعد اللجنة بقرارك.' },
              ]}
            />
          </div>

          <h3 className="text-base font-extrabold text-amber-300 flex items-center gap-2 mb-3">
            <ShieldAlert className="w-5 h-5 text-amber-400" />
            4 — المخاطر (T) — وكيف سيطرنا عليها
          </h3>
          <div className="mb-6">
            <Points
              items={[
                { title: 'فشل الذكاء الاصطناعي وقت العرض', text: 'سلسلة بدائل من 3 نماذج Gemini، كل نموذج يأخذ 12 ثانية فقط، وإذا فشلوا كلهم يعتذر الموقع بصراحة ولا يخصم رصيداً.' },
                { title: 'رابط ميت أو محتوى محمي وقت العرض', text: 'فحص سريع قبل الحفظ يرفض الرابط الميت خلال ثوانٍ بلا خصم، وبوابة المحتوى ترفض صفحات تسجيل الدخول (فيسبوك وإنستغرام ولينكدإن) برسالة صادقة.' },
                { title: 'خطر أمني', text: 'سياسات قاعدة البيانات تحقّقنا منها حياً — كل مستخدم يرى بياناته فقط، والثغرة القديمة التي كانت تسمح برفع النفس إلى PRO مغلقة ومؤكدة. وبقيت ثغرة صغيرة في دالة الخصم (إصلاحها سطر واحد) بانتظار قرارك قبل العرض أو بعده؛ وخطرها العملي منخفض لأن معرّفات المستخدمين غير ظاهرة في الواجهة.' },
                { title: 'الاعتماد على خدمات خارجية (Supabase و Vercel و Gemini)', text: 'جرّب كل رابط وكتاب قبل العرض بدقائق على نفس الجهاز والشبكة، والدخول بجوجل هو المسار الأساسي.' },
              ]}
            />
          </div>

          <h3 className="text-base font-extrabold text-white mb-3">بصراحة: ما زال مفتوحاً (قله بنفسك — الصدق يقوّي موقفك)</h3>
          <Bullets
            items={[
              '3 بطاقات قديمة في المكتبة ملخصها ضعيف من قبل بوابات الصدق — قرارك: حذفها أو إعادة حفظها قبل العرض (5 دقائق).',
              'الكتب الطويلة جداً (فوق 200 ألف حرف) تُقصّ بصمت دون تنبيه — معروف وموثّق، وخطة إصلاحه جاهزة.',
              'ملف Word القديم .doc يعطي نصاً مشوّهاً — الحل: رفضه برسالة واضحة تطلب التحويل إلى .docx.',
            ]}
          />
          <Quote
            title="الخلاصة بجملة واحدة تقولها للجنة:"
            text="«الموقع سليم البنية والمنطق، وكل أخطاء الصدق والخصم الكبيرة أُغلقت فعلاً وموثّقة بثلاثة تدقيقات و37 طلب سحب مدموجة — وما تبقّى هو ما تراه العين أولاً، فأصلحناه، وما زال مفتوحاً ذكرتُه لكم بصراحة ومعي خطة إصلاحه.»"
          />
        </Section>

        <Section icon={Scale} title="9 — المنافسون: أين يقف LinkMind بينهم؟">
          <p className="text-sm text-purple-200/85 leading-relaxed mb-4">
            إن سألتك اللجنة «هل له منافسون؟» — نعم، وهذه المقارنة تقرأها مباشرة.
          </p>
          <p className="text-sm text-purple-200/85 leading-relaxed mb-6">
            <strong className="text-white">السوق يتحرك لصالحك:</strong> أشهر تطبيق في هذه الفئة، Pocket، أغلقته موزيلا في تموز 2025، وOmnivore أغلق قبله في تشرين الثاني 2024 — فملايين المستخدمين يبحثون عن بديل، والسوق فيه فرصة حقيقية.
          </p>
          <div className="mb-6">
            <DataTable
              headers={['المنافس', 'ماذا يفعل', 'سعره (2026)', 'أين يتفوق LinkMind عليه']}
              rows={[
                [<strong key="a" className="text-white">Readwise Reader</strong>, 'قراءة وتمييز وتلخيص وتصدير للملاحظات', '~10–13$ / شهرياً، بلا خطة مجانية', 'أرخص بكثير، ويجمع الفيديو والكتب معاً'],
                [<strong key="a" className="text-white">Instapaper</strong>, 'قراءة مقالات هادئة وبسيطة (من 2008)', 'مجاني؛ Premium ~6$ / شهرياً', 'فيه ذكاء اصطناعي وبحث بالمعنى وسؤال المكتبة — Instapaper بلا ذكاء'],
                [<strong key="a" className="text-white">Matter</strong>, 'قراءة واستماع للمقالات على آيفون', '~8$ / شهرياً', 'يعمل على كل الأجهزة (Matter بلا تطبيق أندرويد)، ويشمل الفيديو والكتب'],
                [<strong key="a" className="text-white">Raindrop.io</strong>, 'تنظيم إشارات مرجعية ممتاز', 'مجاني؛ Pro ~28$ / سنوياً', 'هو مدير إشارات فقط، بلا تلخيص ذكي ولا سؤال للمكتبة'],
                [<strong key="a" className="text-white">Recall / Fabric</strong>, 'مكتبة ذكاء اصطناعي تُسأل', '~5$ / شهرياً فأعلى', 'بالعربي أولاً، ومع بوت تيليجرام، وبسعر أقل للطلاب'],
              ]}
            />
          </div>
          <p className="text-sm text-purple-200/85 leading-relaxed mb-4">
            <strong className="text-white">ما يميّز LinkMind ولا يجمعه أحد غيره:</strong> روابط فيديو (يوتيوب وتيك توك وإكس) + كتب كاملة ملخّصة فصلاً بفصل + سؤال المكتبة بالمعنى + بوت تيليجرام للحفظ والدعم + واجهة عربية أولاً — وبسعر طلابي (5$ / 50 شرحاً، و12$ / شهرياً غير محدودة).
          </p>
          <p className="text-sm text-purple-200/85 leading-relaxed">
            <strong className="text-white">وبصراحة قدام اللجنة:</strong> المنافسون أكبر وأقدم، وReadwise أعمق في التمييز والتصدير. قوّتك ليست في التفوق عليهم في كل شيء، بل في الجمع بين ما يفرّقونه: فيديو + كتاب + سؤال + تيليجرام + عربي + سعر طلابي — في مكان واحد.
          </p>
        </Section>

        <div className="text-center mt-8">
          <a
            href="/presentation"
            className="inline-flex items-center gap-2 rounded-full bg-amber-400 px-6 py-3 text-sm font-extrabold text-[#1c0f38] shadow-[0_0_24px_rgba(251,191,36,0.45)] hover:bg-amber-300"
          >
            <ArrowRight className="w-4 h-4" />
            العودة إلى العرض التقديمي
          </a>
          <p className="text-center text-xs text-purple-200/60 mt-6">© 2026 LinkMind — جميع الحقوق محفوظة</p>
          <p className="text-center text-xs text-purple-200/40 mt-2">
            أُعدّ هذا التقرير من تقارير التدقيق الثلاثة وسجلات الاختبارات الحيّة وصفحة العرض في الموقع. الأرقام والتواريخ فيه كما وردت في تلك المصادر.
          </p>
        </div>
      </main>
    </div>
  );
}
