import type { Route } from "../hooks/useRoute";
import "../styles/quest.css";
import "../styles/quest-noir.css";
import { QuestChatScreen } from "./QuestChatScreen";
import { QuestChatsScreen } from "./QuestChatsScreen";
import { QuestIdeasScreen } from "./QuestIdeasScreen";
import { QuestIntroScreen } from "./QuestIntroScreen";
import { QuestMapScreen } from "./QuestMapScreen";
import { QuestTasksScreen } from "./QuestTasksScreen";

/** All quest screens (dev-only; App loads this module lazily). */
export function QuestRoutes({ route }: { route: Route }) {
  switch (route.name) {
    case "questIntro":
      return <QuestIntroScreen />;
    case "questTasks":
      return <QuestTasksScreen />;
    case "questChats":
      return <QuestChatsScreen />;
    case "questChat":
      return <QuestChatScreen key={route.id} id={route.id} />;
    case "questIdeas":
      return <QuestIdeasScreen />;
    default:
      return <QuestMapScreen />;
  }
}
