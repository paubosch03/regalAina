import { useEffect, useMemo, useRef, useState } from "react";

const BASE = import.meta.env.BASE_URL;

/* ============================================================
   PERSONALITZA NOMÉS AQUESTA PART
   ============================================================ */

// Dia que vau començar a sortir (AAAA-MM-DD)
const START_DATE = "2026-10-24";

// Pantalla inicial: el regal embolicat que cal tocar per obrir-lo
const GATE_TO = "Per a l'Aina";
const GATE_HINT = "Toca per desembolicar el regal";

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
    src: `${BASE}fotos/1.jpg`,
    caption: "",
    rot: -4,
    audio: `${BASE}music/1.mp3`,
    start: 0,
    length: 35,
  },
  {
    src: `${BASE}fotos/2.jpg`,
    caption: "",
    rot: 3,
    audio: `${BASE}music/2.mp3`,
    start: 0,
    length: 35,
  },
  {
    src: `${BASE}fotos/3.jpg`,
    caption: "",
    rot: -2,
    audio: `${BASE}music/3.mp3`,
    start: 0,
    length: 35,
  },
];
const RIGHT_PHOTOS = [
  {
    src: `${BASE}fotos/4.jpg`,
    caption: "",
    rot: 4,
    audio: `${BASE}music/4.mp3`,
    start: 0,
    length: 35,
  },
  {
    src: `${BASE}fotos/5.jpg`,
    caption: "",
    rot: -3,
    audio: `${BASE}music/5.mp3`,
    start: 0,
    length: 35,
  },
  {
    src: `${BASE}fotos/6.jpg`,
    caption: "",
    rot: 2,
    audio: `${BASE}music/6.mp3`,
    start: 0,
    length: 35,
  },
];

// Foto final, centrada sota la carta. Posa FINAL_PHOTO = null per treure-la.
//   wide: true  = foto horitzontal (3:2)
//   wide: false = foto vertical (4:5)
const FINAL_PHOTO = {
  src: `${BASE}fotos/7.jpg`,
  caption: "",
  rot: -1,
  wide: true,
  audio: `${BASE}music/7.mp3`,
  start: 0,
  length: 35,
};

