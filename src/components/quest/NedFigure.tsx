import { questNed } from "../../config/questNed";
import "../../styles/quest-bureau-ned.css";

/** Pan Ned himself: the same face on the bench, standing up and in the lessons. */

export type NedMood = "calm" | "think" | "glad" | "sad";

const brows: Record<NedMood, string> = {
  calm: "M24 32q4.500-4 9-.500M39 31.500q4.500-3.500 9 .500",
  think: "M24 32q4.500-2 9 .500M39 28.500q4.500-4 9 0",
  glad: "M24 31q4.500-4.500 9-1M39 30q4.500-3.500 9 1",
  sad: "M24 32.500q4-1 9-4M39 28.500q5 3 9 4",
};
const mouths: Record<NedMood, string> = {
  calm: "M31 50q5 3.500 10 0",
  think: "M32 51q4-.500 8-1.500",
  glad: "M30 49q6 7 12 0",
  sad: "M31 52q5-3.500 10 0",
};

/** Drawn around the point (36, 35). */
export function NedHead({ mood = "calm" }: { mood?: NedMood }) {
  return (
    <g>
      <ellipse cx="19.500" cy="37" rx="3" ry="5" fill="#e2b898" /><ellipse cx="52.500" cy="37" rx="3" ry="5" fill="#e2b898" />
      <path d="M20 33C20 18 28 13 36 13s16 5 16 20c0 13-7 23-16 23S20 46 20 33z" fill="#ecc9ab" />
      <path d="M46 16c5 4 6 10 6 17 0 13-7 23-16 23 9-5 13-18 10-40z" fill="#dfb795" opacity=".7" />
      <path d="M18 33C14 12 26 5 37 6c13 0 20 9 17 27-2-7-4-12-9-14-9 1-17 0-21 4-3 3-4 6-6 10z" fill="#eef0f2" />
      <path d="M24 17q8-7 18-5M21 25q3-6 8-7M50 21q-2-5-7-8" fill="none" stroke="#cdd2d8" strokeWidth="1.500" strokeLinecap="round" />
      <path d="M29 24.500q7-2 14 0M31 27.500q5-1.300 10 0" fill="none" stroke="#d3a685" strokeWidth="1" strokeLinecap="round" />
      <path d={brows[mood]} fill="none" stroke="#c7ccd2" strokeWidth="3" strokeLinecap="round" />
      <g className="bs-eyes">
        {mood === "glad" ? (
          <path d="M25 38q4-4 8 0M39 38q4-4 8 0" fill="none" stroke="#5a463b" strokeWidth="1.600" strokeLinecap="round" />
        ) : (
          <>
            <path d="M25.500 37q3.500-2.600 7 0-3.500 2-7 0zM39.500 37q3.500-2.600 7 0-3.500 2-7 0z" fill="#fff" />
            {/* while he thinks, he looks down at the bones */}
            <g transform={mood === "think" ? "translate(0 .8)" : undefined}>
              <circle cx="29.200" cy="36.800" r="1.600" fill="#3f5a6b" /><circle cx="43.200" cy="36.800" r="1.600" fill="#3f5a6b" />
            </g>
            <path d="M25 37q4-3.200 8 0M39 37q4-3.200 8 0" fill="none" stroke="#5a463b" strokeWidth="1.300" strokeLinecap="round" />
          </>
        )}
      </g>
      <path d="M26 41q3 1.600 6 0M40 41q3 1.600 6 0M23 38l-2.500-1.500M23.500 40.500l-2 .500M49 38l2.500-1.500M48.500 40.500l2 .500" fill="none" stroke="#c99a78" strokeWidth="1" strokeLinecap="round" />
      <path d="M36 35q-4.500 8 .500 8.500" fill="none" stroke="#c08e6c" strokeWidth="1.500" strokeLinecap="round" />
      <ellipse cx="25.500" cy="44" rx="3" ry="2" fill="#e2a587" opacity=".6" /><ellipse cx="46.500" cy="44" rx="3" ry="2" fill="#e2a587" opacity=".6" />
      <path d={mouths[mood]} fill="none" stroke="#a86a55" strokeWidth="1.800" strokeLinecap="round" />
      <path d="M36 45q-5-2.500-10 3 5 2.500 10-.500 5 3 10 .500-5-5.500-10-3z" fill="#eef0f2" />
      <path d="M29 48q3-1 6-1.500M43 48q-3-1-6-1.500" fill="none" stroke="#cdd2d8" strokeWidth="1" />
    </g>
  );
}

