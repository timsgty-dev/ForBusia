import { useEffect } from "react";
import { deskRules } from "../../../config/questHQ";
import { useEscape } from "../../../hooks/useEscape";
import { sfxSuccess, sfxThud, sfxTick } from "../../../lib/sfx";
import "../../../styles/quest-hq.css";
import { Gnome } from "./Gnome";

type Props = {
  desk: number;
  /** Whoever puts the desk together. */
  worker: { color: string; emoji: string };
  onClose: () => void;
};

/** The gnomes put a new desk together: the sheet flies off, the parts drop in, the lamp lights up. */
export function DeskAssembly({ desk, worker, onClose }: Props) {
  useEscape(onClose);
  useEffect(() => {
    const timers = [900, 1500, 2100, 2900, 3300].map((at) => window.setTimeout(sfxTick, at));
    timers.push(window.setTimeout(() => sfxThud(), 600), window.setTimeout(sfxSuccess, 4100));
    return () => timers.forEach(window.clearTimeout);
  }, []);
  const rule = deskRules[desk];

  return (
    <div className="da" role="dialog" aria-modal="true" aria-label="Новый стол">
      <svg viewBox="0 0 320 300" aria-hidden="true">
        <path d="M0 210H320V300H0Z" fill="#7a5233" />
        <path d="M0 232H320M0 262H320M60 210L30 300M160 210V300M260 210L290 300" stroke="#66432a" strokeWidth="2" />
        <ellipse className="da-shadow" cx="160" cy="246" rx="96" ry="10" fill="#000" opacity="0.35" />
        <circle className="da-glow" cx="122" cy="150" r="66" fill="#ffe2a0" />
        <g className="da-leg is-left">
          <rect x="92" y="190" width="12" height="54" fill="#4d2f1a" />
        </g>
        <g className="da-leg is-right">
          <rect x="216" y="190" width="12" height="54" fill="#4d2f1a" />
        </g>
        <g className="da-front">
          <path d="M84 176H236L230 214H90Z" fill="#6d4426" />
          <rect x="138" y="188" width="44" height="6" rx="3" fill="#d8b45a" />
        </g>
        <g className="da-top">
          <path d="M76 164H244L238 178H82Z" fill="#a8713f" />
          <path d="M76 164H244" stroke="#c89460" strokeWidth="3" />
        </g>
        <g className="da-lamp">
          <path d="M108 164V138L122 130" fill="none" stroke="#2d2d2d" strokeWidth="3" />
          <path d="M114 125L132 130L123 143Z" fill="#2f5c4a" />
          <circle cx="126" cy="136" r="5" fill="#ffe9ae" />
          <path d="M172 164H206L203 158H175Z" fill="#f6efdc" />
        </g>
        <g className="da-sheet">
          <path d="M70 164Q110 146 160 156Q212 144 250 164L240 232Q212 222 188 236Q160 222 128 238Q104 224 80 232Z" fill="#c9c4b6" />
          <path d="M118 158L108 228M198 156L210 226" stroke="#a8a293" strokeWidth="4" />
        </g>
        <g transform="translate(272 244) scale(1.15)">
          <g className="da-worker">
            <Gnome color={worker.color} emoji={worker.emoji} mood="talk" />
            <g className="da-hammer">
              <path d="M-16-18L-34-32" stroke="#8a6a45" strokeWidth="4" strokeLinecap="round" />
              <rect x="-42" y="-40" width="12" height="14" rx="2" fill="#6b6f76" />
            </g>
          </g>
        </g>
        <g className="da-stars" fontSize="20">
          <text x="62" y="130">✨</text>
          <text x="232" y="120">✨</text>
          <text x="156" y="96">✨</text>
        </g>
      </svg>
      <h2>{rule.opened}</h2>
      <p>{rule.line}</p>
      <button type="button" className="market-button" onClick={onClose}>
        Отлично
      </button>
    </div>
  );
}
