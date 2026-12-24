import {
  timAgain,
  timCase,
  timHearts,
  timMeanings,
  timOther,
  timOwnText,
  timTopics,
  type TimTopic,
} from "../config/questTim";
import type { ChatMessage } from "../storage/questChat";
import { plain, understand } from "./herWords";
import { leastUsed, mentioned } from "./questDialog";

const VISIBLE = 3;
/** An ignored phrase gives way to a new one after this many messages of hers. */
const PATIENCE = 3;
const PATIENCE_FOLLOW_UP = 2;

type Slot = { topic: TimTopic; age: number };

const roots = timTopics.filter((t) => !t.after);

/** Replays her messages, so the phrases on screen depend only on the history. */
function replay(messages: ChatMessage[]) {
  const asked = new Set<string>();
  let queue = [...roots];

  const draw = (shown: Slot[], justAsked?: TimTopic): Slot => {
    if (queue.length === 0) {
      queue = roots.filter(
        (t) => !t.once && t !== justAsked && !shown.some((s) => s.topic === t),
      );
    }
    return { topic: queue.shift()!, age: 0 };
  };

  const slots: Slot[] = [];
  while (slots.length < VISIBLE) slots.push(draw(slots));

  for (const message of messages) {
    if (message.from !== "me") continue;
    const topic = timTopics.find((t) => t.ask === message.text);
    const index = slots.findIndex((s) => s.topic === topic);
    slots.forEach((s) => (s.age += 1));

    if (topic) {
      asked.add(topic.id);
      queue = queue.filter((t) => t !== topic);
    }
    if (index >= 0) {
      const next = timTopics.find((t) => t.after === topic!.id);
      slots[index] = next ? { topic: next, age: 0 } : draw(slots, topic);
    }

    // one stale phrase at a time, so the buttons never change all at once
    const overdue = (s: Slot) => s.age - (s.topic.after ? PATIENCE_FOLLOW_UP : PATIENCE);
    const stale = slots.reduce((a, b) => (overdue(b) > overdue(a) ? b : a));
    if (overdue(stale) >= 0) {
      slots[slots.indexOf(stale)] = draw(slots, topic);
      // a follow-up makes no sense later, any other phrase comes back at the end
      if (!stale.topic.after) queue.push(stale.topic);
    }
  }
  return { asked, shown: slots.map((s) => s.topic) };
}

export function timSuggestions(messages: ChatMessage[]): string[] {
  return replay(messages).shown.map((t) => t.ask);
}

/** What Tim writes back, bubble by bubble. Empty: he has read it and says nothing. */
export function timReply(history: ChatMessage[], text: string): string[] {
  const { asked, shown } = replay(history);
  const tapped = shown.find((t) => t.ask === text);
  if (tapped) return tapped.reply;

  const words = plain(text);
  if (!words) {
    const said = understand(text);
    if (said.kind !== "means") return [];
    return said.what === "love" ? timHearts : [leastUsed(timMeanings[said.what]!.replies, history)];
  }

  const own = timOwnText.find((o) => o.match.test(words));
  if (own) {
    // the same answer twice in a row would sound like a machine
    const recent = history.slice(-6).some((m) => m.from === "them" && m.text === own.reply[0]);
    return recent && !own.always ? [] : own.reply;
  }

  const topic = timTopics.find((t) => plain(t.ask) === words);
  if (!topic) {
    const said = understand(text);
    const meaning = said.kind === "means" ? timMeanings[said.what] : undefined;
    if (meaning) return [leastUsed(meaning.replies, history)];
    const about = mentioned("tim", text, history);
    if (about) return [about];
    if (timCase.match.test(words)) return [leastUsed(timCase.replies, history)];
    const asks = said.kind === "other" ? said.asks : text.trim().endsWith("?");
    return [leastUsed(asks ? timOther.questions : timOther.words, history)];
  }
  if (!asked.has(topic.id) || !topic.ask.endsWith("?")) return topic.reply;
  const fresh = timAgain.find((line) => !history.some((m) => m.text === line));
  return fresh ? [fresh] : [];
}
