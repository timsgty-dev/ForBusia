import { chatPause } from "../config/questChatPause";
import { gnomeTrust } from "../config/questGnomeTalks";
import type { ChatMessage } from "../storage/questChat";
import { adByes } from "./adContacts";
import { pupilById } from "./questPupils";

const MINUTE = 60_000;

/** Until when the contact is away, 0 if he never left. */
export function awayUntil(messages: ChatMessage[]): number {
  const bye = [...messages].reverse().find((m) => m.bye);
  return bye ? bye.at + chatPause.minutes * MINUTE : 0;
}

/** His goodbye, when this message of hers is one too many; otherwise null. */
export function goodbyeTo(id: string, history: ChatMessage[], text: string): string | null {
  if (chatPause.mainTask.includes(id) || chatPause.stay.test(text)) return null;
  let count = 1;
  let later = Date.now();
  for (const m of [...history].reverse()) {
    if (m.bye || later - m.at > chatPause.idleMinutes * MINUTE) break;
    later = m.at;
    if (m.from === "me") count += 1;
  }
  if (count < chatPause.messages) return null;
  if (adByes[id]) return adByes[id];
  const pupil = pupilById(id);
  if (pupil) return pupil.bye;
  const times = history.filter((m) => m.bye).length;
  return gnomeTrust[id]?.bye ?? chatPause.timBye[times % chatPause.timBye.length];
}
