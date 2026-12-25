// Draws the logo options of «Бюро Скуки»: docs/quest/boredom-logos.html and docs/quest/boredom-logos/*.svg
import { mkdirSync, writeFileSync } from 'node:fs'
import { logos1984, style1984 } from './boredom-1984.mjs'

const T = Math.PI * 2
const f = (n) => n.toFixed(1)
const at = (cx, cy, r, a) => `${f(cx + r * Math.cos(a))} ${f(cy + r * Math.sin(a))}`
const range = (n) => Array.from({ length: n }, (_, i) => i)
const circlePath = (id, cx, cy, r) => `<path id="${id}" d="M${cx - r} ${cy}a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0" fill="none"/>`
const sector = (cx, cy, r1, r2, a, b) => `M${at(cx, cy, r1, a)}L${at(cx, cy, r2, a)}A${r2} ${r2} 0 0 1 ${at(cx, cy, r2, b)}L${at(cx, cy, r1, b)}A${r1} ${r1} 0 0 0 ${at(cx, cy, r1, a)}Z`
const SANS = `font-family="Bahnschrift, 'Arial Narrow', Arial, sans-serif" font-weight="700"`
const SERIF = `font-family="Georgia, 'Times New Roman', serif" font-weight="700"`
const bowler = (x, y, s, fill, band) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-46 0C-50-62-28-78 0-78S50-62 46 0Z" fill="${fill}"/><path d="M-47-17Q0-6 47-17L46 0H-46Z" fill="${band}"/><path d="M-82-10C-70 0-40-3 0-3S70 0 82-10C80 10 50 15 0 15S-80 10-82-10Z" fill="${fill}"/></g>`

