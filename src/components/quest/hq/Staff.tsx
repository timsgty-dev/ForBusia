import { coup } from "../../../config/questCoup";
import { isUnderground } from "../../../lib/questCoup";
import { MarkArt } from "../RebelMark";
import { raidTexts } from "../../../config/questRaids";
import { activeRaids } from "../../../lib/bureauRaids";
import { readBureau } from "../../../storage/questBureau";
import { useState } from "react";
import { boss, coins, money, readingFallback, readings, terms as termsTable } from "../../../config/questHQ";
import { hrefFor } from "../../../hooks/useRoute";
import {
  archiveClues,
  BOSS,
  bossFound,
  candidates,
  dueMeeting,
  fire,
  gnomeById,
  hire,
  hireBoss,
  hirePrice,
  hoursFor,
  jobOf,
  mission,
  onStrike,
  pinnedClues,
  owedDays,
  termsFor,
} from "../../../lib/questHQ";
import { readGnome } from "../../../storage/questGnomes";
import type { HQState } from "../../../storage/questHQ";
import { DeskAssembly } from "./DeskAssembly";
import { DeskTask } from "./DeskTask";
import { Hearts, Portrait, Progress, Sheet, timeLeft } from "./Sheet";

type Common = { hq: HQState; onChange: (hq: HQState) => void; onArchive: () => void; onClose: () => void };

const clueTitle = (hq: HQState, id: string) =>
  id === "town" ? "дело горожан" : ([...archiveClues(hq), ...pinnedClues(hq)].find((c) => c.id === id)?.title ?? "улика");

/** Why he cannot be taken on yet; empty when he can. */
const lacks = (hq: HQState, hearts: number) =>
  hearts < money.hireHearts
    ? `нужно ${money.hireHearts} ♥`
    : hq.money < hirePrice(hq)
      ? `не хватает ${coins(hirePrice(hq) - hq.money)}`
      : "";

