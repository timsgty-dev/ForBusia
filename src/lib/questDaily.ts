/**
 * Страница «Ежедневно» в «Блокноте дела»: всё, что обновляется каждый день и легко забыть.
 * Показывается только то, что уже открыто. За каждое сделанное — надбавка в кассу штаба.
 * Появилось в игре новое ежедневное дело — добавить сюда.
 */
import { nedTable } from "../config/questNed";
import { radioPeople } from "../config/questRadio";
import { raidRules, tripRules } from "../config/questRaids";
import { hrefFor } from "../hooks/useRoute";
import { readBureau } from "../storage/questBureau";
import { readGnome } from "../storage/questGnomes";
import { readHQ, writeHQ } from "../storage/questHQ";
import { readMarket } from "../storage/questMarket";
import { readNotebook, writeNotebook } from "../storage/questNotebook";
import { satToday } from "./bureauBones";
import { activeRaids, cannotGo, dayNow, hasProblem, raidGnomes, raidsLeft, tripsLeft } from "./bureauRaids";
import { foundGnomes } from "./gnomeTrust";
import { hqSchool } from "./hqSchool";
import { daysLeft } from "./questBills";
import { movesOn } from "./nedTable";
import { isBureauOpen, isMarketFree, isNedHere, openRaids } from "./questBureau";
import { wageDue } from "./questHQ";
import { readLanterns } from "./questLanterns";
import { openQuestion, readRadio } from "./questRadio";
import { TOWN, townStage, townWaits } from "./questTown";

/** Coins for one thing, and on top for all of the day. A lantern itself pays 5. */
export const DAILY_PAY = 2;
export const DAILY_BONUS = 4;
const TALKS = 3;
const ALL = "all";

export type Daily = {
  id: string;
  where: "Штаб" | "Чаты" | "Бюро Скуки";
  emoji: string;
  title: string;
  text: string;
  have: number;
  need: number;
  /** Needs going out: the bonus for the whole day does not wait for it. */
  extra?: boolean;
  paid: boolean;
  go: { text: string; href: string };
};

