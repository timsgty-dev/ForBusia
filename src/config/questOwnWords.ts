/**
 * Что отвечают на её собственные слова сверх поля own в questVoices.ts.
 * Гномы — в questOwnGnomes.ts, водитель, Ядвига, Репортёр и лицеисты — в questOwnPeople.ts,
 * Тим — в questTim.ts. Какие слова что значат — lib/herWords.ts.
 *
 * miss   — скучает. laugh — смеётся. accuse — «ты врёшь», «признавайся», «не верю».
 * alibi  — «где ты был вчера?», «что ты делал ночью?».
 * doing  — «что делаешь». where — «ты где». self — «кто ты», «расскажи о себе».
 * joke   — просит шутку или историю. yes, no — согласилась, отказалась. good — «всё хорошо».
 * second — вторая реплика на то, что уже есть в own: звучит через раз.
 * ask    — непонятный вопрос, say — непонятная фраза: подходят к любым словам, по кругу.
 */
import type { Alias, Intent } from "./questVoices";
import { gnomeWords } from "./questOwnGnomes";
import { peopleWords } from "./questOwnPeople";

export type NewIntent = "miss" | "laugh" | "accuse" | "doing" | "alibi" | "where" | "self" | "joke" | "yes" | "no" | "good";

export type OwnWords = Record<NewIntent, string[]> & {
  second: Partial<Record<Intent, string>>;
  ask: string[];
  say: string[];
};

export const ownWords: Partial<Record<Alias, OwnWords>> = { ...gnomeWords, ...peopleWords };
