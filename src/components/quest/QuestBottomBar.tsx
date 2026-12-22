import { useState } from "react";
import { anyNews } from "../../lib/gnomeTrust";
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

/** One rounded rectangle split into four buttons by thin lines. */
export function QuestBottomBar({ active, onReselect }: Props) {
  const [news] = useState(anyNews);
  const [atHQ] = useState(hqCalls);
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
          <span aria-hidden="true">{tab.icon}</span>
          {tab.label}
          {news && tab.route.name === "questChats" ? (
            <i className="tg-new" role="img" aria-label="Есть новое сообщение" />
          ) : null}
          {atHQ && tab.route.name === "questIdeas" ? (
            <i className="tg-new" role="img" aria-label="В штабе что-то ждёт" />
          ) : null}
        </a>
      ))}
    </nav>
  );
}
