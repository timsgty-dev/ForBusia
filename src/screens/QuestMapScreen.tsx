import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GnomeMeeting } from "../components/quest/GnomeMeeting";
import { OreshekGuide, OreshekHints } from "../components/quest/Oreshek";
import { QuestBottomBar } from "../components/quest/QuestBottomBar";
import { QuestPin, QuestPinIcon } from "../components/quest/QuestPin";
import { QuestRulesSheet } from "../components/quest/QuestRulesSheet";
import { questConfig } from "../config/quest";
import { questCase } from "../config/questCase";
import { gnomeFriends, gnomeTexts } from "../config/questGnomes";
import { boss } from "../config/questHQ";
import { questMarket } from "../config/questMarket";
import { markerMeta } from "../config/questMarkers";
import { useTicker } from "../hooks/useTicker";
import { byPriority, formatLeft, pinEmoji, pointStatus, questProgress } from "../lib/questStatus";
import { cityPoints } from "../lib/questMarket";
import { projectLatLon, wroclawMap } from "../data/wroclawMap";
import { hrefFor } from "../hooks/useRoute";
import { readQuestDone, writeQuestDone } from "../storage/quest";

type View = { x: number; y: number; w: number; h: number };
type Size = { w: number; h: number };

const MAX_ZOOM = 24;
const PAD = 0.04;

/** Static map layers: never re-rendered while zooming (widths come from CSS vars). */
const MapBase = memo(function MapBase() {
  const m = wroclawMap;
  return (
    <>
      <rect x={-5000} y={-5000} width={20000} height={20000} className="wm-outside" />
      <g className="wm-districts">
        {m.districts.map((d) => (
          <path key={d.name} d={d.d} fill={d.color} />
        ))}
      </g>
      <path d={m.water} className="wm-water" />
      <path d={m.rivers} className="wm-river" />
      <path d={m.rail} className="wm-rail" />
      <path d={m.roads.tertiary} className="wm-road wm-road-tertiary" />
      <path d={m.roads.secondary} className="wm-road wm-road-secondary" />
      <path d={m.roads.primary} className="wm-road wm-road-primary" />
      <path d={m.roads.trunk} className="wm-road wm-road-trunk" />
      <path d={m.roads.motorway} className="wm-road wm-road-motorway" />
      <g className="wm-group-borders">
        {m.groups.map((g) => (
          <path key={g.name} d={g.d} />
        ))}
      </g>
      <path d={m.city} className="wm-city" />
    </>
  );
});

function fitView(size: Size, box: View): View {
  const aspect = size.h / size.w;
  let w = box.w * (1 + PAD * 2);
  let h = w * aspect;
  if (h < box.h * (1 + PAD * 2)) {
    h = box.h * (1 + PAD * 2);
    w = h / aspect;
  }
  return { x: box.x + box.w / 2 - w / 2, y: box.y + box.h / 2 - h / 2, w, h };
}

const fullBox: View = {
  x: 0,
  y: 0,
  w: wroclawMap.width,
  h: wroclawMap.height,
};

/** This close the pin of one task is shown: its streets around it. */
const FOCUS_SHARE = 0.12;

type Props = {
  /** The task she came for: its card is open and the map shows this place. */
  focusId?: string;
};