function hatch() {
  const [hx, hy, x, y] = [322, 362, 280, 250]
  const blocks = [[44, 64, 10], [69, 89, 16], [94, 114, 22]].flatMap(([r1, r2, n], k) => range(n).map((i) => {
    const gap = 2.4 / r1, a = (i / n) * T + k * 0.12 + gap, b = a + T / n - 2 * gap
    return sector(x, y, r1, r2, a, b)
  })).join('')
  const scales = range(24).flatMap((r) => range(20).map((c) => {
    const sx = 120 + c * 24 + (r % 2) * 12, sy = 224 + r * 14
    return `<path d="M${sx - 13} ${sy}Q${sx - 11} ${sy + 21} ${sx} ${sy + 23}Q${sx + 11} ${sy + 21} ${sx + 13} ${sy}Z"/>`
  })).reverse().join('')
  return `<defs>
<radialGradient id="h-bg" cy=".62"><stop stop-color="#343942"/><stop offset="1" stop-color="#111318"/></radialGradient>
<linearGradient id="h-iron" x2=".6" y2="1"><stop stop-color="#a9b0b9"/><stop offset=".5" stop-color="#6d747e"/><stop offset="1" stop-color="#3b4048"/></linearGradient>
<linearGradient id="h-lid" x2=".5" y2="1"><stop stop-color="#8b929c"/><stop offset="1" stop-color="#474d57"/></linearGradient>
<linearGradient id="h-edge" x2="0" y2="1"><stop offset=".62" stop-color="#ff9a2e" stop-opacity="0"/><stop offset="1" stop-color="#ffb55a"/></linearGradient>
<radialGradient id="h-scale" gradientUnits="userSpaceOnUse" cx="364" cy="474" r="170"><stop stop-color="#e0641a"/><stop offset=".55" stop-color="#7a2a14"/><stop offset="1" stop-color="#220d0c"/></radialGradient>
<radialGradient id="h-iris"><stop stop-color="#fff3a8"/><stop offset=".5" stop-color="#ffc02e"/><stop offset="1" stop-color="#f06a10"/></radialGradient>
<radialGradient id="h-glow"><stop stop-color="#ff8a1f" stop-opacity=".6"/><stop offset="1" stop-color="#ff8a1f" stop-opacity="0"/></radialGradient>
<clipPath id="h-hole"><circle cx="${hx}" cy="${hy}" r="175"/></clipPath>
<clipPath id="h-eye"><path d="M-72 4Q-30-42 14-36Q52-30 76-4Q38 36-4 36Q-44 34-72 4Z"/></clipPath>
${circlePath('h-ring', x, y, 129)}</defs>
<rect width="600" height="600" fill="url(#h-bg)"/>
<circle class="glow" cx="364" cy="484" r="210" fill="url(#h-glow)"/>
<circle cx="${hx}" cy="${hy}" r="200" fill="url(#h-iron)"/><circle cx="${hx}" cy="${hy}" r="184" fill="#24272d"/>
${range(28).map((i) => `<circle cx="${f(hx + 192 * Math.cos(i / 28 * T))}" cy="${f(hy + 192 * Math.sin(i / 28 * T))}" r="3" fill="#2b2f36"/>`).join('')}
<g clip-path="url(#h-hole)"><rect width="600" height="600" fill="#1a0b0a"/>
<g fill="url(#h-scale)" stroke="#1d0a08" stroke-width="2">${scales}</g>
<g transform="translate(366 476) rotate(-14)"><path d="M-90 8Q-34-58 18-50Q66-42 96-8Q46 52-4 50Q-56 46-90 8Z" fill="#2a0d0a"/>
<g class="blink"><g clip-path="url(#h-eye)"><rect x="-80" y="-50" width="160" height="100" fill="#ffdf7a"/><circle cx="4" r="42" fill="url(#h-iris)"/>
<g stroke="#c94b0a" stroke-width="1.6" opacity=".7">${range(36).map((i) => `<path d="M${at(4, 0, 17, i / 36 * T)}L${at(4, 0, i % 2 ? 34 : 40, i / 36 * T)}"/>`).join('')}</g>
<path d="M4-40Q18 0 4 40Q-10 0 4-40Z" fill="#140605"/><ellipse cx="-9" cy="-15" rx="8" ry="6" fill="#fff"/></g></g></g>
<circle cx="${x + 6}" cy="${y + 16}" r="186" fill="#000" opacity=".5"/></g>
<circle cx="${x + 3}" cy="${y + 10}" r="178" fill="#1c1f25"/><circle cx="${x + 3}" cy="${y + 10}" r="177" fill="none" stroke="url(#h-edge)" stroke-width="4"/>
<circle cx="${x}" cy="${y}" r="178" fill="url(#h-iron)"/><circle cx="${x}" cy="${y}" r="166" fill="#343942"/><circle cx="${x}" cy="${y}" r="163" fill="url(#h-lid)"/><circle cx="${x}" cy="${y}" r="118" fill="#2d3139"/>
<path d="${blocks}" fill="#1b1e23" transform="translate(1.5 3)"/><path d="${blocks}" fill="url(#h-iron)"/>
<circle cx="${x}" cy="${y}" r="40" fill="#2d3139"/>${bowler(x, y + 13, 0.4, '#b4bbc4', '#2d3139')}
<g ${SANS} font-size="34" letter-spacing="3"><text fill="#1b1e23" transform="translate(1.5 3)"><textPath href="#h-ring" textLength="796">БЮРО СКУКИ ◆ НЕ БУДИТЬ ◆ </textPath></text><text fill="#e2e6eb"><textPath href="#h-ring" textLength="796">БЮРО СКУКИ ◆ НЕ БУДИТЬ ◆ </textPath></text></g>`
}

