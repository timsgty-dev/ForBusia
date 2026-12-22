import { useEffect } from "react";
import type { Route } from "../hooks/useRoute";
import { QuestMapScreen } from "../components/quest/lazyMap";
import { holdQuestMusic } from "../lib/questMusic";
import "../styles/quest.css";
import "../styles/quest-noir.css";
import "../styles/quest-gnomes.css";
import { QuestCafeScreen } from "./QuestCafeScreen";
import { QuestChatScreen } from "./QuestChatScreen";
import { QuestCinemaScreen } from "./QuestCinemaScreen";
import { QuestChatsScreen } from "./QuestChatsScreen";
import { QuestFilmScreen } from "./QuestFilmScreen";
import { QuestIdeasScreen } from "./QuestIdeasScreen";
import { QuestIntroScreen } from "./QuestIntroScreen";
import { QuestMarketScreen } from "./QuestMarketScreen";
import { QuestPaperScreen } from "./QuestPaperScreen";
import { QuestPupilScreen } from "./QuestPupilScreen";
import { QuestTalkScreen } from "./QuestTalkScreen";
import { QuestTasksScreen } from "./QuestTasksScreen";
import { QuestTramScreen } from "./QuestTramScreen";
import { QuestYadvigaScreen } from "./QuestYadvigaScreen";

/** All quest screens; App loads this module lazily. */
export function QuestRoutes({ route }: { route: Route }) {
  // one tune for all screens, it goes on from tab to tab; the prologue has its own sound
  const withMusic = route.name !== "questIntro";
  useEffect(() => (withMusic ? holdQuestMusic() : undefined), [withMusic]);

  switch (route.name) {
    case "questIntro":
      return <QuestIntroScreen />;
    case "questMap":
      return <QuestMapScreen key={route.id} focusId={route.id} />;
    case "questMarket":
      return <QuestMarketScreen />;
    case "questPaper":
      return <QuestPaperScreen />;
    case "questYadviga":
      return <QuestYadvigaScreen />;
    case "questFilm":
      return <QuestFilmScreen />;
    case "questTalk":
      return <QuestTalkScreen />;
    case "questTram":
      return <QuestTramScreen />;
    case "questCinema":
      return <QuestCinemaScreen />;
    case "questCafe":
      return <QuestCafeScreen />;
    case "questTasks":
      return <QuestTasksScreen />;
    case "questChats":
      return <QuestChatsScreen />;
    case "questChat":
      return <QuestChatScreen key={route.id} id={route.id} />;
    case "questIdeas":
      return <QuestIdeasScreen />;
    case "questPupil":
      return <QuestPupilScreen key={route.id} id={route.id} />;
    default:
      // the board is the home of the quest
      return <QuestIdeasScreen />;
  }
}