// La carta: substitueix el que va entre [claudàtors] pels vostres records reals.
const LETTER = {
  greeting: "La meva Aineta,",
  paragraphs: [
    "Fa 10 mesos que els nostres camins es van creuar i, des d'aleshores, la meva vida té un altre color. Encara recordo el dia que ens vam conèixer: on érem, què duies posat, com de nerviós estava. No sabia que aquell dia començava la meva història preferida.",
    "Hem compartit un viatge, una rialla que no podíem aturar, una mala ratxa que hem superat junts. I en cada moment, gran o petit, m'he adonat de la mateixa cosa: amb tu tot se sent com estar a casa.",
    "Gràcies per la teva paciència, les teves abraçades, creure en mi. Aquest Nadal no volia regalar-te res que s'acabés, sinó un racó on guardar tot el que som, per tornar-hi sempre que vulguis recordar com de bonic ha estat i tot el que encara ens queda per viure.",
    "Bon Nadal. Per molts més junts.",
  ],
  closing: "",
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

// Efecte de so en desembolicar el regal, generat amb codi (no cal cap arxiu):
// paper que cruix, un "pop" quan es trenca el segell i un carilló d'espurnes.
// Es crida des del clic, que és quan el navegador deixa fer sonar coses.
function playUnwrap() {
  try {
    // iPhone: que soni encara que el telèfon estigui en silenci
    if (navigator.audioSession) navigator.audioSession.type = "playback";
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    ctx.resume?.();
    const t0 = ctx.currentTime;
    const master = ctx.createGain();
    master.gain.value = 0.7; // volum general
    master.connect(ctx.destination);

    // 1) Paper que cruix: soroll filtrat en ràfegues curtes i irregulars
    const len = Math.floor(ctx.sampleRate * 0.7);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const band = ctx.createBiquadFilter();
    band.type = "bandpass";
    band.frequency.value = 3200;
    band.Q.value = 0.7;
    const crinkle = ctx.createGain();
    crinkle.gain.setValueAtTime(0, t0);
    for (let i = 0; i < 13; i++) {
      const t = t0 + 0.12 + i * 0.045;
      crinkle.gain.linearRampToValueAtTime(0.12 + Math.random() * 0.22, t);
      crinkle.gain.linearRampToValueAtTime(0.02, t + 0.025);
    }
    crinkle.gain.linearRampToValueAtTime(0, t0 + 0.75);
    noise.connect(band);
    band.connect(crinkle);
    crinkle.connect(master);
    noise.start(t0);
    noise.stop(t0 + 0.7);

    // 2) Pop del segell: un to greu que cau de pressa
    const pop = ctx.createOscillator();
    const popGain = ctx.createGain();
    pop.type = "sine";
    pop.frequency.setValueAtTime(520, t0 + 0.3);
    pop.frequency.exponentialRampToValueAtTime(90, t0 + 0.42);
    popGain.gain.setValueAtTime(0.0001, t0 + 0.3);
    popGain.gain.exponentialRampToValueAtTime(0.5, t0 + 0.305);
    popGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.45);
    pop.connect(popGain);
    popGain.connect(master);
    pop.start(t0 + 0.3);
    pop.stop(t0 + 0.46);

    // 3) Carilló quan salta la tapa: quatre notes que s'apaguen a poc a poc
    [1046.5, 1318.5, 1568, 2093].forEach((freq, i) => {
      const t = t0 + 0.55 + i * 0.09;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.18, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.3);
      osc.connect(gain);
      gain.connect(master);
      osc.start(t);
      osc.stop(t + 1.35);
    });

    setTimeout(() => ctx.close?.(), 2600);
  } catch {
    // si el navegador no ho permet, la pàgina funciona igual, sense so
  }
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

// Dibuix a tinta d'una branca d'arbocer amb baies, a dalt de la carta
function Holly() {
  const half = (
    <>
      <path d="M96 30 C84 10 58 8 40 26 C58 40 84 42 96 30 Z" fill="#cdb67e" />
      <path d="M96 30 Q66 27 44 26" />
      <path d="M40 26 Q22 18 6 26 q-4 6 2 8" />
    </>
  );
  return (
    <svg className="holly" viewBox="0 0 200 60" aria-hidden="true">
      <g fill="none" stroke="#5b4026" strokeWidth="1.4" strokeLinecap="round">
        <g>{half}</g>
        <g transform="translate(200 0) scale(-1 1)">{half}</g>
        <g fill="#b3322e" stroke="#7d1c1a" strokeWidth="1">
          <circle cx="100" cy="30" r="4.5" />
          <circle cx="92" cy="37" r="4.5" />
          <circle cx="108" cy="37" r="4.5" />
        </g>
      </g>
    </svg>
  );
}

// Segell de cera vermella amb un cor gravat (es fa servir a la carta i al regal)
const HEART =
  "M32 46 C22 38 20 31 24 28 C27.6 25.6 31 27.4 32 30 C33 27.4 36.4 25.6 40 28 C44 31 42 38 32 46 Z";

function SealArt() {
  return (
    <>
      <circle cx="32" cy="35" r="26" fill="#b3322e" stroke="#7d1c1a" strokeWidth="2" />
      <circle cx="32" cy="35" r="20" fill="none" stroke="#7d1c1a" strokeWidth="1" opacity=".5" />
      <path d={HEART} fill="#d4544e" transform="translate(1 1.5)" />
      <path d={HEART} fill="#8e2320" />
    </>
  );
}

function Seal() {
  return (
    <svg className="seal" viewBox="0 0 64 64" aria-hidden="true">
      <SealArt />
    </svg>
  );
}