function faceless() {
  const hole = 'M300 224a43 43 0 0 1 27 76.500L346 372H254L273 300.500A43 43 0 0 1 300 224Z'
  return `<defs>
<linearGradient id="f-bg" x2="0" y2="1"><stop stop-color="#d9dcdf"/><stop offset="1" stop-color="#a5abb2"/></linearGradient>
<linearGradient id="f-coat" x2="0" y2="1"><stop stop-color="#4a5059"/><stop offset="1" stop-color="#2a2e35"/></linearGradient>
<linearGradient id="f-light" x2="0" y2="1"><stop stop-color="#ffe08a"/><stop offset="1" stop-color="#ff7d12"/></linearGradient>
<linearGradient id="f-beam" x2="0" y2="1"><stop stop-color="#ffa53a" stop-opacity=".85"/><stop offset="1" stop-color="#ff8a1f" stop-opacity="0"/></linearGradient>
<radialGradient id="f-glow"><stop stop-color="#ff9a2e" stop-opacity=".65"/><stop offset="1" stop-color="#ff9a2e" stop-opacity="0"/></radialGradient>
<clipPath id="f-hole"><path d="${hole}"/></clipPath><clipPath id="f-body"><path d="M92 488Q98 414 190 396L262 376H338L410 396Q502 414 508 488Z"/></clipPath></defs>
<rect width="600" height="600" fill="url(#f-bg)"/>
<g stroke="#8d949c" stroke-width="2" opacity=".55">${range(46).map((i) => { const x = (i * 0.618034 % 1) * 610, y = (i * 0.754878 % 1) * 440; return `<path d="M${x} ${y}l-7 34"/>` }).join('')}</g>
<g clip-path="url(#f-body)"><rect y="360" width="600" height="140" fill="url(#f-coat)"/>
<path d="M248 372L300 488L352 372Z" fill="#eceef0"/><path d="M286 400H314L309 418L320 488H280L291 418Z" fill="#7d848d"/>
<path d="M246 374L212 420L240 430L226 446L292 488H300Z M354 374L388 420L360 430L374 446L308 488H300Z" fill="#363b43"/>
<path class="glow" d="M272 350H328L400 500H200Z" fill="url(#f-beam)"/></g>
<path d="M250 366L300 412L286 424L240 384Z M350 366L300 412L314 424L360 384Z" fill="#fff"/>
<path d="M226 190H374V290Q374 362 340 388Q300 406 260 388Q226 362 226 290Z" fill="#23262c"/>
<circle class="glow" cx="300" cy="292" r="100" fill="url(#f-glow)"/>
<path d="${hole}" fill="url(#f-light)"/>
<g clip-path="url(#f-hole)" fill="#23262c"><path d="M304 250Q318 282 325 312Q300 320 275 312Q284 276 304 250Z" fill="#c23a24"/><circle cx="300" cy="321" r="15" fill="#f3c39a"/><path d="M273 309Q300 320 327 309L328 317Q300 327 272 317Z" fill="#8f2415"/><path d="M270 378Q272 338 300 336T330 378Z"/><path d="M284 326Q300 334 316 326Q318 350 300 364Q282 350 284 326Z" fill="#fff6e2"/><circle cx="300" cy="325" r="5" fill="#e59a72"/></g>
${bowler(300, 200, 1.72, '#2d3138', '#15171b')}
<path d="M246 112Q262 82 296 78" fill="none" stroke="#737a84" stroke-width="7" stroke-linecap="round"/>
<text x="300" y="545" text-anchor="middle" ${SANS} font-size="54" letter-spacing="9" fill="#23262c">БЮРО СКУКИ</text>
<text x="300" y="574" text-anchor="middle" ${SANS} font-size="18" letter-spacing="3" fill="#4a5059">НИЧЕГО НЕ СЛУЧИЛОСЬ. РАСХОДИТЕСЬ</text>`
}

