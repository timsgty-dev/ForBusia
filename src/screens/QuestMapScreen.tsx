import { RebelMark } from "../components/quest/RebelMark";
import { memo, useCallback, useEffect, useMemo, useState, type CSSProperties, type KeyboardEvent } from "react";
import { GnomeMeeting } from "../components/quest/GnomeMeeting";
import { OreshekGuide } from "../components/quest/Oreshek";
import { QuestBottomBar } from "../components/quest/QuestBottomBar";
import { QuestPin } from "../components/quest/QuestPin";
import { QuestRulesSheet } from "../components/quest/QuestRulesSheet";
import { balloons, cloud, gnome, hiddenGnome, looks, noEntry } from "../components/quest/city/art";
import { CityGround } from "../components/quest/city/CityGround";
import { LandSheet } from "../components/quest/city/LandSheet";
import { CityTram } from "../components/quest/city/CityTram";
import { ART, ASK, citySpots, isGnome, type Spot } from "../components/quest/city/layout";
import { PlaceSheet } from "../components/quest/city/PlaceSheet";
import { useCityView } from "../components/quest/city/useCityView";
import { questBureau } from "../config/questBureau";
import { questCase } from "../config/questCase";
import { cityLands, cityTexts, floatMeta, floatPlaces, hasBalloons } from "../config/questCity";
import { gnomeFriends } from "../config/questGnomes";
import { boss } from "../config/questHQ";
import { markerMeta } from "../config/questMarkers";
import { toyMap, toyPoint, toyView } from "../data/toyMap";
import { useEscape } from "../hooks/useEscape";
import { hrefFor } from "../hooks/useRoute";
import { useTicker } from "../hooks/useTicker";
import { cityPoints, TRAM_ID } from "../lib/cityPoints";
import { tramAt } from "../lib/cityTram";
import { gnomeWaits } from "../lib/bureauRaids";
import { districtName } from "../components/quest/BureauRaid";
import { freeDistricts, openRaids, startBureau } from "../lib/questBureau";
import { byPriority, pinEmoji, pointStatus, type PointStatus } from "../lib/questStatus";
import { readQuestDone, writeQuestDone } from "../storage/quest";
import { readLands } from "../storage/questLands";
import "../styles/quest-city.css";

const isGnomeId = (id: string) => id === boss.id || gnomeFriends.some((g) => g.id === id);
const fogs = gnomeFriends.map(({ id, district, lat, lon }) => ({ id, district, ...toyPoint(lat, lon) }));
/** Districts whose fog leaves after a photo, not after a gnome. */
const lands = toyMap.districts.filter(({ id }) => id in cityLands).map((d) => ({ ...d, ...cityLands[d.id] }));

/** Which district is under this point of the city. */
function districtAt({ x, y }: { x: number; y: number }) {
  const pen = document.createElement("canvas").getContext("2d");
  return pen ? toyMap.districts.find(({ d }) => pen.isPointInPath(new Path2D(d), x, y)) : undefined;
}
const centre = { x: 606, y: 428 };

type SpriteProps = { spot: Spot; kind?: PointStatus["kind"]; done: boolean };

/** One drawing with its pin. Never redrawn while the map moves. */
const Sprite = memo(function Sprite({ spot, kind, done }: SpriteProps) {
  const { point, look, top } = spot;
  const gnomish = isGnome(spot);
  const art = look ? looks[look].art : done ? gnome(point!.color!) : hiddenGnome(markerMeta[kind ?? "gnome"].color);
  const pinned = point && kind && !done && kind !== "archive" && !gnomish;
  return (
    <>
      {hasBalloons(point?.float) ? (
        <g className="ct-float">
          <g dangerouslySetInnerHTML={{ __html: balloons(looks[look!].top) }} />
          <g dangerouslySetInnerHTML={{ __html: art }} />
        </g>
      ) : (
        <g dangerouslySetInnerHTML={{ __html: point?.float === "made" ? art + noEntry : art }} />
      )}
      {gnomish && !done && kind ? (
        <g className="ct-ask" transform={`translate(0 ${-top - 9})`}>
          <circle r="8" fill={markerMeta[kind].color} />
          <text y="4">?</text>
        </g>
      ) : null}
      {pinned ? (
        <g transform={`translate(0 ${-top + (hasBalloons(point.float) ? 6 : 2)}) scale(.95)`}>
          <QuestPin kind={kind} emoji={pinEmoji(point)} />
        </g>
      ) : null}
    </>
  );
});

