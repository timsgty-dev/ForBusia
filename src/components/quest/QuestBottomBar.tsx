import { useEffect, useState } from "react";
import { questBureau } from "../../config/questBureau";
import { useTicker } from "../../hooks/useTicker";
import { gnomeWaits } from "../../lib/bureauRaids";
import { isBureauWelcomeDue } from "../../lib/bureauWelcome";
import { preloadBureauFilm } from "./lazyFilms";
import { newsCount } from "../../lib/gnomeTrust";
import { hqCalls } from "../../lib/questNews";
import { hrefFor, type Route } from "../../hooks/useRoute";

type Tab = { route: Route; icon: string; label: string };

const tabs: Tab[] = [
  { route: { name: "questTasks" }, icon: "📋", label: "Задачи" },
  { route: { name: "questMap" }, icon: "🗺️", label: "Карта" },
  { route: { name: "questChats" }, icon: "💬", label: "Чат" },
  { route: { name: "questIdeas" }, icon: "🕵️", label: "Штаб" },
];

type Props = {
  /** Highlights the tab of the screen that is open. */
  active?: Route["name"];
  /** The open tab has been tapped again. */
  onReselect?: () => void;
};

/** The chat is a house with windows: a light is on when somebody has written. */
const ChatWindow = ({ lit }: { lit: boolean }) => (
  <svg className={`quest-bar-house${lit ? " is-lit" : ""}`} viewBox="0 0 30 26" aria-hidden="true">
    <path d="M15 1L29 10H26V25H4V10H1Z" fill="#c4614a" />
    <path d="M15 1L29 10H1Z" fill="#7c3f4e" />
    <g className="quest-bar-panes">
      <rect x="7" y="12.5" width="6.5" height="8" rx="3" />
      <rect x="16.5" y="12.5" width="6.5" height="8" rx="3" />
    </g>
  </svg>
);

/** One rounded rectangle split into four buttons by thin lines. */
export function QuestBottomBar({ active, onReselect }: Props) {
  const [news] = useState(newsCount);
  const [atHQ] = useState(hqCalls);
  useTicker(15_000);
  const waits = gnomeWaits();
  // the first time the map opens with the film of the Bureau (QuestRoutes.tsx): fetched ahead
  const meeting = isBureauWelcomeDue();
  useEffect(() => {
    if (meeting) preloadBureauFilm();
  }, [meeting]);
  return (
    <nav className="quest-bottom-bar" aria-label="Разделы квеста">
      {tabs.map((tab) => (
        <a
          key={tab.route.name}
          href={hrefFor(tab.route)}
          onClick={active === tab.route.name ? onReselect : undefined}
          className={active === tab.route.name ? "is-active" : undefined}
          aria-current={active === tab.route.name ? "page" : undefined}
        >
          {tab.route.name === "questChats" ? <ChatWindow lit={news > 0} /> : <span aria-hidden="true">{tab.icon}</span>}
          {tab.label}
          {news && tab.route.name === "questChats" ? (
            <i className="quest-bar-count" role="img" aria-label={`Новых сообщений: ${news}`}>{news}</i>
          ) : null}
          {waits && tab.route.name === "questTasks" ? (
            <i className="tg-new" role="img" aria-label={questBureau.map.waits} />
          ) : null}
          {atHQ && tab.route.name === "questIdeas" ? (
            <i className="tg-new" role="img" aria-label="В штабе что-то ждёт" />
          ) : null}
        </a>
      ))}
    </nav>
  );
}