// Estrella de quatre puntes (per als brillants del regal)
const star = (x, y, s) =>
  `M${x} ${y - s} L${x + s * 0.27} ${y - s * 0.27} L${x + s} ${y} L${x + s * 0.27} ${y + s * 0.27} L${x} ${y + s} L${x - s * 0.27} ${y + s * 0.27} L${x - s} ${y} L${x - s * 0.27} ${y - s * 0.27} Z`;

const TWINKLES = [
  [34, 70, 5],
  [206, 58, 6],
  [22, 150, 4],
  [214, 140, 4.5],
  [70, 24, 4],
  [172, 26, 5],
];
// Trossets de cera i espurnes que surten disparats en trencar el segell
const SHARDS = [[-46, -34], [-30, -62], [0, -70], [34, -60], [50, -30], [40, 12], [-40, 14]];
const SPARKS = [[-70, -90], [-20, -112], [30, -106], [75, -86], [-92, -40], [94, -34]];

// Regal embolicat amb paper kraft, cinta vermella, llaç, etiqueta i segell
function Gift() {
  return (
    <svg className="gift" viewBox="0 0 240 240" aria-hidden="true">
      <defs>
        <radialGradient id="glowG">
          <stop offset="0" stopColor="#e8c77a" stopOpacity=".5" />
          <stop offset="1" stopColor="#e8c77a" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="kraft" x1="0" x2="1">
          <stop offset="0" stopColor="#e0c993" />
          <stop offset="1" stopColor="#c3a263" />
        </linearGradient>
        <linearGradient id="ribbonG" x1="0" x2="1">
          <stop offset="0" stopColor="#c63d38" />
          <stop offset="1" stopColor="#9c2824" />
        </linearGradient>
        <linearGradient id="shade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3b2a1d" stopOpacity=".35" />
          <stop offset="1" stopColor="#3b2a1d" stopOpacity="0" />
        </linearGradient>
        <pattern id="dots" width="14" height="14" patternUnits="userSpaceOnUse">
          <circle cx="3" cy="3" r="1.1" fill="#9a7b3f" opacity=".45" />
          <circle cx="10" cy="10" r="1.1" fill="#9a7b3f" opacity=".45" />
        </pattern>
      </defs>

      <circle className="part glow" cx="120" cy="130" r="120" fill="url(#glowG)" />
      {TWINKLES.map(([x, y, s], i) => (
        <path
          key={i}
          className="part twinkle"
          d={star(x, y, s)}
          fill="#e8c77a"
          style={{ animationDelay: `${i * 0.45}s` }}
        />
      ))}
      <ellipse cx="120" cy="214" rx="82" ry="7" fill="#000" opacity=".28" />

      <g className="part box">
        <rect x="40" y="104" width="160" height="106" fill="url(#kraft)" stroke="#a78a52" strokeWidth="1.5" />
        <rect x="40" y="104" width="160" height="106" fill="url(#dots)" />
        <rect x="40" y="108" width="160" height="12" fill="url(#shade)" />
        <g className="rib-v">
          <rect x="108" y="108" width="24" height="102" fill="url(#ribbonG)" />
          <rect x="116" y="108" width="2.5" height="102" fill="#e0716b" opacity=".4" />
        </g>
        <g className="rib-h">
          <rect x="40" y="150" width="160" height="22" fill="url(#ribbonG)" />
          <rect x="40" y="157" width="160" height="2.5" fill="#e0716b" opacity=".4" />
        </g>
      </g>

      <g className="part lid">
        <rect x="32" y="78" width="176" height="30" rx="2" fill="url(#kraft)" stroke="#a78a52" strokeWidth="1.5" />
        <rect x="32" y="78" width="176" height="30" rx="2" fill="url(#dots)" />
        <rect x="108" y="78" width="24" height="30" fill="url(#ribbonG)" />
        <rect x="116" y="78" width="2.5" height="30" fill="#e0716b" opacity=".4" />
        <g className="part bow" fill="url(#ribbonG)" stroke="#7d1c1a" strokeWidth="1.2">
          <path d="M114 84 Q98 102 90 128 L102 132 Q108 110 122 90 Z" />
          <path d="M126 84 Q142 102 150 128 L138 132 Q132 110 118 90 Z" />
          <ellipse cx="94" cy="66" rx="24" ry="12" transform="rotate(-22 94 66)" />
          <ellipse cx="146" cy="66" rx="24" ry="12" transform="rotate(22 146 66)" />
          <ellipse cx="96" cy="67" rx="12" ry="5" transform="rotate(-22 96 67)" fill="#8e2320" stroke="none" />
          <ellipse cx="144" cy="67" rx="12" ry="5" transform="rotate(22 144 67)" fill="#8e2320" stroke="none" />
        </g>
      </g>

      <g className="tag">
        <path d="M136 72 Q176 70 176 112" fill="none" stroke="#7a5a30" strokeWidth="1" />
        <rect x="160" y="112" width="34" height="44" rx="3" fill="#f3ead8" stroke="#a78a52" strokeWidth="1.2" />
        <circle cx="177" cy="119" r="2.4" fill="#17402f" />
        <text x="177" y="142" textAnchor="middle" fontSize="11" fontWeight="700" fill="#5a2f1d">
          Aina
        </text>
      </g>

      {SHARDS.map(([dx, dy], i) => (
        <circle
          key={`s${i}`}
          className="part fx"
          cx="120"
          cy="80"
          r="2.6"
          fill="#b3322e"
          style={{ "--dx": `${dx}px`, "--dy": `${dy}px`, "--d": "0.3s" }}
        />
      ))}
      {SPARKS.map(([dx, dy], i) => (
        <path
          key={`p${i}`}
          className="part fx"
          d={star(120, 80, 4)}
          fill="#e8c77a"
          style={{ "--dx": `${dx}px`, "--dy": `${dy}px`, "--d": "0.5s" }}
        />
      ))}

      <g className="seal-g">
        <svg x="100" y="58" width="40" height="40" viewBox="0 0 64 64">
          <SealArt />
        </svg>
      </g>
    </svg>
  );
}

