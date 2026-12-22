import type { TierId } from "../../../config/questWishes";

/** Where each size floats in the night outside the window (viewBox 390×400) and how big it is. */
export const SKY: Record<TierId, { x: number; y: number; s: number; paper: [string, string] }> = {
  small: { x: 66, y: 250, s: 0.72, paper: ["#ffe9ae", "#f08a3c"] },
  medium: { x: 318, y: 232, s: 0.86, paper: ["#ffe1c4", "#e8605a"] },
  big: { x: 190, y: 182, s: 1.02, paper: ["#e8ffd0", "#4fae7c"] },
  huge: { x: 304, y: 84, s: 1.14, paper: ["#dcefff", "#4f7fd6"] },
  dream: { x: 90, y: 96, s: 1.34, paper: ["#fff0ff", "#9a5fd0"] },
};

/** A paper sky lantern with a folded note on a thread. */
export function PaperLantern({ tier }: { tier: TierId }) {
  const [light, deep] = SKY[tier].paper;
  return (
    <g>
      <defs>
        <radialGradient id={`wl-${tier}`} cx="0.5" cy="0.85" r="0.95">
          <stop offset="0" stopColor={light} />
          <stop offset="1" stopColor={deep} />
        </radialGradient>
      </defs>
      <circle r="52" fill="url(#ln-wish-glow)" />
      <path d="M-24-30Q0-42 24-30Q34-4 17 26H-17Q-34-4-24-30Z" fill={`url(#wl-${tier})`} />
      <path d="M-9-37Q-18-4-7 26M9-37Q18-4 7 26M0-38V26" fill="none" stroke="#fff" strokeWidth="0.8" opacity="0.45" />
      <path d="M-17 26H17" stroke="#3a2a1d" strokeWidth="2.5" strokeLinecap="round" />
      <path className="wl-flame" d="M0 14q6 7 0 12q-6-5 0-12Z" fill="#fff6d0" />
      <path d="M0 26V40" stroke="#e9dfc2" strokeWidth="1" />
      <g transform="translate(0 45) rotate(-8)">
        <rect x="-7" y="-5" width="14" height="10" rx="1" fill="#f6efdc" />
        <path d="M-7-5L0 1L7-5" fill="none" stroke="#c9a96a" />
      </g>
    </g>
  );
}

/** The night behind the window: stars, the moon, the town and the Odra. */
export function NightView({ children }: { children: React.ReactNode }) {
  return (
    <svg className="wl-sky" viewBox="0 0 390 400" role="group" aria-label="Ночное небо за окном">
      <defs>
        <linearGradient id="wl-night" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0a0f2e" />
          <stop offset="0.75" stopColor="#2c2a62" />
          <stop offset="1" stopColor="#6a4a78" />
        </linearGradient>
        <radialGradient id="ln-wish-glow">
          <stop offset="0" stopColor="#ffd57a" stopOpacity="0.55" />
          <stop offset="1" stopColor="#ffd57a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="390" height="400" fill="url(#wl-night)" />
      {Array.from({ length: 34 }, (_, i) => (
        <circle key={i} className="hq-twinkle" cx={(i * 97) % 390} cy={(i * 53) % 250} r={0.7 + (i % 3) * 0.4} fill="#fff" style={{ animationDelay: `${(i % 9) * 0.3}s` }} />
      ))}
      <circle cx="198" cy="52" r="20" fill="#f4ecd0" />
      <circle cx="190" cy="46" r="18" fill="#10163c" />
      <path d="M0 340V302L22 286L44 302V294H58L64 254L68 226L72 254L78 294H86L92 254L96 226L100 254L106 302L132 282L158 302V290H178V266L192 246L206 266V290H216L238 274L260 298V286H288L294 256L298 286H310L332 278L354 298L374 282L390 294V340Z" fill="#141a42" />
      {[[16, 314], [68, 284], [96, 284], [130, 304], [186, 302], [234, 294], [294, 298], [338, 298], [372, 308], [208, 316]].map(([x, y], i) => (
        <rect key={i} x={x} y={y} width="4" height="6" rx="1" fill="#ffd57a" opacity="0.8" />
      ))}
      <rect y="338" width="390" height="62" fill="#111640" />
      {[350, 362, 376, 390].map((y, k) => (
        <path key={y} className="ln-ripple" d={`M${40 + k * 25} ${y}q14-4 28 0t28 0M${230 - k * 14} ${y - 5}q12-3 24 0t24 0`} fill="none" stroke="#ffd57a" strokeWidth="1.2" opacity={0.35 - k * 0.06} />
      ))}
      {children}
    </svg>
  );
}
