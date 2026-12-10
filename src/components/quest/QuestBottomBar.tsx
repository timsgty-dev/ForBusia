import { hrefFor, type Route } from "../../hooks/useRoute";

type Tab = { route: Route; icon: string; label: string };

const tabs: Tab[] = [
  { route: { name: "questTasks" }, icon: "📋", label: "Список задач" },
  { route: { name: "questChats" }, icon: "💬", label: "Чат" },
  { route: { name: "questIdeas" }, icon: "💡", label: "Идеи" },
];

type Props = {
  /** Highlights the tab of the screen that is open. */
  active?: Route["name"];
};

/** One rounded rectangle split into three buttons by two thin lines. */
export function QuestBottomBar({ active }: Props) {
  return (
    <nav className="quest-bottom-bar" aria-label="Разделы квеста">
      {tabs.map((tab) => (
        <a
          key={tab.route.name}
          href={hrefFor(tab.route)}
          className={active === tab.route.name ? "is-active" : undefined}
          aria-current={active === tab.route.name ? "page" : undefined}
        >
          <span aria-hidden="true">{tab.icon}</span>
          {tab.label}
        </a>
      ))}
    </nav>
  );
}
