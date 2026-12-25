import { useState } from "react";
import { questBureau, departments } from "../../config/questBureau";
import { bureauLessons } from "../../config/questBureauSchool";
import { gnomeFriends } from "../../config/questGnomes";
import { bones, dossiers } from "../../config/questDossier";
import { noTable } from "../../lib/nedTable";
import { NED_LEAVES } from "./BureauNed";
import { gnomeTraits, raidEvents, raidRules } from "../../config/questRaids";
import { isWelcomeSeen, resetWelcome } from "../../lib/bureauWelcome";
import { isClockMoved } from "../../lib/authorClock";
import { sideTimes } from "../../lib/authorDates";
import { activeRaids, matchOf, newRaidDay, raidGnomes, raidScore, raidsLeft, skipHour, startScore, tripsLeft } from "../../lib/bureauRaids";
import { currentDepartment, departmentStatus, districtStatus } from "../../lib/questBureau";
import { bureauDays, bureauStep, bureauSteps, dressGnomes, openBureau, prepareBureau } from "../../lib/questMoments";
import { readHQ } from "../../storage/questHQ";
import { readBureau, writeBureau, type BureauState } from "../../storage/questBureau";
import { Choice, Part, Row, Stages, type Attempt, type Launch } from "./author/parts";
import { districtName } from "./BureauRaid";

/** The part stays chosen through the reloads. */
const PART_KEY = "kotik.author.bureau";
const parts = [
  ["Моменты", "moments"],
  ["Вылазки", "raids"],
  ["Гномы", "gnomes"],
  ["Отделы", "departments"],
  ["Пан Нед", "ned"],
  ["Обучение", "school"],
  ["Дни", "days"],
] as const;
type PartId = (typeof parts)[number][1];

type Props = {
  attempt: Attempt;
  launch: Launch;
  /** Something was changed without a reload: the screen under the menu is out of date. */
  onDirty: () => void;
};

const crews = [
  ["Ни одного", 0],
  ["Один", 1],
  ["Трое", 3],
  ["Все 12", gnomeFriends.length],
] as const;

const ready = departments.filter(({ boss }) => boss);