/** One of the four desks: hire somebody, or see how he is doing. */
export function DeskSheet({ desk, hq, onChange, onArchive, onClose }: Common & { desk: number }) {
  const worker = hq.staff.find((w) => w.desk === desk);
  const [firing, setFiring] = useState(false);
  const [assembled, setAssembled] = useState(false);

  if (assembled) {
    const helper = hq.staff.find((w) => !isUnderground(w.id));
    return (
      <DeskAssembly
        desk={desk}
        worker={(helper && gnomeById(helper.id)) || boss}
        onClose={() => {
          setAssembled(false);
          onClose();
        }}
      />
    );
  }

  if (!worker && !hq.desks.includes(desk)) {
    return (
      <DeskTask desk={desk} hq={hq} onChange={onChange} onOpened={() => setAssembled(true)} onClose={onClose} />
    );
  }

  if (!worker) {
    const list = candidates(hq);
    return (
      <Sheet title="Наём в штаб" sub={`Свободный стол · в кассе ${coins(hq.money)}`} onClose={onClose}>
        <div className="hq-stats">
          <span>
            <b>{coins(hirePrice(hq))}</b>наём
          </span>
          <span>
            <b>{coins(termsTable[money.hireHearts].wage)}</b>в день при {money.hireHearts} ♥
          </span>
          <span>
            <b>{money.hireHearts} ♥</b>минимум
          </span>
        </div>
        {list.map(({ gnome, hearts }) => {
          const no = (isUnderground(gnome.id) ? coup.run.stamp.toLowerCase() : lacks(hq, hearts)) || (activeRaids(readBureau()).some((raid) => raid.gnome === gnome.id) ? raidTexts.hurt.away : "");
          return (
            <article key={gnome.id} className="hq-card">
              <Portrait color={gnome.color} emoji={gnome.emoji} />
              <div>
                <b>{gnome.name}</b>
                <Hearts count={hearts} />
                <small>
                  {hearts >= money.hireHearts
                    ? `${hoursFor(gnome.id)} ч на улику · берёт ${termsFor(gnome.id).wage} зв./день · приносит ${termsFor(gnome.id).income} в день`
                    : gnome.status}
                </small>
              </div>
              {no ? (
                <span className="hq-chip">{no}</span>
              ) : (
                <button type="button" className="hq-buy" onClick={() => onChange(hire(gnome.id, desk))}>
                  Нанять
                </button>
              )}
            </article>
          );
        })}
        {list.length ? null : (
          <p className="hq-empty">
            <span aria-hidden="true">🧙</span>
            Пока нанимать некого: найди гномов на карте.
          </p>
        )}
        <a className="hq-row" href={hrefFor({ name: "questChats" })}>
          <b>💬 Познакомиться поближе</b>
          <small>в чате</small>
        </a>
      </Sheet>
    );
  }

  const gnome = gnomeById(worker.id)!;
  if (isUnderground(worker.id)) {
    return (
      <Sheet title={gnome.name} sub="Работник штаба" art={<Portrait color={gnome.color} emoji={gnome.emoji} />} onClose={onClose}>
        <div className="hq-status is-bad">
          <b>{coup.run.title}</b>
          <span>{coup.run.text}</span>
        </div>
        <svg className="cp-sign" viewBox="-30 -26 60 56" aria-hidden="true">
          <MarkArt />
        </svg>
      </Sheet>
    );
  }
  const job = jobOf(hq, worker.id);
  const terms = termsFor(worker.id);
  const strike = onStrike(worker.paidDay);
  const owed = owedDays(worker.paidDay) * terms.wage;
  return (
    <Sheet
      title={gnome.name}
      sub="Работник штаба"
      art={<Portrait color={gnome.color} emoji={gnome.emoji} mood={strike ? "strike" : job ? "work" : undefined} />}
      onClose={onClose}
    >
      <div className={`hq-status${strike ? " is-bad" : ""}`}>
        <b>{strike ? "Бастует" : job ? "Расшифровывает" : "Свободен"}</b>
        <span>
          {strike
            ? "Сначала зарплата, потом улики."
            : job
              ? `${clueTitle(hq, job.clue)} · ещё ${timeLeft(job.until)}`
              : "Понемногу зарабатывает звяки."}
        </span>
        {job ? <Progress from={job.from} until={job.until} /> : null}
      </div>
      <div className="hq-stats">
        <span>
          <b>
            <Hearts count={readGnome(worker.id).hearts} />
          </b>
          дружба
        </span>
        <span>
          <b>{hoursFor(worker.id)} ч</b>на улику
        </span>
        <span>
          <b>{coins(terms.wage)}</b>в день
        </span>
        <span>
          <b>{coins(terms.income)}</b>в день приносит
        </span>
        <span>
          <b>{coins(owed)}</b>долг
        </span>
      </div>
      <button type="button" className="hq-main" disabled={strike || Boolean(job)} onClick={onArchive}>
        📄 Дать улику из архива
      </button>
      <a className="hq-row" href={hrefFor({ name: "questChat", id: worker.id })}>
        <b>💬 Поговорить</b>
      </a>
      <button
        type="button"
        className="hq-quiet"
        onClick={() => {
          if (!firing) return setFiring(true);
          onChange(fire(worker.id));
          onClose();
        }}
      >
        {firing ? "Точно уволить? Нажми ещё раз" : "Уволить"}
      </button>
    </Sheet>
  );
}

