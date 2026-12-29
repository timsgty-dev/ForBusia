import { coup } from "../../../config/questCoup";
import { readCoup } from "../../../storage/questCoup";
import { isUnderground } from "../../../lib/questCoup";
import { MarkArt } from "../RebelMark";
import { RebelMark } from "../RebelMark";
import { boss, deskRules } from "../../../config/questHQ";
import type { Evidence } from "../../../config/questIdeas";
import { archiveClues, BOSS, gnomeById, chapterDone, jobOf, links, onStrike } from "../../../lib/questHQ";
import type { HQState } from "../../../storage/questHQ";
import { dark } from "../../../lib/questBills";
import { townWaits } from "../../../lib/questTown";
import { FloorDecor, FrontDecor, WallDecor } from "./Decor";
import { Gnome } from "./Gnome";
import { HerDesk } from "./HerDesk";

export type Spot = "board" | "archive" | "office" | "boss" | "wishes" | { desk: number };

type Props = {
  hq: HQState;
  pinned: Evidence[];
  stranger: Evidence;
  meeting: boolean;
  onOpen: (spot: Spot) => void;
  /** The practice room of the lessons: its own gnome, and how much waits in its archive. */
  demo?: { gnome: { name: string; color: string; emoji: string }; waiting: number };
};

/** The four desks of the workers: where each stands and how near it is. */
const DESKS = [
  { x: 61, y: 438, s: 0.8 },
  { x: 329, y: 438, s: 0.8 },
  { x: 61, y: 529, s: 0.84 },
  { x: 329, y: 529, s: 0.84 },
];

/** A thing of the room that can be tapped. */
const spot = (label: string, onClick: () => void, name: string) => ({
  role: "button",
  "data-do": `room:${name}`,
  tabIndex: 0,
  "aria-label": label,
  className: "hq-spot",
  onClick,
  onKeyDown: (event: React.KeyboardEvent) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onClick();
    }
  },
});

function Desk({ wide }: { wide?: boolean }) {
  const w = wide ? 74 : 56;
  return (
    <g>
      <path d={`M${-w} 0H${w}L${w - 6} 34H${6 - w}Z`} fill="#6d4426" />
      <path d={`M${-w - 5} -8H${w + 5}L${w} 2H${-w}Z`} fill="#a8713f" />
      <path d={`M${-w - 5} -8H${w + 5}`} stroke="#c89460" strokeWidth="2" />
      <rect x={6 - w} y="34" width="7" height="20" fill="#4d2f1a" />
      <rect x={w - 13} y="34" width="7" height="20" fill="#4d2f1a" />
    </g>
  );
}

/** An empty chair: seen over the desk, nobody sits here. */
function Chair() {
  return (
    <g>
      <path d="M-18-6V-40Q0-50 18-40V-6" fill="none" stroke="#4d2f1a" strokeWidth="6" />
      <path d="M-15-30H15M-15-18H15" stroke="#4d2f1a" strokeWidth="4" />
    </g>
  );
}

/** A lit lamp and papers: somebody works here. */
function Lamp() {
  return (
    <g>
      <ellipse cx="-34" cy="-6" rx="26" ry="6" fill="#ffe2a0" opacity="0.55" />
      <path d="M-44-8V-28L-34-34" fill="none" stroke="#2d2d2d" strokeWidth="2.5" />
      <path d="M-40-38L-26-34L-33-24Z" fill="#2f5c4a" />
      <circle cx="-31" cy="-29" r="3.5" fill="#ffe9ae" />
      <path d="M22-7H42L40-11H24Z" fill="#f6efdc" />
    </g>
  );
}

