import type { InterrogationScene } from "../../config/questMarket";

const WINDOWS: [number, number][] = [
  [22, 372], [40, 396], [84, 360], [102, 388], [262, 366], [282, 392], [322, 356], [338, 384],
];

function Roof() {
  return (
    <>
      <rect width="360" height="640" fill="url(#in-night)" />
      <circle cx="282" cy="96" r="34" fill="#f6e7bd" />
      <circle cx="270" cy="88" r="7" fill="#e2cf9d" opacity=".6" />
      <g fill="#fff" opacity=".8">
        <circle cx="40" cy="150" r="1.500" />
        <circle cx="96" cy="120" r="1" />
        <circle cx="150" cy="52" r="1.400" />
        <circle cx="206" cy="132" r="1" />
        <circle cx="330" cy="170" r="1.300" />
        <circle cx="58" cy="190" r="1" />
      </g>
      {/* the square below: gables and the town hall */}
      <path
        d="M0 440V330l14-16 14 16v10h14v-22l16-18 16 18v20h12v-34l14-14 14 14v40h26v-96l8-40 8 40v96h28v-30h16v-12l16-16 16 16v20h16v-26l18-18 18 18v28h14v-20l14-14 14 14v120z"
        fill="#141a33"
      />
      <g fill="#ffd98a">
        {WINDOWS.map(([x, y]) => (
          <rect key={x} x={x} y={y} width="5" height="8" rx="1" />
        ))}
        <circle cx="148" cy="290" r="5" />
      </g>
      {/* the roof they sit on */}
      <path d="M-10 640V470L180 408l190 62v170z" fill="#5a2c2a" />
      <path
        d="M-10 500l190-62 190 62M-10 532l190-62 190 62M-10 564l190-62 190 62M-10 596l190-62 190 62"
        fill="none"
        stroke="#3f1d1d"
        strokeWidth="5"
      />
      <path d="M134 452h92v60h-92z" fill="#6d3b34" />
      <path d="M126 440h108v14H126z" fill="#85493f" />
    </>
  );
}

function Bridge() {
  return (
    <>
      <rect width="360" height="640" fill="#0f1822" />
      {/* the river behind the arch */}
      <path d="M40 450V270C40 110 320 110 320 270v180z" fill="#22384c" />
      <path d="M40 360h280v90H40z" fill="#182b3b" />
      <path
        d="M60 376h60M150 390h90M70 408h44M220 372h70M190 420h96"
        stroke="#8fb3c7"
        strokeOpacity=".4"
        strokeWidth="2"
      />
      <circle cx="262" cy="236" r="16" fill="#f0e2ba" opacity=".85" />
      <path d="M252 366h22M256 380h14" stroke="#f0e2ba" strokeOpacity=".6" strokeWidth="3" />
      {/* stones of the arch */}
      <path d="M22 460V270C22 84 338 84 338 270v190" fill="none" stroke="#3a4652" strokeWidth="36" />
      <path
        d="M22 460V270C22 84 338 84 338 270v190"
        fill="none"
        stroke="#0f1822"
        strokeWidth="38"
        strokeDasharray="3 30"
      />
      <path d="M0 450h360v190H0z" fill="#2a333c" />
      <path
        d="M0 484h360M0 528h360M60 450v34M170 450v34M282 450v34M110 484v44M230 484v44"
        stroke="#1a2129"
        strokeWidth="3"
      />
      <ellipse cx="84" cy="506" rx="46" ry="8" fill="#41586a" />
      <path d="M128 448h104v60H128z" fill="#6b4c2e" />
      <path d="M128 466h104M128 488h104" stroke="#4a331d" strokeWidth="3" />
      <g className="in-drops" fill="#a9cadb">
        <path d="M84 150q4 7 0 10-4-3 0-10z" />
        <path d="M300 190q4 7 0 10-4-3 0-10z" />
      </g>
    </>
  );
}

/** Bronze gnome with a notebook; his eyes run around while he dodges. */
function Gnome() {
  return (
    <g transform="translate(180 448)">
      <ellipse cx="0" cy="0" rx="46" ry="7" fill="#000" opacity=".35" />
      <path d="M-34-2c-4-46 6-68 34-68s38 22 34 68z" fill="#8a6434" />
      <path d="M-34-30c8 6 60 6 68 0l1 9c-14 6-56 6-70 0z" fill="#5f4322" />
      <path d="M-36 0c0-12 30-12 30 0zM6 0c0-12 30-12 30 0z" fill="#4b3419" />
      <path d="M-30-82C-26-124 0-146 22-156c2 18 8 46 8 74z" fill="#a8742f" />
      <path d="M-30-84c18 7 42 7 60 0v8c-18 6-42 6-60 0z" fill="#7d5422" />
      <circle cy="-72" r="23" fill="#cf9f62" />
      <path d="M-25-68c0 46 50 46 50 0-6 9-15 5-25 5s-19 4-25-5z" fill="#e8d8b5" />
      <circle cy="-66" r="6.500" fill="#b97f45" />
      <g fill="#fff">
        <ellipse cx="-9" cy="-76" rx="5.500" ry="5" />
        <ellipse cx="9" cy="-76" rx="5.500" ry="5" />
      </g>
      <g className="in-eyes" fill="#2c1c0c">
        <circle cx="-9" cy="-76" r="2.600" />
        <circle cx="9" cy="-76" r="2.600" />
      </g>
      <path
        d="M-15-84l11 2M15-84l-11 2"
        stroke="#7d5422"
        strokeWidth="2.500"
        strokeLinecap="round"
      />
      <path d="M-5-54q5 3 10 0" stroke="#8a5a34" strokeWidth="2" fill="none" strokeLinecap="round" />
      {/* notebook and pencil */}
      <path d="M8-34l22-5 4 20-22 5z" fill="#f3ead2" stroke="#4b3419" strokeWidth="1.500" />
      <path d="M13-29l13-3M14-24l13-3" stroke="#9b8a68" strokeWidth="1.500" />
      <path
        d="M-26-40c10 12 24 16 34 12"
        fill="none"
        stroke="#8a6434"
        strokeWidth="9"
        strokeLinecap="round"
      />
      <path d="M4-24l12-12" stroke="#d8b04a" strokeWidth="3" strokeLinecap="round" />
    </g>
  );
}

type Props = { scene: InterrogationScene; withGnome?: boolean };

export function InterrogationArt({ scene, withGnome = true }: Props) {
  return (
    <svg
      className="in-art"
      viewBox={withGnome ? "0 52 360 452" : "0 0 360 640"}
      preserveAspectRatio={withGnome ? "xMidYMax slice" : "xMidYMid slice"}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="in-night" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0c1230" />
          <stop offset=".7" stopColor="#3a3560" />
        </linearGradient>
        <linearGradient id="in-light" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffe9a8" stopOpacity=".55" />
          <stop offset="1" stopColor="#ffe9a8" stopOpacity=".08" />
        </linearGradient>
      </defs>
      {scene === "roof" ? <Roof /> : <Bridge />}
      {withGnome ? (
        <>
          <Gnome />
          <g className="in-lamp">
            <path d="M180 -300V168" stroke="#0a0d12" strokeWidth="3" />
            <path d="M166 196L70 460h220L194 196z" fill="url(#in-light)" />
            <path d="M156 198c2-22 12-32 24-32s22 10 24 32z" fill="#161b22" />
            <ellipse cx="180" cy="198" rx="15" ry="5" fill="#fff3c4" />
          </g>
        </>
      ) : null}
    </svg>
  );
}
