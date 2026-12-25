import { useState } from "react";
import { gnomeFriends } from "../../../config/questGnomes";
import { ALL_GNOMES, dayText, hqTools, sideQuests, type SideQuest } from "../../../lib/authorCatalog";
import { sideTimes, type SideTime } from "../../../lib/authorDates";
import { gnomeStage, gnomeStages } from "../../../lib/questMoments";
import { readGnome } from "../../../storage/questGnomes";
import { AuthorFriendship } from "../AuthorFriendship";
import { heartsText, Icon, Part, Row, Stages, type Launch } from "./parts";

const GNOME_KEY = "kotik.author.gnome";

type Props = {
  /** The quest that is open; nothing is the list. */
  detail?: string;
  onOpen: (detail?: string) => void;
  launch: Launch;
};

/** The side quests: only the name and when it opens, the rest on the page of the quest. */
export function AuthorSide({ detail, onOpen, launch }: Props) {
  const [quests] = useState(sideQuests);
  const [gnomes] = useState(() => sideTimes().gnomes);
  const quest = quests.find(({ id }) => id === detail);

  if (detail === "hq") return <Headquarters onBack={() => onOpen()} launch={launch} />;
  if (detail === "gnomes") return <Gnomes time={gnomes} onBack={() => onOpen()} launch={launch} />;
  if (quest) return <Quest quest={quest} onBack={() => onOpen()} launch={launch} />;

  return (
    <>
      <h2>Дополнительные квесты</h2>
      <div className="author-card">
        <Door title="Штаб" when="деньги, столы, обучение" onClick={() => onOpen("hq")} />
        <Door title="Гномы" when={whenText(gnomes)} onClick={() => onOpen("gnomes")} />
        {quests.map(({ id, title, time }) => (
          <Door key={id} title={title} when={whenText(time)} until={time.until} onClick={() => onOpen(id)} />
        ))}
      </div>
      <p className="author-hint">Красным отмечено то, что можно не успеть.</p>
    </>
  );
}

const whenText = ({ from, after }: SideTime) => (from ? `с ${dayText(from)}` : after);

function Door({ title, when, until, onClick }: { title: string; when?: string; until?: number; onClick: () => void }) {
  return (
    <button type="button" className="author-door" onClick={onClick}>
      <i className={`author-dot is-${until ? "limited" : "side"}`} aria-hidden="true" />
      <b>{title}</b>
      <span className="author-aside">
        {when}
        {/* the last day she still has, not the midnight after it */}
        {until ? <strong>до {dayText(until - 1)}</strong> : null}
      </span>
      <Icon name="next" />
    </button>
  );
}

function Head({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <div className="author-head">
      <button type="button" aria-label="Назад, ко всем доп. квестам" onClick={onBack}>
        <Icon name="back" />
      </button>
      <h2>{title}</h2>
    </div>
  );
}

function Quest({ quest, onBack, launch }: { quest: SideQuest; onBack: () => void; launch: Launch }) {
  const [current] = useState(quest.current);
  return (
    <>
      <Head title={quest.title} onBack={onBack} />
      <p className="author-hint">{quest.time.note}</p>
      {current === null ? <p className="author-hint">Рейс ушёл: сейчас уже после 31 декабря.</p> : null}
      <div className="author-card">
        <Stages stages={quest.stages} current={current} onPick={(i) => launch(`side:${quest.id}:${i}`)} />
      </div>
      {quest.hint ? <p className="author-hint">{quest.hint}</p> : null}
    </>
  );
}

/** Shortcuts for checking the headquarters without waiting. */
function Headquarters({ onBack, launch }: { onBack: () => void; launch: Launch }) {
  return (
    <>
      <Head title="Штаб" onBack={onBack} />
      {hqTools.map(({ title, tools }) => (
        <Part key={title} title={title}>
          <div className="author-card">
            {tools.map((tool) => (
              <Row key={tool.id} title={tool.title} onClick={() => launch(`hq:${tool.id}`)} />
            ))}
          </div>
        </Part>
      ))}
    </>
  );
}

/** Pick one gnome or all of them, then the stage. */
function Gnomes({ time, onBack, launch }: { time: SideTime; onBack: () => void; launch: Launch }) {
  const [gnomes] = useState(() =>
    gnomeFriends.map((gnome) => {
      const stage = gnomeStage(gnome.id);
      return { ...gnome, stage, hearts: stage >= 2 ? readGnome(gnome.id).hearts : null };
    }),
  );
  const [picked, setPicked] = useState(() => window.sessionStorage.getItem(GNOME_KEY) ?? ALL_GNOMES);
  const one = gnomes.find((gnome) => gnome.id === picked);
  const chosen = one ? [one] : gnomes;
  const same = chosen.every((gnome) => gnome.stage === chosen[0].stage);

  const pick = (id: string) => {
    window.sessionStorage.setItem(GNOME_KEY, id);
    setPicked(id);
  };

  return (
    <>
      <Head title="Гномы" onBack={onBack} />
      <p className="author-hint">
        {time.note} Найдено {gnomes.filter((gnome) => gnome.stage >= 2).length} из {gnomes.length}, друзей{" "}
        {gnomes.filter((gnome) => gnome.stage === 5).length}.
      </p>
      <div className="author-gnomes">
        <button type="button" className="is-all" aria-pressed={!one} onClick={() => pick(ALL_GNOMES)}>
          Все сразу
        </button>
        {gnomes.map((gnome) => (
          <button key={gnome.id} type="button" aria-pressed={gnome === one} onClick={() => pick(gnome.id)}>
            <i aria-hidden="true">{gnome.emoji}</i>
            {gnome.title}
            <small>{gnome.hearts === null ? "не найден" : gnome.hearts <= 0 ? "блокировка" : heartsText(gnome.hearts)}</small>
          </button>
        ))}
      </div>

      <Part title={one ? `${one.title}, ${one.district}` : `Все гномы: ${gnomes.length}`}>
        <div className="author-card">
          <Stages
            stages={gnomeStages}
            current={same ? chosen[0].stage : null}
            onPick={(i) => launch(`gnome:${one?.id ?? ALL_GNOMES}:${i}`)}
          />
        </div>
      </Part>
      <p className="author-hint">
        Основной квест останется на месте. Если глава 1 ещё не пройдена, она засчитается: без неё гномов нет на карте.
      </p>
      <AuthorFriendship />
    </>
  );
}
