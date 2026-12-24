import { useEffect, useRef, useState } from "react";
import { luckTexts } from "../../../config/questLuck";
import { useEscape } from "../../../hooks/useEscape";
import { sfxBubble, sfxChime, sfxLidPop, sfxSparkle } from "../../../lib/sfx";
import "../../../styles/quest-luck.css";

const FLASK = "M84 62V92C52 102 32 128 32 160C32 200 62 226 100 226C138 226 168 200 168 160C168 128 148 102 116 92V62Z";
const STAR = "M0-9C1-3 3-1 9 0C3 1 1 3 0 9C-1 3-3 1-9 0C-3-1-1-3 0-9Z";
/** x, start and pace of every bubble. */
const bubbles = [[66, 0, 3.4, 4], [84, 1.3, 2.8, 2.6], [101, 0.5, 3.8, 5], [118, 2.1, 3, 3], [134, 0.9, 3.5, 3.8], [92, 2.6, 2.6, 2.2]];
const glints = [[62, 176, 0], [88, 200, 0.9], [128, 188, 1.7], [142, 160, 0.4], [104, 166, 2.3]];
const stars = [[22, 88, 0, 1], [182, 104, 0.8, 1.2], [168, 40, 1.6, 0.8], [30, 214, 2.2, 0.8], [178, 214, 1.2, 1]];

/** The flask itself: golden, alive, with a cork and a tag. */
export function PotionBottle() {
  return (
    <svg className="ql-bottle" viewBox="0 0 200 240" aria-hidden="true">
      <defs>
        <clipPath id="ql-inside"><path d={FLASK} /></clipPath>
        <radialGradient id="ql-gold" cx="42%" cy="38%" r="75%">
          <stop offset="0" stopColor="#fffbd0" /><stop offset="0.35" stopColor="#ffdf57" /><stop offset="0.75" stopColor="#f5a916" /><stop offset="1" stopColor="#b96a08" />
        </radialGradient>
        <linearGradient id="ql-cork" x2="1"><stop stopColor="#8a5a33" /><stop offset="0.4" stopColor="#d9a56c" /><stop offset="1" stopColor="#7c4d29" /></linearGradient>
      </defs>
      <ellipse className="ql-shade" cx="100" cy="230" rx="56" ry="6" />
      <g className="ql-cork">
        <path d="M86 40Q86 34 92 34H108Q114 34 114 40L112 66H88Z" fill="url(#ql-cork)" />
        <path d="M94 42V46M104 50V53M99 57V60" stroke="#6b4022" strokeWidth="2" strokeLinecap="round" />
      </g>
      <g clipPath="url(#ql-inside)">
        <path d={FLASK} fill="#fff4c4" opacity="0.2" />
        <g className="ql-liquid">
        <path className="ql-wave is-back" d="M-100 132Q-75 122-50 132T0 132T50 132T100 132T150 132T200 132T250 132T300 132V320H-100Z" fill="#ffe98a" opacity="0.6" />
        <path className="ql-wave" d="M-100 137Q-75 147-50 137T0 137T50 137T100 137T150 137T200 137T250 137T300 137V320H-100Z" fill="url(#ql-gold)" />
        </g>
        <path className="ql-swirl" d="M52 184C72 160 96 206 122 180S152 168 156 178" fill="none" stroke="#fff6b8" strokeWidth="5" strokeLinecap="round" opacity="0.55" />
        {bubbles.map(([x, wait, pace, r]) => (
          <circle key={x} className="ql-bubble" cx={x} cy="216" r={r} style={{ animationDelay: `${wait}s`, animationDuration: `${pace}s` }} />
        ))}
        {glints.map(([x, y, wait]) => (
          <g key={x} transform={`translate(${x} ${y}) scale(0.62)`}><path className="ql-star" d={STAR} style={{ animationDelay: `${wait}s` }} /></g>
        ))}
      </g>
      <path d={FLASK} fill="none" stroke="#fff3cf" strokeOpacity="0.85" strokeWidth="4" strokeLinejoin="round" />
      <rect x="78" y="58" width="44" height="9" rx="4.5" fill="#fff3cf" />
      <path d="M48 150C50 132 60 120 74 113" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" opacity="0.85" />
      <circle cx="46" cy="166" r="3.5" fill="#fff" opacity="0.85" />
      <path d="M82 80Q100 88 118 80" fill="none" stroke="#a32638" strokeWidth="4" strokeLinecap="round" />
      <g className="ql-tag">
        <path d="M117 81L128 92" stroke="#a32638" strokeWidth="2.5" />
        <path d="M126 88L152 96L146 120L120 112Z" fill="#fff6e3" stroke="#d8b06a" strokeWidth="1.5" />
        <path d="M134 111C127 104 127 98 132 98Q135 98 136 101Q138 98 141 100C145 103 141 108 134 111Z" fill="#a32638" />
      </g>
      {stars.map(([x, y, wait, size]) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${size})`}><path className="ql-star" d={STAR} style={{ animationDelay: `${wait}s` }} /></g>
      ))}
    </svg>
  );
}

type Props = {
  /** In whose chat she drinks it; without a name she has only just found it. */
  name?: string;
  onDone: () => void;
  onClose: () => void;
};

const POUR_MS = 1900;

/** The potion over the whole screen: found at first, drunk later. */
export function PotionScene({ name, onDone, onClose }: Props) {
  const [pouring, setPouring] = useState(false);
  const done = useRef(onDone);
  done.current = onDone;
  useEscape(() => { if (!pouring) onClose(); });

  useEffect(() => {
    if (!name) sfxChime(0.3);
    else sfxBubble();
  }, [name]);

  useEffect(() => {
    if (!pouring) return;
    sfxLidPop();
    sfxSparkle(0.7);
    const timer = window.setTimeout(() => done.current(), POUR_MS);
    return () => window.clearTimeout(timer);
  }, [pouring]);

  return (
    <div className={`ql-scene${pouring ? " is-pouring" : ""}`} role="dialog" aria-modal="true" aria-label={luckTexts.title}>
      <div className="ql-rays" aria-hidden="true" />
      <div className="ql-dust" aria-hidden="true">
        {Array.from({ length: 16 }, (_, i) => (
          <i key={i} style={{ left: `${(i * 37 + 5) % 100}%`, animationDelay: `${-((i * 1.7) % 9)}s`, animationDuration: `${7 + (i % 5)}s` }} />
        ))}
      </div>
      <div className="ql-stand">
        <PotionBottle />
        <span className="ql-drops" aria-hidden="true">{[0, 1, 2, 3, 4].map((i) => <i key={i} style={{ animationDelay: `${0.75 + i * 0.16}s` }} />)}</span>
      </div>
      <div className="ql-words">
        <h2>{name ? luckTexts.ask : luckTexts.title}</h2>
        {name ? <p>{luckTexts.once(name)}</p> : <><p>{luckTexts.gift}</p><p>{luckTexts.how}</p></>}
        <div className="ql-choice">
          <button type="button" autoFocus={!name} disabled={pouring} onClick={() => (name ? setPouring(true) : onDone())}>{name ? luckTexts.sip : luckTexts.take}</button>
          {name ? <button type="button" className="is-quiet" autoFocus disabled={pouring} onClick={onClose}>{luckTexts.keep}</button> : null}
        </div>
      </div>
    </div>
  );
}