function briefcase() {
  const eye = (x) => `<g transform="translate(${x} 322)"><rect x="-41" y="-36" width="82" height="72" rx="15" fill="#2b2f35"/><rect x="-37" y="-34" width="74" height="66" rx="13" fill="url(#b-brass)"/><circle r="25" fill="#f7f2e4"/><circle cx="7" cy="9" r="11" fill="#22252a"/><circle cx="11" cy="5" r="3.500" fill="#fff"/><path class="lid" d="M-27 3A27 27 0 0 1 27 3Z" fill="#8f7a4c"/><path d="M-28 3H28" stroke="#3a3222" stroke-width="5" stroke-linecap="round"/></g>`
  const bits = [[170, 128, 20], [228, 92, 65], [398, 104, 10], [452, 150, 40], [130, 178, 80], [352, 62, 30], [262, 48, 5]]
  return `<defs>
<radialGradient id="b-bg" cy=".35"><stop stop-color="#626b75"/><stop offset="1" stop-color="#2c3138"/></radialGradient>
<linearGradient id="b-case" x2="0" y2="1"><stop stop-color="#a7adb5"/><stop offset="1" stop-color="#737a84"/></linearGradient>
<linearGradient id="b-top" x2="0" y2="1"><stop stop-color="#c3c8ce"/><stop offset="1" stop-color="#959ca5"/></linearGradient>
<linearGradient id="b-brass" x2="1" y2="1"><stop stop-color="#e6cf92"/><stop offset="1" stop-color="#967c43"/></linearGradient>
<linearGradient id="b-tail" x2="1"><stop stop-color="#c2470d"/><stop offset="1" stop-color="#ff9a2e"/></linearGradient>
<linearGradient id="b-ray" y1="1" x2="0" y2="0"><stop stop-color="#ffb347" stop-opacity=".9"/><stop offset="1" stop-color="#ffb347" stop-opacity="0"/></linearGradient></defs>
<rect width="600" height="600" fill="url(#b-bg)"/><ellipse cx="300" cy="478" rx="215" ry="17" fill="#14171b" opacity=".55"/>
<g class="glow" fill="url(#b-ray)"><path d="M120 236L20 40H130L200 236Z"/><path d="M200 236L190 10H300L285 236Z"/><path d="M300 236L350 10H455L385 236Z"/><path d="M400 236L510 40H590L478 236Z"/></g>
<g class="tail"><path d="M430 240C530 244 570 206 562 146C556 100 520 86 512 112" fill="none" stroke="url(#b-tail)" stroke-width="25" stroke-linecap="round"/><path d="M530 104L484 98L494 146Z" fill="#ff9a2e" stroke="#ff9a2e" stroke-width="8" stroke-linejoin="round"/>${[[543, 207, 128], [562, 168, 95], [553, 122, 68]].map(([x, y, a]) => `<path d="M-9 0L0-17L9 0Z" fill="#8f2f0a" transform="translate(${x} ${y}) rotate(${a}) translate(0 -9)"/>`).join('')}</g>
${bits.map(([x, y, a], i) => `<rect x="-6" y="-6" width="${i % 2 ? 12 : 19}" height="12" rx="3" fill="${['#ffd35a', '#ff6f59', '#5fd0c5', '#f7a8c9'][i % 4]}" transform="translate(${x} ${y}) rotate(${a})"/>`).join('')}
<rect x="104" y="222" width="392" height="40" rx="8" fill="#ffb347"/><rect x="118" y="230" width="364" height="22" fill="#fff0b8"/>
<g transform="rotate(-4 100 230)"><path d="M232 172V150Q232 122 260 122H340Q368 122 368 150V172" fill="none" stroke="#25282d" stroke-width="20"/><path d="M234 150Q234 124 260 124H340" fill="none" stroke="#69707a" stroke-width="4"/><path d="M116 168H484Q506 168 506 190V218H94V190Q94 168 116 168Z" fill="url(#b-top)" stroke="#25282d" stroke-width="7"/></g>
<rect x="90" y="248" width="420" height="226" rx="26" fill="url(#b-case)" stroke="#25282d" stroke-width="7"/>
<rect x="107" y="265" width="386" height="192" rx="15" fill="none" stroke="#565d67" stroke-width="3" stroke-dasharray="10 7"/>
${[[90, 474, 0], [510, 474, 1]].map(([x, y, m]) => `<path d="M0-52Q46-44 52 0H26Q0 0 0-26Z" transform="translate(${x} ${y}) ${m ? 'scale(-1 1)' : ''}" fill="#494f58" stroke="#25282d" stroke-width="7" stroke-linejoin="round"/>`).join('')}
${eye(212)}${eye(388)}
<path d="M258 409H342" stroke="#25282d" stroke-width="12" stroke-linecap="round"/><path d="M342 409q9 0 12 9" fill="none" stroke="#25282d" stroke-width="7" stroke-linecap="round"/>
<text x="300" y="552" text-anchor="middle" ${SANS} font-size="60" letter-spacing="7" fill="#f1eee4">БЮРО СКУКИ</text>`
}

