// PI NETWORK (2026-12-06 — نسخة Pi Next): شارة صغيرة «π Pi Network»
// تظهر في الترويسة بكل الصفحات. الشعار والألوان الأصلية كما هي.
export default function PiBadge() {
  return (
    <span
      dir="ltr"
      title="LinkMind × Pi Network"
      className="inline-flex items-center gap-1.5 text-[11px] font-extrabold px-2.5 py-1 rounded-full bg-[#3b1d7a]/80 text-amber-300 border border-amber-400/50 shadow-[0_0_12px_rgba(251,191,36,0.25)] whitespace-nowrap"
    >
      <span className="text-sm leading-none font-black">π</span>
      <span>Pi Network</span>
    </span>
  );
}
