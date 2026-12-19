import { lazy } from "react";

/*
 * The city map is the heaviest piece of the quest (data/wroclawMap). It comes in its
 * own file, fetched right after the quest itself, so it is there before she opens it.
 */

const loadMap = () => import("../../screens/QuestMapScreen");
const loadScrap = () => import("./MapScrapArt");

loadMap().catch(() => {});
loadScrap().catch(() => {});

export const QuestMapScreen = lazy(() => loadMap().then((m) => ({ default: m.QuestMapScreen })));
export const MapScrapArt = lazy(() => loadScrap().then((m) => ({ default: m.MapScrapArt })));