function stamp() {
  const [sx, sy] = [262, 296]
  const spiral = range(150).map((i) => { const a = i / 150 * T * 3.4; return `${i ? 'L' : 'M'}${at(sx, sy, 8 + a * 4.1, a + 0.7)}` }).join('')
  const ink = '#2f3f63'
  return `<defs><filter id="s-worn" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="4" result="w"/><feDisplacementMap in="SourceGraphic" in2="w" scale="4" result="d"/><feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="2" seed="9"/><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -9 6.300"/><feComposite in="d" operator="in"/></filter>
<radialGradient id="s-bg"><stop stop-color="#f3ecda"/><stop offset="1" stop-color="#d9cfb6"/></radialGradient>
${circlePath('s-top', 300, 300, 216)}<path id="s-low" d="M62 300a238 238 0 0 0 476 0" fill="none"/></defs>
<rect width="600" height="600" fill="url(#s-bg)"/><g stroke="#b9ad91" stroke-width="1.500" opacity=".55">${range(14).map((i) => `<path d="M0 ${40 + i * 40}H600"/>`).join('')}</g>
<g transform="rotate(-7 300 300)"><g filter="url(#s-worn)" fill="${ink}">
<circle cx="300" cy="300" r="266" fill="none" stroke="${ink}" stroke-width="11"/><circle cx="300" cy="300" r="253" fill="none" stroke="${ink}" stroke-width="3"/><circle cx="300" cy="300" r="194" fill="none" stroke="${ink}" stroke-width="5"/>
<g ${SERIF}><text font-size="50" letter-spacing="7"><textPath href="#s-top" startOffset="25%" text-anchor="middle">БЮРО СКУКИ</textPath></text>
<text font-size="27" letter-spacing="3"><textPath href="#s-low" startOffset="50%" text-anchor="middle">ТИШЕ ЕДЕШЬ — И НЕ НАДО</textPath></text></g>
<path d="M76 318l7 13 15 2-11 10 3 15-14-7-13 7 2-15-11-10 15-2z M524 318l7 13 15 2-11 10 3 15-14-7-13 7 2-15-11-10 15-2z" transform="translate(0 -36)"/>
<g transform="translate(-26 2)"><path d="M136 412Q190 382 250 392Q352 402 376 352Q392 316 392 282Q394 250 424 250Q458 252 458 288Q456 316 444 344Q424 414 356 414Z"/>
<path d="M440 268L474 238M446 284L484 276" stroke="${ink}" stroke-width="9" stroke-linecap="round"/>
<circle cx="${sx}" cy="${sy}" r="100" stroke="#ece4cf" stroke-width="7"/><path d="${spiral}" fill="none" stroke="#ece4cf" stroke-width="8" stroke-linecap="round"/>
${[[476, 233], [486, 275]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="13" fill="#ece4cf" stroke="${ink}" stroke-width="4"/><path d="M${x - 13} ${y}A13 13 0 0 1 ${x + 13} ${y}Z"/><circle cx="${x + 3}" cy="${y + 4}" r="4.500"/>`).join('')}
<g transform="rotate(-9 420 252)">${bowler(416, 250, 0.62, ink, '#ece4cf')}</g>
<path d="M430 322q11 1 18-5" fill="none" stroke="#ece4cf" stroke-width="4" stroke-linecap="round"/>
</g></g>
<g class="glow" transform="translate(-26 2)"><path d="M${sx - 15} 394V364a15 15 0 0 1 30 0V394Z" fill="#ff8a1f" stroke="#ece4cf" stroke-width="4"/><path d="M${sx} 350V392M${sx - 14} 372H${sx + 14}" stroke="#ece4cf" stroke-width="2.500"/></g></g>
<g transform="translate(318 452) rotate(-11)" filter="url(#s-worn)"><rect x="-128" y="-29" width="256" height="58" rx="8" fill="#eee6d2" stroke="#c23a24" stroke-width="7"/><text y="13" text-anchor="middle" ${SANS} font-size="36" letter-spacing="2" fill="#c23a24">ЗАПРЕЩЕНО</text></g>`
}

function clockEye() {
  const [cx, cy] = [300, 262]
  const rose = (n, r, amp, ph) => range(361).map((i) => { const a = i / 360 * T; return `${i ? 'L' : 'M'}${at(cx, cy, r + amp * Math.sin(n * a + ph), a)}` }).join('') + 'Z'
  const almond = `M82 270Q190 130 300 130T518 270Q410 392 300 392T82 270Z`
  return `<defs>
