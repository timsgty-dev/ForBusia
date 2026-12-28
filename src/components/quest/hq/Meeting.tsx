import { isUnderground } from "../../../lib/questCoup";
import { useState } from "react";
import { boss, meetingClose, meetings, staffTalk } from "../../../config/questHQ";
import { chapterTitle } from "../../../config/questChapters";
import { useEscape } from "../../../hooks/useEscape";
import { gnomeById } from "../../../lib/questHQ";
import { sfxRustle } from "../../../lib/sfx";
import { OreshekSprite } from "../OreshekSprite";
import { Gnome } from "./Gnome";
import "../../../styles/quest-hq.css";

type Props = {
  chapter: number;
  /** Who sits at the desks. */
  staff: string[];
  /** Only the last button counts: left earlier, the meeting starts again. */
  onDone: () => void;
  onClose: () => void;
};

const SEATS = [
  [62, 250],
  [328, 250],
  [105, 205],
  [285, 205],
];
const BOSS_SEAT = [195, 185];
const NUT_SEAT = [195, 318];

/** The staff round the table, speaking in turns. */
export function Meeting({ chapter, staff, onDone, onClose }: Props) {
  const script = meetings.find((m) => m.chapter === chapter)!;
  const [step, setStep] = useState(0);
  const [answer, setAnswer] = useState<string | null>(null);
  useEscape(onClose);

  const lines = [
    { who: "boss", text: script.open },
    ...staff.filter((id) => !isUnderground(id)).map((id) => ({ who: id, text: staffTalk[id]?.meeting ?? "Мне нечего добавить." })),
    { who: "nut", text: script.nut },
  ];
  const asking = step === lines.length;
  const line = asking
    ? { who: "boss", text: answer ?? script.ask }
    : (lines[step] ?? { who: "boss", text: meetingClose });
  const last = step > lines.length;
  const name = line.who === "boss" ? boss.name : line.who === "nut" ? "Орешек" : gnomeById(line.who)?.name;

  const next = () => {
    sfxRustle();
    if (last) return onDone();
    setStep(step + 1);
  };

  return (
    <div className="hq-meeting" role="dialog" aria-modal="true" aria-label="Совещание">
      <header>
        <b>Совещание · {chapterTitle(chapter)}</b>
        <button type="button" aria-label="Уйти с совещания" onClick={onClose}>
          ✕
        </button>
      </header>
      <svg viewBox="0 0 390 390" aria-hidden="true">
        <ellipse cx="195" cy="120" rx="180" ry="110" fill="#ffe2a0" opacity="0.12" />
        <g transform={`translate(${BOSS_SEAT}) scale(1.25)`}>
          <Gnome color={boss.color} emoji={boss.emoji} mood={line.who === "boss" ? "talk" : undefined} />
        </g>
        {staff.map((id, i) => (
          <g key={id} transform={`translate(${SEATS[i]}) scale(1.1)`}>
            <Gnome color={gnomeById(id)!.color} emoji={gnomeById(id)!.emoji} mood={line.who === id ? "talk" : undefined} />
          </g>
        ))}
        <ellipse cx="195" cy="360" rx="160" ry="18" fill="#000" opacity="0.35" />
        <rect x="90" y="270" width="16" height="85" fill="#4d2f1a" />
        <rect x="284" y="270" width="16" height="85" fill="#4d2f1a" />
        <ellipse cx="195" cy="272" rx="165" ry="54" fill="#5d3a20" />
        <ellipse cx="195" cy="262" rx="165" ry="54" fill="#8c5c34" />
        <path d="M150 245h34l4 22h-34zM214 252h30l-3 20h-30z" fill="#f4ecd8" />
        <g transform={`translate(${NUT_SEAT})`} className={line.who === "nut" ? "hq-nut is-talk" : "hq-nut"}>
          <ellipse cx="0" cy="2" rx="22" ry="5" fill="#000" opacity="0.3" />
          <foreignObject x="-30" y="-62" width="60" height="64">
            <OreshekSprite mood={line.who === "nut" ? "talking" : "idle"} pokes={0} />
          </foreignObject>
        </g>
      </svg>
      <div className="hq-speech" role="status">
        <b>{name}</b>
        <p key={`${step}-${answer}`}>{line.text}</p>
        {asking && !answer ? (
          script.options.map((option) => (
            <button key={option.text} type="button" onClick={() => setAnswer(option.reply)}>
              {option.text}
            </button>
          ))
        ) : (
          <button type="button" className="hq-main" onClick={next}>
            {last ? "Разойтись" : "Дальше"}
          </button>
        )}
      </div>
    </div>
  );
}