/** A sheet thrown over the desk and a padlock: it is not hers yet. */
function Covered() {
  return (
    <g>
      <path d="M-66-12Q-30-26 0-18Q32-28 66-12L60 38Q40 30 22 40Q0 30-20 42Q-42 32-60 38Z" fill="#c9c4b6" />
      <path d="M-30-18L-36 36M22-21L28 34" stroke="#a8a293" strokeWidth="3" />
      <path d="M-8 6V-2a8 8 0 0 1 16 0V6" fill="none" stroke="#5a5348" strokeWidth="4" />
      <rect x="-12" y="5" width="24" height="20" rx="3" fill="#b88a3a" />
      <circle cy="14" r="3" fill="#3a2a1d" />
    </g>
  );
}

/** The coat and the hat of chapter 5 on their stand, and at its foot the candle of that night, or both of them. */
function Trophy({ ally }: { ally: boolean }) {
  return (
    <g transform="translate(278 360)" role="img" aria-label="Трофей: пальто и шляпа" pointerEvents="none">
      <ellipse cy="1" rx="30" ry="6" fill="#000" opacity="0.35" />
      <path d="M0-10V-118M0-12L-20 1M0-12L20 1" stroke="#4d2f1a" strokeWidth="5" strokeLinecap="round" />
      <path d="M-12-100Q-22-96-24-78L-21-52L-15-54L-20-22Q0-14 20-22L15-54L21-52L24-78Q22-96 12-100Q0-92-12-100Z" fill="#3e281a" stroke="#170d08" strokeWidth="1.5" />
      <path d="M-15-54L-12-80M15-54L12-80M0-88V-20M-18-48H18" fill="none" stroke="#170d08" strokeWidth="1.3" />
      {[[-5, -74], [5, -74], [-5, -62], [5, -62]].map(([x, y]) => (
        <circle key={`${x}${y}`} cx={x} cy={y} r="1.7" fill="#c49a55" />
      ))}
      <path d="M-10-101Q0-90 10-101L7-94L3-72H-3L-7-94Z" fill="#a8242c" />
      <ellipse cy="-113" rx="20" ry="4.5" fill="#2a1a10" />
      <path d="M-12-114Q-13-132-5-131Q0-128 5-131Q13-132 12-114Z" fill="#3e281a" />
      <path d="M-12-119Q0-115 12-119V-115Q0-111-12-115Z" fill="#a8242c" />
      <path d="M2-131L5-126L1-122L6-118" fill="none" stroke="#e6dcc6" strokeWidth="1" />
      {(ally ? [-26, 27] : [27]).map((x) => (
        <g key={x} transform={`translate(${x} 2)`}>
          <circle cy="-15" r="9" fill="#ffd27a" opacity="0.25" />
          <rect x="-2.5" y="-11" width="5" height="11" rx="1" fill="#f1e7c9" />
          <path d="M0-19Q4-13 0-11Q-4-13 0-19Z" fill="#ffc461" />
        </g>
      ))}
    </g>
  );
}

