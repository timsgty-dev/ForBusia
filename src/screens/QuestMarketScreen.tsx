import { useEffect, useRef, useState } from "react";
import { Decoding } from "../components/quest/Decoding";
import { FlashFilm } from "../components/quest/lazyFilms";
import { Interrogation } from "../components/quest/Interrogation";
import { MarketMap } from "../components/quest/MarketMap";
import { OreshekHints } from "../components/quest/Oreshek";
import { MusicToggle } from "../components/quest/MusicToggle";
import { NoteIcon } from "../components/quest/NoteIcon";
import { QuestBottomBar } from "../components/quest/QuestBottomBar";
import {
  decoding,
  marketPlaces,
  questMarket as t,
  tracePlaces,
  type MarketPlaceId,
} from "../config/questMarket";
import { hrefFor, navigate } from "../hooks/useRoute";
import { isMarketDone, isMarketOpen, tracesTaken } from "../lib/questMarket";
import { sfxRustle } from "../lib/sfx";
import { shrinkPhoto } from "../lib/shrinkPhoto";
import { readMarket, writeMarket, type MarketState } from "../storage/questMarket";
import "../styles/quest-market.css";

const PHOTO_SIDE = 800;

/** Chapter 1: a witness to find and three places to photograph. */
export function QuestMarketScreen() {
  const [open] = useState(isMarketOpen);
  const [market, setMarket] = useState<MarketState>(readMarket);
  const [activeId, setActiveId] = useState<MarketPlaceId | null>(null);
  const [scene, setScene] = useState<"interrogation" | "lab" | "film" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  // the sheet may be closed while the camera is open
  const shotRef = useRef<MarketPlaceId>("gnome");

  useEffect(() => {
    if (!open) navigate({ name: "questMap" });
  }, [open]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setActiveId(null);
      setScene(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const save = (change: Partial<MarketState>) => {
    const next = { ...readMarket(), ...change };
    const saved = writeMarket(next);
    if (saved) setMarket(next);
    return saved;
  };

  const takePhoto = async (picked: File) => {
    const id = shotRef.current;
    let photo: string;
    try {
      photo = await shrinkPhoto(picked, PHOTO_SIDE);
    } catch {
      setError(t.photoError);
      return;
    }
    const saved = save({ photos: { ...readMarket().photos, [id]: photo } });
    setError(saved ? null : t.storageError);
    if (saved) sfxRustle();
  };

  const openPlace = (id: MarketPlaceId) => {
    setError(null);
    setActiveId(id);
  };

  if (!open) return null;

  const active = marketPlaces.find((place) => place.id === activeId) ?? null;
  const photo = active ? market.photos[active.id] : undefined;
  const canAsk = Boolean(market.photos.gnome) && !market.told;
  const canDecode = tracesTaken(market) === tracePlaces.length && !market.decoded;

  const askButton = (
    <button
      type="button"
      className="market-button"
      onClick={() => {
        setActiveId(null);
        setScene("interrogation");
      }}
    >
      {t.interrogate}
    </button>
  );

  return (
    <section className="quest-page" aria-labelledby="market-title">
      <header className="tg-header">
        <a className="tg-icon-btn" href={hrefFor({ name: "questMap" })} aria-label="К карте">
          ←
        </a>
        <h1 id="market-title" className="tg-header-title">
          {t.title}
        </h1>
        <MusicToggle />
      </header>

      <div className="market-view">
        <MarketMap photos={market.photos} onOpen={openPlace} />
        <span className="quest-map-attrib">© OpenStreetMap</span>
      </div>

      <div className="market-panel">
        <ul className="market-shots">
          {marketPlaces.map((place) => (
            <li key={place.id}>
              <button type="button" aria-label={place.title} onClick={() => openPlace(place.id)}>
                {market.photos[place.id] ? (
                  <img src={market.photos[place.id]} alt="" />
                ) : (
                  <span aria-hidden="true">{place.emoji}</span>
                )}
              </button>
            </li>
          ))}
        </ul>
        {canAsk ? askButton : null}
        {canDecode ? (
          <button
            type="button"
            className="market-button"
            onClick={() => setScene(market.compared ? "film" : "lab")}
          >
            {market.compared ? (
              <span className="has-note">
                {decoding.compare} <NoteIcon />
              </span>
            ) : (
              t.decode
            )}
          </button>
        ) : null}
        {isMarketDone(market) ? (
          <a className="market-button" href={hrefFor({ name: "quest" })}>
            {t.toBoard}
          </a>
        ) : !canAsk && !canDecode ? (
          <p>
            {!market.photos.gnome
              ? t.hintStart
              : t.hintShots.replace("{n}", String(tracePlaces.length - tracesTaken(market)))}
          </p>
        ) : null}
      </div>

      <QuestBottomBar active="questMap" />

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(event) => {
          const picked = event.target.files?.[0];
          event.target.value = "";
          if (picked) void takePhoto(picked);
        }}
      />

      {active ? (
        <div className="quest-sheet-backdrop" onClick={() => setActiveId(null)}>
          <div
            className="quest-sheet market-sheet"
            role="dialog"
            aria-modal="true"
            aria-labelledby="place-title"
            onClick={(event) => event.stopPropagation()}
          >
            {photo ? (
              <img className="market-photo" src={photo} alt="Твой снимок" />
            ) : (
              <>
                <OreshekHints key={active.id} hints={active.hints} />
                <span className="quest-sheet-emoji" aria-hidden="true">
                  {active.emoji}
                </span>
              </>
            )}
            <h2 id="place-title">{active.title}</h2>
            <small>{active.polish}</small>
            <p>{photo ? null : active.task}</p>
            {error ? <p role="alert">{error}</p> : null}
            {active.id === "gnome" && canAsk ? askButton : null}
            {/* deciphered photos are evidence, they stay as they are */}
            {active.trace && (market.compared || market.decoded) ? null : (
              <button
                type="button"
                className={photo ? "quest-sheet-close market-retake" : "market-button"}
                onClick={() => {
                  shotRef.current = active.id;
                  inputRef.current?.click();
                }}
              >
                {photo ? t.retake : t.shoot}
              </button>
            )}
            <button type="button" className="quest-sheet-close" onClick={() => setActiveId(null)}>
              {t.close}
            </button>
          </div>
        </div>
      ) : null}

      {scene === "interrogation" ? (
        <Interrogation market={market} onSave={save} onClose={() => setScene(null)} />
      ) : null}
      {scene === "lab" ? (
        <Decoding
          photos={market.photos}
          onClose={() => setScene(null)}
          onCompare={() => {
            // the lab is done; the clue comes only after the film
            save({ compared: true });
            setScene("film");
          }}
        />
      ) : null}
      {scene === "film" ? (
        <FlashFilm
          photos={market.photos}
          onFinish={() => {
            save({ decoded: true });
            navigate({ name: "quest" });
          }}
          onClose={() => setScene(null)}
        />
      ) : null}
    </section>
  );
}
