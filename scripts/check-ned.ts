// Проверка пана Неда: в его словах нет намёков, задачки решаются, партия всегда кончается.
import { nedGames, nedTable, questNed } from "../src/config/questNed";
import { nedTales } from "../src/config/questNedTales";
import { dossiers, dossierTexts } from "../src/config/questDossier";
import { canPlay, deal, deck, draw, move, pass, sidesFor } from "../src/lib/nedTable";

const fail = (why: string) => {
  console.error("ПЛОХО:", why);
  process.exitCode = 1;
};

/* 1. Ни слова о том, кто он. */
const said = JSON.stringify([questNed, nedTable, nedGames, nedTales, dossiers, dossierTexts]).toLowerCase();
for (const word of ["директор", "воскрес", "недзел", "суббот", "выходн", "зонт белый", "белый зонт", "белый костюм", "отпуск", "пенси", "38 лет назад я", "мы работали", "забыли", "забытый", "лишний"])
  if (said.includes(word)) fail(`в текстах пана Неда есть «${word}»`);

/* 2. Задачки: все кости выкладываются в линию. */
for (const [name, { start, tiles }] of Object.entries(nedGames)) {
  let solutions = 0;
  const used = new Set<number>();
  const go = (end: number) => {
    if (used.size === tiles.length) return void (solutions += 1);
    tiles.forEach(([a, b], i) => {
      if (used.has(i) || (a !== end && b !== end)) return;
      used.add(i);
      go(a === end ? b : a);
      used.delete(i);
    });
  };
  go(start[1]);
  if (!solutions) fail(`задачка ${name} не решается`);
  console.log(`задачка ${name}: решений ${solutions}`);
}

/* 3. Партия вдвоём: тысяча случайных игр доходит до конца, кости не теряются. */
let seed = 1;
const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
const count = { you: 0, him: 0, draw: 0 };
for (let game = 0; game < 1000; game += 1) {
  let table = deal(random);
  for (let step = 0; !table.over && step < 200; step += 1) {
    if (canPlay(table, table.you)) {
      const tile = table.you.find((one) => sidesFor(table, one).length)!;
      table = move(table, tile, sidesFor(table, tile)[0], 1)!;
    } else table = table.pool.length ? draw(table) : pass(table);
    const all = table.you.length + table.his.length + table.pool.length + table.line.length + 1;
    if (all !== deck.length) fail(`игра ${game}: костей ${all}`);
    if (table.line.some(([a], i) => i && table.line[i - 1][1] !== a)) fail(`игра ${game}: линия не сходится`);
  }
  if (!table.over) fail(`игра ${game} не кончилась`);
  else count[table.over] += 1;
}
console.log("партии без расчёта:", count);
if (!process.exitCode) console.log("пан Нед в порядке");
