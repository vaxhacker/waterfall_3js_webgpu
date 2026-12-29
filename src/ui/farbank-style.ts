import { css, unsafeCSS } from 'lit'

// Only the fixed drawings below pass through this encoder. The lettering
// is cut as paths so the two editions need no font file or web connection.
const plate = (art: string) => unsafeCSS(`url("data:image/svg+xml,${encodeURIComponent(art)}")`)

const title = plate(`
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 581 129">
    <defs>
      <linearGradient id="red" x2="0" y2="1">
        <stop stop-color="#ff793c"/><stop offset=".46" stop-color="#ff4320"/>
        <stop offset=".95" stop-color="#b31812"/>
      </linearGradient>
      <path id="a" d="M0 102L6 93 27 6 22 2 57 0 55 9 71 92 77 99 48 101 45 76 28 77 24 93 27 98 4 103 2 112Z M32 60L43 59 39 28Z"/>
      <g id="title" fill-rule="evenodd">
        <path d="M7 17L84 13 76 46 69 34 40 36 39 57 64 53 61 82 55 75 38 76 35 115 29 111 15 120 12 112 17 107 17 25Z"/>
        <use href="#a" x="77" y="12"/>
        <path d="M156 12L193 9Q229 7 229 35Q229 54 210 66L230 99 235 101 238 114 206 103 189 72 187 94 193 104 158 108 164 99 162 20Z M187 29L187 55Q204 52 204 38Q204 26 187 29Z"/>
        <path d="M236 8L277 6Q309 5 309 31Q310 46 298 52Q317 57 315 77Q314 105 278 106L240 106 244 97 243 17Z M266 24L266 46Q284 44 284 33Q285 22 266 24Z M266 62L267 87Q290 88 290 73Q290 61 266 62Z"/>
        <use href="#a" x="315" y="7"/>
        <path d="M393 10L423 10 448 61 446 21 440 11 477 11 470 19 470 106 464 103 450 108 421 50 423 98 428 108 394 107 399 98 400 17Z"/>
        <path d="M479 12L515 13 510 22 510 49 535 19 531 14 573 16 559 24 529 57 565 109 569 119 537 112 509 69 510 104 514 111 481 109 485 101 486 22Z"/>
      </g>
    </defs>
    <g stroke-linejoin="round">
      <use href="#title" x="3" y="5" fill="#071913" stroke="#071913" stroke-width="9"/>
      <use href="#title" fill="url(#red)" stroke="#ffe0a0" stroke-width="5" paint-order="stroke"/>
      <use href="#title" fill="url(#red)"/>
    </g>
    <path fill="#fff0ac" opacity=".77" d="M8 20L50 17 20 20 25 48 21 24Z M79 39L65 57 70 46Z M122 48L115 34 118 45Z M210 76L230 110 217 91Z M247 60L246 8 252 8Z M305 57L290 42 298 52Z M354 9L339 54 348 9Z M413 43L405 38 419 50Z M493 75L487 108 493 98Z M538 41L550 19 555 19Z"/>
  </svg>
`)

const pines = plate(`
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 620 180" preserveAspectRatio="none">
    <defs>
      <path id="fir" d="M0 0 L4 22 14 35 6 31 9 47 21 57 8 53 14 70 25 79 12 75 16 90 35 101 10 94 18 109 36 121 4 115 3 135 -4 135 -4 114 -34 121 -14 103 -10 95 -29 99 -13 87 -9 73 -24 77 -8 59 -6 52 -18 55 -6 42 -5 31 -11 33 -4 20Z"/>
      <g id="trees">
        <use href="#fir" transform="translate(8,26) scale(1.2)"/>
        <use href="#fir" transform="translate(48,66) scale(.8)"/>
        <use href="#fir" transform="translate(76,104) scale(.55)"/>
        <use href="#fir" transform="translate(114,98) scale(.67)"/>
        <use href="#fir" transform="translate(150,122) scale(.44)"/>
      </g>
    </defs>
    <g fill="#0b1716">
      <use href="#trees"/>
      <use href="#trees" transform="translate(620 5) scale(-1 1)"/>
      <path d="M0 117L27 129 43 126 63 137 103 138 165 164 400 177 462 159 510 157 555 128 584 123 620 109V180H0Z"/>
    </g>
  </svg>
`)

