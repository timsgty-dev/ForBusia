import { useRef, useState } from "react";
import type { CSSProperties, MouseEvent } from "react";
import { createPortal } from "react-dom";
import { navigate } from "../../hooks/useRoute";
import { sfxWhoosh } from "../../lib/sfx";

/** The card grows over the screen in this time, then the dark scene opens. */
const PORTAL_MS = 1300;

/** The night sky of a card spreads over the whole screen and goes dark. */
export function useMysteryPortal<T extends HTMLElement>() {
  const cardRef = useRef<T>(null);
  const [from, setFrom] = useState<DOMRect | null>(null);

  const open = (click: MouseEvent<HTMLAnchorElement>) => {
    if (from || click.ctrlKey || click.metaKey || click.shiftKey) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rect = cardRef.current?.getBoundingClientRect();
    if (!rect) return;
    click.preventDefault();
    sfxWhoosh();
    void import("../../screens/MysteryScreen");
    setFrom(rect);
    window.setTimeout(() => navigate({ name: "mystery" }), PORTAL_MS);
  };

  const portal = from
    ? createPortal(
        <div
          className="ev-portal"
          style={
            {
              "--from-top": `${from.top}px`,
              "--from-left": `${from.left}px`,
              "--from-w": `${from.width}px`,
              "--from-h": `${from.height}px`,
              "--portal-ms": `${PORTAL_MS}ms`,
            } as CSSProperties
          }
          aria-hidden="true"
        />,
        document.body,
      )
    : null;

  return { cardRef, open, portal };
}
