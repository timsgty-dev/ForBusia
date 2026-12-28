import { useEffect, useState } from "react";
import { hrefFor, type Route } from "../hooks/useRoute";
import { isBureauWelcomeDue } from "../lib/bureauWelcome";
import { QuestChatScreen, QuestChatsScreen } from "../components/quest/lazyChat";
import { QuestMapScreen } from "../components/quest/lazyMap";
import { holdQuestMusic } from "../lib/questMusic";
import "../styles/quest.css";
import "../styles/quest-noir.css";
import "../styles/quest-gnomes.css";
import { QuestBureauScreen } from "./QuestBureauScreen";
import { QuestBureauWelcomeScreen } from "./QuestBureauWelcomeScreen";
import { QuestCafeScreen } from "./QuestCafeScreen";
import { QuestCinemaScreen } from "./QuestCinemaScreen";
import { QuestCoupScreen } from "./QuestCoupScreen";
import { QuestFilmScreen } from "./QuestFilmScreen";
import { QuestIdeasScreen } from "./QuestIdeasScreen";
import { QuestIntroScreen } from "./QuestIntroScreen";
import { QuestMarketScreen } from "./QuestMarketScreen";
import { QuestPaperScreen } from "./QuestPaperScreen";
import { QuestPupilScreen } from "./QuestPupilScreen";
import { QuestSiegeScreen } from "./QuestSiegeScreen";
import { QuestTalkScreen } from "./QuestTalkScreen";
import { QuestTasksScreen } from "./QuestTasksScreen";
import { QuestTramScreen } from "./QuestTramScreen";
import { QuestYadvigaScreen } from "./QuestYadvigaScreen";

/** The first visit to the map, by any way in, goes to the meeting of the Bureau instead: the film, then the lessons. */
function MapOrMeeting({ id }: { id?: string }) {
  const [due] = useState(isBureauWelcomeDue);
  useEffect(() => {
    // another address, not the lessons drawn here: they must stay once the meeting is marked as seen
    if (due) window.location.replace(hrefFor({ name: "questBureauWelcome" }));
  }, [due]);
  return due ? null : <QuestMapScreen focusId={id} />;
}

/** All quest screens; App loads this module lazily. */
export function QuestRoutes({ route }: { route: Route }) {
  // one tune for all screens, it goes on from tab to tab; the prologue and the film of the Bureau have their own sound
  const withMusic = route.name !== "questIntro" && route.name !== "questBureauWelcome" && route.name !== "questSiege";
  useEffect(() => (withMusic ? holdQuestMusic() : undefined), [withMusic]);

  switch (route.name) {
    case "questIntro":
      return <QuestIntroScreen />;
    case "questMap":
      return <MapOrMeeting key={route.id} id={route.id} />;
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
    case "questSiege":
      return <QuestSiegeScreen />;
    case "questCoup":
      return <QuestCoupScreen />;
    case "questBureau":
      return <QuestBureauScreen key={route.id} id={route.id} />;
    case "questBureauWelcome":
      return <QuestBureauWelcomeScreen key={route.lesson} lesson={route.lesson} />;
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
