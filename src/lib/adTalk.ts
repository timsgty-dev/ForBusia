import type { TalkStep } from "../config/questGnomeTalks";
import { writeChat, type ChatMessage } from "../storage/questChat";

/**
 * The talk with somebody from the ads: his questions lead to a clue one by one.
 * Idle talk and teasing change nothing, so the clue can't be lost.
 */
export type AdTalk = {
  talk: TalkStep[];
  aside: TalkStep[];
  rude: TalkStep[];
  after: TalkStep[];
  other: string[];
};

const saidBy = (messages: ChatMessage[]) => messages.filter((m) => m.from === "me").length;

/** How many of the questions that lead to the clue she has asked, in order. */
function talked({ talk }: AdTalk, messages: ChatMessage[]): number {
  let step = 0;
  for (const m of messages) {
    if (m.from === "me" && m.text === talk[step]?.ask) step += 1;
  }
  return step;
}

/** One heart for each question answered. */
export const adHearts = (talk: AdTalk, messages: ChatMessage[]) =>
  Math.max(1, talked(talk, messages));

/** Three phrases: one leads on, one is idle talk, one teases. */
export function adSuggestions(talk: AdTalk, messages: ChatMessage[]): string[] {
  const next = talk.talk[talked(talk, messages)];
  if (!next) return talk.after.map(({ ask }) => ask);
  const said = saidBy(messages);
  const nth = (list: TalkStep[]) => list[said % list.length].ask;
  const phrases = [next.ask, nth(talk.aside), nth(talk.rude)];
  // the right one must not always stand in the same place
  const turn = said % phrases.length;
  return [...phrases.slice(turn), ...phrases.slice(0, turn)];
}

/** last — this answer gives the clue away; known — it was one of the ready phrases. */
export function adReply(
  talk: AdTalk,
  messages: ChatMessage[],
  text: string,
): { reply: string[]; last: boolean; known: boolean } {
  const step = talked(talk, messages);
  if (talk.talk[step]?.ask === text) {
    return { reply: talk.talk[step].reply, last: step === talk.talk.length - 1, known: true };
  }
  const known = [...talk.talk, ...talk.aside, ...talk.rude, ...talk.after].find(
    ({ ask }) => ask === text,
  );
  return { reply: known?.reply ?? [talk.other[saidBy(messages) % talk.other.length]], last: false, known: Boolean(known) };
}

/** They write first. */
export function greetFrom(id: string, hello: string[], at: number) {
  writeChat(
    id,
    hello.map((text, i) => ({ id: `seed-${i}`, from: "them", text, at: at + i })),
  );
}