export function dailyList(): Daily[] {
  if (!readMarket().told) return [];
  const { paid } = readNotebook();
  const list: Omit<Daily, "paid">[] = [];
  const today = new Date().toDateString();
  const hq = readHQ();

  const office = { where: "Штаб" as const, go: { text: "В штаб", href: hrefFor({ name: "questIdeas" }) } };
  const lanterns = readLanterns();
  list.push({
    ...office,
    id: "lanterns",
    emoji: "🏮",
    title: "Зажечь огоньки",
    text: "Пять маленьких дел на сегодня. Не все пять — серия сгорит.",
    have: lanterns.lit.length,
    need: lanterns.ids.length,
  });

  // any found gnome who still talks to her, hired or not: the same ones the office offers
  if ((hq.staff.length || !hqSchool.paced()) && foundGnomes().some((g) => g.fixedHearts === undefined && readGnome(g.id).hearts > 0)) {
    list.push({
      ...office,
      id: "treat",
      emoji: "🍩",
      title: "Угостить гнома",
      text: "В штабе: бухгалтерия, вкладка «Угощения». Любого, раз в день.",
      have: Object.values(hq.gifts).includes(today) ? 1 : 0,
      need: 1,
    });
  }

  if (hq.staff.length) {
    const wage = wageDue(hq);
    const late = hq.bills.some((bill) => daysLeft(bill.due) <= 0);
    const also = [hq.tray ? `в лотке ждут звяки (${hq.tray})` : "", hq.bills.length && !late ? "есть счёт, срок ещё не пришёл" : ""].filter(Boolean);
    // a day with nothing to pay is not a thing done: no coins for it
    if (wage || late || hq.settled === today) list.push({
      ...office,
      id: "money",
      emoji: "🪙",
      title: "Зарплата и счета",
      text: [
        wage ? `Выплати гномам: ${wage}.` : late ? "Оплати счёт: срок пришёл." : "Всё выплачено.",
        also.length ? `Ещё ${also.join(", ")}.` : "",
      ].join(" ").trim(),
      have: wage || late ? 0 : 1,
      need: 1,
    });
    const stage = townStage(hq);
    // yesterday's folder is closed today: that is enough, the new one can wait
    const closed = hq.town.closed === today;
    // her own step today: a reward taken, a decision made or a folder handed over
    const did = closed || stage === "waiting" || hq.jobs.some((job) => job.clue === TOWN && new Date(job.from ?? 0).toDateString() === today);
    if (did || townWaits(hq)) {
      list.push({
        ...office,
        id: "town",
        emoji: "📁",
        title: "Дело горожан",
        text:
          closed && stage === "new"
            ? "Награду за сегодня забрала. Новую папку можно отдать гному."
            : stage === "new"
            ? "Отдай папку свободному гному."
            : stage === "report"
              ? "Гном принёс отчёт. Реши."
              : stage === "outcome"
                ? "Горожане ответили. Забери награду."
                : "Сегодня всё сделано, ждём.",
        have: did ? 1 : 0,
        need: 1,
      });
    }
  }

  const chats = { where: "Чаты" as const, go: { text: "К чатам", href: hrefFor({ name: "questChats" }) } };
  // only a gnome who has warmed up has something new to tell every day
  const warm = foundGnomes().filter(({ id }) => {
    const gnome = readGnome(id);
    return gnome.warm && gnome.hearts > 0;
  });
  if (warm.length) {
    const need = Math.min(TALKS, warm.length);
    list.push({
      ...chats,
      id: "talks",
      emoji: "💬",
      title: need > 1 ? "Поболтать с гномами" : "Поболтать с гномом",
      text: "В чате нажми «Что у тебя сегодня?». Другие разговоры не считаются.",
      have: Math.min(need, warm.filter(({ id }) => readGnome(id).talkDay === today).length),
      need,
    });
  }

  const radio = readRadio();
  const told = radioPeople.some((who) => radio.told[who] === today);
  const asking = radioPeople.some((who) => openQuestion(who, radio) !== null);
  if (told || (asking && Object.keys(radio.pocket).length)) {
    list.push({
      ...chats,
      id: "radio",
      emoji: "📻",
      title: "Сарафанное радио",
      text: "Расскажи кому-нибудь новость из кармана: в чате вкладка «Новость».",
      have: told ? 1 : 0,
      need: 1,
    });
  }

  if (isBureauOpen()) {
    const bureau = readBureau();
    const boredom = { where: "Бюро Скуки" as const };
    if (isMarketFree(bureau)) {
      const calling = activeRaids(bureau).some(hasProblem);
      const sent = raidRules.perDay - raidsLeft(bureau);
      const free = raidGnomes().filter((gnome) => gnome.found && !cannotGo(gnome.id, bureau)).length;
      const need = Math.min(raidRules.perDay, sent + Math.min(free, openRaids().length));
      if (need) list.push({
        ...boredom,
        id: "district",
        emoji: "🗺️",
        title: "Отправить гномов в районы",
        text: calling ? "Гном в районе зовёт! Ответь ему." : need > 1 ? "Сегодня можно отправить двоих." : "Сегодня свободен один гном.",
        have: sent,
        need,
        go: { text: "На карту Бюро", href: hrefFor({ name: "questBureau" }) },
      });
      list.push({
        ...boredom,
        id: "trip",
        emoji: "👟",
        title: "Вылазка самой",
        text: "Если выберешься из дома. Для общей надбавки не нужна.",
        have: Math.min(1, tripRules.perDay - tripsLeft(bureau)),
        need: 1,
        extra: true,
        go: { text: "Выбрать район", href: hrefFor({ name: "questBureau" }) },
      });
    }
    const sat = satToday(bureau);
    const played = movesOn(bureau.table, dayNow()) > 0;
    if (isNedHere() || sat || played) {
      list.push({
        ...boredom,
        id: "ned",
        emoji: "🎲",
        title: "Пан Нед",
        text: `Подсесть на скамейку или сделать ход в партии (до ${nedTable.turnsPerDay} в день).`,
        have: sat || played ? 1 : 0,
        need: 1,
        go: { text: "К пану Неду", href: hrefFor({ name: "questBureau", id: "ned" }) },
      });
    }
  }

  return list.map((item) => ({ ...item, paid: paid.includes(item.id) }));
}

/** Takes the coins for a finished thing, once a day; the bonus for the whole day also once. */
export function takePay(id: string) {
  const list = dailyList();
  const item = list.find((d) => d.id === id);
  if (!item || item.paid || item.have < item.need) return;
  const paid = [...readNotebook().paid, id];
  const whole = !paid.includes(ALL) && list.every((d) => d.extra || paid.includes(d.id));
  writeNotebook({ paid: whole ? [...paid, ALL] : paid });
  const hq = readHQ();
  hq.money += DAILY_PAY + (whole ? DAILY_BONUS : 0);
  writeHQ(hq);
}
