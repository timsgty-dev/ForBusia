import { appConfig } from "../config/app";
import { questPaper, type RubricId } from "../config/questPaper";
import { getZoneOffsetMs, wallTimeToUtcMs } from "../time/warsaw";

export const PAPER_KEY = "kotik.quest.paper.v1";

/** photo — a data URL or "idb:…", see lib/paperPhotos. */
export type PaperItem = { headline?: string; date?: string; text?: string; photo?: string };
/** An event they added themselves, on one of the pages. */
export type Story = PaperItem & { id: string; page: string };
export type OwnPage = { id: string; title: string };

/** Chapter 2: the newspaper and where it is now. */
export type PaperState = {
  /** The editor's letter has been read. */
  started: boolean;
  items: Partial<Record<RubricId, PaperItem>>;
  stories: Story[];
  pages: OwnPage[];
  /** It lies on the editor's desk, nothing can be changed any more. */
  sent: boolean;
  sentAt?: number;
  /** The film about the editor was watched to its last button: it plays only once. */
  filmSeen: boolean;
  /** It came back with his corrections, the morning after. */
  received: boolean;
  /** The page with the corrections hangs on the board: the chapter is done. */
  pinned: boolean;
};

const fresh: PaperState = {
  started: false,
  items: {},
  stories: [],
  pages: [],
  sent: false,
  filmSeen: false,
  received: false,
  pinned: false,
};

/** The first morning after it was sent. */
function arrivesAt(sentAt: number): number {
  const offset = getZoneOffsetMs(sentAt, appConfig.timeZone);
  const wall = new Date(sentAt + offset);
  wall.setUTCHours(questPaper.morningHour, 0, 0, 0);
  if (wall.getTime() <= sentAt + offset) wall.setUTCDate(wall.getUTCDate() + 1);
  return wallTimeToUtcMs(
    {
      year: wall.getUTCFullYear(),
      month: wall.getUTCMonth() + 1,
      day: wall.getUTCDate(),
      hour: questPaper.morningHour,
      minute: 0,
      second: 0,
    },
    appConfig.timeZone,
  );
}

export function readPaper(): PaperState {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(PAPER_KEY) ?? "null");
    if (!parsed || typeof parsed !== "object") return fresh;
    const state: PaperState = { ...fresh, ...parsed };
    const arrived = state.sent && Date.now() >= arrivesAt(state.sentAt ?? 0);
    return { ...state, received: state.received || arrived };
  } catch {
    return fresh;
  }
}

/** False when the phone has no room left for the photos. */
export function writePaper(state: PaperState): boolean {
  try {
    window.localStorage.setItem(PAPER_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}
