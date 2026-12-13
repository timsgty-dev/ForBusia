import { useEffect } from "react";
import { chatPause } from "../../config/questChatPause";
import { hrefFor } from "../../hooks/useRoute";

type Props = { name: string; until: number; onBack: () => void };

/** Instead of the input: he has left, and the case waits elsewhere. */
export function ChatAway({ name, until, onBack }: Props) {
  useEffect(() => {
    const timer = window.setTimeout(onBack, Math.max(0, until - Date.now()));
    return () => window.clearTimeout(timer);
  }, [until, onBack]);

  return (
    <p className="tg-note">
      {name} {chatPause.away}
      <a href={hrefFor({ name: "questTasks" })}>{chatPause.toTasks}</a>
    </p>
  );
}
