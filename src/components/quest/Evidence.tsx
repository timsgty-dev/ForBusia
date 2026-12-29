import { Suspense } from "react";
import type { Evidence } from "../../config/questIdeas";
import { creditsFilm, questCinema, withMovies } from "../../config/questCinema";
import { questFilm } from "../../config/questFilm";
import { questPaper } from "../../config/questPaper";
import { questTram } from "../../config/questTram";
import { thiefNote } from "../../config/questYadviga";
import { LoadGuard } from "../LoadGuard";
import { MapScrapArt } from "./lazyMap";
import { assetUrl } from "../../lib/assets";
import { snapshotUrl } from "../../lib/flashFilm/snapshot";
import "../../styles/quest-paper.css";
import "../../styles/quest-tram.css";
import "../../styles/quest-yadviga.css";
import "../../styles/quest-cinema.css";
import "../../styles/quest-cafe.css";

/** Looks of the evidence; every size is in --u, so a card scales as a whole. */

function Photo({ item, children }: { item: Evidence; children: React.ReactNode }) {
  const src = assetUrl(item.photo);
  return (
    <span className="ev-photo">
      {src ? (
        <img src={src} alt="" />
      ) : (
        <svg viewBox="0 0 100 100" aria-hidden="true">
          {children}
        </svg>
      )}
      <span className="ev-caption">{item.caption}</span>
    </span>
  );
}

function StrangerArt() {
  return (
    <>
      <defs>
        <radialGradient id="ev-wall" cx="50%" cy="38%" r="70%">
          <stop offset="0" stopColor="#8d979f" />
          <stop offset="1" stopColor="#38424b" />
        </radialGradient>
        <linearGradient id="ev-body" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#151b21" />
          <stop offset="1" stopColor="#070a0d" />
        </linearGradient>
      </defs>
      <rect width="100" height="100" fill="url(#ev-wall)" />
      <path d="M0 18H100M0 36H100M0 54H100M0 72H100" stroke="#fff" strokeOpacity=".16" strokeWidth=".7" />
      <path
        d="M50 15c13 0 21 9 21 23 0 11-5 20-11 24v6c4 4 24 6 30 16 3 5 4 10 4 16H6c0-6 1-11 4-16 6-10 26-12 30-16v-6c-6-4-11-13-11-24 0-14 8-23 21-23z"
        fill="url(#ev-body)"
      />
      <text x="50" y="54" textAnchor="middle" className="ev-question">
        ?
      </text>
    </>
  );
}

function LampArt() {
  return (
    <>
      <rect width="100" height="100" fill="#25345c" />
      <rect y="46" width="100" height="54" fill="#4a4470" />
      <circle cx="62" cy="33" r="34" fill="#ffcf70" opacity=".16" />
      <circle cx="62" cy="33" r="20" fill="#ffcf70" opacity=".28" />
      {/* cathedral towers */}
      <path d="M8 78V44l5-18 5 18v12h6V44l5-18 5 18v34z" fill="#161d38" />
      <path d="M0 78h100v22H0z" fill="#1b1b33" />
      <path d="M62 92V42" stroke="#0c1020" strokeWidth="3" />
      <path d="M56 26h12l-2 15h-8z" fill="#ffe39c" stroke="#0c1020" strokeWidth="1.6" />
      <path d="M54 26l8-7 8 7z" fill="#0c1020" />
      {/* lamplighter with a pole */}
      <path d="M80 92V70c0-5 9-5 9 0v22z" fill="#0c1020" />
      <circle cx="84.500" cy="62" r="4" fill="#0c1020" />
      <path d="M80 59h9M82 59v-6h5v6" stroke="#0c1020" strokeWidth="1.6" fill="#0c1020" />
      <path d="M82 73L68 40" stroke="#0c1020" strokeWidth="1.400" />
    </>
  );
}

