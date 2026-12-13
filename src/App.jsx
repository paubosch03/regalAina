import { useEffect, useMemo, useRef, useState } from "react";

const BASE = import.meta.env.BASE_URL;

/* ============================================================
   PERSONALITZA NOMÉS AQUESTA PART
   ============================================================ */

// Dia que vau començar a sortir (AAAA-MM-DD)
const START_DATE = "2026-10-24";

// Fotos: desa-les a /public/fotos/ i escriu la ruta, p. ex. "/fotos/1.jpg".
// "rot" és la inclinació en graus.
//
// Cançó de cada foto (opcional): desa els mp3 a /public/musica/.
//   audio:  ruta de la cançó. Posa "" si aquesta foto no n'ha de tenir.
//   start:  (opcional) segon on comença el tros. Per defecte, 0.
//   length: (opcional) segons que sona abans d'aturar-se. Si no hi és, sona
//           fins al final de l'arxiu, i així no es talla el fade-out.
const LEFT_PHOTOS = [
  {
    src: "${BASE}fotos/1.jpg",
    caption: "",
    rot: -4,
    audio: "${BASE}music/1.mp3",
    start: 0,
    length: 35,
  },
  {
    src: "${BASE}fotos/2.jpg",
    caption: "",
    rot: 3,
    audio: "${BASE}music/2.mp3",
    start: 0,
    length: 35,
  },
  {
    src: "${BASE}fotos/3.jpg",
    caption: "",
    rot: -2,
    audio: "${BASE}music/3.mp3",
    start: 0,
    length: 35,
  },
];
const RIGHT_PHOTOS = [
  {
    src: "${BASE}fotos/4.jpg",
    caption: "",
    rot: 4,
    audio: "${BASE}music/4.mp3",
    start: 0,
    length: 35,
  },
  {
    src: "${BASE}fotos/5.jpg",
    caption: "",
    rot: -3,
    audio: "${BASE}music/5.mp3",
    start: 0,
    length: 35,
  },
  {
    src: "${BASE}fotos/6.jpg",
    caption: "",
    rot: 2,
    audio: "${BASE}music/6.mp3",
    start: 0,
    length: 35,
  },
];

// Foto final, centrada sota la carta. Posa FINAL_PHOTO = null per treure-la.
//   wide: true  = foto horitzontal (3:2)
//   wide: false = foto vertical (4:5)
const FINAL_PHOTO = {
  src: "${BASE}fotos/7.jpg",
  caption: "",
  rot: -1,
  wide: true,
  audio: "${BASE}music/7.mp3",
  start: 0,
  length: 35,
};

// La carta: substitueix el que va entre [claudàtors] pels vostres records reals.
const LETTER = {
  greeting: "La meva [sobrenom],",
  paragraphs: [
    "Fa 10 mesos que els nostres camins es van creuar i, des d'aleshores, la meva vida té un altre color. Encara recordo el dia que ens vam conèixer: on érem, què duies posat, com de nerviós estava. No sabia que aquell dia començava la meva història preferida.",
    "Hem compartit un viatge, una rialla que no podíem aturar, una mala ratxa que hem superat junts. I en cada moment, gran o petit, m'he adonat de la mateixa cosa: amb tu tot se sent com estar a casa.",
    "Gràcies per la teva paciència, les teves abraçades, creure en mi. Aquest Nadal no volia regalar-te res que s'acabés, sinó un racó on guardar tot el que som, per tornar-hi sempre que vulguis recordar com de bonic ha estat i tot el que encara ens queda per viure.",
    "Bon Nadal. Per molts més junts.",
  ],
  closing: "Amb tot el meu amor,",
  signature: "Pau Bosch",
};

// Frase sota la data (només surt si alguna foto té cançó)
const HINT = "Toca les fotos i deixa que sonin";

/* ============================================================
   COMPONENT
   ============================================================ */

const HAS_SONGS = [...LEFT_PHOTOS, ...RIGHT_PHOTOS, FINAL_PHOTO].some(
  (p) => p?.audio,
);

