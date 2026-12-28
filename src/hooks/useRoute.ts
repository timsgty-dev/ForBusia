import { useEffect, useState } from "react";

export type Route =
  | { name: "home" }
  | { name: "menu" }
  | { name: "busi" }
  | { name: "busiDays" }
  | { name: "survey"; day: number }
  | { name: "answers" }
  | { name: "events" }
  | { name: "mystery" }
  | { name: "quest" }
  | { name: "questIntro" }
  | { name: "questMap"; id?: string }
  | { name: "questMarket" }
  | { name: "questPaper" }
  | { name: "questTram" }
  | { name: "questCinema" }
  | { name: "questCafe" }
  | { name: "questSiege" }
  | { name: "questCoup" }
  | { name: "questYadviga" }
  | { name: "questFilm" }
  | { name: "questTalk" }
  | { name: "questBureau"; id?: string }
  | { name: "questBureauWelcome"; lesson?: string }
  | { name: "questTasks" }
  | { name: "questChats" }
  | { name: "questChat"; id: string }
  | { name: "questPupil"; id: string }
  | { name: "questIdeas" }
  | { name: "dish"; id: string };

function parseHash(hash: string): Route {
  const path = hash.replace(/^#/, "") || "/";
  const clean = path.startsWith("/") ? path : `/${path}`;
  if (clean === "/" || clean === "") return { name: "home" };
  if (clean === "/menu") return { name: "menu" };
  if (clean === "/busi") return { name: "busi" };
  if (clean === "/busi/days") return { name: "busiDays" };
  if (clean === "/busi/answers") return { name: "answers" };
  if (clean === "/events") return { name: "events" };
  if (clean === "/events/mystery") return { name: "mystery" };
  if (clean === "/quest") return { name: "quest" };
  if (clean === "/quest/intro") return { name: "questIntro" };
  if (clean === "/quest/map") return { name: "questMap" };
  const questPin = /^\/quest\/map\/([^/]+)$/.exec(clean);
  if (questPin) return { name: "questMap", id: decodeURIComponent(questPin[1]) };
  if (clean === "/quest/rynek") return { name: "questMarket" };
  if (clean === "/quest/paper") return { name: "questPaper" };
  if (clean === "/quest/tram") return { name: "questTram" };
  if (clean === "/quest/kino") return { name: "questCinema" };
  if (clean === "/quest/kofe") return { name: "questCafe" };
  if (clean === "/quest/pechat") return { name: "questSiege" };
  if (clean === "/quest/perevorot") return { name: "questCoup" };
  if (clean === "/quest/yadviga") return { name: "questYadviga" };
  if (clean === "/quest/film") return { name: "questFilm" };
  if (clean === "/quest/talk") return { name: "questTalk" };
  if (clean === "/quest/buro") return { name: "questBureau" };
  const questOffice = /^\/quest\/buro\/([^/]+)$/.exec(clean);
  if (questOffice) return { name: "questBureau", id: decodeURIComponent(questOffice[1]) };
  const questWelcome = /^\/quest\/buro-start(?:\/([^/]+))?$/.exec(clean);
  if (questWelcome) return { name: "questBureauWelcome", lesson: questWelcome[1] };
  if (clean === "/quest/tasks") return { name: "questTasks" };
  if (clean === "/quest/chat") return { name: "questChats" };
  if (clean === "/quest/ideas") return { name: "questIdeas" };
  const questPupil = /^\/quest\/pupil\/([^/]+)$/.exec(clean);
  if (questPupil) return { name: "questPupil", id: decodeURIComponent(questPupil[1]) };
  const questChat = /^\/quest\/chat\/([^/]+)$/.exec(clean);
  if (questChat) return { name: "questChat", id: decodeURIComponent(questChat[1]) };
  const surveyDay = /^\/busi\/day\/(\d+)$/.exec(clean);
  if (surveyDay) {
    const day = Number(surveyDay[1]);
    if (day >= 1 && day <= 20) return { name: "survey", day };
  }
  const dish = /^\/dish\/([^/]+)$/.exec(clean);
  if (dish) return { name: "dish", id: decodeURIComponent(dish[1]) };
  return { name: "home" };
}

export function hrefFor(route: Route): string {
  if (route.name === "home") return "#/";
  if (route.name === "menu") return "#/menu";
  if (route.name === "busi") return "#/busi";
  if (route.name === "busiDays") return "#/busi/days";
  if (route.name === "answers") return "#/busi/answers";
  if (route.name === "events") return "#/events";
  if (route.name === "mystery") return "#/events/mystery";
  if (route.name === "quest") return "#/quest";
  if (route.name === "questIntro") return "#/quest/intro";
  if (route.name === "questMap") {
    return route.id ? `#/quest/map/${encodeURIComponent(route.id)}` : "#/quest/map";
  }
  if (route.name === "questMarket") return "#/quest/rynek";
  if (route.name === "questPaper") return "#/quest/paper";
  if (route.name === "questTram") return "#/quest/tram";
  if (route.name === "questCinema") return "#/quest/kino";
  if (route.name === "questCafe") return "#/quest/kofe";
  if (route.name === "questSiege") return "#/quest/pechat";
  if (route.name === "questCoup") return "#/quest/perevorot";
  if (route.name === "questYadviga") return "#/quest/yadviga";
  if (route.name === "questFilm") return "#/quest/film";
  if (route.name === "questTalk") return "#/quest/talk";
  if (route.name === "questBureau") {
    return route.id ? `#/quest/buro/${encodeURIComponent(route.id)}` : "#/quest/buro";
  }
  if (route.name === "questBureauWelcome") return route.lesson ? `#/quest/buro-start/${route.lesson}` : "#/quest/buro-start";
  if (route.name === "questTasks") return "#/quest/tasks";
  if (route.name === "questChats") return "#/quest/chat";
  if (route.name === "questIdeas") return "#/quest/ideas";
  if (route.name === "questPupil") return `#/quest/pupil/${encodeURIComponent(route.id)}`;
  if (route.name === "questChat") return `#/quest/chat/${encodeURIComponent(route.id)}`;
  if (route.name === "survey") return `#/busi/day/${route.day}`;
  if (route.name === "dish") return `#/dish/${encodeURIComponent(route.id)}`;
  return "#/";
}

export function navigate(route: Route) {
  window.location.hash = hrefFor(route).slice(1);
}

/** The screen before this one, null after a reload. */
let previous: Route | null = null;

export const cameFrom = (name: Route["name"]) => previous?.name === name;

export function useRoute(): Route {
  const [route, setRoute] = useState(() => parseHash(window.location.hash));

  useEffect(() => {
    const onChange = (event: HashChangeEvent) => {
      previous = parseHash(new URL(event.oldURL).hash);
      setRoute(parseHash(window.location.hash));
    };
    window.addEventListener("hashchange", onChange);
    if (!window.location.hash) {
      window.location.hash = "/";
    }
    return () => window.removeEventListener("hashchange", onChange);
  }, []);

  return route;
}
