// Та же проверка на пустой странице (адрес любой картинки): она не перезагружается, когда правят файлы. После правок открыть её заново.
const css = document.createElement("link"); css.rel = "stylesheet"; css.href = "https://fonts.googleapis.com/css2?family=Caveat:wght@700&family=Old+Standard+TT:wght@400;700&family=Oswald:wght@400;600;700&family=PT+Serif&family=Yeseva+One&display=swap";
await new Promise((done) => { css.onload = css.onerror = done; document.head.appendChild(css); });
export { sheet } from "/scripts/strike-film/sheet.js";
