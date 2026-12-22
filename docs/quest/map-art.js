// Декорации карты: по сцене на каждую точку дороги. Холст 260×180, земля на y = 176.
// .lit — свет: загорается, когда она уже прошла эту точку.
window.mapArt = (() => {
  const snowman = (x, y, k, extra = "") => `
    <g transform="translate(${x} ${y}) scale(${k})">
      <circle cx="0" cy="-15" r="15" fill="#eef4ff"/><circle cx="0" cy="-37" r="11" fill="#fff"/>
      <circle cx="-4" cy="-39" r="1.5" fill="#1a2140"/><circle cx="4" cy="-39" r="1.5" fill="#1a2140"/>
      <path d="M0 -36l8 2-8 2z" fill="#f2953b"/>${extra}</g>`;
  const bow = `<path d="M0 -48l-10-6v12zM0 -48l10-6v12z" fill="#ff7fa8"/><circle cy="-48" r="2.6" fill="#e2527f"/>`;
  const hat = `<path d="M-11 -43a11 11 0 0 1 22 0z" fill="#4d7fd6"/><rect x="-13" y="-45" width="26" height="5" rx="2.500" fill="#dfe9ff"/><circle cy="-56" r="4" fill="#dfe9ff"/>`;
  const pair = (x, y, k, tint = "") => `<g ${tint}>${snowman(x - 19 * k, y, k, bow)}${snowman(x + 19 * k, y, k, hat)}
    <path d="M${x - 8 * k} ${y - 22 * k}q${8 * k} ${7 * k} ${16 * k} 0" stroke="#7b5b45" stroke-width="${2.4 * k}" fill="none" stroke-linecap="round"/></g>`;
  // Незнакомец: шляпа и пальто, лица нет.
  const stranger = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})">
    <path d="M-15 0c0-26 2-42 7-46h16c5 4 7 20 7 46z" fill="#4a3226"/><path d="M-8 -45q8 7 16 0v6q-8 6-16 0z" fill="#c9283a"/>
    <ellipse cy="-52" rx="8" ry="8" fill="#0b0f1f"/><path d="M-17 -55q17 6 34 0l-6-3-2-13q-9-4-18 0l-2 13z" fill="#2a1c17"/><path d="M-10 -59q10 4 20 0v-3q-10 4-20 0z" fill="#c9283a"/></g>`;
  const windows = (x, y, cols, rows, dx, dy, w = 7, h = 10) => {
    let out = "";
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++)
      out += `<rect x="${x + c * dx}" y="${y + r * dy}" width="${w}" height="${h}" rx="1" class="${(r * 3 + c * 2) % 5 ? "lit" : ""}" fill="${(r * 3 + c * 2) % 5 ? "#ffd37a" : "#1b2348"}"/>`;
    return out;
  };
  const house = (x, w, h, color, gable) => {
    const top = 176 - h;
    const roof = gable === "step"
      ? `M${x} ${top}v-8h${w * 0.18}v-9h${w * 0.18}v-9h${w * 0.28}v9h${w * 0.18}v9h${w * 0.18}v8z`
      : `M${x - 2} ${top}L${x + w / 2} ${top - 26}L${x + w + 2} ${top}z`;
    return `<path d="${roof}" fill="${color}"/><rect x="${x}" y="${top}" width="${w}" height="${h}" fill="${color}"/>
      <path d="M${x} ${top}h${w}" stroke="#0004" stroke-width="2"/>${windows(x + w / 2 - 14, top + 10, 2, Math.floor((h - 34) / 20), 20, 20)}
      <path d="M${x + w / 2 - 6} 176v-15a6 6 0 0 1 12 0v15z" fill="#141a38"/>`;
  };
  const wrap = (inner) => `<svg viewBox="0 0 260 180" aria-hidden="true">${inner}</svg>`;

  return {
    pair, bow,
    walker: `<svg viewBox="0 0 60 70" aria-hidden="true">${snowman(30, 68, 1.05, bow)}</svg>`,
    scenes: {
      // Каток под прожекторами
      0: wrap(`<g class="lit" opacity=".5"><path d="M36 40L78 172h92z" fill="#fff3c2" opacity=".5"/><path d="M224 40L182 172H90z" fill="#fff3c2" opacity=".5"/></g>
        <path d="M34 176V42M226 176V42" stroke="#56628f" stroke-width="5"/><rect x="22" y="30" width="26" height="13" rx="3" fill="#ffe9a8" class="lit"/><rect x="212" y="30" width="26" height="13" rx="3" fill="#ffe9a8" class="lit"/>
        <path d="M34 62q96 34 192 0" stroke="#56628f" fill="none" stroke-width="1.500"/>
        ${[[66, 71], [98, 77], [130, 79], [162, 77], [194, 71]].map(([x, y], i) => `<circle cx="${x}" cy="${y + 3}" r="4" class="lit" fill="${["#ff7f8f", "#ffd37a", "#7fe0c0"][i % 3]}"/>`).join("")}
        <ellipse cx="130" cy="165" rx="112" ry="15" fill="#a9cdf2"/><ellipse cx="130" cy="163" rx="104" ry="11" fill="#d5eaff"/>
        <path d="M58 164q44 9 86-1M150 169q30 1 52-7" stroke="#fff" fill="none" stroke-width="1.600"/>
        ${pair(130, 164, 1.15)}`),
      // Рынок: дома, ратуша, вспышки
      1: wrap(`${house(6, 46, 84, "#a5495a", "step")}${house(54, 42, 100, "#c98b4b")}
        <rect x="102" y="52" width="38" height="124" fill="#8d5a4a"/><path d="M100 52l21-40 21 40z" fill="#3f7a70"/><path d="M121 12v-9" stroke="#d9b65c" stroke-width="2"/>
        <circle cx="121" cy="72" r="12" fill="#fff0c4" class="lit"/><path d="M121 72v-8M121 72l6 3" stroke="#40281e" stroke-width="2" stroke-linecap="round"/>
        ${windows(112, 94, 2, 3, 12, 20, 6, 12)}<path d="M114 176v-14a7 7 0 0 1 14 0v14z" fill="#141a38"/>
        ${house(144, 46, 92, "#4b7fa0", "step")}${house(194, 58, 76, "#6a9a68")}
        ${stranger(192, 176, 0.72)}
        ${[[76, 122, 8], [156, 140, 6], [226, 126, 9], [30, 138, 6]].map(([x, y, r], i) => `<path class="flash" style="animation-delay:${i * 0.9}s" transform="translate(${x} ${y})" d="M0 -${r * 1.6}L${r * 0.3} -${r * 0.3}L${r * 1.6} 0L${r * 0.3} ${r * 0.3}L0 ${r * 1.6}L-${r * 0.3} ${r * 0.3}L-${r * 1.6} 0L-${r * 0.3} -${r * 0.3}z" fill="#fff"/>`).join("")}`),
      // Редакция за циферблатом
      2: wrap(`<rect x="48" y="16" width="164" height="160" fill="#51363a"/><path d="M42 16h176v-8H42z" fill="#6d4a48"/>
        <circle cx="130" cy="88" r="66" fill="#2a1a22"/><circle cx="130" cy="88" r="60" fill="#ffdf9a" class="lit"/>
        ${Array.from({ length: 12 }, (_, i) => `<path d="M130 32v9" transform="rotate(${i * 30} 130 88)" stroke="#6d4a30" stroke-width="${i % 3 ? 2 : 4}"/>`).join("")}
        <path d="M130 88V48M130 88l-28-16" stroke="#6d4a3077" stroke-width="4" stroke-linecap="round"/>
        <clipPath id="dial"><circle cx="130" cy="88" r="60"/></clipPath><g clip-path="url(#dial)">${stranger(132, 134, 1.05)}<rect x="60" y="118" width="140" height="40" fill="#3b2526"/>
        <path d="M92 118l5-12h26l5 12z" fill="#fffaf0"/><path d="M99 110h20M98 114h14" stroke="#c9283a" stroke-width="1.600"/><path d="M152 118v-18h12M158 100l10-7 8 10z" stroke="#1d1418" fill="#1d1418" stroke-width="2"/></g>
        <g transform="translate(20 176)"><path d="M0 0v-26h36v26z" fill="#e9dfc8"/><path d="M4 -20h28M4 -14h12M4 -10h12M4 -6h12" stroke="#5a5046" stroke-width="2"/><rect x="20" y="-15" width="12" height="10" fill="#9b8f7c"/><path d="M3 -23l30 19" stroke="#c9283a" stroke-width="2"/></g>
        <g transform="translate(206 176)"><path d="M0 0v-7h40v7zM3 -7v-7h36v7zM1 -14v-7h38v7z" fill="#d8ccb2" stroke="#7d705e"/></g>`),
      // Кинозал: экран, луч, двое со спины
      3: wrap(`<rect x="14" y="14" width="232" height="162" rx="5" fill="#3a1226"/><rect x="44" y="30" width="172" height="80" rx="2" fill="#e8eefc" class="lit"/>
        <path d="M14 14h32q4 60-10 118l-22 8zM246 14h-32q-4 60 10 118l22 8z" fill="#8f1f35"/><path d="M24 14q4 60-4 122M34 14q3 60-7 118M236 14q-4 60 4 122M226 14q-3 60 7 118" stroke="#6a1328" stroke-width="2" fill="none"/>
        ${stranger(130, 109, 1.05)}<path d="M96 109h70v-4h-70z" fill="#5b3b2c"/><path d="M152 105v-9h11v9z" fill="#fff"/><path d="M163 98q6 1 0 5" fill="none" stroke="#fff" stroke-width="2"/>
        <g fill="#c4304a">${[0, 1, 2, 3, 4].map((i) => `<path d="M${40 + i * 37} 176v-30a14 9 0 0 1 30 0v30z"/>`).join("")}</g>
        ${snowman(111 - 18, 152, 0.72, bow)}${snowman(130, 152, 0.72, hat)}
        <g fill="#a3243c">${[1, 2].map((i) => `<path d="M${40 + i * 37} 176v-28a14 9 0 0 1 30 0v28z"/>`).join("")}</g>
        ${Array.from({ length: 11 }, (_, i) => `<circle cx="${28 + i * 20.4}" cy="14" r="3.400" class="lit bulb" fill="#ffd37a"/>`).join("")}`),
      // Кофейня: двое чашек и пустой стул
      4: wrap(`<rect x="22" y="34" width="216" height="142" fill="#5b3b34"/><rect x="22" y="26" width="216" height="10" fill="#7d544a"/>
        <text x="130" y="55" text-anchor="middle" font-family="Georgia,serif" font-size="16" fill="#ffe2ad" letter-spacing="3" class="lit">KAWIARNIA</text>
        ${Array.from({ length: 9 }, (_, i) => `<path d="M${22 + i * 24} 62h24v16a12 8 0 0 1-24 0z" fill="${i % 2 ? "#f3e7d3" : "#b23a48"}"/>`).join("")}
        <rect x="36" y="88" width="138" height="76" fill="#ffcf85" class="lit"/><path d="M36 88h138v76H36z" fill="none" stroke="#3d2621" stroke-width="5"/>
        <path d="M105 88v34" stroke="#3d2621" stroke-width="2"/><path d="M94 122a11 9 0 0 1 22 0z" fill="#b23a48"/>
        <g stroke="#4a2c22" stroke-width="4" fill="none" stroke-linecap="round"><path d="M80 140h50M105 140v22"/><path d="M60 122v40M60 146h14v16"/><path d="M150 122v40M150 146h-14v16" stroke="#c9283a"/></g>
        <path d="M88 139v-7h9v7zM112 139v-7h9v7z" fill="#fff"/><path class="steam" d="M92 128q-4-5 0-9t0-8M116 128q-4-5 0-9t0-8" stroke="#fff" stroke-width="1.800" fill="none"/>
        <rect x="188" y="90" width="38" height="86" fill="#3d2621"/><rect x="194" y="97" width="26" height="38" fill="#ffcf85" class="lit"/><circle cx="195" cy="148" r="2.500" fill="#d9b65c"/>`),
      // Взлом: погасший телефон
      E: wrap(`<g transform="rotate(-4 130 100)"><rect x="82" y="14" width="96" height="162" rx="14" fill="#11151f" stroke="#48506a" stroke-width="3"/><rect x="89" y="24" width="82" height="142" rx="6" fill="#020403"/>
        <g font-family="Consolas,monospace" fill="#7dffa8"><text x="96" y="46" font-size="9">ПРОЕКТ</text><text x="96" y="60" font-size="11.500" font-weight="700">ЭНДОКАРП</text><text x="96" y="84" font-size="7.500">Входа нет.</text>
        <text x="96" y="106" font-size="11">● ● ● ● ●</text><text x="96" y="128" font-size="9">&gt;<tspan class="caret"> ▌</tspan></text><text x="142" y="160" font-size="6.500" opacity=".7">v0.3.1</text></g>
        <path d="M89 70h82v3H93v-2zM98 92h73v2H98zM89 138h60v3H89z" fill="#ff3b57" opacity=".55" class="glitch"/></g>
        <path d="M118 174l-26 2M150 172l34 4" stroke="#0006" stroke-width="4"/>
        ${[[40, 130], [214, 126], [62, 66], [206, 54]].map(([x, y], i) => `<rect x="${x}" y="${y}" width="${9 - i}" height="${9 - i}" fill="#7dffa8" opacity="${0.7 - i * 0.12}"/>`).join("")}`),
      // Пластилин: две фигурки и отпечаток под лупой
      5: wrap(`<path d="M14 134h232v11H14z" fill="#a87650"/><path d="M30 145h9v31h-9zM221 145h9v31h-9z" fill="#80563a"/>
        <path d="M130 0v34" stroke="#56628f" stroke-width="2"/><path d="M106 50q4-18 24-18t24 18z" fill="#e5a655"/><path d="M106 50h48l46 84H60z" fill="#ffe9a8" opacity=".22" class="lit"/>
        ${pair(92, 134, 1.2)}
        <path d="M34 134q-3-14 10-13t11 13z" fill="#ff7fa8"/><path d="M206 134q0-10 11-9t10 9z" fill="#4d7fd6"/><circle cx="198" cy="129" r="5" fill="#7fe0c0"/>
        <ellipse cx="168" cy="131" rx="24" ry="4" fill="#e8eefc"/>
        <g transform="translate(172 96)"><circle r="25" fill="#c9283a"/><g fill="none" stroke="#ffd5d9" stroke-width="2" stroke-linecap="round"><path d="M-12 11q-6-24 12-25t13 22M-6 13q-6-20 6-21t7 23M0 14q-4-14 0-15t1 16"/></g><circle r="28" fill="#bfe0ff22" stroke="#d9b65c" stroke-width="5"/><path d="M20 20l18 18" stroke="#80563a" stroke-width="8" stroke-linecap="round"/></g>`),
      // Ужин 14 февраля
      6: wrap(`<rect x="28" y="20" width="204" height="156" fill="#4a1f3d"/><path d="M78 176V74a52 52 0 0 1 104 0v102z" fill="#1c2450"/>
        <path d="M28 20h40q2 90-24 156H28zM232 20h-40q-2 90 24 156h16z" fill="#a8324f"/>
        <path d="M130 48c-9-15-28-4-18 10l18 17 18-17c10-14-9-25-18-10z" fill="#ff6f8f" class="lit"/>
        <path d="M80 126h100l-7 34q-43 7-86 0z" fill="#fff5ea"/><path d="M96 160v16M164 160v16" stroke="#80563a" stroke-width="5"/>
        <path d="M127 126v-22h6v22z" fill="#ffe2ad"/><path class="lit flame" d="M130 86q8 11 0 18q-8-7 0-18z" fill="#ffb84d"/>
        <g stroke="#dfe9ff" stroke-width="2" fill="none"><path d="M106 125v-10M100 104q0 11 6 11t6-11zM154 125v-10M148 104q0 11 6 11t6-11z"/></g><path d="M101 108h10q-1 6-5 6t-5-6zM149 108h10q-1 6-5 6t-5-6z" fill="#c9283a"/>
        ${snowman(60, 176, 1.15, bow)}${snowman(200, 176, 1.15, hat)}`),
      // Библиотека-суд: пальто упало, трое на ступенях
      7: wrap(`<path d="M20 62L130 10l110 52z" fill="#c9c2d9"/><path d="M40 58l90-41 90 41z" fill="#8e86a8"/>
        <path d="M130 27v24M114 33h32M114 33l-6 13h12zM146 33l-6 13h12z" stroke="#ffe2ad" stroke-width="2" fill="none"/>
        <rect x="26" y="62" width="208" height="11" fill="#e2dcec"/><rect x="34" y="73" width="192" height="80" fill="#554d73"/>
        ${[40, 74, 172, 206].map((x) => `<path d="M${x} 73h15v80h-15z" fill="#e2dcec"/><path d="M${x + 5} 76v74M${x + 10} 76v74" stroke="#b3abc6"/>`).join("")}
        <path d="M106 153V96a24 20 0 0 1 48 0v57z" fill="#ffcf85" class="lit"/>
        <path d="M110 102h40M110 118h40M110 134h40" stroke="#80563a" stroke-width="2.500"/><path d="M112 101v-9h5v9zM118 101v-11h4v11zM136 101v-10h6v10zM114 117v-10h6v10zM132 117v-9h4v9z" fill="#a5495a"/>
        <path d="M20 153h220v8H20zM12 161h236v8H12zM4 169h252v8H4z" fill="#b3abc6"/><path d="M20 153h220M12 161h236M4 169h252" stroke="#e2dcec" stroke-width="1.500"/>
        <g transform="translate(130 169)">${[-13, 13].map((x) => `<g transform="translate(${x} 0)"><path d="M-8 0v-14h16v14z" fill="#8a5a34"/><circle cy="-18" r="7" fill="#d9a066"/><path d="M-8 -20h16l-7-17z" fill="#a8743c"/><path d="M-6 -16q6 14 12 0z" fill="#efe3cf"/></g>`).join("")}
        <g transform="translate(0 -36)"><path d="M-9 -2q0-17 9-17t9 17q-9 9-18 0z" fill="#7a4a2a"/><path d="M-6 -7h3v3h-3zM3 -7h3v3H3z" fill="#fff"/><path d="M0 -19v-7M0 -25q6-6 7 0M0 -24q-6-5-7 1" stroke="#7fd06a" stroke-width="2" fill="none"/></g></g>
        <path d="M168 169q4-13 22-10t26 10z" fill="#4a3226"/><path d="M176 162q14-7 26 0l-5-9q-8-4-16 0z" fill="#2a1c17"/>`),
    },
  };
})();
