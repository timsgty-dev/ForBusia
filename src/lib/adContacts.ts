import type { ChatContact } from "../config/questChat";
import { driver, DRIVER_ID } from "../config/questTram";
import { yadviga, YADVIGA_ID } from "../config/questYadviga";
import { readTram, writeTram } from "../storage/questTram";
import { readYadviga, writeYadviga } from "../storage/questYadviga";
import type { AdTalk } from "./adTalk";
import { areAdsOpen } from "./questPaper";
import { withNumber } from "./questTram";

/** The people from the ads: each appears in the chat when his task is done. */
export type AdContact = {
  contact: ChatContact;
  talk: AdTalk;
  /** He has written and she has not looked yet. */
  news: boolean;
  /** given — he has handed it over, pinned — it already hangs on the board. */
  clue: { title: string; text: string; pin: string; given: boolean; pinned: boolean };
  /** Remembers what has happened in the chat. */
  mark: (change: { read?: true; given?: true; pinned?: true }) => boolean;
};

const contactOf = (
  id: string,
  { name, emoji, color, status }: { name: string; emoji: string; color: string; status: string },
): ChatContact => ({
  id,
  name,
  photo: null,
  emoji,
  color,
  hearts: 0,
  status,
  suggestions: [],
  replies: [],
  messages: [],
});

export function adContacts(): AdContact[] {
  if (!areAdsOpen()) return [];
  const tram = readTram();
  const kitchen = readYadviga();
  const list: AdContact[] = [];
  if (tram.endedAt) {
    list.push({
      contact: contactOf(DRIVER_ID, { ...driver, name: withNumber(driver.name, tram) }),
      talk: driver,
      news: !tram.read,
      clue: {
        title: driver.ticketTitle,
        text: withNumber(driver.ticketText, tram),
        pin: driver.pin,
        given: tram.given,
        pinned: tram.pinned,
      },
      mark: writeTram,
    });
  }
  if (kitchen.bakedAt) {
    list.push({
      contact: contactOf(YADVIGA_ID, yadviga),
      talk: yadviga,
      news: !kitchen.read,
      clue: {
        title: yadviga.clueTitle,
        text: yadviga.clueText,
        pin: yadviga.pin,
        given: kitchen.given,
        pinned: kitchen.pinned,
      },
      mark: writeYadviga,
    });
  }
  return list;
}

export const asAdContact = (id: string) => adContacts().find(({ contact }) => contact.id === id);

/** What each of them says when he has to go. */
export const adByes: Record<string, string> = {
  [DRIVER_ID]: driver.bye,
  [YADVIGA_ID]: yadviga.bye,
};