<radialGradient id="e-bg" cy=".44"><stop stop-color="#31363e"/><stop offset="1" stop-color="#15171b"/></radialGradient>
<radialGradient id="e-iris"><stop stop-color="#fff1ae"/><stop offset=".55" stop-color="#ffae33"/><stop offset="1" stop-color="#d9560c"/></radialGradient>
<linearGradient id="e-lid" x2="0" y2="1"><stop stop-color="#59606a"/><stop offset="1" stop-color="#8c939d"/></linearGradient>
<radialGradient id="e-glow"><stop stop-color="#ff8a1f" stop-opacity=".5"/><stop offset="1" stop-color="#ff8a1f" stop-opacity="0"/></radialGradient>
<clipPath id="e-eye"><path d="${almond}"/></clipPath></defs>
<rect width="600" height="600" fill="url(#e-bg)"/>
<g fill="none" stroke="#aab1ba" stroke-width="1" opacity=".55">${range(12).map((i) => `<path d="${rose(18, 212, 26, i / 12 * T)}"/>`).join('')}${range(6).map((i) => `<path d="${rose(36, 176, 12, i / 6 * T)}"/>`).join('')}</g>
<circle cx="${cx}" cy="${cy}" r="243" fill="none" stroke="#aab1ba" stroke-width="3"/>
<circle class="glow" cx="${cx}" cy="${cy}" r="235" fill="url(#e-glow)"/>
<path d="${almond}" fill="#e9e6dc" stroke="#15171b" stroke-width="16"/>
<g clip-path="url(#e-eye)"><circle cx="300" cy="276" r="112" fill="#1b1d22"/><circle cx="300" cy="276" r="103" fill="url(#e-iris)"/>
${range(13).map((i) => `<path d="M${at(300, 276, 84, i / 13 * T + T / 4)}L${at(300, 276, 97, i / 13 * T + T / 4)}" stroke="#2a1408" stroke-width="7" stroke-linecap="round"/>`).join('')}
<path d="M300 276L352 306" stroke="#1b1d22" stroke-width="12" stroke-linecap="round"/><path class="hand" d="M300 276L262 342" stroke="#1b1d22" stroke-width="7" stroke-linecap="round"/><circle cx="300" cy="276" r="25" fill="#1b1d22"/><circle cx="308" cy="282" r="5" fill="#ffd98a"/>
<g class="eyelid"><path d="M60 40H540V262Q420 246 300 246T60 262Z" fill="url(#e-lid)"/><path d="M60 262Q180 246 300 246T540 262" fill="none" stroke="#15171b" stroke-width="12"/><path d="M108 226Q200 182 300 182T492 226M150 180Q220 154 300 154T450 180" fill="none" stroke="#4a5059" stroke-width="4"/></g></g>
<path d="${almond}" fill="none" stroke="#c9ced5" stroke-width="5"/>
<text x="300" y="556" text-anchor="middle" ${SERIF} font-size="54" letter-spacing="7" fill="#e9e6dc">БЮРО СКУКИ</text>`
}

function clip() {
  const wire = 'M232 326H398A38 38 0 0 0 398 250H190A64 64 0 0 0 190 378H440A104 104 0 0 0 440 170H262'
  return `<defs><linearGradient id="c-wire" x2="0" y2="1"><stop stop-color="#5a616b"/><stop offset="1" stop-color="#23262c"/></linearGradient></defs>