function parseDate(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function formatDate(iso) {
  return parseDate(iso).toLocaleDateString("ca-ES", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function daysSince(iso) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.max(0, Math.round((today - parseDate(iso)) / 86400000));
}

function Snow() {
  const flakes = useMemo(
    () =>
      Array.from({ length: 38 }, (_, id) => ({
        id,
        left: Math.random() * 100,
        size: 2 + Math.random() * 3,
        duration: 9 + Math.random() * 10,
        delay: -Math.random() * 18,
        drift: (Math.random() - 0.5) * 80,
        opacity: 0.3 + Math.random() * 0.5,
      })),
    [],
  );

  return (
    <div className="snow" aria-hidden="true">
      {flakes.map((f) => (
        <span
          key={f.id}
          className="flake"
          style={{
            left: `${f.left}%`,
            width: f.size,
            height: f.size,
            opacity: f.opacity,
            animationDuration: `${f.duration}s`,
            animationDelay: `${f.delay}s`,
            "--drift": `${f.drift}px`,
          }}
        />
      ))}
    </div>
  );
}

function Photo({ src, caption, rot, wide, audio, playing, onPlay }) {
  const clickable = Boolean(audio);
  const classes = [
    "photo",
    wide && "wide",
    clickable && "has-audio",
    playing && "playing",
  ]
    .filter(Boolean)
    .join(" ");

  const onKeyDown = (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onPlay();
    }
  };

  return (
    <figure
      className={classes}
      style={{ "--rot": `${rot}deg` }}
      onClick={clickable ? onPlay : undefined}
      onKeyDown={clickable ? onKeyDown : undefined}
      role={clickable ? "button" : undefined}
      tabIndex={clickable ? 0 : undefined}
      aria-pressed={clickable ? playing : undefined}
    >
      {src ? (
        <img src={src} alt={caption} loading="lazy" />
      ) : (
        <div className="ph">♡</div>
      )}
      <figcaption>{caption}</figcaption>
    </figure>
  );
}

export default function App() {
  const currentAudio = useRef(null);
  const [activeId, setActiveId] = useState(null);

  const stop = () => {
    currentAudio.current?.pause();
    currentAudio.current = null;
    setActiveId(null);
  };

  // Un clic fa sonar el tros de la foto; un altre clic a la mateixa l'atura;
  // un clic en una altra foto canvia de cançó.
  // L'"id" és la posició de la foto (left-0, right-2, final...), així
  // funciona encara que els peus de foto estiguin buits o repetits.
  const togglePhoto = async (photo, id) => {
    if (activeId === id) return stop();
    stop();

    const audio = new Audio(photo.audio);
    const start = photo.start ?? 0;
    // Sense "length", sona fins al final de l'arxiu (així el fade-out
    // de l'mp3 s'escolta sencer). Amb "length", s'atura abans.
    const end = photo.length ? start + photo.length : Infinity;
    const finish = () => {
      if (currentAudio.current === audio) stop();
    };

    audio.currentTime = start;
    audio.addEventListener("timeupdate", () => {
      if (audio.currentTime >= end) finish();
    });
    audio.addEventListener("ended", finish);

    currentAudio.current = audio;
    setActiveId(id);

    try {
      await audio.play();
    } catch {
      finish(); // l'arxiu no existeix o el navegador no el pot reproduir
    }
  };

  // Si es tanca la pàgina, que no quedi res sonant
  useEffect(() => () => currentAudio.current?.pause(), []);

  const renderPhoto = (p, id) => (
    <Photo
      key={id}
      {...p}
      playing={activeId === id}
      onPlay={() => togglePhoto(p, id)}
    />
  );

  return (
    <div className="app" lang="ca">
      <style>{CSS}</style>
      <Snow />

      <header className="top">
        <p className="since">La nostra història va començar el</p>
        <h1 className="date">{formatDate(START_DATE)}</h1>
        <p className="count">
          {daysSince(START_DATE).toLocaleString("ca-ES")} dies junts
        </p>
        {HAS_SONGS && <p className="hint">{HINT}</p>}
      </header>

      <main className="stage">
        <aside className="side left">
          {LEFT_PHOTOS.map((p, i) => renderPhoto(p, `left-${i}`))}
        </aside>

        <article className="letter">
          <p className="greeting">{LETTER.greeting}</p>
          {LETTER.paragraphs.map((text, i) => (
            <p key={i}>{text}</p>
          ))}
          <p className="sign">
            {LETTER.closing}
            <br />
            <em>{LETTER.signature}</em> <span className="heart">♥</span>
          </p>
        </article>

        <aside className="side right">
          {RIGHT_PHOTOS.map((p, i) => renderPhoto(p, `right-${i}`))}
        </aside>
      </main>

      {FINAL_PHOTO && (
        <section className="finale">{renderPhoto(FINAL_PHOTO, "final")}</section>
      )}
    </div>
  );
}

/* ============================================================
   ESTILS
   Paleta: pi #0e2720 · avet #17402f · paper #fbf7ef · tinta #2e2a26
           grèvol #b3322e · llautó #c9a45c
   ============================================================ */

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,600;1,400&display=swap');

.app {
  --pine: #0e2720;
  --spruce: #17402f;
  --paper: #fbf7ef;
  --ink: #2e2a26;
  --holly: #b3322e;
  --brass: #c9a45c;
  position: relative;
  min-height: 100vh;
  padding: 64px 24px 104px;
  overflow-x: hidden;
  background: radial-gradient(ellipse at top, var(--spruce) 0%, var(--pine) 62%);
  color: #f3ead8;
  font-family: 'Cormorant Garamond', Georgia, serif;
}
.app *, .app *::before, .app *::after { box-sizing: border-box; }

/* Neu */
.snow { position: fixed; inset: 0; overflow: hidden; pointer-events: none; z-index: 0; }
.flake {
  position: absolute; top: -10px;
  background: #fff; border-radius: 50%;
  animation: fall linear infinite;
}
@keyframes fall { to { transform: translate(var(--drift), 108vh); } }

/* Capçalera: la data és el primer que es veu */
.top, .stage, .finale { position: relative; z-index: 1; }
.top { text-align: center; margin-bottom: 56px; }
.since { margin: 0 0 6px; font-size: 1.25rem; font-style: italic; color: var(--brass); }
.date {
  margin: 0; font-weight: 400; line-height: 1.1;
  font-size: clamp(2.4rem, 7vw, 4.4rem);
}
.count { margin: 14px 0 0; font-size: 1.2rem; font-style: italic; color: rgba(243, 234, 216, 0.7); }
.hint { margin: 18px 0 0; font-size: 1.05rem; font-style: italic; color: var(--brass); }

/* Escenari: fotos | carta | fotos */
.stage {
  display: grid;
  grid-template-columns: 1fr minmax(0, 640px) 1fr;
  gap: 40px;
  max-width: 1280px;
  margin: 0 auto;
  align-items: start;
}
.side { display: flex; flex-direction: column; gap: 32px; }
.side.left { align-items: flex-end; }
.side.right { align-items: flex-start; margin-top: 72px; }

/* Foto final, sota la carta */
.finale { display: flex; justify-content: center; margin-top: 80px; }
.finale .photo { max-width: 280px; }
.finale .photo.wide { max-width: 520px; }

.photo {
  position: relative;
  margin: 0; width: 100%; max-width: 220px;
  padding: 10px 10px 8px; background: #fff;
  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.4);
  transform: rotate(var(--rot, 0deg));
  transition: transform 0.35s ease, box-shadow 0.35s ease;
  -webkit-tap-highlight-color: transparent;
}
.photo:hover { transform: rotate(0deg) scale(1.05); }
.photo img, .photo .ph {
  display: block; width: 100%; aspect-ratio: 4 / 5;
  object-fit: cover; background: #ece6d8;
}
.photo.wide img, .photo.wide .ph { aspect-ratio: 3 / 2; }
.photo .ph { display: grid; place-items: center; color: var(--holly); font-size: 2rem; }
.photo figcaption {
  min-height: 1.2em;
  margin-top: 8px; text-align: center;
  font-size: 1rem; font-style: italic; color: #5a524a;
}