const jacket = "#6f7480";

/** On the bench, under a plaid, with a bone in his hand. */
function Sitting({ mood }: { mood: NedMood }) {
  return (
    <g>
      <path d="M136 150h24v32h-13v-20h-11zM164 150h20v32h-13v-22z" fill="#4a4e57" />
      <path d="M141 181h21q3 0 3 5h-24zM166 181h20q3 0 3 5h-23z" fill="#2c2f34" />
      <g className="bu-breath">
        <path d="M126 154c-3-34 4-56 16-61h30c13 5 19 27 17 61z" fill={jacket} />
        <path d="M150 92l8 26 8-26z" fill="#eceae4" />
        <path d="M157 100l-3 6 4 14 4-14-3-6z" fill="#5a3f4c" />
        <path d="M150 91l-8 6 9 14 2-4 5 16zM166 91l8 6-9 14-2-4-5 16z" fill="#80858f" />
        {/* one button is not like the others */}
        <circle cx="158" cy="129" r="2.800" fill="#a7abb3" />
        <circle cx="158" cy="139" r="3.600" fill="#e98a2b" />
      </g>
      <path d="M120 146q40-12 78 0l5 24q-44 9-88 0z" fill="#8c3f46" />
      <path d="M136 142l-4 30M158 140v34M180 142l4 30M118 156q42-10 82 0M116 165q44-9 86 0" stroke="#e8d8b4" strokeWidth="2" fill="none" opacity=".75" />
      <path d="M131 108q-14 22-3 39l16 2" fill="none" stroke="#646975" strokeWidth="12" strokeLinecap="round" />
      <circle cx="145" cy="149" r="6" fill="#e8c3a4" />
      <g className={mood === "think" ? "bu-hand-think" : "bu-hand-tap"}>
        <path d="M184 108q13 20 3 34l-13 1" fill="none" stroke="#646975" strokeWidth="12" strokeLinecap="round" />
        {/* a domino, not anything else: two halves and pips */}
        <g transform="rotate(-10 169 131)">
          <rect x="162" y="118" width="15" height="28" rx="3" fill="#fdfcf7" stroke="#2c2f34" strokeWidth="1.600" />
          <path d="M164 132h11" stroke="#2c2f34" />
          <g fill="#2c2f34">
            <circle cx="166" cy="122" r="1.700" /><circle cx="169.500" cy="125" r="1.700" /><circle cx="173" cy="128" r="1.700" />
            <circle cx="166" cy="136" r="1.700" /><circle cx="173" cy="142" r="1.700" />
          </g>
        </g>
        <circle cx="171" cy="144" r="6" fill="#e8c3a4" />
      </g>
      <g className="bu-head">
        <path d="M150 84h16v11q-8 7-16 0z" fill="#d9b091" />
        <g transform="translate(122 33)">
          <NedHead mood={mood} />
        </g>
      </g>
    </g>
  );
}

/** Five has struck: he gets up, tall, and walks off along the river. */
function Leaving() {
  return (
    <g className="bu-leaving">
      <g className="bu-step">
        <path d="M146 128l-6 54h12l8-52zM160 128l10 54h12l-8-56z" fill="#4a4e57" />
        <path d="M137 181h17q3 0 3 5h-21zM170 181h17q3 0 3 5h-21z" fill="#2c2f34" />
        <path d="M136 134c-2-32 4-52 14-57h18c11 4 17 25 15 57z" fill={jacket} />
        <path d="M152 76l7 22 7-22z" fill="#eceae4" />
        <circle cx="159" cy="112" r="3.400" fill="#e98a2b" />
        <path d="M140 92q-10 20-6 42M178 92q10 20 6 42" fill="none" stroke="#646975" strokeWidth="10" strokeLinecap="round" />
        <path d="M151 68h16v11q-8 7-16 0z" fill="#d9b091" />
        <g transform="translate(123 17)">
          <NedHead />
        </g>
      </g>
    </g>
  );
}