function GardenArt() {
  return (
    <>
      <rect width="100" height="100" fill="#cfe8ee" />
      <path d="M0 48c20-14 36-8 52-12s30-6 48 4v30H0z" fill="#8dbb8b" />
      <rect y="64" width="100" height="36" fill="#7fb6c9" />
      <path d="M12 74c14-24 62-24 76 0" fill="none" stroke="#c8372d" strokeWidth="6" />
      <path d="M12 62c14-24 62-24 76 0M22 54v14M36 47v13M50 44v13M64 47v13M78 54v14" fill="none" stroke="#c8372d" strokeWidth="2.200" />
      <path d="M16 84h22M50 90h30M64 80h16" stroke="#fff" strokeOpacity=".6" strokeWidth="1.500" />
      <path d="M100 8C84 12 76 18 66 30" stroke="#5b3a2e" strokeWidth="3" fill="none" />
      <g fill="#f7a8c4">
        <circle cx="92" cy="10" r="10" />
        <circle cx="79" cy="14" r="9" />
        <circle cx="70" cy="25" r="7" />
        <circle cx="88" cy="24" r="7" />
      </g>
      <g fill="#fbd0e0">
        <circle cx="84" cy="9" r="5" />
        <circle cx="72" cy="20" r="4" />
        <circle cx="45" cy="30" r="1.500" />
        <circle cx="56" cy="38" r="1.500" />
        <circle cx="30" cy="22" r="1.500" />
      </g>
    </>
  );
}

function GnomeArt() {
  return (
    <>
      <rect width="100" height="100" fill="#d9c7a8" />
      <path d="M0 14h100M0 30h100M0 46h100M0 62h100M22 0v14M66 0v14M44 14v16M88 14v16M18 30v16M66 30v16M42 46v16M86 46v16" stroke="#b9a27c" strokeWidth="1.500" />
      <path d="M0 78h100v22H0z" fill="#8c8275" />
      <ellipse cx="50" cy="89" rx="26" ry="4" fill="#000" opacity=".25" />
      <path d="M32 88c-2-22 4-34 18-34s20 12 18 34z" fill="#7a5a34" />
      <path d="M33 50C36 30 46 22 58 12c2 14 8 26 9 38z" fill="#9a6a2f" />
      <circle cx="50" cy="51" r="11" fill="#c99a63" />
      <path d="M37 52c2 26 24 26 26 0-4 5-9 3-13 3s-9 2-13-3z" fill="#e9dcc3" />
      <circle cx="50" cy="53" r="3.400" fill="#b57c45" />
      <path d="M43 48h3M54 48h3" stroke="#3a2815" strokeWidth="2" strokeLinecap="round" />
      <path d="M46 60q4 3 8 0" stroke="#7a4b2a" strokeWidth="1.500" fill="none" />
    </>
  );
}

function MapScrap() {
  return (
    <span className="ev-map">
      <LoadGuard quiet>
        <Suspense fallback={null}>
          <MapScrapArt />
        </Suspense>
      </LoadGuard>
    </span>
  );
}