function Photo({ src, caption, rot, wide, delay, audio, playing, onPlay }) {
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
      style={{ "--rot": `${rot}deg`, animationDelay: delay }}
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

  // Pantalla inicial: closed -> opening (s'obre el regal) -> revealed (surt la
  // pàgina mentre la pantalla s'esvaeix) -> done (la pantalla desapareix)
  const [stage, setStage] = useState("closed");
  const revealed = stage === "revealed" || stage === "done";

  useEffect(() => {
    if (stage === "opening") {
      const t = setTimeout(() => setStage("revealed"), 900);
      return () => clearTimeout(t);
    }
    if (stage === "revealed") {
      const t = setTimeout(() => setStage("done"), 800);
      return () => clearTimeout(t);
    }
  }, [stage]);

  // Mentre hi ha la pantalla inicial, no es pot fer scroll
  useEffect(() => {
    document.body.style.overflow = stage === "done" ? "" : "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [stage]);

  // Precàrrega: mentre el regal és tancat, les fotos ja es van baixant, així
  // quan s'obre no queden marcs buits (sobretot amb dades mòbils)
  useEffect(() => {
    [...LEFT_PHOTOS, ...RIGHT_PHOTOS, FINAL_PHOTO].forEach((p) => {
      if (p?.src) new Image().src = p.src;
    });
  }, []);

  // En tocar el regal: so d'obertura i una petita vibració on es pugui
  const openGift = () => {
    if (stage !== "closed") return;
    playUnwrap();
    setTimeout(() => navigator.vibrate?.([40, 50, 20]), 300);
    setStage("opening");
  };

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

  // "order" fa que les fotos apareguin una a una, alternant esquerra i dreta
  const renderPhoto = (p, id, order) => (
    <Photo
      key={id}
      {...p}
      delay={`${0.5 + order * 0.14}s`}
      playing={activeId === id}
      onPlay={() => togglePhoto(p, id)}
    />
  );

  return (
    <div className="app" lang="ca">
      <style>{CSS}</style>
      <Snow />

      {revealed && (
        <>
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
              {LEFT_PHOTOS.map((p, i) => renderPhoto(p, `left-${i}`, i))}
            </aside>

            <article className="letter">
              <Holly />
              <p className="greeting">{LETTER.greeting}</p>
              {LETTER.paragraphs.map((text, i) => (
                <p key={i}>{text}</p>
              ))}
              <p className="sign">
                {LETTER.closing}
                <br />
                <em>{LETTER.signature}</em>
              </p>
              <Seal />
            </article>

            <aside className="side right">
              {RIGHT_PHOTOS.map((p, i) => renderPhoto(p, `right-${i}`, i + 0.5))}
            </aside>
          </main>

          {FINAL_PHOTO && (
            <section className="finale">
              {renderPhoto(FINAL_PHOTO, "final", 3.5)}
            </section>
          )}
        </>
      )}

      {stage !== "done" && (
        <button
          type="button"
          className={[
            "gate",
            stage !== "closed" && "opened",
            stage === "revealed" && "fading",
          ]
            .filter(Boolean)
            .join(" ")}
          onClick={openGift}
          aria-label="Desembolicar el regal"
        >
          <Gift />
          <span className="gate-to">{GATE_TO}</span>
          <span className="gate-hint">{GATE_HINT}</span>
        </button>
      )}
    </div>
  );
}

/* ============================================================
   ESTILS
   Paleta: pi #0e2720 · avet #17402f · pergamí #ecdcb0 · tinta #3b2a1d
           grèvol #b3322e · llautó #c9a45c · paper kraft #d8be86
   ============================================================ */

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Kalam:wght@400;700&display=swap');

.app {
  --pine: #0e2720;
  --spruce: #17402f;
  --ink: #3b2a1d;
  --holly: #b3322e;
  --brass: #c9a45c;
  position: relative;
  min-height: 100vh;
  padding: 64px 24px 104px;
  overflow-x: hidden;
  background: radial-gradient(ellipse at top, var(--spruce) 0%, var(--pine) 62%);
  color: #f3ead8;
  font-family: 'Kalam', 'Segoe Print', cursive;
  font-weight: 700;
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

/* Pantalla inicial: el regal embolicat */
.gate {
  position: fixed; inset: 0; z-index: 20;
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  gap: 18px; width: 100%; padding: 24px;
  border: 0; cursor: pointer;
  background: radial-gradient(ellipse at top, var(--spruce) 0%, var(--pine) 62%);
  color: #f3ead8; font: inherit;
  -webkit-tap-highlight-color: transparent;
}
.gate:focus-visible { outline: 2px solid var(--brass); outline-offset: -10px; }
.gate .gift {
  width: min(66vw, 290px); height: auto; overflow: visible;
  filter: drop-shadow(0 18px 24px rgba(0, 0, 0, 0.45));
  animation: bob 3.2s ease-in-out infinite;
}
.gift .part { transform-box: fill-box; transform-origin: center; }
.gift .seal-g { transform-box: view-box; transform-origin: 120px 80px; }
.gift .tag {
  transform-box: view-box; transform-origin: 177px 112px;
  animation: sway 3s ease-in-out infinite;
}
.gift .glow { animation: glowPulse 3.2s ease-in-out infinite; }
.gift .twinkle { animation: twinkle 2.6s ease-in-out infinite; }
.gift .fx { opacity: 0; }
.gate-to { font-size: clamp(1.7rem, 6vw, 2.6rem); font-weight: 700; line-height: 1.2; }
.gate-hint {
  font-size: 1.1rem; font-style: italic; color: var(--brass);
  animation: pulse 2.4s ease-in-out infinite;
}
@keyframes bob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-8px); } }
@keyframes pulse { 0%, 100% { opacity: 0.55; } 50% { opacity: 1; } }
@keyframes sway { 0%, 100% { transform: rotate(-5deg); } 50% { transform: rotate(5deg); } }
@keyframes glowPulse { 0%, 100% { opacity: 0.55; } 50% { opacity: 0.95; } }
@keyframes twinkle {
  0%, 100% { opacity: 0.1; transform: scale(0.5); }
  50% { opacity: 1; transform: scale(1); }
}