/** Four inks, a folded spine and the dot screen of a paperback cover. */
export const farbankStyle = css`
  :host {
    display: grid;
    grid-template: minmax(0, 1fr) / minmax(0, 1fr);
    min-width: 0;
    min-height: 0;
    max-height: 100%;
    container: farbank / inline-size;
    color-scheme: light;
  }

  .book {
    --ink: #132523;
    --paper: #f5dfad;
    --scarlet: #a32819;
    --trim: #846841;
    --pad: clamp(11px, 4cqw, 18px);
    --serif: Georgia, 'Times New Roman', 'Liberation Serif', serif;
    --face: 'Arial Narrow', 'Liberation Sans Narrow', 'Roboto Condensed', Arial, sans-serif;
    box-sizing: border-box;
    isolation: isolate;
    min-width: 0;
    max-height: 100%;
    overflow: auto;
    overscroll-behavior: contain;
    scrollbar-width: thin;
    scrollbar-color: var(--trim) #ebd19a;
    border: 1px solid #1c1d16;
    background: #ebd29f;
    color: var(--ink);
    font: 14px/1.2 var(--face);
    font-variant-numeric: tabular-nums;
    letter-spacing: normal;
  }

  .book *, .book ::before, .book ::after { box-sizing: border-box; }
  .book [hidden] { display: none; }
  .cover, .controls { position: relative; isolation: isolate; }
  .cover::after, .controls::after {
    content: '';
    position: absolute;
    inset: 0;
    pointer-events: none;
    z-index: 2;
    background:
      linear-gradient(90deg, #180b0070, transparent 5px, #fff9ce54 7px, #180b0028 8px, transparent 12px),
      url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='137' height='159'%3E%3Cfilter id='g'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.62' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Cpath d='M0 0h137v159H0z' filter='url(%23g)' opacity='.24'/%3E%3C/svg%3E");
    mix-blend-mode: multiply;
    box-shadow: inset 0 0 0 2px #bc863942, inset -4px 0 6px -5px #75360e;
  }
  .cover {
    padding: 7px var(--pad) 9px;
    background:
      ${pines} center / 100% 100% no-repeat,
      radial-gradient(#030e1385 .55px, transparent .85px) center / 3px 3px,
      radial-gradient(circle at 78% 50%, #ffc265 0 9%, transparent 9.5%),
      linear-gradient(#0a2122 13%, #307578 49%, #68a49a 64%, #102e2e 86%);
    color: #fce6ae;
    border-bottom: 3px solid var(--scarlet);
  }
  .issue, .supply {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 3px 8px;
    font-size: 12px;
    font-weight: bold;
  }
  .issue { text-transform: uppercase; letter-spacing: .14em; font-size: 10.5px; }
  .issue::before, .tagline::before, .tagline::after {
    content: '';
    flex: 1;
    border-block: 1px solid;
    height: 4px;
    opacity: .64;
  }
  .issue span:first-child { order: -1; }
  .cover h1 {
    margin: 1px auto;
    font: 900 16cqw/1 var(--serif);
    width: min(100%, 368px);
    aspect-ratio: 581 / 129;
    overflow: hidden;
    text-indent: -200%;
    white-space: nowrap;
    background: ${title} center / contain no-repeat;
  }
  @media (forced-colors: active) {
    .cover h1 {
      text-indent: 0;
      aspect-ratio: auto;
      background: none;
      font-size: min(16cqw, 74px);
      text-align: center;
    }
  }
  .tagline {
    display: flex;
    align-items: center;
    gap: 8px;
    margin: 0;
    font: bold italic 14px/1 var(--serif);
    text-align: center;
    text-shadow: 0 1px 2px #000;
  }
  .tagline::before, .tagline::after { height: 1px; border-bottom: 0; }

  .controls {
    padding: 0 var(--pad) var(--pad);
    background:
      radial-gradient(ellipse at 32% 40%, #fff0cc, transparent 79%),
      linear-gradient(99deg, #e1be83, var(--paper) 24%, #e9cc96);
  }
  .supply {
    padding-block: 8px;
    font-family: 'Courier New', monospace;
    font-size: 11.5px;
  }
  .book button {
    display: inline-flex;
    justify-content: center;
    align-items: center;
    min-width: 0;
    min-height: 33px;
    padding: 4px 3px;
    cursor: pointer;
    border: 1px solid var(--ink);
    border-radius: 1px;
    background: #ffedc26b;
    color: var(--ink);
    text-align: center;
    text-wrap: balance;
    font: 700 14px/1.06 var(--face);
  }
  .shelf, .tabs, .mode, .actions, .aim {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 4px;
  }
  .shelf .story {
    font: bold clamp(12px, 3.8cqw, 15px)/1.06 var(--serif);
    border-color: var(--trim);
    box-shadow: 0 1px #9d6b3c85;
  }
  .tabs {
    grid-template-columns: repeat(4, minmax(0, 1fr));
    margin-block: 10px 8px;
    gap: 0;
    padding-block: 3px;
    border-block: 1px solid;
  }
  .tabs button {
    border: 0;
    background: transparent;
    text-transform: uppercase;
    letter-spacing: .095em;
  }
  .tabs button + button { border-left: 1px solid var(--trim); }
  .direction { display: flex; gap: 5px; flex-wrap: wrap; align-items: center; }
  .direction .mode { flex: 1 1 155px; }
  .mode { grid-template-columns: 1fr 1fr; gap: 0; }
  .mode button + button { border-left: none; }
  .book button[aria-pressed='true'] {
    color: #ffebbd;
    border-color: var(--ink);
    background: var(--ink);
  }
  .book :is(.shelf, .tabs) button[aria-pressed='true'] {
    background: var(--scarlet);
    border-color: #681b10;
    color: #fff1cc;
    box-shadow: inset 0 0 0 2px var(--scarlet), inset 0 0 0 3px #ffc78070;
  }
  .chart { margin-block: 6px; background: var(--ink); border: 2px solid var(--ink); }
  .aim { margin-bottom: 4px; }
  .dial {
    display: grid;
    grid-template-columns: minmax(74px, 30%) minmax(0, 1fr) 57px;
    align-items: center;
    gap: 7px;
    min-height: 33px;
    font-weight: bold;
  }
  .dial + .dial { border-top: 1px dotted #825d3769; }
  .dial output {
    text-align: right;
    font: bold 12px/1.1 'Courier New', monospace;
    color: #782419;
  }
  .dial input[type=range] {
    display: block;
    width: 100%;
    height: 30px;
    min-width: 0;
    margin: 0;
    padding: 0;
    border: 0;
    appearance: none;
    cursor: ew-resize;
    background:
      linear-gradient(var(--ink), var(--ink)) center / 100% 3px no-repeat,
      repeating-linear-gradient(to right, #70583a 0 1px, transparent 1px 10%) center / 100% 9px no-repeat;
  }
  .dial input::-webkit-slider-thumb {
    appearance: none;
    width: 16px;
    height: 21px;
    border: 2px solid var(--ink);
    background: var(--scarlet);
    box-shadow: inset 0 0 0 1px var(--paper);
    border-radius: 50%;
  }
  .dial input::-moz-range-thumb {
    width: 12px;
    height: 17px;
    border: 2px solid var(--ink);
    background: var(--scarlet);
    box-shadow: inset 0 0 0 1px var(--paper);
    border-radius: 50%;
  }
  .hint { margin: 5px 0; font: italic 14px/1.25 var(--serif); }
  .actions { border-top: 3px double var(--ink); margin-top: 9px; padding-top: 8px; }
  .actions:has(> :nth-child(2):last-child) { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .actions button:last-child { background: var(--ink); color: var(--paper); }
  .book button:disabled { opacity: .52; cursor: default; }
  .book button:enabled:hover { background: #22514c; border-color: var(--ink); color: #fff7d9; box-shadow: none; }
  .book button:enabled:active { background: #731911; }
  .book :focus-visible { outline: 3px solid #006461; outline-offset: 1px; z-index: 1; }
  .chart :focus-visible { outline-color: #ffda69; }
  @media (pointer: coarse) {
    .book button, .dial { min-height: 41px; }
    .dial input[type=range] { height: 40px; }
  }
  @media (forced-colors: active) {
    .book button[aria-pressed=true] { outline: 2px solid Highlight; outline-offset: -4px; }
    .dial input[type=range] { appearance: auto; }
    .cover::after, .controls::after { display: none; }
  }
`
