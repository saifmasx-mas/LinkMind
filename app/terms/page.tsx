import type { Metadata } from 'next';
import {
  AlertTriangle,
  ArrowRight,
  Ban,
  BookOpen,
  Bot,
  CreditCard,
  FileText,
  Mail,
  Phone,
  RefreshCw,
  ShieldCheck,
  Trash2,
  User,
} from 'lucide-react';

export const metadata: Metadata = {
  title: 'شروط الاستخدام | LinkMind',
  description:
    'شروط استخدام LinkMind: ذاكرتك السحابية الذكية لحفظ روابطك وكتبك وتلخيصها بالذكاء الاصطناعي. تعرّف على حسابك ورصيدك وحقوقك والتزاماتك.',
};

// صفحة شروط الاستخدام العامة (2026-12-09): رابطها مطلوب في
// Pi Developer Portal لإكمال قائمة التحقق الخاصة بالإدراج
// (Terms of Service URL)، وهي مبنية على بنية صفحة الخصوصية نفسها.
export default function TermsPage() {
  return (
    <div
      dir="rtl"
      lang="ar"
      className="min-h-screen bg-[#070410] text-white font-sans relative overflow-x-hidden"
    >
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="absolute -top-32 -start-32 w-[520px] h-[520px] rounded-full bg-purple-700/25 blur-[130px]" />
        <div className="absolute top-1/4 -end-32 w-[480px] h-[480px] rounded-full bg-indigo-600/20 blur-[130px]" />
        <div className="absolute -bottom-32 start-1/3 w-[560px] h-[420px] rounded-full bg-fuchsia-600/20 blur-[140px]" />
      </div>

      <header className="relative z-10 border-b border-purple-500/20 bg-[#0d071c]/75 backdrop-blur-xl sticky top-0 shadow-[0_4px_30px_rgba(88,28,135,0.2)]">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between gap-3">
          <a href="/" className="flex items-center gap-3">
            <img
              src="/logo.png"
              alt="شعار LinkMind"
              className="w-11 h-11 rounded-xl object-cover border border-amber-400/50 shadow-[0_0_20px_rgba(251,191,36,0.4)]"
            />
            <span className="text-2xl font-extrabold tracking-tight bg-gradient-to-r from-amber-200 via-yellow-400 to-amber-500 bg-clip-text text-transparent">
              LinkMind
            </span>
          </a>
          <a
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-300 hover:text-amber-200"
          >
            <ArrowRight className="w-4 h-4" />
            العودة إلى الموقع
          </a>
        </div>
      </header>

      <main className="relative z-10 max-w-4xl mx-auto px-4 py-10">
        <div className="text-center mb-10">
          <FileText className="w-12 h-12 text-amber-400 mx-auto mb-4" />
          <h1 className="text-3xl font-extrabold bg-gradient-to-r from-amber-200 via-yellow-400 to-amber-500 bg-clip-text text-transparent mb-3">
            شروط الاستخدام
          </h1>
          <p className="text-sm text-purple-200/60">آخر تحديث: 9 كانون الأول 2026</p>
        </div>

        <section className="bg-[#120926]/85 backdrop-blur-xl border border-purple-500/30 rounded-3xl p-6 mb-6">
          <p className="text-base text-purple-200/90 leading-relaxed">
            باستخدامك موقع LinkMind أو تطبيقه فأنت توافق على هذه الشروط. إذا لم
            توافق على أي بند منها، يُرجى عدم استخدام الخدمة. هذه الشروط اتفاق
            بينك وبين LinkMind حول استخدام الخدمة.
          </p>
        </section>

        <section className="bg-[#120926]/85 backdrop-blur-xl border border-purple-500/30 rounded-3xl p-6 mb-6">
          <h2 className="text-xl font-extrabold text-amber-300 flex items-center gap-2 mb-4">
            <BookOpen className="w-6 h-6 text-amber-400" />
            1. ما هي خدمة LinkMind؟
          </h2>
          <p className="text-sm text-purple-200/85 leading-relaxed">
            LinkMind ذاكرتك السحابية الذكية: تحفظ روابطك وكتبك في مكان واحد،
            وتلخّصها لك بالذكاء الاصطناعي مع خطوات عملية، حتى تعود إليها
            وتسترجعها متى شئت من أي جهاز. الخدمة حالياً في مرحلة تجريبية
            (بيتا)، وقد تتغير أو تتحسن مع الوقت.
          </p>
        </section>

        <section className="bg-[#120926]/85 backdrop-blur-xl border border-purple-500/30 rounded-3xl p-6 mb-6">
          <h2 className="text-xl font-extrabold text-amber-300 flex items-center gap-2 mb-4">
            <User className="w-6 h-6 text-amber-400" />
            2. حسابك
          </h2>
          <p className="text-sm text-purple-200/85 leading-relaxed">
            للتسجيل يمكنك استخدام حساب Google أو البريد الإلكتروني وكلمة مرور.
            أنت مسؤول عن الحفاظ على سرية بيانات دخولك وعن كل نشاط يتم من
            خلال حسابك. إذا اشتبهت بأي وصول غير مصرّح به إلى حسابك، أخبرنا
            فوراً عبر بيانات التواصل أدناه.
          </p>
        </section>

        <section className="bg-[#120926]/85 backdrop-blur-xl border border-purple-500/30 rounded-3xl p-6 mb-6">
          <h2 className="text-xl font-extrabold text-amber-300 flex items-center gap-2 mb-4">
            <ShieldCheck className="w-6 h-6 text-amber-400" />
            3. المحتوى الخاص بك
          </h2>
          <p className="text-sm text-purple-200/85 leading-relaxed">
            روابطك وكتبك وملخصاتها ملك لك وحدك، وتبقى في حسابك الخاص ولا
            نشاركها مع أي شخص أو جهة أخرى. بتحميلك محتوى أو حفظ رابط فأنت
            تمنحنا ترخيصاً محدوداً لمعالجته وتخزينه لغرض تقديم الخدمة لك فقط
            (الحفظ والتلخيص والعرض داخل حسابك). أنت مسؤول عن أن يكون المحتوى
            الذي تحفظه قانونياً ولا ينتهك حقوق الآخرين.
          </p>
        </section>

        <section className="bg-[#120926]/85 backdrop-blur-xl border border-purple-500/30 rounded-3xl p-6 mb-6">
          <h2 className="text-xl font-extrabold text-amber-300 flex items-center gap-2 mb-4">
            <CreditCard className="w-6 h-6 text-amber-400" />
            4. الرصيد والباقات المدفوعة
          </h2>
          <p className="text-sm text-purple-200/85 leading-relaxed mb-3">
            يحصل كل حساب جديد على 10 أرصدة مجانية في المرحلة التجريبية، وكل
            عملية حفظ أو تلخيص تستهلك رصيداً واحداً. عند نفاد رصيدك يمكنك
            شراء باقات إضافية: حزمة الطلاب (50 رصيداً) أو باقة صنّاع المحتوى
            الشهرية غير المحدودة.
          </p>
          <p className="text-sm text-purple-200/85 leading-relaxed">
            الدفع حالياً يدوي: عبر واتساب أو تيليجرام، أو بعملة Pi داخل
            متصفح Pi في نسخة Pi، إذ لا توجد بوابة دفع آلية بعد. الأسعار
            والباقات قد تتغير مع تطور الخدمة، وسنُعلمك قبل أي تغيير. الرصيد
            المستخدَم غير قابل للاسترداد.
          </p>
        </section>

        <section className="bg-[#120926]/85 backdrop-blur-xl border border-purple-500/30 rounded-3xl p-6 mb-6">
          <h2 className="text-xl font-extrabold text-amber-300 flex items-center gap-2 mb-4">
            <Bot className="w-6 h-6 text-amber-400" />
            5. ملخصات الذكاء الاصطناعي
          </h2>
          <p className="text-sm text-purple-200/85 leading-relaxed">
            الملخصات تُنشأ آلياً بالذكاء الاصطناعي، وقد تحتوي على أخطاء أو
            نقص أو معلومات غير دقيقة أحياناً. الملخص أداة مساعدة للفهم
            والمراجعة، وليس بديلاً عن المحتوى الأصلي؛ يُرجى مراجعة المصدر
            الأصلي قبل الاعتماد على الملخص في أي قرار مهم.
          </p>
        </section>

        <section className="bg-[#120926]/85 backdrop-blur-xl border border-purple-500/30 rounded-3xl p-6 mb-6">
          <h2 className="text-xl font-extrabold text-amber-300 flex items-center gap-2 mb-4">
            <Ban className="w-6 h-6 text-amber-400" />
            6. الاستخدام المقبول
          </h2>
          <p className="text-sm text-purple-200/85 leading-relaxed">
            يُمنع استخدام الخدمة لأي غرض غير قانوني، أو لحفظ محتوى ينتهك
            حقوق الآخرين، أو لمحاولة اختراق الخدمة أو تعطيلها أو إساءة
            استخدامها بأي شكل، أو لإنشاء حسابات وهمية لاستغلال الرصيد
            المجاني. نحتفظ بالحق في تقييد أو إيقاف أي استخدام يخالف هذا
            البند.
          </p>
        </section>

        <section className="bg-[#120926]/85 backdrop-blur-xl border border-purple-500/30 rounded-3xl p-6 mb-6">
          <h2 className="text-xl font-extrabold text-amber-300 flex items-center gap-2 mb-4">
            <AlertTriangle className="w-6 h-6 text-amber-400" />
            7. إيقاف الحساب أو الخدمة
          </h2>
          <p className="text-sm text-purple-200/85 leading-relaxed">
            يحق لنا تعليق أو إيقاف أي حساب يخالف هذه الشروط، كما قد نعدّل
            الخدمة أو نوقفها كلياً أو جزئياً في أي وقت مع إشعار معقول قدر
            الإمكان. إيقاف الحساب بسبب مخالفة الشروط لا يسترد الرصيد
            المدفوع.
          </p>
        </section>

        <section className="bg-[#120926]/85 backdrop-blur-xl border border-purple-500/30 rounded-3xl p-6 mb-6">
          <h2 className="text-xl font-extrabold text-amber-300 flex items-center gap-2 mb-4">
            <Trash2 className="w-6 h-6 text-amber-400" />
            8. حذف الحساب وبياناتك
          </h2>
          <p className="text-sm text-purple-200/85 leading-relaxed">
            يمكنك طلب حذف حسابك وجميع بياناتك في أي وقت عبر التواصل معنا
            ببيانات التواصل أدناه، وسيتم حذفها خلال مدة معقولة. بعد الحذف
            لا يمكن استرجاع روابطك أو كتبك أو ملخصاتك.
          </p>
        </section>

        <section className="bg-[#120926]/85 backdrop-blur-xl border border-purple-500/30 rounded-3xl p-6 mb-6">
          <h2 className="text-xl font-extrabold text-amber-300 flex items-center gap-2 mb-4">
            <ShieldCheck className="w-6 h-6 text-amber-400" />
            9. حدود المسؤولية
          </h2>
          <p className="text-sm text-purple-200/85 leading-relaxed">
            الخدمة في مرحلة تجريبية وتُقدَّم «كما هي» دون أي ضمانات صريحة أو
            ضمنية، بما في ذلك ضمان استمرارها دون انقطاع أو خلوّ الملخصات من
            الأخطاء. لا نتحمل مسؤولية أي ضرر مباشر أو غير مباشر ينتج عن
            استخدام الخدمة أو الاعتماد على ملخصاتها أو انقطاعها.
          </p>
        </section>

        <section className="bg-[#120926]/85 backdrop-blur-xl border border-purple-500/30 rounded-3xl p-6 mb-6">
          <h2 className="text-xl font-extrabold text-amber-300 flex items-center gap-2 mb-4">
            <RefreshCw className="w-6 h-6 text-amber-400" />
            10. تعديل الشروط
          </h2>
          <p className="text-sm text-purple-200/85 leading-relaxed">
            قد نحدّث هذه الشروط من وقت لآخر، وسيتم نشر النسخة الجديدة في هذه
            الصفحة مع تحديث تاريخ «آخر تحديث». استمرارك في استخدام الخدمة
            بعد نشر التعديلات يعني قبولك للشروط المعدّلة.
          </p>
        </section>

        <section className="bg-[#120926]/85 backdrop-blur-xl border border-purple-500/30 rounded-3xl p-6 mb-6">
          <h2 className="text-xl font-extrabold text-amber-300 flex items-center gap-2 mb-4">
            <Mail className="w-6 h-6 text-amber-400" />
            تواصل معنا
          </h2>
          <p className="text-sm text-purple-200/85 leading-relaxed mb-4">
            لأي استفسار عن هذه الشروط أو عن الخدمة:
          </p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm font-semibold">
            <a
              href="tel:+905362515878"
              dir="ltr"
              className="flex items-center gap-1.5 text-amber-300 hover:text-amber-200 transition"
            >
              <Phone className="w-4 h-4" />
              +905362515878
            </a>
            <a
              href="mailto:saif.masx@gmail.com"
              className="flex items-center gap-1.5 text-amber-300 hover:text-amber-200 transition"
            >
              <Mail className="w-4 h-4" />
              saif.masx@gmail.com
            </a>
          </div>
        </section>

        <p className="text-center text-xs text-purple-200/60 mt-8">
          © 2026 LinkMind — جميع الحقوق محفوظة
        </p>
      </main>
    </div>
  );
}