const Duck = ({ x, y, late }: { x: number; y: number; late?: boolean }) => (
  <g transform={`translate(${x} ${y})`}>
    <g className={late ? "bu-duck is-late" : "bu-duck"}>
      <ellipse cx="0" cy="0" rx="9" ry="5" fill="#59606b" />
      <circle cx="8" cy="-6" r="4" fill="#3d4b45" />
      <path d="M11.500-6l5 1-5 2z" fill="#e0a33a" />
      <path d="M-12 4h26" stroke="#c4cbd3" strokeWidth="1.500" opacity=".7" />
    </g>
  </g>
);

const snowing = () => [11, 0, 1].includes(new Date().getMonth());

/** The bench by the river in the grey city; after five only the box and a note are left. */
export function Bench({ here, mood = "calm", leaving, board }: { here: boolean; mood?: NedMood; leaving?: boolean; board?: boolean }) {
  const day = here || leaving;
  return (
    <svg className="bu-bench" viewBox="0 0 360 200" role="img" aria-label={here ? `${questNed.title}, ${questNed.place}` : questNed.place}>
      <rect width="360" height="200" fill={day ? "#b9bdc4" : "#5d626b"} />
      <g fill={day ? "#a3a8b0" : "#4d525a"}>
        <path d="M0 92V58h26V40l10-14 10 14v18h30V48h34v44zM214 92V54h22l13-18 13 18h26V44h12V22l6-14 6 14v22h12v14h36v34z" />
      </g>
      <rect y="92" width="360" height="34" fill={day ? "#8e98a5" : "#444b56"} />
      <path className="bu-water" d="M20 102h46M96 114h60M214 104h52M296 116h40" stroke="#c4cbd3" strokeWidth="2" opacity=".6" />
      <Duck x={52} y={112} />
      <Duck x={322} y={106} late />
      <path d="M0 126h360v74H0z" fill={day ? "#dfe1e4" : "#7d828a"} />
      <path d="M0 126h360v6H0z" fill="#6d7178" />
      <ellipse cx="180" cy="184" rx="118" ry="8" opacity=".18" />
      {day ? null : <path d="M298 62h24l34 122h-92z" fill="#ffd27a" opacity=".16" />}
      <path d="M310 184V62" stroke="#4b4f56" strokeWidth="5" />
      <path d="M298 62h24l-5-18h-14z" fill={day ? "#d9dadb" : "#ffd27a"} stroke="#4b4f56" strokeWidth="3" />
      <path d="M78 116h204v9H78zM78 130h204v9H78z" fill="#7b5a41" />
      <path d="M72 152h216v10H72z" fill="#8d6a4d" />
      <path d="M88 116v68M272 116v68" stroke="#3f444c" strokeWidth="7" />
      {/* the thermos and a cup that steams */}
      <g>
        <path d="M96 130h13v22H96z" fill="#3f6658" /><path d="M98 124h9v6h-9z" fill="#c4cbd3" />
        <path d="M113 143h11v9h-11z" fill="#eceae4" />
        {here ? <path className="bu-steam" d="M116 140q-4-5 0-9t0-9M121 140q4-5 0-9t0-9" fill="none" stroke="#fff" strokeWidth="1.800" strokeLinecap="round" /> : null}
      </g>
      {/* the note lies under the box */}
      {day ? null : <path d="M202 147l58-3 3 10-59 2z" fill="#fff3d2" stroke="#8b8f96" />}
      <path d="M212 136h44v14h-44z" fill="#a5492f" />
      <path d="M212 136h44v4h-44z" fill="#7e3522" />
      {/* the game that waits for her */}
      {board ? (
        <g fill="#fdfcf7" stroke="#2c2f34">
          <rect x="222" y="152" width="13" height="6" rx="1" /><rect x="236" y="152" width="13" height="6" rx="1" /><rect x="250" y="152" width="6" height="10" rx="1" />
        </g>
      ) : null}
      {leaving ? <Leaving /> : here ? <Sitting mood={mood} /> : null}
      {snowing() ? (
        <g className="bu-snow" fill="#fff">
          {[14, 47, 83, 118, 149, 187, 222, 259, 291, 338].map((x, i) => (
            <circle key={x} cx={x} cy="-6" r={i % 3 ? 1.6 : 2.4} style={{ animationDelay: `${-i * 1.3}s`, animationDuration: `${7 + (i % 4)}s` }} />
          ))}
        </g>
      ) : null}
    </svg>
  );
}
