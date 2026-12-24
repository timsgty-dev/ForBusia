import { useEffect, type RefObject } from "react";

/** When the keyboard or the table below takes room from the list, its last line stays in view. */
export function useKeptAtBottom(list: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = list.current;
    if (!el || !("ResizeObserver" in window)) return;
    let height = el.clientHeight;
    const watch = new ResizeObserver(() => {
      if (el.scrollTop + height >= el.scrollHeight - 40) el.scrollTop = el.scrollHeight;
      height = el.clientHeight;
    });
    watch.observe(el);
    return () => watch.disconnect();
  }, [list]);
}
