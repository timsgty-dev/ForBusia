import { useState } from "react";
import { foundGnomes } from "../../../lib/gnomeTrust";
import { readHQ, writeHQ, type Lanterns } from "../../../storage/questHQ";

const words = ["", "Один фонарь тёмный", "Два фонаря тёмные", "Три фонаря тёмные", "Четыре фонаря тёмные", "Все пять фонарей тёмные"];

/** After ten in the evening Орешек says it once a day. */
export function Grumble({ lanterns }: { lanterns: Lanterns }) {
  const [text, setText] = useState(() => {
    const hour = new Date().getHours();
    const dark = lanterns.ids.length - lanterns.lit.length;
    if (hour < 22 || !dark || readHQ().nagged === new Date().toDateString()) return "";
    const bard = foundGnomes().some((g) => g.id === "friend-szczepin") ? "Бард" : "кто-то";
    return `${words[dark]}, а ${bard} уже настраивает струны. Я просто говорю.`;
  });
  if (!text) return null;
  return (
    <button
      type="button"
      className="hq-grumble"
      onClick={() => {
        writeHQ({ ...readHQ(), nagged: new Date().toDateString() });
        setText("");
      }}
    >
      <b>Орешек</b>
      {text}
    </button>
  );
}