export function EvidenceFace({ item }: { item: Evidence }) {
  switch (item.look) {
    case "unknown":
      return <Photo item={item}><StrangerArt /></Photo>;
    case "lamp":
      return <Photo item={item}><LampArt /></Photo>;
    case "garden":
      return <Photo item={item}><GardenArt /></Photo>;
    case "gnome":
      return <Photo item={item}><GnomeArt /></Photo>;
    case "snapshot":
      return (
        <span className="ev-photo">
          <img src={snapshotUrl()} alt="" />
          <span className="ev-caption is-long">{item.caption}</span>
        </span>
      );
    case "paper":
      return (
        <span className="ev-paper">
          <b>{questPaper.name}</b>
          <svg viewBox="0 0 100 58" aria-hidden="true">
            <path d="M0 2h44v34H0z" fill="#b5a888" />
            <path d="M52 5h48M52 13h44M52 21h48M52 29h40M0 44h100M0 52h84" stroke="#26211a" strokeOpacity=".6" strokeWidth="3" />
            <g fill="none" stroke="#d3202c" strokeWidth="3" strokeLinecap="round">
              <path d="M50 13l48 9M50 22l46-9M4 44h60" />
              <ellipse cx="22" cy="19" rx="18" ry="14" />
            </g>
          </svg>
          <i>{item.caption}</i>
        </span>
      );
    case "note":
      return (
        <span className="ev-note">
          {thiefNote.map((line) => (
            <span key={line}>
              {[...line].map((letter, i) => (
                <i key={i}>{letter}</i>
              ))}
            </span>
          ))}
        </span>
      );
    case "napkin":
      return (
        <span className="ev-napkin">
          <span className="ev-napkin-cafe">
            <b>{questCinema.cafe}</b>
            <i />
          </span>
          <span className="ev-napkin-ring" />
          <span className="ev-napkin-stars">{creditsFilm.napkinStars}</span>
          <span className="ev-napkin-words">
            {creditsFilm.napkin.slice(0, 5).map((line, i) =>
              i === creditsFilm.napkinClear ? (
                <span key={line} className="is-clear">
                  {withMovies(line)}
                </span>
              ) : (
                // his quick hand: nobody can read it, so the words are not even here
                <span key={line} className="is-washed">
                  {line.replace(/[^\s]/g, (_, k: number) => "млиеомнл"[(k + i) % 8])}
                </span>
              ),
            )}
          </span>
          <span className="ev-napkin-caption">{item.caption}</span>
        </span>
      );
    case "ink":
      return (
        <span className="ev-ink">
          <b>KINO</b>
          <i />
          <small>ряд 12 · места 7 и 8</small>
          <em>{item.caption}</em>
        </span>
      );
    case "empty":
      return (
        <span className="ev-empty">
          <span>{item.caption}</span>
        </span>
      );
    case "script":
      return (
        <span className="ev-script">
          <b>{questFilm.book.cover}</b>
          <i>{questFilm.book.crossed}</i>
          <small>{item.caption}</small>
        </span>
      );
    case "tram":
      return (
        <span className="ev-tram">
          <small>{questTram.ticket.line}</small>
          <b>{item.caption}</b>
          <small>Ученический</small>
          <svg viewBox="0 0 60 14" aria-hidden="true">
            <g fill="#8a5a32">
              <circle cx="12" cy="7" r="5" />
              <circle cx="30" cy="7" r="5" />
              <circle cx="48" cy="7" r="5" />
            </g>
          </svg>
        </span>
      );
    case "map":
      return <MapScrap />;
    case "receipt":
      return (
        <span className="ev-receipt">
          <b>KAWIARNIA</b>
          <i>Rynek, Wrocław</i>
          <span><em>2 × капучино</em></span>
          <span><em>1 × шарлотка</em></span>
          <span><em>2 × вилка</em></span>
          <b>НА ДВОИХ</b>
          <span className="ev-barcode" />
        </span>
      );
    case "sticky":
      return (
        <span className="ev-sticky">
          Надень что-нибудь тёплое.
          <br />
          Остальное — сюрприз
        </span>
      );
    case "ticket":
      return (
        <span className="ev-ticket">
          <small>Прогулка по Одре</small>
          <b>2 места</b>
          <svg viewBox="0 0 60 24" aria-hidden="true">
            <path d="M8 12h44l-7 8H15zM20 12V6h18l4 6M28 6V2" fill="#fff" stroke="#fff" strokeWidth="1.500" strokeLinejoin="round" />
            <path d="M2 22q5-3 10 0t10 0 10 0 10 0 10 0 6 0" fill="none" stroke="#fff" strokeWidth="1.500" />
          </svg>
          <small>дата открыта</small>
        </span>
      );
    case "letter":
      return (
        <span className="ev-letter">
          <svg viewBox="0 0 100 70" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 0l50 42L100 0M0 70l38-38M100 70L62 32" fill="none" stroke="#b79b6d" strokeWidth="1.200" />
          </svg>
          <span className="ev-seal">♥</span>
          <span className="ev-letter-to">{item.id === "boss-letter" ? item.caption : "Тебе"}</span>
        </span>
      );
  }
}
