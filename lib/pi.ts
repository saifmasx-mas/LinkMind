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

export interface PiPaymentDTO {
  identifier: string;
  user_uid: string;
  amount: number;
  memo: string;
  metadata: Record<string, unknown>;
  to_address: string;
  created_at: string;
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

export function initPi(): boolean {
  if (!isPiAvailable()) return false;
  try {
    window.Pi!.init({
      version: '2.0',
      sandbox: PI_NETWORK === 'testnet',
    });
    return true;
  } catch {
    return false;
  }
}

export async function authenticatePi(): Promise<PiAuthResult> {
  if (!isPiAvailable()) {
    throw new Error('PI_NOT_AVAILABLE');
  }
  initPi();
  // مهلة 20 ثانية: إذا لم يرد متصفح Pi أبداً (مثلاً لأن التطبيق ما زال
  // مسودة وغير موثّق النطاق)، ينتهي الانتظار بخطأ بدل التعليق على
  // «جارٍ الاتصال بـ Pi…» إلى الأبد؛ زر الدخول يعرض رسالة الفشل أصلاً.
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error('PI_AUTH_TIMEOUT')), 20000);
    });
    const auth = await Promise.race([
      window.Pi!.authenticate(['username', 'payments'], () => {
        // دفع غير مكتمل سابقاً: الخادم يتابعه عبر /api/pi/complete عند الحاجة.
      }),
      timeout,
    ]);
    return auth;
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}