/* Fotos amb cançó: la nota ♪ indica que es poden tocar */
.photo.has-audio { cursor: pointer; }
.photo.has-audio::after {
  content: "♪";
  position: absolute; top: -10px; right: -10px;
  width: 28px; height: 28px;
  display: grid; place-items: center;
  border-radius: 50%;
  background: var(--pine); color: var(--brass);
  border: 1px solid var(--brass);
  font-size: 1rem;
}
.photo.has-audio:focus-visible { outline: 2px solid var(--brass); outline-offset: 4px; }
.photo.playing {
  transform: rotate(0deg) scale(1.06);
  box-shadow: 0 0 0 3px var(--brass), 0 16px 36px rgba(0, 0, 0, 0.5);
}
.photo.playing::after { background: var(--brass); color: var(--pine); }

/* Carta */
.letter {
  position: relative;
  padding: 56px 56px 48px;
  background: var(--paper); color: var(--ink);
  border-radius: 3px;
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.45);
  animation: rise 0.9s ease both;
}
.letter::before {
  content: ""; position: absolute; inset: 12px;
  border: 1px solid rgba(201, 164, 92, 0.55);
  pointer-events: none;
}
.letter p { margin: 0 0 1.1em; font-size: 1.3rem; line-height: 1.75; }
.letter .greeting { font-size: 1.7rem; font-style: italic; color: var(--spruce); }
.letter .sign { margin: 2rem 0 0; text-align: right; }
.letter .sign em { color: var(--spruce); }
.letter .heart { color: var(--holly); }
@keyframes rise { from { opacity: 0; transform: translateY(18px); } to { opacity: 1; transform: none; } }

/* Mòbil: carta primer, fotos a sota */
@media (max-width: 960px) {
  .stage { grid-template-columns: 1fr; gap: 36px; }
  .letter { order: 1; padding: 44px 28px 36px; }
  .side.left, .side.right {
    flex-direction: row; flex-wrap: wrap;
    justify-content: center; align-items: flex-start;
    margin-top: 0;
  }
  .side.left { order: 2; }
  .side.right { order: 3; }
  .photo { max-width: 150px; }
  .finale { margin-top: 56px; }
}

@media (prefers-reduced-motion: reduce) {
  .flake { display: none; }
  .letter { animation: none; }
  .photo { transition: none; }
}
`;