/** The boss's desk: hiring him, the meeting and the important mission. */
export function BossSheet({ hq, onChange, onArchive, onClose, onMeeting }: Common & { onMeeting: () => void }) {
  const meeting = dueMeeting(hq);
  const job = jobOf(hq, BOSS);
  const strike = hq.boss ? onStrike(hq.boss.paidDay) : false;
  // a second look at what already hangs on the board
  const again = hq.boss ? pinnedClues(hq).filter((c) => !hq.reports[c.id]?.detailed) : [];
  const deep = hq.boss ? pinnedClues(hq).filter((c) => hq.reports[c.id]?.detailed) : [];
  if (!hq.boss && !bossFound()) {
    return (
      <Sheet title="Стол начальника" sub="Начальника пока нет" tone="boss" onClose={onClose}>
        <p className="hq-empty">
          <span aria-hidden="true">❓</span>
          {hq.bossQuest
            ? boss.hint
            : hq.staff.length
              ? "Твой работник кое-кого знает. Спроси в чате, кого можно поставить начальником."
              : "Сначала найми хотя бы одного работника: он подскажет, кого искать."}
        </p>
        {hq.bossQuest ? (
          <a className="hq-row" href={hrefFor({ name: "questMap", id: boss.id })}>
            <b>🗺️ Искать на карте</b>
            <small>центр</small>
          </a>
        ) : hq.staff.some((w) => !isUnderground(w.id)) ? (
          <a className="hq-row" href={hrefFor({ name: "questChat", id: hq.staff.find((w) => !isUnderground(w.id))!.id })}>
            <b>💬 Спросить в чате</b>
            <small>{gnomeById(hq.staff.find((w) => !isUnderground(w.id))!.id)?.name}</small>
          </a>
        ) : null}
      </Sheet>
    );
  }

  return (
    <Sheet
      title={boss.name}
      sub={boss.title}
      tone="boss"
      art={<Portrait color={boss.color} emoji={boss.emoji} />}
      onClose={onClose}
    >
      <p className="hq-quote">{boss.about}</p>
      {!hq.boss ? (
        <>
          <div className="hq-stats">
            <span>
              <b>{coins(money.bossHire)}</b>наём
            </span>
            <span>
              <b>{coins(money.bossWage)}</b>в день
            </span>
            <span>
              <b>{coins(hq.money)}</b>в кассе
            </span>
          </div>
          <ul className="hq-checks">
            <li className={hq.staff.length ? "is-done" : undefined}>Есть хотя бы один работник</li>
            <li className={hq.money >= money.bossHire ? "is-done" : undefined}>В кассе {coins(money.bossHire)}</li>
          </ul>
          <button
            type="button"
            className="hq-main"
            disabled={!hq.staff.length || hq.money < money.bossHire}
            onClick={() => onChange(hireBoss())}
          >
            Нанять начальника
          </button>
        </>
      ) : (
        <>
          <div className={`hq-status${strike ? " is-bad" : ""}`}>
            <b>Совещание</b>
            <span>
              {strike
                ? "Без зарплаты не заседаю."
                : meeting
                  ? `Итоги главы ${meeting.chapter} ещё не подведены.`
                  : "Всё обсудили. Следующее — после новой главы."}
            </span>
          </div>
          <button type="button" className="hq-main" disabled={!meeting || !hq.staff.length || strike} onClick={onMeeting}>
            🔔 Созвать совещание
          </button>
          {job ? (
            <div className="hq-status">
              <b>Важная миссия</b>
              <span>
                {clueTitle(hq, job.clue)} · ещё {timeLeft(job.until)}
              </span>
              <Progress from={job.from} until={job.until} />
            </div>
          ) : (
            <button type="button" className="hq-row" onClick={onArchive}>
              <b>📮 Важная расшифровка</b>
              <small>бесплатно · выбрать новую улику</small>
            </button>
          )}
          {!job && again.length ? (
            <>
              <h3>Повторная экспертиза · с доски</h3>
              {again.map((clue) => (
                <button
                  key={clue.id}
                  type="button"
                  className="hq-row"
                  disabled={strike}
                  onClick={() => onChange(mission(clue.id))}
                >
                  <b>🔎 {clue.title}</b>
                  <small>бесплатно · найдёт ещё одну деталь к утру</small>
                </button>
              ))}
            </>
          ) : null}
          {deep.length ? (
            <>
              <h3>Заключения</h3>
              {deep.map((clue) => (
                <div key={clue.id} className="hq-report">
                  <p className="hq-report-by">{clue.title}</p>
                  <p>{(readings[clue.id] ?? readingFallback).deep}</p>
                </div>
              ))}
            </>
          ) : null}
        </>
      )}
    </Sheet>
  );
}