/** The headquarters seen from the door: the board far, the boss near. */
export function Room({ hq, pinned, stranger, meeting, onOpen, demo }: Props) {
  const waiting = demo?.waiting ??
    archiveClues(hq).filter((c) => !hq.jobs.some((j) => j.clue === c.id)).length + (townWaits(hq) ? 1 : 0);
  const has = (id: string) => hq.decor.includes(id);
  const promised = hq.wishes.filter((w) => !w.kept).length;
  // the little board on the wall repeats the big one
  const at = (id: string): [number, number] => {
    const card = [...pinned, stranger].find((c) => c.id === id)!;
    const [x, y] = hq.board.pos[id] ?? [card.x, card.y];
    return [104 + x * 1.82, 88 + y * 1.24];
  };

  return (
    <svg className="hq-room" viewBox="0 -10 390 700" preserveAspectRatio="xMidYMid meet" role="group" aria-label="Комната штаба">
      <defs>
        <linearGradient id="hq-wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3c4a52" />
          <stop offset="1" stopColor="#5d6d70" />
        </linearGradient>
        <linearGradient id="hq-floor" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6e4a30" />
          <stop offset="1" stopColor="#a06f45" />
        </linearGradient>
        <radialGradient id="hq-light">
          <stop offset="0" stopColor="#ffe2a0" stopOpacity="0.5" />
          <stop offset="1" stopColor="#ffe2a0" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* walls and floor in perspective */}
      <rect x="0" y="-10" width="390" height="700" fill="url(#hq-wall)" />
      <path d="M0 0L26 34V300L0 345Z" fill="#000" opacity="0.28" />
      <path d="M390 0L364 34V300L390 345Z" fill="#000" opacity="0.28" />
      <path d="M0-10H390V0L364 34H26L0 0Z" fill="#2b353b" />
      <path d="M26 300H364L390 345V690H0V345Z" fill="url(#hq-floor)" />
      {[-4, -3, -2, -1, 0, 1, 2, 3, 4].map((i) => (
        <path key={i} d={`M${195 + i * 38} 300L${195 + i * 127} 690`} stroke="#000" opacity="0.14" />
      ))}
      <path d="M26 292H364V300H26Z" fill="#3a2a1d" />

      {/* lamp */}
      <path d="M195 0V36" stroke="#1d2428" strokeWidth="2" />
      <path d="M172 54Q195 30 218 54Z" fill="#2f5c4a" />
      <ellipse cx="195" cy="150" rx="170" ry="120" fill="url(#hq-light)" pointerEvents="none" />

      {/* the board */}
      <g {...spot("Доска с уликами", () => onOpen("board"), "board")}>
        <rect x="104" y="84" width="188" height="136" rx="4" fill="#000" opacity="0.3" />
        <rect x="101" y="80" width="188" height="136" rx="4" fill="#7b4f2c" />
        <rect x="107" y="86" width="176" height="124" fill="#c9985f" />
        {links(hq, pinned).map(([a, b]) => (
          <path key={a + b} d={`M${at(a)}L${at(b)}`} stroke="#c81e2a" strokeWidth="1" />
        ))}
        {[...pinned, stranger].map((card) => {
          const [x, y] = at(card.id);
          return (
            <g key={card.id} transform={`translate(${x} ${y}) rotate(${card.tilt})`}>
              <rect x="-11" y="-2" width="22" height="24" fill={card.id === "stranger" ? "#3a3632" : "#f4ecd8"} />
              <circle r="2.2" fill="#dc2630" />
            </g>
          );
        })}
      </g>

      {/* the window of wishes: a night sky with one falling star */}
      <g {...spot("Окно желаний", () => onOpen("wishes"), "wishes")}>
        <path d="M36 130V88Q62 56 88 88V130Z" fill="#1b2250" stroke="#7b4f2c" strokeWidth="5" />
        <path d="M62 72V130M38 106H86" stroke="#7b4f2c" strokeWidth="2" />
        {[[47, 92], [75, 86], [53, 116], [78, 120], [70, 98]].map(([x, y], i) => (
          <circle key={x} className="hq-twinkle" cx={x} cy={y} r="1.3" fill="#fff" style={{ animationDelay: `${i * 0.5}s` }} />
        ))}
        <g className="wl-bob">
          <path d="M45 106q6-3 12 0q2 7-2 12h-8q-4-5-2-12Z" fill="#ffc46a" />
          <path d="M47 118h8" stroke="#3a2a1d" strokeWidth="1.5" />
        </g>
        <g className="hq-shooting">
          <path d="M70 84l-16 9" stroke="#ffe9ae" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="71" cy="83.4" r="2.2" fill="#fff3c4" />
        </g>
        <rect x="31" y="129" width="62" height="6" rx="2" fill="#8f5e36" />
        <text x="62" y="68" textAnchor="middle" className="hq-label">
          ЖЕЛАНИЯ
        </text>
        {promised ? (
          <g transform="translate(90 92)" className="hq-badge">
            <circle r="10" fill="#d29b22" />
            <text y="4" textAnchor="middle">
              {promised}
            </text>
          </g>
        ) : null}
      </g>

      <WallDecor has={has} />
      <FloorDecor has={has} />

      {/* the archive cabinet */}
      <g {...spot(`Архив дел${waiting ? `, ждёт: ${waiting}` : ""}`, () => onOpen("archive"), "archive")}>
        <ellipse cx="62" cy="316" rx="44" ry="8" fill="#000" opacity="0.35" />
        <rect x="30" y="156" width="64" height="160" fill="#56603f" />
        <rect x="30" y="156" width="64" height="7" fill="#76825a" />
        {[0, 1, 2].map((i) => (
          <g key={i} transform={`translate(34 ${168 + i * 49})`}>
            <rect width="56" height="44" rx="2" fill="#69754c" stroke="#3f472d" />
            <rect x="17" y="9" width="22" height="10" fill="#e9dfc2" />
            <rect x="20" y="28" width="16" height="4" rx="2" fill="#c7b476" />
          </g>
        ))}
        <text x="62" y="150" textAnchor="middle" className="hq-label">
          АРХИВ
        </text>
        {waiting ? (
          <g transform="translate(92 158)" className="hq-badge">
            <circle r="11" fill="#dc2630" />
            <text y="4" textAnchor="middle">
              {waiting}
            </text>
          </g>
        ) : null}
      </g>

      {/* the glass door of the accounting office */}
      <g {...spot("Бухгалтерия", () => onOpen("office"), "office")}>
        <rect x="298" y="112" width="62" height="189" fill="#4a3322" />
        <rect x="304" y="119" width="50" height="174" fill="#a9cfd2" opacity="0.85" />
        <path d="M308 190L346 124M312 252L352 182" stroke="#fff" strokeWidth="5" opacity="0.35" />
        <path d="M313 293V250Q329 226 345 250V293Z" fill="#35525a" opacity="0.4" />
        <rect x="307" y="142" width="44" height="30" fill="#f1e7c9" />
        <text x="329" y="155" textAnchor="middle" className="hq-sign">
          БУХГАЛ-
        </text>
        <text x="329" y="166" textAnchor="middle" className="hq-sign">
          ТЕРИЯ
        </text>
        <circle cx="311" cy="208" r="3.5" fill="#d8b45a" />
        {hq.bills.length ? (
          <g transform="translate(304 120)" className="hq-badge">
            <circle r="11" fill="#dc2630" />
            <text y="4" textAnchor="middle">
              !
            </text>
          </g>
        ) : null}
        {hq.tray ? (
          <g transform="translate(354 120)" className="hq-badge">
            <circle r="11" fill="#d29b22" />
            <text y="4" textAnchor="middle">
              зв
            </text>
          </g>
        ) : null}
      </g>

      {/* her desk: the farthest back, before the fireplace, with an aisle down to the boss */}
      <HerDesk tickets={promised} />

      {!demo && readCoup().pinned ? <Trophy ally={Boolean(readCoup().ally)} /> : null}

      {/* four desks of the workers */}
      {DESKS.map((place, desk) => {
        const worker = hq.staff.find((w) => w.desk === desk);
        const gnome = worker ? (demo?.gnome ?? gnomeById(worker.id)) : undefined;
        const busy = worker ? jobOf(hq, worker.id) : undefined;
        const strike = worker ? onStrike(worker.paidDay) : false;
        // unmasked: his chair is empty and a wanted card lies on the desk until the coup is over
        const run = !demo && worker ? isUnderground(worker.id) : false;
        const locked = !gnome && !hq.desks.includes(desk);
        // in the lessons they are never ready: there it is told what the sign will look like
        const ready = locked && !demo && chapterDone(hq, deskRules[desk].chapter);
        const label = run ? `${gnome?.name}: ${coup.run.stamp}` : gnome ? `Стол занят: ${gnome.name}` : locked ? "Стол под чехлом" : "Свободный стол";
        return (
          <g
            key={desk}
            transform={`translate(${place.x} ${place.y}) scale(${place.s})`}
            {...spot(label, () => onOpen({ desk }), locked ? "locked" : "desk")}
          >
            <ellipse cx="0" cy="54" rx="66" ry="9" fill="#000" opacity="0.3" />
            {gnome && !run ? (
              <g transform="translate(0 -2)">
                <Gnome color={gnome.color} emoji={gnome.emoji} mood={strike ? "strike" : busy ? "work" : undefined} />
              </g>
            ) : locked ? null : (
              <Chair />
            )}
            <Desk />
            {locked ? (
              <>
                <Covered />
                <g className={`hq-lock${ready ? " is-ready" : ""}`}>
                  <rect x="-40" y="-40" width="80" height="18" rx="9" />
                  <text y="-27" textAnchor="middle">
                    {ready ? "открыть !" : `после гл. ${deskRules[desk].chapter}`}
                  </text>
                </g>
              </>
            ) : null}
            {gnome ? (
              <>
                <Lamp />
                <rect x="-44" y="9" width="88" height="18" rx="2" fill="#efe4c4" />
                <text y="22" textAnchor="middle" className="hq-plate">
                  {gnome.name.slice(0, 15)}
                </text>
              </>
            ) : null}
            {!gnome && !locked ? (
              <g className="hq-free">
                <rect x="-24" y="10" width="48" height="16" rx="8" fill="none" stroke="#f1e7c9" strokeDasharray="4 3" />
                <text y="21" textAnchor="middle">
                  пусто
                </text>
              </g>
            ) : null}
            {run ? (
              <g transform="translate(0 -12) rotate(-6)">
                <rect x="-36" y="-30" width="72" height="50" rx="3" fill="#f4ecd8" stroke="#3a2a1d" />
                <g transform="translate(0 -12) scale(.6)">
                  <MarkArt />
                </g>
                <text y="14" textAnchor="middle" fill="#b3131f" fontSize="12" fontWeight="800">
                  {coup.run.stamp.toUpperCase()}
                </text>
              </g>
            ) : null}
            {busy ? (
              <g className="hq-paper">
                <rect x="-13" y="-9" width="26" height="7" fill="#f6efdc" />
                <text x="30" y="-18" fontSize="15">
                  🔍
                </text>
              </g>
            ) : null}
            {strike ? (
              <text x="34" y="-20" fontSize="17">
                💢
              </text>
            ) : null}
          </g>
        );
      })}

      {/* the boss, the farthest from the board */}
      <g transform="translate(195 575) scale(0.9)" {...spot(hq.boss ? boss.name : "Стол начальника", () => onOpen("boss"), "boss")}>
        <ellipse cx="0" cy="54" rx="88" ry="10" fill="#000" opacity="0.32" />
        {hq.boss ? (
          <g transform="translate(0 -2) scale(1.18)">
            <Gnome color={boss.color} emoji={boss.emoji} mood={jobOf(hq, BOSS) ? "work" : undefined} />
          </g>
        ) : (
          <Chair />
        )}
        <Desk wide />
        <path d="M-58-8h20l-4-12h-12z" fill="#2f5c4a" />
        <circle cx="52" cy="-10" r="6" fill="#a4282f" />
        <rect x="-58" y="9" width="116" height="18" rx="2" fill="#d8b45a" />
        <text y="22" textAnchor="middle" className="hq-plate">
          {hq.boss ? boss.name : "начальник"}
        </text>
        {meeting ? (
          <g transform="translate(34 -64)" className="hq-badge">
            <circle r="13" fill="#7d4f9e" />
            <text y="5" textAnchor="middle">
              !
            </text>
          </g>
        ) : null}
      </g>
      <FrontDecor has={has} />
      {dark(hq) ? <rect className="hq-dark" y="-10" width="390" height="700" pointerEvents="none" /> : null}
      {demo ? null : <RebelMark place="hq" at="translate(150 256) rotate(-12) scale(.85)" />}
    </svg>
  );
}