/* En tocar-lo: el segell tremola i esclata en trossets de cera, la cinta
   s'estira, el llaç vola, la tapa salta amb un flaix de llum daurada i la
   pantalla s'esvaeix deixant veure la pàgina */
.gate.opened { cursor: default; }
.gate.opened .gift { animation: none; }
.gate.opened .gate-to, .gate.opened .gate-hint {
  opacity: 0; animation: none; transition: opacity 0.3s ease;
}
.gate.opened .twinkle { animation: none; opacity: 0; }
.gate.opened .tag { animation: fadeOut 0.3s ease forwards; }
.gate.opened .glow { animation: burst 1s ease-out 0.45s forwards; }
.gate.opened .seal-g { animation: crack 0.45s ease forwards; }
.gate.opened .fx { animation: fly 0.9s ease-out var(--d, 0.3s) forwards; }
.gate.opened .bow { animation: bowOut 0.5s ease 0.3s forwards; }
.gate.opened .rib-h { animation: slideR 0.5s ease 0.4s forwards; }
.gate.opened .rib-v { animation: slideD 0.5s ease 0.45s forwards; }
.gate.opened .lid { animation: lidUp 0.75s ease 0.5s forwards; }
.gate.opened .box { animation: boxOut 0.5s ease 0.8s forwards; }
.gate.fading { animation: fadeOut 0.8s ease forwards; pointer-events: none; }
@keyframes crack {
  15% { transform: rotate(-7deg); }
  30% { transform: rotate(7deg) scale(1.05); }
  50% { transform: scale(1.3); opacity: 1; }
  100% { transform: scale(0.2) rotate(25deg); opacity: 0; }
}
@keyframes fly {
  0% { opacity: 1; transform: translate(0, 0) scale(1); }
  100% { opacity: 0; transform: translate(var(--dx), var(--dy)) scale(0.4); }
}
@keyframes bowOut { to { transform: translateY(-34px) scale(1.25) rotate(-6deg); opacity: 0; } }
@keyframes slideR { to { transform: translateX(170px); opacity: 0; } }
@keyframes slideD { to { transform: translateY(110px); opacity: 0; } }
@keyframes lidUp {
  25% { transform: translateY(6px); }
  100% { transform: translateY(-120px) rotate(-14deg); opacity: 0; }
}
@keyframes boxOut { to { transform: translateY(14px); opacity: 0; } }
@keyframes burst {
  0% { opacity: 0.9; transform: scale(0.8); }
  100% { opacity: 0; transform: scale(1.9); }
}
@keyframes fadeOut { to { opacity: 0; } }

