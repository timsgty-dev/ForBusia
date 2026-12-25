import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { toyView as city } from "../../../data/toyMap";

/** x, y — the top left corner in units of the city, k — screen pixels per unit. */
export type View = { x: number; y: number; k: number };
type Size = { w: number; h: number };

const MAX_K = 4;
const START_K = 1.4;
/** Snow above and below the city: room for the buttons that lie over the map. */
const MARGIN = 45;

/** As far as the whole city; a side that is smaller than the screen stays in the middle. */
function clamp(v: View, size: Size): View {
  const k = Math.min(MAX_K, Math.max(Math.min(size.w / city.w, size.h / city.h), v.k));
  const w = size.w / k;
  const h = size.h / k;
  const fit = (at: number, screen: number, from: number, length: number) =>
    screen >= length ? from + (length - screen) / 2 : Math.min(from + length - screen, Math.max(from, at));
  return { k, x: fit(v.x, w, city.x, city.w), y: fit(v.y, h, city.y - MARGIN, city.h + 2 * MARGIN) };
}
const centred = (x: number, y: number, k: number, size: Size) =>
  clamp({ k, x: x - size.w / k / 2, y: y - size.h / k / 2 }, size);

/** Drag, pinch and wheel over the city. */
export function useCityView(start: { x: number; y: number }, focus?: { x: number; y: number; k: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<Size | null>(null);
  const [view, setView] = useState<View | null>(null);
  const first = useRef<{ x: number; y: number; k?: number }>(focus ?? start);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let before: Size | null = null;
    const ro = new ResizeObserver(([entry]) => {
      const next = { w: entry.contentRect.width, h: entry.contentRect.height };
      if (next.w < 10 || next.h < 10) return;
      const old = before ?? next;
      before = next;
      setSize(next);
      setView((v) => {
        const { x, y, k = START_K } = first.current;
        // the same centre, e.g. when the lower part of the screen is taken
        return v ? centred(v.x + old.w / v.k / 2, v.y + old.h / v.k / 2, v.k, next) : centred(x, y, k, next);
      });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  /** A flight instead of a jump: she sees where she is being taken. */
  const flight = useRef(0);
  const land = () => cancelAnimationFrame(flight.current);
  useEffect(() => land, []);
  const flyTo = (to: View) => {
    land();
    const from = view;
    if (!from || !size || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setView(to);
    const start = performance.now();
    const middle = (v: View) => ({ x: v.x + size.w / v.k / 2, y: v.y + size.h / v.k / 2 });
    const [a, b] = [middle(from), middle(to)];
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / 550);
      const e = t * t * (3 - 2 * t);
      const k = from.k * (to.k / from.k) ** e;
      setView(t < 1 ? centred(a.x + (b.x - a.x) * e, a.y + (b.y - a.y) * e, k, size) : to);
      if (t < 1) flight.current = requestAnimationFrame(step);
    };
    flight.current = requestAnimationFrame(step);
  };

  /** Zoom by `factor` around a point of the screen, its centre by default. */
  const zoomAt = useCallback((factor: number, clientX?: number, clientY?: number) => {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect) return;
    const px = clientX === undefined ? rect.width / 2 : clientX - rect.left;
    const py = clientY === undefined ? rect.height / 2 : clientY - rect.top;
    const box = { w: rect.width, h: rect.height };
    setView((v) => {
      if (!v) return v;
      const { k } = clamp({ ...v, k: v.k * factor }, box);
      return clamp({ k, x: v.x + px / v.k - px / k, y: v.y + py / v.k - py / k }, box);
    });
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // a non-passive listener: the page must not scroll
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      cancelAnimationFrame(flight.current);
      zoomAt(Math.exp(-event.deltaY * 0.0015), event.clientX, event.clientY);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [zoomAt]);

  const pan = (dx: number, dy: number) =>
    setView((v) => (v && size ? clamp({ ...v, x: v.x - dx / v.k, y: v.y - dy / v.k }, size) : v));

  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const downAt = useRef({ x: 0, y: 0 });
  /** A drag has begun: the tap at its end opens nothing. */
  const moved = useRef(false);

  const lift = (event: ReactPointerEvent) => void pointers.current.delete(event.pointerId);
  const handlers = {
    onPointerDown: (event: ReactPointerEvent) => {
      land();
      const at = { x: event.clientX, y: event.clientY };
      pointers.current.set(event.pointerId, at);
      if (pointers.current.size > 1) return;
      moved.current = false;
      downAt.current = at;
    },
    onPointerMove: (event: ReactPointerEvent) => {
      const prev = pointers.current.get(event.pointerId);
      if (!prev) return;
      const cur = { x: event.clientX, y: event.clientY };
      const other = [...pointers.current].find(([id]) => id !== event.pointerId)?.[1];
      if (!moved.current && !other && Math.hypot(cur.x - downAt.current.x, cur.y - downAt.current.y) <= 6) return;
      if (!moved.current) {
        moved.current = true;
        ref.current?.setPointerCapture(event.pointerId);
      }
      pointers.current.set(event.pointerId, cur);
      if (other) {
        const before = Math.hypot(prev.x - other.x, prev.y - other.y);
        const after = Math.hypot(cur.x - other.x, cur.y - other.y);
        if (before > 0) zoomAt(after / before, (cur.x + other.x) / 2, (cur.y + other.y) / 2);
        pan((cur.x - prev.x) / 2, (cur.y - prev.y) / 2);
      } else {
        pan(cur.x - prev.x, cur.y - prev.y);
      }
    },
    onPointerUp: lift,
    onPointerCancel: lift,
  };

  const show = (points: { x: number; y: number }[]) => {
    if (!size || !points.length) return;
    const xs = points.map((p) => p.x);
    const ys = points.map((p) => p.y);
    const [x1, x2, y1, y2] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    // room for the drawings themselves, they grow upwards
    const k = Math.min(2.4, size.w / (x2 - x1 + 70), size.h / (y2 - y1 + 80));
    flyTo(centred((x1 + x2) / 2, (y1 + y2) / 2 - 10, k, size));
  };
  const { x: startX, y: startY } = start;
  const home = () => size && flyTo(centred(startX, startY, START_K, size));
  const whole = () => size && flyTo(centred(city.x + city.w / 2, city.y + city.h / 2, 0, size));

  /** The place under a tap, in units of the city. */
  const placeAt = (clientX: number, clientY: number) => {
    const rect = ref.current?.getBoundingClientRect();
    return rect && view ? { x: view.x + (clientX - rect.left) / view.k, y: view.y + (clientY - rect.top) / view.k } : null;
  };

  return { placeAt, ref, size, view, moved, handlers, zoomAt, show, home, whole };
}