<rect width="600" height="600" fill="#f5891f"/>
<g class="breath"><g transform="translate(0 12)" opacity=".18"><path d="${wire}" fill="none" stroke="#5a1d00" stroke-width="30" stroke-linecap="round"/></g>
<g fill="#23262c">${range(8).map((i) => `<path d="M${302 + i * 23} 160l15-${20 + Math.round(8 * Math.sin(i / 7 * Math.PI))}l10 24z"/>`).join('')}${range(5).map((i) => { const a = -62 + i * 25; return `<path d="M-11 0L4-23L12 0Z" transform="translate(440 274) rotate(${a + 90}) translate(0 -115)"/>` }).join('')}</g>
<path d="${wire}" fill="none" stroke="url(#c-wire)" stroke-width="30" stroke-linecap="round"/><path d="${wire}" fill="none" stroke="#aeb5be" stroke-width="5" stroke-linecap="round" transform="translate(0 -6)" opacity=".75"/>
<path d="M240 304L184 326L240 348L228 326Z" fill="#33383f" stroke="#33383f" stroke-width="8" stroke-linejoin="round"/>
<path d="M288 146Q262 132 236 142Q212 152 180 160Q152 168 152 188Q154 208 184 210Q236 214 268 202Q294 192 288 146Z" fill="#3b4048"/>
<path d="M262 144Q270 112 306 100Q302 128 288 152Z M238 143Q242 118 266 106Q264 130 258 144Z" fill="#23262c"/>
<path d="M214 172q13 12 28 1" fill="none" stroke="#ffd9a6" stroke-width="6" stroke-linecap="round"/><path d="M160 194Q196 200 226 191" fill="none" stroke="#1a1c20" stroke-width="4" stroke-linecap="round"/><circle cx="170" cy="177" r="4" fill="#1a1c20"/></g>
<g class="zzz" ${SANS} fill="#fff4e0"><text x="128" y="142" font-size="34">z</text><text x="100" y="108" font-size="46">z</text><text x="62" y="66" font-size="62">Z</text></g>
<text x="300" y="488" text-anchor="middle" ${SANS} font-size="70" letter-spacing="6" fill="#23262c">БЮРО СКУКИ</text>
<text x="300" y="528" text-anchor="middle" ${SANS} font-size="23" letter-spacing="5" fill="#7a3300">ВСЁ ПОДШИТО. ВСЕ СПЯТ.</text>`
}

const logos = [
  ['hatch', 'Люк', 'Крышку сдвинули. Снизу кто-то смотрит.', hatch()],
  ['faceless', 'Человек без лица', 'Вместо лица скважина, а в ней гном.', faceless()],
  ['briefcase', 'Портфель', 'Ему скучно, но хвост уже торчит.', briefcase()],
  ['stamp', 'Печать с улиткой', 'В раковине кто-то не спит.', stamp()],
  ['clock-eye', 'Око', 'Скучает, но следит. Вместо зрачка часы.', clockEye()],
  ['clip', 'Скрепка', 'Обычная скрепка. Или спящий дракон.', clip()],
]
const motion = `<style>${style1984}.glow{animation:glow 4s ease-in-out infinite}.blink{animation:blink 6s infinite}.eyelid{animation:doze 7s ease-in-out infinite}.tail{transform-origin:440px 236px;animation:wag 3s ease-in-out infinite}.breath{transform-origin:300px 378px;animation:breath 4s ease-in-out infinite}.zzz{animation:glow 4s ease-in-out infinite}
@keyframes glow{50%{opacity:.55}}@keyframes blink{0%,92%,100%{transform:scaleY(1)}96%{transform:scaleY(.04)}}@keyframes doze{0%,45%,100%{transform:none}70%,78%{transform:translateY(46px)}84%{transform:translateY(-14px)}}@keyframes wag{50%{transform:rotate(-5deg)}}@keyframes breath{50%{transform:scaleY(1.025)}}@media (prefers-reduced-motion:reduce){*{animation:none!important}}</style>`
const dir = new URL('../docs/quest/boredom-logos/', import.meta.url)
mkdirSync(dir, { recursive: true })
for (const [id, name, , art] of [...logos, ...logos1984]) writeFileSync(new URL(`${id}.svg`, dir), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" role="img" aria-label="${name}">${motion}${art}</svg>\n`)

const page = (file, title, list, look) => writeFileSync(new URL(`../docs/quest/${file}`, import.meta.url), `<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Бюро Скуки: логотипы</title>
<style>*{box-sizing:border-box}body{margin:0;padding:22px;background:#eceae4;color:#23262c;font:16px/1.4 Bahnschrift,"Segoe UI",sans-serif}main{max-width:1080px;margin:auto}h1{margin:0 0 16px;font-size:26px}
.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:20px}@media(max-width:700px){.grid{grid-template-columns:1fr 1fr;gap:12px}body{padding:12px}}
button{padding:0;border:0;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer}button>img{display:block;width:100%;aspect-ratio:1;border-radius:18px}button:focus-visible{outline:3px solid #f5891f;outline-offset:4px;border-radius:18px}
.cap{display:flex;gap:10px;align-items:center;margin-top:9px}.cap img{width:44px;height:44px;border-radius:50%;flex:none}.cap b{display:block;font-size:18px}.cap span span{color:#5a5f67;font-size:14px}
dialog{padding:0;border:0;background:none;max-width:none;max-height:none}dialog img{display:block;width:min(92vw,92vh);border-radius:24px}dialog::backdrop{background:#0c0d10e0}${look}</style>
<main><h1>${title}</h1><div class="grid">${list.map(([id, name, line], i) => `<button data-src="boredom-logos/${id}.svg" data-name="${name}"><img src="boredom-logos/${id}.svg" alt=""><span class="cap"><img src="boredom-logos/${id}.svg" alt=""><span><b>${i + 1}. ${name}</b><span>${line}</span></span></span></button>`).join('')}</div></main>
<dialog><img alt=""></dialog><script>const d=document.querySelector('dialog'),g=d.firstChild;document.querySelectorAll('button').forEach(b=>b.onclick=()=>{g.src=b.dataset.src;g.alt=b.dataset.name;d.showModal()});d.onclick=()=>d.close()</script></html>
`)
page('boredom-logos.html', 'Бюро Скуки: какой логотип берём?', logos, '')
page('boredom-logos-1984.html', 'Бюро Скуки в духе «1984»', logos1984, 'main{max-width:860px}.grid{grid-template-columns:1fr 1fr}')
