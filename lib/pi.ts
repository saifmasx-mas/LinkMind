// PI NETWORK (2026-12-06 — نسخة Pi Next للهاكاثون): كل ما يخص Pi في
// مكان واحد: أنواع الـ SDK، التهيئة، الدخول، الدفع، وأسعار GCV.
// ملاحظة: الدفع الحقيقي يعمل فقط داخل Pi Browser. خارجها يعرض زر Pi
// رسالة تطلب فتح التطبيق من متصفح Pi.

export type PiNetwork = 'mainnet' | 'testnet';

export const PI_NETWORK: PiNetwork =
  process.env.NEXT_PUBLIC_PI_NETWORK === 'testnet' ? 'testnet' : 'mainnet';

// GCV — سعر إجماع مجتمع Pi (غير رسمي، وليس سعر سوق). يُعرض بجانب كل
// سعر بـ Pi صراحةً أنه سعر إجماع مجتمع.
export const PI_GCV_USD = 314159;

export const PI_PLANS = {
  student: {
    usd: 50,
    pi: 0.00015916,
    credits: 50,
    memo: 'LinkMind Student Pack — 50 summaries',
  },
  creators: {
    usd: 75,
    pi: 0.00023873,
    credits: 0, // باقة شهرية غير محدودة (plan_type = 'pro')
    memo: 'LinkMind Creators Plan — 1 month',
  },
} as const;

// المبلغ القديم لباقة الطلاب قبل PR #39: 5 دولارات = 0.00001592 Pi.
// يُقبل فقط عند حل دفعة قديمة عالقة (مثل دفعة 2026-12-08)، وليس
// سعراً حالياً — الأسعار الحالية هي PI_PLANS فقط.
export const PI_LEGACY_STUDENT_PI = 0.00001592;

export type PiPlanId = keyof typeof PI_PLANS;

export function formatPi(amount: number): string {
  return `${amount.toFixed(8)} π`;
}

// --- Pi SDK types (minimal) ---
export interface PiUser {
  uid: string;
  username: string;
}

export interface PiAuthResult {
  user: PiUser;
  accessToken: string;
}

// PaymentDTO كما في مرجع الـ SDK الرسمي: يصل إلى
// onIncompletePaymentFound وإلى onError. حقل transaction يكون null
// عندما لم تُرسل معاملة بلوكتشين بعد، و status يبين حالة الدفعة.
export interface PiPaymentDTO {
  identifier: string;
  user_uid: string;
  amount: number;
  memo: string;
  metadata: Record<string, unknown>;
  from_address?: string;
  to_address: string;
  direction?: 'user_to_app' | 'app_to_user';
  created_at: string;
  network?: 'Pi Network' | 'Pi Testnet';
  status?: {
    developer_approved: boolean;
    transaction_verified: boolean;
    developer_completed: boolean;
    cancelled: boolean;
    user_cancelled: boolean;
  };
  transaction?: {
    txid: string;
    verified: boolean;
    _link: string;
  } | null;
}

interface PiPaymentCallbacks {
  onReadyForServerApproval: (paymentId: string) => void;
  onReadyForServerCompletion: (paymentId: string, txid: string) => void;
  onCancel: (paymentId: string) => void;
  onError: (error: Error, payment?: { identifier?: string }) => void;
}

interface PiSDK {
  init: (config: { version: string; sandbox?: boolean }) => void;
  authenticate: (
    scopes: string[],
    onIncompletePaymentFound: (payment: PiPaymentDTO) => void
  ) => Promise<PiAuthResult>;
  createPayment: (
    payment: {
      amount: number;
      memo: string;
      metadata: Record<string, unknown>;
    },
    callbacks: PiPaymentCallbacks
  ) => void;
}

declare global {
  interface Window {
    Pi?: PiSDK;
  }
}

export function isPiAvailable(): boolean {
  return typeof window !== 'undefined' && !!window.Pi;
}

let piInitialized = false;

export function initPi(): boolean {
  if (!isPiAvailable()) return false;
  if (piInitialized) return true;
  try {
    window.Pi!.init({
      version: '2.0',
      sandbox: PI_NETWORK === 'testnet',
    });
    piInitialized = true;
    return true;
  } catch {
    return false;
  }
}

// حل دفعة غير مكتملة وجدها الـ SDK: يرسل بياناتها إلى الخادم
// (/api/pi/resolve) ليكملها عبر Platform API إن كانت لها معاملة
// (txid)، أو يلغيها إن لم تُرسل معاملة بعد. يعيد true عندما قبل
// الخادم الحل. ملاحظة: توقيع الـ SDK للدالة هو (payment) => void،
// فقد لا ينتظر الـ SDK انتهاء هذا الطلب — الطلب يُرسل على كل حال،
// فتكون الدفعة محلولة عند المحاولة التالية (دخول أو شراء).
export async function resolveIncompletePayment(
  payment: PiPaymentDTO
): Promise<boolean> {
  try {
    const res = await fetch('/api/pi/resolve', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ payment }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

// مصادقة Pi بصلاحيات معينة، مع مهلة 20 ثانية: إذا لم يرد متصفح Pi
// أبداً ينتهي الانتظار بخطأ بدل التعليق إلى الأبد؛ زر الدخول يعرض
// رسالة الفشل أصلاً. (PR #42: المهلة أُضيفت بعد تعليق المصادقة على
// «جارٍ الاتصال بـ Pi…» عندما كان التطبيق مسودة وغير موثّق النطاق.)
async function authenticateWithScopes(
  scopes: string[]
): Promise<PiAuthResult> {
  if (!isPiAvailable()) {
    throw new Error('PI_NOT_AVAILABLE');
  }
  initPi();
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error('PI_AUTH_TIMEOUT')), 45000);
    });
    const auth = await Promise.race([
      window.Pi!.authenticate(scopes, (payment: PiPaymentDTO) => {
        // (2026-12-08، إصلاح الدفعة العالقة): دفعة سابقة غير مكتملة
        // — مثل دفعة 2026-12-08 الساعة 01:24 التي علقت لأن مسار
        // /api/pi/approve كان يرجع 503 قبل انتشار PI_API_KEY —
        // كانت تُتجاهل هنا بدالة فارغة، فبقيت عالقة ورفض Pi كل
        // مصادقة ودفعة بعدها. الآن تُرسل للخادم ليحلّها فوراً.
        void resolveIncompletePayment(payment);
      }),
      timeout,
    ]);
    return auth;
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}

// الدخول عبر Pi: يطلب الهوية فقط (username). صلاحية الدفع (payments)
// لا تُطلب هنا — وثائق Pi تشترطها «إذا كان تطبيقك يحتاج إجراء
// مدفوعات»، وتطبيقنا ليس له محفظة مطوّر مضبوطة بعد في البوابة
// (App wallets — Not set up)، ومحفظة المستخدم تُقفل تلقائياً بسرعة،
// فطلبها عند الدخول كان يُفشل المصادقة كاملة. تُطلب عند الشراء فقط
// عبر authenticatePiForPayment.
export async function authenticatePi(): Promise<PiAuthResult> {
  return authenticateWithScopes(['username']);
}

// المصادقة قبل الدفع: تطلب الهوية + صلاحية الدفع. تُستدعى من زر
// الشراء فقط، قبل createPayment مباشرة.
export async function authenticatePiForPayment(): Promise<PiAuthResult> {
  return authenticateWithScopes(['username', 'payments']);
}
