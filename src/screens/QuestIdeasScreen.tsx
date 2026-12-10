import { QuestBottomBar } from "../components/quest/QuestBottomBar";
import { hrefFor } from "../hooks/useRoute";

/** Placeholder ideas — replace with the real content later. */
const ideas = [
  { emoji: "☕", title: "Кофе на Рынке", text: "Выбрать самое уютное кафе и попробовать что-то новое." },
  { emoji: "🚤", title: "Прогулка по Одре", text: "Покататься на кораблике или взять каяк." },
  { emoji: "🌸", title: "Японский сад", text: "Сходить в Szczytnicki park весной, когда всё цветёт." },
  { emoji: "🎡", title: "Вечерний Вроцлав", text: "Посмотреть, как зажигают фонари на Тумском острове." },
];

export function QuestIdeasScreen() {
  return (
    <section className="quest-page" aria-labelledby="ideas-title">
      <header className="tg-header">
        <a className="tg-icon-btn" href={hrefFor({ name: "quest" })} aria-label="К карте">
          ←
        </a>
        <h1 id="ideas-title" className="tg-header-title">
          Идеи
        </h1>
        <span className="tg-icon-btn tg-icon-spacer" aria-hidden="true" />
      </header>

      <ul className="quest-ideas">
        {ideas.map((idea) => (
          <li key={idea.title}>
            <span aria-hidden="true">{idea.emoji}</span>
            <strong>{idea.title}</strong>
            <p>{idea.text}</p>
          </li>
        ))}
      </ul>

      <QuestBottomBar active="questIdeas" />
    </section>
  );
}