/** The page «Бюро Скуки»: any situation of the side quest in one or two taps. */
export function AuthorBureau({ attempt, launch, onDirty }: Props) {
  const [state, setState] = useState(readBureau);
  const [at] = useState(bureauStep);
  const [picked, setPicked] = useState("");
  const [part, setPart] = useState<PartId>(
    () => parts.find(([, id]) => id === window.sessionStorage.getItem(PART_KEY))?.[1] ?? "moments",
  );
  const choose = (id: PartId) => {
    window.sessionStorage.setItem(PART_KEY, id);
    setPart(id);
  };

  /** Changes the state at once; the menu stays open. */
  const tweak = (change: (now: BureauState) => Partial<BureauState> | void) =>
    attempt(
      prepareBureau().then(() => {
        const changed = change(readBureau());
        if (changed) writeBureau(changed);
        setState(readBureau());
        onDirty();
      }),
    );
  const now = currentDepartment(state);
  const dossier = now && dossiers[now.id];
  /** Six districts free and the ordinary bans down: only the head's own is left. */
  const toCourt = () =>
    attempt(
      openBureau(`/quest/buro/${now!.id}`).then(() => {
        const was = readBureau();
        const his = now!.boss!.decree.id;
        writeBureau({
          won: [...new Set([...was.won, ...(now!.districts ?? []).slice(0, now!.need)])],
          lifted: [...new Set([...was.lifted.filter((id) => id !== his), questBureau.start.decree.id, ...now!.decrees.map(({ id }) => id)])],
          court: { ...was.court, [now!.id]: 0 },
          strikes: 0,
          pauseTill: 0,
        });
        window.location.reload();
      }),
    );
  const rig = (part: BureauState["rig"]) => tweak((now) => ({ rig: { ...now.rig, ...part } }));

  const crew = raidGnomes().filter(({ found }) => found);
  const hearts = crew.length && crew.every((gnome) => gnome.hearts === crew[0].hearts) ? crew[0].hearts : null;
  const hired = readHQ().staff.filter(({ id }) => id in gnomeTraits).length;
  const away = activeRaids(state);
  const districts = ready.flatMap(({ districts: ids = [] }) => ids);
  const target = districts.includes(picked) ? picked : districts[0];
  const { from, note } = sideTimes().bureau;
  // on another day the calendar decides, and there is nothing to change before the first one
  const isTooEarly = isClockMoved() && Date.now() < (from ?? 0);

  const starts = (
    <Part title="Начать с момента" note="Сегодняшним днём. Гномы и настройки следующей вылазки не сбиваются.">
      <div className="author-card">
        <Stages stages={bureauSteps} current={at} onPick={(i) => launch(`bureau:${i}`)} />
      </div>
    </Part>
  );
  const calendar = (
    <Part title="По календарю" note="Как у неё на телефоне в этот день. Назад: «В сегодня» наверху этого меню.">
      <div className="author-card">
        {bureauDays.map(({ day, title, note: about }) => (
          <Row key={day} title={title} note={about} onClick={() => launch(`bureau-day:${day}`)} />
        ))}
      </div>
    </Part>
  );
  if (isTooEarly) {
    return (
      <>
        <h2>Бюро Скуки</h2>
        <p className="author-hint">Приложение сейчас в дне, когда Бюро ещё нет.</p>
        {starts}
        {calendar}
      </>
    );
  }

  return (
    <>
      <h2>Бюро Скуки</h2>
      <Choice options={parts} value={part} onPick={choose} />
      {isClockMoved() ? <p className="author-hint">Приложение сейчас в другом дне: кабинет открыт только по календарю.</p> : null}

      {part === "moments" ? (
        <>
          <Part title="Открыть">
            <div className="author-chips">
              <button type="button" onClick={() => attempt(openBureau("/quest/map"))}>
                Карту
              </button>
              <button type="button" onClick={() => attempt(openBureau("/quest/buro"))}>
                Пять отделов
              </button>
              <button type="button" onClick={() => attempt(openBureau("/quest/buro/ned"))}>
                Пан Нед
              </button>
              <button type="button" onClick={() => attempt(openBureau("/quest/tasks"))}>
                Задачи
              </button>
            </div>
          </Part>

          {starts}
          <p className="author-hint">{note}</p>
        </>
      ) : null}
      {part === "raids" ? (
        <>
          <Part
            title="Вылазки"
            note={away.length ? away.map((raid) => `${districtName(raid.district)}: на шкале ${raidScore(raid)}, решено ${raid.picks.length} из 2`).join(". ") : "Сейчас никто не в пути. Отправь гнома, вернись сюда и промотай час."}
          >
            <div className="author-chips">
              <button type="button" disabled={!away.length} onClick={() => tweak(() => void skipHour())}>
                Прошёл час: пришла проблема
              </button>
              <button type="button" onClick={() => tweak(() => void newRaidDay())}>
                Новый день: всё можно снова
              </button>
            </div>
            <p className="author-hint">
              Сегодня осталось: гномов {raidsLeft(state)}, своих поездок {tripsLeft(state)}. Чем кончится вылазка:
            </p>
            <Choice
              options={[
                ["Честно", undefined],
                ["Удача", true],
                ["Провал", false],
              ]}
              value={state.rig?.won}
              onPick={(won) => rig({ won })}
            />
            <label>
              Первая проблема у следующего гнома
              <select value={state.rig?.event ?? ""} onChange={(e) => rig({ event: numberOf(e.target.value) })}>
                <option value="">Случайная</option>
                {raidEvents.map(({ text }, i) => (
                  <option key={text} value={i}>
                    {i + 1}. {text}
                  </option>
                ))}
              </select>
            </label>
          </Part>

          <Part title="Поездка Буси" note="Чтобы проверить из дома, включи «Как будто я там»: место и расстояние между снимками не проверяются.">
            <Choice
              options={[
                ["Проверять место", undefined],
                ["Как будто я там", true],
              ]}
              value={state.rig?.here}
              onPick={(here) => rig({ here })}
            />
          </Part>
        </>
      ) : null}
      {part === "gnomes" ? (
        <>
          <Part title="Кто найден" note={`Найдено ${crew.length}, из них работают в штабе и не могут пойти: ${hired}. Меняет гномов во всём квесте.`}>
            <Choice options={crews.map(([title, n]) => [title, n])} value={crew.length} onPick={(n) => tweak(() => dressGnomes(n))} />
            <Choice options={[1, 2, 3, 4, 5].map((n) => [`${n} ♥`, n])} value={hearts} onPick={(n) => tweak(() => dressGnomes(crew.length, n))} />
          </Part>

          <Part title="Кто куда подходит" note={`Сколько на шкале в начале. Каждое верное решение +${raidRules.good}, плохое ${raidRules.wrong}, нужно ${raidRules.enough}. Буся видит шкалу только после отправки.`}>
            <label>
              Район
              <select value={target} onChange={(e) => setPicked(e.target.value)}>
                {districts.map((id) => (
                  <option key={id} value={id}>
                    {districtName(id)}
                  </option>
                ))}
              </select>
            </label>
            <ul className="author-odds">
              {raidGnomes()
                .map((gnome) => ({ ...gnome, score: startScore(target, gnome.id) }))
                .sort((a, b) => b.score - a.score)
                .map(({ id, title, score, found }) => (
                  <li key={id}>
                    <span>
                      {title}, {gnomeTraits[id].name.toLowerCase()}
                      {{ fits: ", подходит", bad: ", трудно", plain: "" }[matchOf(target, id)]}
                      {found ? "" : " (не найден)"}
                    </span>
                    <b>{score}</b>
                  </li>
                ))}
            </ul>
            <div className="author-chips">
              <button type="button" onClick={() => attempt(openBureau(`/quest/buro/${target}`))}>
                Открыть этот район
              </button>
            </div>
          </Part>
        </>
      ) : null}
      {part === "departments" ? (
        <>
          <p className="author-hint">Изменения видны сразу, меню не закрывается. Последнее можно отменить стрелкой наверху.</p>
          {ready.map((department) => (
            <Part key={department.id} title={department.title} note={`${departmentStatus(department, state)} Нажми на район или запрет, чтобы включить или выключить.`}>
              <div className="author-chips">
                {(department.districts ?? []).map((id) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={districtStatus(id) === "free"}
                    disabled={state.signed.includes(department.id)}
                    onClick={() => tweak((now) => ({ won: toggle(now.won, id), raids: now.raids.filter((raid) => raid.district !== id) }))}
                  >
                    {districtName(id)}
                  </button>
                ))}
              </div>
              <div className="author-chips is-column">
                {[questBureau.start.decree, ...department.decrees, department.boss!.decree].map(({ id, text }) => {
                  const lifted = state.lifted.includes(id);
                  return (
                    <button key={id} type="button" aria-pressed={lifted} onClick={() => tweak((now) => ({ lifted: toggle(now.lifted, id) }))}>
                      {text}
                      <small>{lifted ? "снят" : "висит"}</small>
                    </button>
                  );
                })}
                <button type="button" aria-pressed={state.signed.includes(department.id)} onClick={() => tweak((now) => ({ signed: toggle(now.signed, department.id) }))}>
                  Акт подписан
                  <small>все районы отдела свободны</small>
                </button>
                <button type="button" aria-pressed={state.ned.includes(department.id)} onClick={() => tweak((now) => ({ ned: toggle(now.ned, department.id) }))}>
                  Партия с паном Недом сыграна
                </button>
                <button type="button" disabled={state.pauseTill < Date.now()} onClick={() => tweak(() => ({ pauseTill: 0, strikes: 0 }))}>
                  Закончить перерыв в кабинете
                </button>
              </div>
            </Part>
          ))}
        </>
      ) : null}
      {part === "ned" ? (
        <>
          <Part title="Костяшки в кармане" note="Тратятся в районе (переиграть, лишняя вылазка) и в кабинете (перерыв).">
            <Choice options={Array.from({ length: bones.max + 1 }, (_, n) => [String(n), n])} value={state.bones} onPick={(n) => tweak(() => ({ bones: n }))} />
          </Part>
          <Part title="Партия на вопрос" note="Финал после всех пяти отделов. Кнопка подписывает все акты и открывает лавку; сидеть можно с 8 до 17.">
            <div className="author-chips">
              <button
                type="button"
                onClick={() => {
                  const all = departments.map(({ id }) => id);
                  tweak((was) => ({ lifted: [...new Set([...was.lifted, questBureau.start.decree.id])], signed: all, ned: all, asked: -1, table: noTable }));
                  void attempt(openBureau("/quest/buro/ned"));
                }}
              >
                Показать партию на вопрос
              </button>
            </div>
          </Part>
          <Part title="Партия на лавке" note="Доска лежит между визитами. Пять ходов в день, с 8 до 17.">
            <div className="author-chips">
              <button type="button" onClick={() => tweak(() => ({ table: noTable }))}>
                Новая сдача
              </button>
              <button type="button" onClick={() => tweak((was) => ({ table: { ...was.table, day: 0, moves: 0 } }))}>
                Вернуть ходы на сегодня
              </button>
              <button
                type="button"
                onClick={() => {
                  sessionStorage.setItem(NED_LEAVES, "1");
                  void attempt(openBureau("/quest/buro/ned"));
                }}
              >
                Посмотреть уход в пять
              </button>
            </div>
          </Part>
          {now && dossier ? (
            <Part title={`Досье: ${now.title}`} note="Сколько листков рассказано. Когда кабинет открыт (и при раннем доступе), видны все пять.">
              <Choice options={[0, ...dossier.pages.map((_, i) => i + 1)].map((n) => [String(n), n])} value={state.pages[now.id] ?? 0} onPick={(n) => tweak((was) => ({ pages: { ...was.pages, [now.id]: n } }))} />
              <div className="author-chips">
                <button type="button" onClick={() => tweak(() => ({ visit: 0 }))}>
                  Можно посидеть ещё раз
                </button>
                <button type="button" onClick={() => attempt(openBureau("/quest/buro/ned"))}>
                  Открыть скамейку
                </button>
                <button type="button" onClick={toCourt}>
                  К отговоркам начальника
                </button>
              </div>
              <p className="author-hint">«К отговоркам»: на странице отдела нажми «Войти в кабинет».</p>
            </Part>
          ) : (
            <p className="author-hint">Сейчас нет открытого отдела с досье.</p>
          )}
        </>
      ) : null}
      {part === "school" ? (
        <>
          <Part
            title="Знакомство"
            note={`По «Начать» на главной, один раз: фильм (его пока нет) и сразу обучение. Сейчас: ${isWelcomeSeen() ? "уже было, «Начать» ведёт в штаб" : "ещё не было, начнётся по «Начать»"}.`}
          >
            <div className="author-chips">
              <button type="button" onClick={() => launch("bureau-school")}>
                Открыть с начала
              </button>
              <button type="button" onClick={() => tweak(() => void resetWelcome())}>
                Забыть, что знакомство было
              </button>
            </div>
          </Part>
          <Part title="Один урок" note="Пан Нед ведёт сам с 8 до 17, в другое время вместо него записка.">
            <div className="author-card">
              {bureauLessons.map(({ id, icon, title }) => (
                <Row key={id} title={`${icon} ${title}`} onClick={() => launch(`bureau-school:${id}`)} />
              ))}
            </div>
          </Part>
        </>
      ) : null}
      {part === "days" ? calendar : null}
    </>
  );
}

const numberOf = (value: string) => (value === "" ? undefined : Number(value));
const toggle = (list: string[], id: string) => (list.includes(id) ? list.filter((one) => one !== id) : [...list, id]);