/* Capçalera: la data és el primer que es veu */
.top, .stage, .finale { position: relative; z-index: 1; }
.top { text-align: center; margin-bottom: 56px; animation: fadeDown 0.9s ease 0.15s backwards; }
.since { margin: 0 0 6px; font-size: 1.25rem; font-style: italic; color: var(--brass); }
.date {
  margin: 0; font-weight: 700; line-height: 1.1;
  font-size: clamp(2.4rem, 7vw, 4.4rem);
}
.count { margin: 14px 0 0; font-size: 1.2rem; font-style: italic; color: rgba(243, 234, 216, 0.7); }
.hint { margin: 18px 0 0; font-size: 1.05rem; font-style: italic; color: var(--brass); }
@keyframes fadeDown { from { opacity: 0; transform: translateY(-14px); } }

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

/* Les fotos apareixen una a una (el retard es posa des del codi) */
.photo {
  position: relative;
  margin: 0; width: 100%; max-width: 220px;
  padding: 10px 10px 8px; background: #fff;
  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.4);
  transform: rotate(var(--rot, 0deg));
  transition: transform 0.35s ease, box-shadow 0.35s ease;
  animation: photoIn 0.7s ease backwards;
  -webkit-tap-highlight-color: transparent;
}
@keyframes photoIn {
  from { opacity: 0; transform: translateY(26px) rotate(var(--rot, 0deg)) scale(0.96); }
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

/* Carta antiga escrita a mà: pergamí plegat en tres, sense marcs,
   lleugerament torta, amb vores cremades i un segell de cera */
.letter {
  position: relative;
  padding: 52px 52px 104px;
  color: var(--ink);
  text-align: left;
  border-radius: 5px 3px 7px 4px / 4px 7px 3px 5px;
  background-color: #ecdcb0;
  background-image:
    linear-gradient(to bottom, transparent calc(33.33% - 1px), rgba(90, 55, 20, 0.2) 33.33%, rgba(255, 255, 255, 0.4) calc(33.33% + 1px), transparent calc(33.33% + 3px)),
    linear-gradient(to bottom, transparent calc(66.66% - 1px), rgba(90, 55, 20, 0.2) 66.66%, rgba(255, 255, 255, 0.4) calc(66.66% + 1px), transparent calc(66.66% + 3px)),
    url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .45 0 0 0 0 .33 0 0 0 0 .15 0 0 0 .35 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E"),
    radial-gradient(ellipse at 20% 12%, rgba(255, 249, 225, 0.75), transparent 55%),
    radial-gradient(ellipse at 88% 92%, rgba(140, 95, 40, 0.3), transparent 50%);
  box-shadow:
    inset 0 0 70px rgba(120, 80, 30, 0.4),
    inset 0 0 6px rgba(90, 55, 20, 0.6),
    0 24px 60px rgba(0, 0, 0, 0.5);
  transform: rotate(-0.5deg);
  animation: rise 0.9s ease 0.3s both;
}
.letter .holly {
  display: block; width: 150px;
  margin: -10px 0 6px auto;
  transform: rotate(5deg);
}
.letter p {
  margin: 0 0 1em;
  font-size: 1.25rem; font-weight: 400; line-height: 1.9;
}
.letter .greeting {
  font-size: 1.9rem; font-weight: 700; line-height: 1.3;
  color: #5a2f1d;
}
.letter .sign { margin: 2rem 0 0; text-align: right; }
.letter .sign em {
  font-size: 1.7rem; font-style: normal; font-weight: 700;
  color: #5a2f1d;
}
.letter .seal {
  position: absolute; left: 52px; bottom: 34px;
  width: 76px; transform: rotate(-9deg);
  filter: drop-shadow(0 3px 3px rgba(60, 25, 10, 0.45));
}
@keyframes rise {
  from { opacity: 0; transform: translateY(18px) rotate(-0.5deg); }
  to { opacity: 1; transform: rotate(-0.5deg); }
}

/* Mòbil: carta primer, fotos a sota */
@media (max-width: 960px) {
  .stage { grid-template-columns: 1fr; gap: 36px; }
  .letter { order: 1; padding: 40px 26px 92px; }
  .letter .seal { left: 28px; bottom: 28px; width: 60px; }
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
  .top, .letter, .photo { animation: none; }
  .photo { transition: none; }
  .gate .gift, .gate-hint, .gift .tag, .gift .glow, .gift .twinkle { animation: none; }
}
`;
