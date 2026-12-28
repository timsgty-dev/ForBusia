import { useEffect, useState } from "react";
import { coup, coupOrders } from "../../config/questCoup";
import { gnomeContacts } from "../../config/questGnomes";
import { sfxThud, sfxTap } from "../../lib/sfx";
import { Portrait as Face } from "./Portrait";
import { Portrait as Gnome } from "./hq/Sheet";
import "../../styles/quest-wanted.css";

/** The wall of the wanted: a poster for each gnome she has unmasked; the coat hangs there from the start. */
export function WantedWall({ caught, fresh }: { caught: string[]; fresh?: string }) {
  const w = coup.wall;
  const [read, setRead] = useState<string>();

  useEffect(() => {
    if (fresh) sfxThud(0.45);
  }, [fresh]);

  return (
    <section className="wn" aria-label={w.title}>
      <h2>{w.title}</h2>
      <ul>
        {coupOrders.map((order) => {
          if (!caught.includes(order.id)) {
            return (
              <li key={order.id} className="wn-empty">
                <b aria-hidden="true">?</b>
                <small>{w.empty}</small>
              </li>
            );
          }
          const gnome = gnomeContacts.find((g) => g.id === order.gnome)!;
          return (
            <li key={order.id} className={order.id === fresh ? "wn-poster is-new" : "wn-poster"}>
              <button type="button" aria-expanded={read === order.id} onClick={() => { sfxTap(); setRead(read === order.id ? undefined : order.id); }}>
                <b>{w.head}</b>
                <Gnome color={gnome.color} emoji={gnome.emoji} />
                <span>{gnome.name}</span>
                <small>{w.crimes[order.id]}</small>
              </button>
            </li>
          );
        })}
      </ul>
      {read ? <p className="wn-said" role="status">{w.said} «{coupOrders.find((o) => o.id === read)!.caught}»</p> : null}
      <div className="wn-coat">
        <Face art={{ kind: "film", who: "impostor" }} />
        <p>
          <b>{w.head}</b>
          {w.coat}
        </p>
      </div>
    </section>
  );
}

/** For the author's menu: the four posters are nailed one by one. */
export function WantedWallShow({ onDone }: { onDone: () => void }) {
  const [n, setN] = useState(1);
  const all = coupOrders.map((o) => o.id);
  return (
    <div className="wn-show">
      <WantedWall caught={all.slice(0, n)} fresh={all[n - 1]} />
      <button type="button" onClick={() => (n < all.length ? setN(n + 1) : onDone())}>
        {n < all.length ? coup.wall.next : coup.wall.close}
      </button>
    </div>
  );
}
