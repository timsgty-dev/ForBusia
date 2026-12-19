import { useState } from "react";
import { MusicToggle } from "../components/quest/MusicToggle";
import { CipherStep, DoorsStep, PasswordStep, Talk, type Face } from "../components/quest/PupilLessons";
import type { Pupil } from "../config/questPupils";
import { hrefFor, navigate } from "../hooks/useRoute";
import { isPupilOpen, meetPupil, pupilById, pupilSkills } from "../lib/questPupils";
import { readPupil, writePupil } from "../storage/questPupils";
import "../styles/quest-pupils.css";

const stepCount = ({ game: g }: Pupil) =>
  g.kind === "doors" ? g.levels.length : g.kind === "cipher" ? g.steps.length : g.profiles.length;

/** The new skill and how many of the three she has. */
function SkillCard({ pupil }: { pupil: Pupil }) {
  const skills = pupilSkills();
  return (
    <div className="pl-skill" role="status">
      <span className="pl-skill-sign" aria-hidden="true">
        {pupil.skill.emoji}
      </span>
      <small>Новый навык</small>
      <strong>{pupil.skill.title}</strong>
      <p>{pupil.skill.text}</p>
      <ul aria-label={`Навыков: ${skills.filter(({ has }) => has).length} из ${skills.length}`}>
        {skills.map(({ pupil: p, has }) => (
          <li key={p.id} className={has ? "is-had" : undefined} aria-hidden="true">
            {has ? p.skill.emoji : "?"}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The pupil's lesson, entered from his chat: Даник's doors, Гоша's cipher, Кароль's passwords. */
export function QuestPupilScreen({ id }: { id: string }) {
  const pupil = pupilById(id);
  const total = pupil ? stepCount(pupil) : 0;
  const [found] = useState(() => readPupil(id).found);
  // total — the lesson is over
  const [step, setStep] = useState(() => {
    const saved = readPupil(id);
    return saved.played ? total : (saved.step ?? 0);
  });

  if (!pupil || !isPupilOpen(pupil) || !found) {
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
  const chat = { name: "questChat", id: pupil.id } as const;
  const now = step < total ? step : null;
  // saved as soon as the step is passed, even if she leaves before the next one
  const onWin = () => {
    if (now === null) return;
    if (now + 1 < total) writePupil(id, { step: now + 1 });
    else if (!readPupil(id).played) meetPupil(pupil);
  };
  const common = { face, onWin, onNext: () => setStep((n) => n + 1) };

  return (
    <section className="quest-page tg-chat" aria-labelledby="pupil-title">
      <header className="tg-header">
        <a className="tg-icon-btn" href={hrefFor(chat)} aria-label="В чат">
          ←
        </a>
        <div className="pl-title">
          <h1 id="pupil-title">{g.title}</h1>
          {now !== null ? (
            <span role="img" aria-label={`Шаг ${now + 1} из ${total}`}>
              {Array.from({ length: total }, (_, i) => (
                <i key={i} className={i < now ? "is-done" : i === now ? "is-now" : undefined} />
              ))}
            </span>
          ) : null}
        </div>
        <MusicToggle />
      </header>

      {/* a new key on every step: each one starts clean */}
      <div className={`pp-game${now !== null ? " is-lesson" : ""}`} key={step}>
        {now === null ? (
          <Talk face={face} lines={g.win}>
            <SkillCard pupil={pupil} />
            <button type="button" className="pp-go" onClick={() => navigate(chat)}>
              {g.toChat}
            </button>
          </Talk>
        ) : g.kind === "doors" ? (
          <DoorsStep game={g} step={now} {...common} />
        ) : g.kind === "cipher" ? (
          <CipherStep game={g} step={now} {...common} />
        ) : (
          <PasswordStep game={g} step={now} {...common} />
        )}
      </div>
    </section>
  );
}