export function QuestMapScreen({ focusId }: Props) {
  const [done, setDone] = useState<string[]>(readQuestDone);
  const [city] = useState(cityPoints);
  const [activeId, setActiveId] = useState<string | null>(focusId ?? null);
  const [meetingId, setMeetingId] = useState<string | null>(null);
  const [rulesOpen, setRulesOpen] = useState(false);
  const nowMs = useTicker(15_000);

  const pins = useMemo(
    () =>
      city.points.map((point) => ({
        point,
        ...projectLatLon(point.lat, point.lon),
      })),
    [city],
  );

  // Current marker kind of every pin; hidden secrets are left out.
  const statuses = pins
    .map((pin) => ({ ...pin, status: pointStatus(pin.point, [...done, ...city.done], nowMs) }))
    .filter((pin) => !pin.status.hidden)
    .sort((a, b) => byPriority(a.status, b.status));
  const activeStatus =
    statuses.find((pin) => pin.point.id === activeId)?.status ?? null;

  const pinsBox = useMemo<View>(() => {
    if (pins.length < 2) {
      // nothing to find yet, or only the square: show the old town
      const rynek = projectLatLon(51.11, 17.0321);
      const side = wroclawMap.width * 0.16;
      return { x: rynek.x - side / 2, y: rynek.y - side / 2, w: side, h: side };
    }
    const xs = pins.map((p) => p.x);
    const ys = pins.map((p) => p.y);
    const x = Math.min(...xs);
    const y = Math.min(...ys);
    return {
      x: x - 40,
      y: y - 60,
      w: Math.max(...xs) - x + 80,
      h: Math.max(...ys) - y + 90,
    };
  }, [pins]);

  const firstBox = useMemo<View>(() => {
    const pin = pins.find(({ point }) => point.id === focusId);
    if (!pin) return pinsBox;
    const side = wroclawMap.width * FOCUS_SHARE;
    return { x: pin.x - side / 2, y: pin.y - side / 2, w: side, h: side };
  }, [pins, pinsBox, focusId]);

  const wrapRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<Size | null>(null);
  const [view, setView] = useState<View | null>(null);

  // Measure container; first fit shows the quest area, keep aspect on resize.
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      const next = {
        w: entry.contentRect.width,
        h: entry.contentRect.height,
      };
      if (next.w < 10 || next.h < 10) return;
      setSize(next);
      setView((prev) => {
        if (!prev) return fitView(next, firstBox);
        // same zoom, same center (e.g. when the phone is rotated)
        const h = prev.w * (next.h / next.w);
        return { ...prev, y: prev.y + (prev.h - h) / 2, h };
      });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [firstBox]);

  const minW = wroclawMap.width / MAX_ZOOM;
  const maxW = useMemo(
    () => (size ? fitView(size, fullBox).w * 1.15 : wroclawMap.width * 2),
    [size],
  );

  const clampView = useCallback(
    (v: View): View => {
      // Keep the zoom within limits and the view's center over the city.
      const w = Math.min(maxW, Math.max(minW, v.w));
      const h = w * (v.h / v.w);
      const cx = Math.min(fullBox.w, Math.max(0, v.x + v.w / 2));
      const cy = Math.min(fullBox.h, Math.max(0, v.y + v.h / 2));
      return { x: cx - w / 2, y: cy - h / 2, w, h };
    },
    [maxW, minW],
  );

  /** Zoom by `factor` (>1 = closer) around a point given in client pixels. */
  const zoomAt = useCallback(
    (factor: number, clientX?: number, clientY?: number) => {
      const el = wrapRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const px = clientX === undefined ? rect.width / 2 : clientX - rect.left;
      const py = clientY === undefined ? rect.height / 2 : clientY - rect.top;
      setView((v) => {
        if (!v) return v;
        const w = Math.min(maxW, Math.max(minW, v.w / factor));
        const h = w * (v.h / v.w);
        const mx = v.x + (px / rect.width) * v.w;
        const my = v.y + (py / rect.height) * v.h;
        return clampView({
          x: mx - (px / rect.width) * w,
          y: my - (py / rect.height) * h,
          w,
          h,
        });
      });
    },
    [clampView, maxW, minW],
  );

  // Wheel zoom (needs a non-passive listener to stop page scroll).
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      zoomAt(Math.exp(-event.deltaY * 0.0015), event.clientX, event.clientY);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [zoomAt]);

  // Drag to pan, two fingers to pinch.
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const moved = useRef(false);
  const downAt = useRef<{ x: number; y: number } | null>(null);

  const onPointerDown = (event: React.PointerEvent) => {
    pointers.current.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
    });
    if (pointers.current.size === 1) {
      moved.current = false;
      downAt.current = { x: event.clientX, y: event.clientY };
    }
  };

  const onPointerMove = (event: React.PointerEvent) => {
    const prev = pointers.current.get(event.pointerId);
    if (!prev || !view) return;
    const el = wrapRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cur = { x: event.clientX, y: event.clientY };

    if (
      !moved.current &&
      downAt.current &&
      Math.hypot(cur.x - downAt.current.x, cur.y - downAt.current.y) > 6
    ) {
      moved.current = true;
      el.setPointerCapture(event.pointerId);
    }
    if (!moved.current && pointers.current.size < 2) return;

    if (pointers.current.size >= 2) {
      const [a, b] = [...pointers.current.entries()];
      const other = a[0] === event.pointerId ? b[1] : a[1];
      const before = Math.hypot(prev.x - other.x, prev.y - other.y);
      const after = Math.hypot(cur.x - other.x, cur.y - other.y);
      pointers.current.set(event.pointerId, cur);
      moved.current = true;
      if (before > 0) {
        zoomAt(after / before, (cur.x + other.x) / 2, (cur.y + other.y) / 2);
      }
      // pan by half the finger motion (midpoint moves by half)
      const dx = ((cur.x - prev.x) / 2 / rect.width) * view.w;
      const dy = ((cur.y - prev.y) / 2 / rect.height) * view.h;
      setView((v) => (v ? clampView({ ...v, x: v.x - dx, y: v.y - dy }) : v));
      return;
    }

    pointers.current.set(event.pointerId, cur);
    const dx = ((cur.x - prev.x) / rect.width) * view.w;
    const dy = ((cur.y - prev.y) / rect.height) * view.h;
    setView((v) => (v ? clampView({ ...v, x: v.x - dx, y: v.y - dy }) : v));
  };

  const onPointerUp = (event: React.PointerEvent) => {
    pointers.current.delete(event.pointerId);
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setActiveId(null);
      setRulesOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const toggleDone = (id: string) => {
    const next = done.includes(id)
      ? done.filter((item) => item !== id)
      : [...done, id];
    setDone(next);
    writeQuestDone(next);
    setActiveId(null);
  };

  const closeMeeting = useCallback(() => setMeetingId(null), []);
  const meeting = [...gnomeFriends, { ...boss, title: boss.name }].find((gnome) => gnome.id === meetingId);
  const activeIsGnome = activeId === boss.id || gnomeFriends.some((gnome) => gnome.id === activeId);

  const openPin = (id: string) => {
    if (moved.current) return;
    setActiveId(id);
  };

  const { done: doneCount, total } = questProgress(statuses.map((pin) => pin.status));
  const allDone = total > 0 && doneCount === total;

  // Map units per screen pixel: used to keep pins and labels a constant size.
  const k = view && size ? view.w / size.w : 1;
  const zoom = view && size ? fitView(size, fullBox).w / view.w : 1;
  const widthScale = Math.max(0.7, 1 + 0.45 * Math.log2(Math.max(zoom, 0.5)));

  // Show a pin's name only where it doesn't collide with another pin/label
  // (screen-pixel boxes, greedy from the most important pin).
  const shownLabels = new Set<string>();
  if (zoom > 1.6) {
    const boxes: { x1: number; x2: number; y1: number; y2: number }[] = [];
    const hit = (a: (typeof boxes)[number]) =>
      boxes.some((b) => a.x1 < b.x2 && a.x2 > b.x1 && a.y1 < b.y2 && a.y2 > b.y1);
    for (const { x, y } of statuses) {
      boxes.push({ x1: x / k - 15, x2: x / k + 15, y1: y / k - 46, y2: y / k });
    }
    for (const { point, x, y } of statuses) {
      const half = point.title.length * 3.4 + 4;
      const box = { x1: x / k - half, x2: x / k + half, y1: y / k + 6, y2: y / k + 20 };
      if (!hit(box)) {
        boxes.push(box);
        shownLabels.add(point.id);
      }
    }
  }

  return (
    <section className="screen quest-screen" aria-labelledby="quest-title">
      <header className="quest-header">
        <a className="quest-back" href={hrefFor({ name: "home" })} aria-label="На главный экран">
          ←
        </a>
        <div className="quest-head-text">
          <h1 id="quest-title" className="quest-title">
            {questConfig.title}
          </h1>
          <p className="muted quest-subtitle">
            {pins.length === 0
              ? questCase.mapEmpty
              : allDone
                ? questConfig.allDoneLabel
                : questConfig.subtitle}
          </p>
        </div>
        <button
          type="button"
          className="quest-rules-btn"
          aria-label="Правила"
          onClick={() => setRulesOpen(true)}
        >
          ?
        </button>
        {total > 0 ? (
          <div className="quest-progress" aria-label="Прогресс">
            <div
              className="quest-progress-fill"
              style={{ width: `${(doneCount / total) * 100}%` }}
            />
            <span>
              {doneCount} / {total}
            </span>
          </div>
        ) : null}
      </header>

      <div className="quest-map-card">
        <div
          ref={wrapRef}
          className="quest-map-wrap"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          {view ? (
            <svg
              className="quest-map"
              viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`}
              role="group"
              aria-label="Карта Вроцлава"
              style={
                {
                  "--ws": widthScale,
                } as React.CSSProperties
              }
            >
              <MapBase />

              {/* district names: big groups when far, osiedla when close */}
              <g className="wm-labels" style={{ fontSize: 12 * k }}>
                {zoom < 2.2
                  ? wroclawMap.groups.map((g) => (
                      <text
                        key={g.name}
                        x={g.lx}
                        y={g.ly}
                        className="wm-label-group"
                        style={{ fontSize: 13 * k, strokeWidth: 3 * k }}
                      >
                        {g.name}
                      </text>
                    ))
                  : wroclawMap.districts.map((d) => (
                      <text
                        key={d.name}
                        x={d.lx}
                        y={d.ly}
                        className="wm-label-district"
                        style={{
                          fontSize: (zoom > 5 ? 12 : 10) * k,
                          strokeWidth: 3 * k,
                        }}
                      >
                        {d.short}
                      </text>
                    ))}
              </g>

              {/* least important first, so important pins are drawn on top */}
              {[...statuses].reverse().map(({ point, x, y, status }, index) => {
                return (
                  <g
                    key={point.id}
                    transform={`translate(${x} ${y}) scale(${k})`}
                    className="qm-pin"
                    role="button"
                    tabIndex={0}
                    aria-label={`${point.title}, ${markerMeta[status.kind].label}`}
                    onClick={() => openPin(point.id)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        setActiveId(point.id);
                      }
                    }}
                  >
                    <QuestPin
                      kind={status.kind}
                      emoji={pinEmoji(point)}
                      delay={index * 0.23}
                    />
                    {shownLabels.has(point.id) ? (
                      <text className="qm-pin-label" y="14">
                        {point.title}
                      </text>
                    ) : null}
                  </g>
                );
              })}
            </svg>
          ) : null}

          <div className="quest-map-controls">
            <button type="button" aria-label="Приблизить" onClick={() => zoomAt(1.6)}>
              +
            </button>
            <button type="button" aria-label="Отдалить" onClick={() => zoomAt(1 / 1.6)}>
              −
            </button>
          </div>
          <div className="quest-map-controls quest-map-controls-left">
            <button
              type="button"
              className="wide"
              onClick={() => size && setView(fitView(size, fullBox))}
            >
              Весь город
            </button>
            <button
              type="button"
              className="wide"
              onClick={() => size && setView(fitView(size, pinsBox))}
            >
              {pins.length ? "Задания" : "Центр"}
            </button>
          </div>
          <ul className="quest-legend" aria-label="Районы">
            {wroclawMap.groups.map((g) => (
              <li key={g.name}>
                <span style={{ background: g.color }} aria-hidden="true" />
                {g.name}
              </li>
            ))}
          </ul>
          <span className="quest-map-attrib">© OpenStreetMap</span>
        </div>
        {/* while a card is open he sits on it instead */}
        {activeStatus || rulesOpen ? null : (
          <OreshekGuide
            statuses={statuses.map((pin) => pin.status)}
            onShow={setActiveId}
          />
        )}
      </div>

      <QuestBottomBar active="questMap" />

      {activeStatus ? (
        <div className="quest-sheet-backdrop" onClick={() => setActiveId(null)}>
          <div
            className="quest-sheet"
            role="dialog"
            aria-modal="true"
            aria-labelledby="quest-sheet-title"
            onClick={(event) => event.stopPropagation()}
          >
            {activeStatus.point.hints &&
            activeStatus.kind !== "locked" &&
            activeStatus.kind !== "archive" ? (
              <OreshekHints key={activeStatus.point.id} hints={activeStatus.point.hints} />
            ) : null}
            <QuestPinIcon
              kind={activeStatus.kind}
              emoji={pinEmoji(activeStatus.point)}
              size={52}
            />
            <span
              className="quest-kind-chip"
              style={{ "--pin": markerMeta[activeStatus.kind].color } as React.CSSProperties}
            >
              {markerMeta[activeStatus.kind].label}
            </span>
            <h2 id="quest-sheet-title">{activeStatus.point.title}</h2>
            {activeStatus.kind === "locked" && activeStatus.msLeft !== null ? (
              <p className="quest-sheet-note">
                🔒 Откроется через {formatLeft(activeStatus.msLeft)}
              </p>
            ) : (
              <p>{activeStatus.point.task}</p>
            )}
            {activeStatus.kind === "urgent" && activeStatus.msLeft !== null ? (
              <p className="quest-sheet-note is-urgent">
                ⏰ Осталось {formatLeft(activeStatus.msLeft)}
              </p>
            ) : null}
            {activeStatus.expired ? (
              <p className="quest-sheet-note">⌛ Срок вышел — задание в архиве</p>
            ) : null}
            {/* a gnome from a side task can be written to only once he is found */}
            {activeStatus.point.contactId &&
            activeStatus.kind !== "locked" &&
            (activeStatus.point.kind !== "side" || activeStatus.done) ? (
              <a
                className="quest-sheet-chat"
                href={hrefFor({ name: "questChat", id: activeStatus.point.contactId })}
              >
                {questConfig.chatLabel}
              </a>
            ) : null}
            {activeStatus.point.opens ? (
              <a
                className="quest-task-go quest-sheet-go"
                href={hrefFor({ name: activeStatus.point.opens })}
              >
                {activeStatus.point.opensLabel ?? questMarket.openMap}
              </a>
            ) : activeIsGnome ? (
              activeStatus.done ? null : (
                <button
                  type="button"
                  className="quest-sheet-done"
                  onClick={() => {
                    setMeetingId(activeStatus.point.id);
                    setActiveId(null);
                  }}
                >
                  {gnomeTexts.found}
                </button>
              )
            ) : activeStatus.kind !== "locked" && !activeStatus.expired ? (
              <button
                type="button"
                className="quest-sheet-done"
                onClick={() => toggleDone(activeStatus.point.id)}
              >
                {activeStatus.done ? questConfig.undoLabel : questConfig.doneLabel}
              </button>
            ) : null}
            <button
              type="button"
              className="quest-sheet-close"
              onClick={() => setActiveId(null)}
            >
              {questConfig.closeLabel}
            </button>
          </div>
        </div>
      ) : null}

      {meeting ? (
        <GnomeMeeting
          key={meeting.id}
          gnome={meeting}
          next={meeting.id === boss.id ? { text: "В штаб", href: hrefFor({ name: "questIdeas" }) } : undefined}
          onFound={() => {
            if (!done.includes(meeting.id)) toggleDone(meeting.id);
          }}
          onClose={closeMeeting}
        />
      ) : null}

      {rulesOpen ? <QuestRulesSheet onClose={() => setRulesOpen(false)} /> : null}
    </section>
  );
}