/** The name under a drawing and, when nobody should go there, the ribbon that says so. */
function Label({ spot, near, named }: { spot: Spot; near: boolean; named: boolean }) {
  const { point, name } = spot;
  const ribbon = point?.float && near ? floatMeta[point.float].ribbon : null;
  return (
    <>
      {ribbon ? (
        <g className={`ct-ribbon${point?.float === "made" ? " is-made" : ""}`} transform="translate(0 6)">
          <rect x={-ribbon.length * 3 - 6} width={ribbon.length * 6 + 12} y="-7" height="14" rx="4" />
          <text y="3.5">{ribbon}</text>
        </g>
      ) : null}
      {named && point && !point.color ? (
        <rect className="ct-plate" x={-name.length * 3.6 - 6} width={name.length * 7.2 + 12} y={ribbon ? 15 : 3} height="16" rx="5" />
      ) : null}
      {named ? (
        <text className={`ct-name${point?.color ? " is-district" : point ? "" : " is-view"}`} y={ribbon ? 26 : 14}>
          {name}
        </text>
      ) : null}
    </>
  );
}

type Props = {
  /** The task she came for: its card is open and the map shows this place. */
  focusId?: string;
};

export function QuestMapScreen({ focusId }: Props) {
  const [done, setDone] = useState<string[]>(readQuestDone);
  const [city] = useState(() => {
    startBureau();
    return cityPoints();
  });
  const [spots] = useState(() => citySpots(city.points.filter(({ id }) => id !== TRAM_ID)));
  // it rides on when its task is over
  const [tramSpot] = useState<Spot>(() => ({
    x: 0,
    y: 0,
    id: TRAM_ID,
    name: floatPlaces.tram.name,
    look: "tram",
    top: looks.tram.top,
    point: city.points.find(({ id }) => id === TRAM_ID),
  }));
  const spotOf = (id: string): Spot => (id === TRAM_ID ? { ...tramSpot, ...tramAt(Date.now()) } : spots.find((spot) => spot.id === id)!);
  const [activeId, setActiveId] = useState<string | null>(focusId ?? null);
  const [meetingId, setMeetingId] = useState<string | null>(null);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [photos, setPhotos] = useState(readLands);
  const [landId, setLandId] = useState<string | null>(null);
  const nowMs = useTicker(15_000);
  const hour = new Date(nowMs).getHours();
  const night = hour >= 17 || hour < 7;

  // the fog over a gnome who has just been found leaves after the meeting, before her eyes
  const [litIds, setLitIds] = useState(done);
  const visited = useMemo(() => ["old", ...Object.keys(photos), ...litIds], [photos, litIds]);
  // the Bureau holds everything but what she has won back
  const free = useMemo(() => freeDistricts(), [visited]);
  // where a gnome can be sent now
  const raids = useMemo(() => {
    if (!free) return [];
    const open = openRaids();
    return toyMap.districts.filter(({ id }) => open.includes(id));
  }, [free]);
  const lit = toyMap.districts.map(({ id }) => id).filter((id) => (free ?? visited).includes(id)).join(" ");
  const [fogged] = useState(() => fogs.filter(({ id }) => !done.includes(id)));
  const litSet = new Set(lit ? lit.split(" ") : []);

  const [focus] = useState(() => city.points.some(({ id }) => id === focusId) && spotOf(focusId!));
  const { ref, size, view, moved, handlers, placeAt, zoomAt, show, home, whole } = useCityView(centre, focus ? { x: focus.x, y: focus.y + 40, k: 2.4 } : undefined);

  const statuses = useMemo(
    () =>
      city.points
        .map((point) => pointStatus(point, [...done, ...city.done], nowMs))
        .filter((status) => !status.hidden)
        .sort(byPriority),
    [city, done, nowMs],
  );
  const byId = new Map(statuses.map((status) => [status.point.id, status]));
  const doneIds = new Set(statuses.filter((s) => s.done).map((s) => s.point.id));
  const active = activeId ? byId.get(activeId) : undefined;

  /** A gnome on his way needs her answer: nothing on the map is more pressing. */
  const waits = free ? gnomeWaits() : undefined;
  // the story first, then whatever is the most pressing
  const open = statuses.filter(({ kind, point }) => kind !== "archive" && kind !== "locked" && point.opens !== "questIdeas" && !point.idle);
  const next = open.find(({ kind }) => kind === "main") ?? open[0];

  const closeAll = useCallback(() => {
    setActiveId(null);
    setLandId(null);
    setRulesOpen(false);
  }, []);
  useEscape(closeAll);

  const toggleDone = (id: string) => {
    const next = done.includes(id) ? done.filter((item) => item !== id) : [...done, id];
    setDone(next);
    writeQuestDone(next);
    setActiveId(null);
  };

  const meeting = [...gnomeFriends, { ...boss, title: boss.name }].find((g) => g.id === meetingId);
  const closeMeeting = useCallback(() => setMeetingId(null), []);
  useEffect(() => {
    if (meetingId) return;
    const timer = window.setTimeout(() => setLitIds(done), 500);
    return () => window.clearTimeout(timer);
  }, [meetingId, done]);

  const openPlace = (id: string) => {
    if (moved.current) return;
    setActiveId(id);
  };

  const placeProps = ({ point, kind, done: isDone }: PointStatus) => {
    const name = !point.color || isDone || point.id === boss.id ? (point.name ?? point.title) : `${cityTexts.hiddenGnome}, ${point.district}`;
    return {
      role: "button",
      tabIndex: 0,
      "aria-label": `${name}, ${isDone ? "сделано" : markerMeta[kind].label}${point.float ? `, ${floatMeta[point.float].ribbon}` : ""}`,
      onClick: () => openPlace(point.id),
      onKeyDown: (event: KeyboardEvent<SVGGElement>) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        moved.current = false;
        openPlace(point.id);
      },
    };
  };

  /** A district opens its card, or that of the gnome who hides there. */
  const openLand = (id: string) => {
    if (moved.current || !city.told) return;
    if (id in cityLands) setLandId(id);
    else if (byId.has(id)) setActiveId(id);
  };
  const land = lands.find(({ id }) => id === landId);

  /* ---------- drawing ---------- */
  const tramStatus = byId.get(TRAM_ID);
  const k = view?.k ?? 1;
  const sx = (x: number) => (x - (view?.x ?? 0)) * k;
  const sy = (y: number) => (y - (view?.y ?? 0)) * k;
  // the drawings grow slower than the city: closer means more room between them
  // far away only districts and tasks, buildings for orientation come closer
  const far = k < 1.15;
  // names come as she comes closer: districts and open tasks, then every place, then streets
  const near = k >= 2;
  const streets = k >= 2.6;
  const isNamed = (spot: Spot) =>
    near || Boolean(spot.point?.color) || (!far && Boolean(spot.point) && (!doneIds.has(spot.id) || spot.look === "townhall"));
  const scale = ART * (far ? 0.75 : 1.45 + (k - 1.45) * 0.45);
  const isSeen = ({ point, minor }: Spot) => {
    if (!point) return minor ? k >= 2 : !far;
    return byId.has(point.id) && (!far || Boolean(point.color) || !doneIds.has(point.id));
  };

  // names that do not run into each other, the open tasks first
  const names = useMemo(() => {
    const taken: { x1: number; x2: number; y1: number; y2: number }[] = [];
    const shown = new Set<string>();
    const rank = (spot: Spot) => (!spot.point ? 3 : spot.point.color ? 1 : doneIds.has(spot.id) ? 2 : 0);
    const wanted = spots.filter(isSeen);
    const drawn = (spot: Spot) => {
      const half = ((spot.look ? looks[spot.look].w : 26) * scale) / 2;
      const [x, y] = [spot.x * k, spot.y * k];
      return { x1: x - half, x2: x + half, y1: y - (spot.top + (isGnome(spot) && !doneIds.has(spot.id) ? ASK : 0)) * scale, y2: y };
    };
    // no name lies over a gnome
    if (!far) taken.push(...wanted.filter(isGnome).map(drawn));
    for (const spot of wanted.filter(isNamed).sort((a, b) => rank(a) - rank(b))) {
      const half = spot.name.length * 3.7 + 6;
      const [x, y] = [spot.x * k, spot.y * k + (spot.point?.float && near ? 26 : 14)];
      const box = { x1: x - half, x2: x + half, y1: y - 12, y2: y + 6 };
      if (taken.some((b) => box.x1 < b.x2 && box.x2 > b.x1 && box.y1 < b.y2 && box.y2 > b.y1)) continue;
      taken.push(box);
      shown.add(spot.id);
    }
    // a drawing is no place for a name either
    taken.push(...wanted.map(drawn));
    // the districts without a gnome get what is left, with air around: the central ones only up close
    const air = near ? 2 : 16;
    for (const { id, name, x: cx, y: cy } of lands) {
      const half = name.length * 3.5 + 5;
      const [x, y] = [cx * k, cy * k];
      const box = { x1: x - half - air, x2: x + half + air, y1: y - 10 - air, y2: y + 6 + air };
      if (taken.some((b) => box.x1 < b.x2 && box.x2 > b.x1 && box.y1 < b.y2 && box.y2 > b.y1)) continue;
      taken.push(box);
      shown.add(id);
    }
    for (const { name, x: cx, y: cy, turn } of streets ? toyMap.roadNames : []) {
      const half = name.length * 3.2 + 4;
      const a = (turn * Math.PI) / 180;
      const [x, y, w, h] = [cx * k, cy * k, Math.abs(Math.cos(a)) * half + 6, Math.abs(Math.sin(a)) * half + 6];
      if (taken.some((b) => x - w < b.x2 && x + w > b.x1 && y - h < b.y2 && y + h > b.y1)) continue;
      shown.add(name);
    }
    return shown;
  }, [spots, k, doneIds.size]);

  const subtitle = !city.told
    ? city.points.length ? cityTexts.dark : questCase.mapEmpty
    : litSet.size === toyMap.districts.length
      ? cityTexts.allLit
      : (free ? questBureau.map.count : cityTexts.lit).replace("{n}", String(litSet.size)).replace("{all}", String(toyMap.districts.length));

  return (
    <section className={`screen quest-screen ct${night ? " is-night" : ""}`} aria-labelledby="quest-title">
      <header className="quest-header">
        <a className="quest-back" href={hrefFor({ name: "home" })} aria-label="На главный экран">
          ←
        </a>
        <div className="quest-head-text">
          <h1 id="quest-title" className="quest-title">
            {cityTexts.title}
          </h1>
          <p className="muted quest-subtitle">{subtitle}</p>
        </div>
        <button type="button" className="quest-rules-btn" aria-label="Правила" onClick={() => setRulesOpen(true)}>
          ?
        </button>
      </header>

      <div className="quest-map-card">
        <div ref={ref} className="quest-map-wrap" {...handlers}>
          {view && size ? (
            <>
              <div className="ct-move" style={{ transform: `translate(${sx(toyView.x)}px, ${sy(toyView.y)}px) scale(${k})` }}>
                <CityGround lit={lit} grey={free !== null} night={night} places={spots} />
              </div>
              <svg
                className="ct-map"
                role="group"
                aria-label="Карта Вроцлава"
                onClick={(event) => {
                  // a tap past the places is a tap on the district itself
                  if ((event.target as Element).closest(".ct-place")) return;
                  const at = placeAt(event.clientX, event.clientY);
                  const under = at && districtAt(at);
                  if (under) openLand(under.id);
                }}
              >
                {raids.length ? (
                  <g className="ct-raids" transform={`translate(${sx(0)} ${sy(0)}) scale(${k})`} aria-hidden="true">
                    {raids.map(({ id, d }) => (
                      <path key={id} d={d} />
                    ))}
                  </g>
                ) : null}
                {fogged.map((fog, i) => (
                  <g key={fog.id} transform={`translate(${sx(fog.x)} ${sy(fog.y)}) scale(${scale * 1.05})`} aria-hidden="true">
                    <g className={`ct-fog${litIds.includes(fog.id) ? " is-gone" : ""}`}>
                      {[[-24, -8, 0.95], [24, -14, 1]].map(([x, y, s], n) => (
                        <g key={n} className="ct-cloud" style={{ animationDelay: `${-(i * 2 + n * 3)}s` }}>
                          <g transform={`translate(${x} ${y}) scale(${s})`} dangerouslySetInnerHTML={{ __html: cloud }} />
                        </g>
                      ))}
                    </g>
                  </g>
                ))}
                {toyMap.roadNames.map(({ name, x, y, turn }) =>
                  names.has(name) ? (
                    <text key={name} className="ct-street" transform={`translate(${sx(x)} ${sy(y)}) rotate(${turn})`} y="4" aria-hidden="true">
                      {name}
                    </text>
                  ) : null,
                )}
                {/* first of all: it passes behind the houses and the gnomes */}
                <CityTram view={view} className={tramStatus ? "ct-place" : undefined} {...(tramStatus ? placeProps(tramStatus) : {})}>
                  <g transform={`scale(${scale})`}>
                    <Sprite spot={tramSpot} kind={tramStatus?.kind} done={!tramStatus || tramStatus.done} />
                  </g>
                </CityTram>
                {spots.map((spot) => {
                  const { point } = spot;
                  const status = point && byId.get(point.id);
                  if (point && !status) return null;
                  if (!isSeen(spot)) return null;
                  const x = sx(spot.x);
                  const y = sy(spot.y);
                  if (x < -90 || x > size.w + 90 || y < -30 || y > size.h + 130) return null;
                  const isDone = !point || doneIds.has(point.id);
                  return (
                    <g
                      key={spot.id}
                      transform={`translate(${x} ${y})`}
                      className={point ? "ct-place" : undefined}
                      {...(status ? placeProps(status) : {})}
                    >
                      <g transform={`scale(${scale})`}>
                        <Sprite spot={spot} kind={status?.kind} done={isDone} />
                      </g>
                    </g>
                  );
                })}
                {lands.map(({ id, name, x, y }) =>
                  names.has(id) ? (
                    <text
                      key={id}
                      className={`ct-name ct-land${litSet.has(id) ? " is-lit" : ""}`}
                      x={sx(x)}
                      y={sy(y)}
                      {...(city.told
                        ? {
                            role: "button",
                            tabIndex: 0,
                            "aria-label": `${name}, ${litSet.has(id) ? cityTexts.land.lit : cityTexts.land.fog}`,
                            onKeyDown: (event: KeyboardEvent<SVGTextElement>) => {
                              if (event.key !== "Enter" && event.key !== " ") return;
                              event.preventDefault();
                              moved.current = false;
                              openLand(id);
                            },
                          }
                        : {})}
                    >
                      {name}
                    </text>
                  ) : null,
                )}
                {lands.filter((land) => land.id === "old").map((land) => (
                  <RebelMark key={land.id} place="map" at={`translate(${sx(land.x) + 34} ${sy(land.y) + 22}) scale(.7)`} />
                ))}
                {/* over all the drawings: a house never hides a name */}
                <g className="ct-names" aria-hidden="true">
                  {spots.filter(isSeen).map((spot) => (
                    <g key={spot.id} transform={`translate(${sx(spot.x)} ${sy(spot.y)})`}>
                      <Label spot={spot} near={near} named={names.has(spot.id)} />
                    </g>
                  ))}
                </g>
              </svg>
            </>
          ) : null}

          {waits ? (
            <a className="ct-next is-call" href={hrefFor({ name: "questBureau", id: waits })}>
              <small>{questBureau.map.waits}</small>
              {districtName(waits)}
            </a>
          ) : next ? (
            <button
              type="button"
              className="ct-next"
              style={{ "--pin": markerMeta[next.kind].color } as CSSProperties}
              onClick={() => {
                show([spotOf(next.point.id)]);
                setActiveId(next.point.id);
              }}
            >
              <small>{cityTexts.next}</small>
              {next.point.title}
            </button>
          ) : null}
          <div className="quest-map-controls">
            <button type="button" aria-label="Приблизить" onClick={() => zoomAt(1.5)}>
              +
            </button>
            <button type="button" aria-label="Отдалить" onClick={() => zoomAt(1 / 1.5)}>
              −
            </button>
          </div>
          <div className="ct-tools">
            <button type="button" onClick={far ? home : whole}>
              {far ? cityTexts.centre : cityTexts.whole}
            </button>
          </div>
          <span className="quest-map-attrib">© OpenStreetMap</span>
        </div>
        {/* while a card is open he sits on it instead */}
        {active || land || rulesOpen ? null : (
          <OreshekGuide
            statuses={statuses.filter(({ point }) => point.opens !== "questIdeas" && !point.idle)}
            onShow={(id) => {
              show([spotOf(id)]);
              setActiveId(id);
            }}
          />
        )}
      </div>

      <QuestBottomBar active="questMap" />

      {active ? (
        <PlaceSheet
          status={active}
          isGnome={isGnomeId(active.point.id)}
          onMeet={() => {
            setMeetingId(active.point.id);
            setActiveId(null);
          }}
          onToggle={() => toggleDone(active.point.id)}
          onClose={() => setActiveId(null)}
        />
      ) : null}

      {land ? (
        <LandSheet
          key={land.id}
          land={land}
          old={land.id === "old"}
          photo={photos[land.id]}
          bureau={free ? (litSet.has(land.id) ? "free" : "held") : undefined}
          onOpened={() => {
            setPhotos(readLands());
            setLandId(null);
          }}
          onClose={() => setLandId(null)}
        />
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
