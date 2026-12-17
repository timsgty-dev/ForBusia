import { useCallback, useState } from "react";
import { MusicToggle } from "../components/quest/MusicToggle";
import { CipherLesson, DoorsLesson, PasswordLesson, Say, type Face } from "../components/quest/PupilLessons";
import { hrefFor, navigate } from "../hooks/useRoute";
import { isPupilOpen, meetPupil, pupilById } from "../lib/questPupils";
import { readPupil } from "../storage/questPupils";
import "../styles/quest-pupils.css";

/** The pupil's lesson before the chat: Даник's doors, Гоша's cipher, Кароль's passwords. */
export function QuestPupilScreen({ id }: { id: string }) {
  const pupil = pupilById(id);
  const [state] = useState(() => readPupil(id));
  const [done, setDone] = useState(state.played);
  // the skill is hers as soon as the lesson is passed, even if she leaves before the chat
  const finish = useCallback(() => {
    const p = pupilById(id);
    if (p && !readPupil(id).played) meetPupil(p);
    setDone(true);
  }, [id]);

  if (!pupil || !isPupilOpen(pupil) || !state.found) {
    return (
      <section className="quest-page">
        <p className="tg-empty">
          Сначала введи код с карточки. <a href={hrefFor({ name: "questChats" })}>К чатам</a>
        </p>
      </section>
    );
  }

  const g = pupil.game;
  const face: Face = { name: pupil.name, photo: null, emoji: pupil.emoji, color: pupil.color };
  const toChat = () => navigate({ name: "questChat", id: pupil.id });

  return (
    <section className="quest-page tg-chat" aria-labelledby="pupil-title">
      <header className="tg-header">
        <a className="tg-icon-btn" href={hrefFor({ name: "questChats" })} aria-label="К чатам">
          ←
        </a>
        <h1 id="pupil-title" className="tg-header-title">
          {g.title}
        </h1>
        <MusicToggle />
      </header>

      <div className="pp-game">
        {pupil.intro.map((text) => (
          <Say key={text} face={face} text={text} />
        ))}
        {state.played ? null : g.kind === "doors" ? (
          <DoorsLesson game={g} face={face} onDone={finish} />
        ) : g.kind === "cipher" ? (
          <CipherLesson game={g} face={face} onDone={finish} />
        ) : (
          <PasswordLesson game={g} face={face} onDone={finish} />
        )}
        {done ? g.win.map((text) => <Say key={text} face={face} text={text} />) : null}
        {done ? (
          <div className="pl-skill" role="status">
            <span aria-hidden="true">{pupil.skill.emoji}</span>
            <span>
              <small>Новый навык</small>
              <strong>{pupil.skill.title}</strong>
              {pupil.skill.text}
            </span>
          </div>
        ) : null}
        {done ? (
          <button type="button" className="pp-go" onClick={toChat}>
            {g.toChat}
          </button>
        ) : null}
      </div>
    </section>
  );
}
