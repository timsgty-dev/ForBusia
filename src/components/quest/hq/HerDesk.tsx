import { useState } from "react";

const PAW = "M0 3q9 1 8 7q-2 4-8 1q-6 3-8-1q-1-6 8-7ZM-10 1a3 3.6 0 1 0 .1 0ZM-4-5a3 3.8 0 1 0 .1 0ZM4-5a3 3.8 0 1 0 .1 0ZM10 1a3 3.6 0 1 0 .1 0Z";

/** Her own desk, the largest in the room. A tap puts the lamp out and lights it again. */
export function HerDesk({ tickets }: { tickets: number }) {
  const [lit, setLit] = useState(true);
  const toggle = () => setLit(!lit);
  return (
    <g
      className="hq-spot"
      transform="translate(195 402) scale(0.88)"
      role="button"
      tabIndex={0}
      aria-label="Твой стол: лампа"
      aria-pressed={lit}
      onClick={toggle}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          toggle();
        }
      }}
    >
      <ellipse cy="55" rx="92" ry="10" fill="#000" opacity="0.32" />

      {/* a high velvet armchair */}
      <path d="M-28-6V-58Q-30-84 0-86Q30-84 28-58V-6Z" fill="#7a2636" stroke="#4d2f1a" strokeWidth="5" />
      <path d="M-18-12V-58Q-18-74 0-75Q18-74 18-58V-12" fill="none" stroke="#a4384a" strokeWidth="3" />
      {[[-10, -60], [10, -60], [0, -50], [-10, -40], [10, -40], [0, -30]].map(([x, y]) => (
        <circle key={`${x}${y}`} cx={x} cy={y} r="1.8" fill="#e2c88a" />
      ))}
      <path d="M0-99l3.5 7.5 8 .8-6 5.4 1.8 8-7.3-4.2-7.3 4.2 1.8-8-6-5.4 8-.8Z" fill="#d8b45a" />

      {/* legs, the body with drawers and carving */}
      {[-76, 68].map((x) => (
        <path key={x} d={`M${x} 40h8q3 5-1 9q4 3 0 7h-6q-4-4 0-7q-4-4-1-9Z`} fill="#4d2f1a" />
      ))}
      <path d="M-80 2H80L75 42H-75Z" fill="#6d4426" />
      <path d="M-80 2H80L79 7H-79Z" fill="#4d2f1a" opacity="0.55" />
      {[-72, 36].map((x) => (
        <g key={x}>
          {[9, 24].map((y) => (
            <g key={y}>
              <rect x={x} y={y} width="36" height="13" rx="2" fill="#7b4f2c" stroke="#c89460" strokeWidth="0.8" />
              <path d={`M${x + 13} ${y + 6}q5 5 10 0`} fill="none" stroke="#e2c88a" strokeWidth="2" strokeLinecap="round" />
            </g>
          ))}
        </g>
      ))}
      <rect x="-31" y="8" width="62" height="30" rx="4" fill="#7b4f2c" stroke="#d8b45a" />
      <path d={PAW} transform="translate(0 17) scale(0.62)" fill="#e2c88a" />
      <rect x="-30" y="27" width="60" height="10" rx="2" fill="#d8b45a" />
      <text y="34.5" textAnchor="middle" className="hq-her-plate">
        СЛЕДОВАТЕЛЬ
      </text>

      {/* the top: thick wood, a brass rim and a green blotter */}
      <path d="M-87-10H87L81 3H-81Z" fill="#a8713f" />
      <path d="M-87-10H87" stroke="#e2b176" strokeWidth="2.4" />
      <path d="M-81 3H81" stroke="#d8b45a" strokeWidth="1.4" />
      <path d="M-30-8H30L33 1H-33Z" fill="#2f5c4a" />

      {/* the open notebook and a pencil */}
      <path d="M-22-8Q-11-13 0-8Q11-13 22-8L24-1Q12-5 0-1Q-12-5-24-1Z" fill="#f6efdc" />
      <path d="M0-8V-1M-18-6l13-1M-19-4l14-1M5-7l13 1M5-5l14 1" stroke="#a8925f" strokeWidth="0.6" />
      <path d="M26-2l14-9" stroke="#e9a13a" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M40-11l3-2" stroke="#3a2a1d" strokeWidth="1.4" />

      {/* golden tickets of the wishes she has caught */}
      {Array.from({ length: Math.min(tickets, 3) }, (_, i) => (
        <rect key={i} x={-34 + i * 3} y={-6 - i * 2} width="17" height="7" rx="1" fill="#f7d77e" stroke="#a97a1f" strokeWidth="0.7" transform={`rotate(${-12 + i * 9} -26 -3)`} />
      ))}

      {/* the magnifying glass */}
      <circle cx="-43" cy="-7" r="7" fill="#bfe0ee" fillOpacity="0.55" stroke="#d8b45a" strokeWidth="2.4" />
      <path d="M-38-3l8 6" stroke="#4d2f1a" strokeWidth="3.4" strokeLinecap="round" />
      <path className="hq-twinkle" d="M-46-11q2-2 5-1" fill="none" stroke="#fff" strokeWidth="1.4" />

      {/* a banker's lamp */}
      {lit ? (
        <g pointerEvents="none">
          <ellipse cx="-62" cy="-5" rx="27" ry="7" fill="#ffe2a0" opacity="0.6" />
          <circle cx="-62" cy="-30" r="34" fill="url(#hq-light)" />
        </g>
      ) : null}
      <ellipse cx="-66" cy="-8" rx="11" ry="3" fill="#b88a3a" />
      <path d="M-66-8V-30Q-66-36-60-36" fill="none" stroke="#d8b45a" strokeWidth="2.6" />
      <path d="M-76-31Q-74-44-60-44Q-46-44-44-31Z" fill="#2f7a5c" />
      <path d="M-76-31H-44" stroke="#d8b45a" strokeWidth="2" />
      <ellipse cx="-60" cy="-30" rx="12" ry="2.4" fill={lit ? "#fff3c4" : "#3a3632"} />
      <path d="M-49-31v10" stroke="#d8b45a" strokeWidth="0.8" />
      <circle cx="-49" cy="-20" r="1.6" fill="#d8b45a" />

      {/* a photo with a heart, a cup, a rose and a quill */}
      <g transform="translate(34 -22) rotate(5)">
        <rect x="-9" y="-12" width="18" height="21" rx="2" fill="#d8b45a" />
        <rect x="-6" y="-9" width="12" height="15" fill="#f6efdc" />
        <path d="M0 3q-7-5-4.5-8q2.5-2.5 4.5 1q2-3.5 4.5-1q2.5 3-4.5 8Z" fill="#c81e2a" />
      </g>
      <g transform="translate(53 -9)">
        <ellipse cy="5" rx="11" ry="2.6" fill="#e9e4d4" />
        <path d="M-7-7H7Q7 5 0 5Q-7 5-7-7Z" fill="#fff8ee" />
        <path d="M7-4q6 0 4 4q-2 3-5 2" fill="none" stroke="#fff8ee" strokeWidth="2" />
        <path d="M-6-2H6" stroke="#e8708a" strokeWidth="2" />
        {[0, 1].map((i) => (
          <path key={i} className="hq-steam" d={`M${-3 + i * 6}-10q-4-5 0-9t0-9`} fill="none" stroke="#fff" strokeWidth="1.3" style={{ animationDelay: `${i * 0.9}s` }} />
        ))}
      </g>
      <g transform="translate(73 -9)">
        <path d="M0-6Q-3-20 1-30M-1-18q-9-1-10-7q8-1 10 7M0-14q8 0 10-6q-8-1-10 6" fill="#4f8a5c" stroke="#3f7a4f" strokeWidth="1.4" />
        <circle cx="1" cy="-32" r="6.5" fill="#c8334a" />
        <path d="M-2-33q3-4 6 0q-2 4-5 2q0-2 2-2" fill="none" stroke="#f08a9a" strokeWidth="1" />
        <path d="M-6-8Q-9 4 0 4Q9 4 6-8Z" fill="#3f6fae" />
        <path d="M-4-4q-1 4 2 6" fill="none" stroke="#9fc0ee" strokeWidth="1.2" />
      </g>
      <rect x="15" y="-13" width="9" height="8" rx="2" fill="#1b2250" />
      <path d="M20-13Q22-30 32-38Q32-26 22-17Z" fill="#f1e7c9" />
      <path d="M20-13L30-34" stroke="#a8925f" strokeWidth="0.7" />
    </g>
  );
}
