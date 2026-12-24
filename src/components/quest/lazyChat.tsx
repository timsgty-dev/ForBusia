import { lazy, memo, Suspense } from "react";

/*
 * Everything people say to her is the second heaviest piece of the quest. Like the map, it
 * comes in its own file right after the quest itself, so the other screens open sooner.
 */

const loadHouse = () => import("../../screens/QuestChatsScreen");
const loadChat = () => import("../../screens/QuestChatScreen");

loadHouse().catch(() => {});
loadChat().catch(() => {});

const House = lazy(() => loadHouse().then((m) => ({ default: m.QuestChatsScreen })));
const Chat = lazy(() => loadChat().then((m) => ({ default: m.QuestChatScreen })));

// App ticks every second for its clocks: a long talk must not be drawn anew each time
export const QuestChatsScreen = memo(() => <Suspense fallback={null}><House /></Suspense>);
export const QuestChatScreen = memo(({ id }: { id: string }) => <Suspense fallback={null}><Chat id={id} /></Suspense>);
