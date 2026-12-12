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
  | { name: "questMap" }
  | { name: "questMarket" }
  | { name: "questTasks" }
  | { name: "questChats" }
  | { name: "questChat"; id: string }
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
  // Draft: the site build must not even contain its addresses.
  if (import.meta.env.DEV) {
    if (clean === "/quest") return { name: "quest" };
    if (clean === "/quest/intro") return { name: "questIntro" };
    if (clean === "/quest/map") return { name: "questMap" };
    if (clean === "/quest/rynek") return { name: "questMarket" };
    if (clean === "/quest/tasks") return { name: "questTasks" };
    if (clean === "/quest/chat") return { name: "questChats" };
    if (clean === "/quest/ideas") return { name: "questIdeas" };
    const questChat = /^\/quest\/chat\/([^/]+)$/.exec(clean);
    if (questChat) return { name: "questChat", id: decodeURIComponent(questChat[1]) };
  }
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
  if (import.meta.env.DEV) {
    if (route.name === "quest") return "#/quest";
    if (route.name === "questIntro") return "#/quest/intro";
    if (route.name === "questMap") return "#/quest/map";
    if (route.name === "questMarket") return "#/quest/rynek";
    if (route.name === "questTasks") return "#/quest/tasks";
    if (route.name === "questChats") return "#/quest/chat";
    if (route.name === "questIdeas") return "#/quest/ideas";
    if (route.name === "questChat") return `#/quest/chat/${encodeURIComponent(route.id)}`;
  }
  if (route.name === "survey") return `#/busi/day/${route.day}`;
  if (route.name === "dish") return `#/dish/${encodeURIComponent(route.id)}`;
  return "#/";
}

export function navigate(route: Route) {
  window.location.hash = hrefFor(route).slice(1);
}

export function useRoute(): Route {
  const [route, setRoute] = useState(() => parseHash(window.location.hash));

  useEffect(() => {
    const onChange = () => setRoute(parseHash(window.location.hash));
    window.addEventListener("hashchange", onChange);
    if (!window.location.hash) {
      window.location.hash = "/";
    }
    return () => window.removeEventListener("hashchange", onChange);
  }, []);

  return route;
}
