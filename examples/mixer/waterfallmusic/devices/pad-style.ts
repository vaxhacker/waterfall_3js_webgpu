import { css } from 'lit'

export const padStyle = css`
/* Case and screen-printed fascia */
:host {
  display: block;
  width: 100%;
  color-scheme: light;
  color: #22282b;
  font:
    500 14px / 1.2 Inter,
    "Segoe UI",
    system-ui,
    sans-serif;
  font-variant-numeric: tabular-nums;
  --readout: "SFMono-Regular", Consolas, "Liberation Mono", monospace;
  --green: #973328;
  --line: #545855;
}
* {
  box-sizing: border-box;
  min-width: 0;
}
section {
  --gap: clamp(5px, 0.75cqi, 11px);
  --edge: clamp(6px, 0.8cqi, 12px);
  --print: #af3028;
  padding: clamp(7px, 1.2cqi, 18px);
  background:
    repeating-linear-gradient(0deg, #ffffff0d 0 1px, transparent 1px 3px),
    linear-gradient(115deg, #d9d7cf, #c0c0ba 50%, #b1b4b0);
  border: 1px solid #61645e;
  border-radius: 8px;
  box-shadow:
    inset 0 2px #fff9,
    inset 0 -3px 0 #44484199,
    inset 0 0 0 2px #e3e3dd;
}
header {
  display: flex;
  align-items: center;
  gap: clamp(10px, 1.8cqi, 26px);
  padding: 1px 3px clamp(9px, 1.1cqi, 15px);
}
header::before,
header::after {
  content: "";
  flex: none;
  width: 11px;
  height: 11px;
  align-self: flex-start;
  border: 1px solid #474b48;
  background:
    linear-gradient(135deg, transparent 41%, #272a29 43% 54%, #ffffff60 56%, transparent 59%),
    radial-gradient(circle at 32% 25%, #a8a69e, #636765 64%, #353630);
  border-radius: 50%;
  box-shadow:
    0 1px 1px #fff9,
    0 -1px 1px #0004;
}
header::after {
  transform: rotate(80deg);
}
.badge {
  display: grid;
  gap: 3px;
  color: #23282b;
  text-shadow: 0 1px #fff8;
  text-transform: uppercase;
}
.badge strong {
  font:
    950 clamp(22px, 3.35cqi, 46px) / 0.94 Inter,
    "Arial Black",
    system-ui,
    sans-serif;
  letter-spacing: -0.057em;
  margin-inline: 4px;
  transform: skewX(-11deg);
}
.badge i {
  color: var(--print);
  font-style: normal;
}
.badge span {
  font:
    800 clamp(9px, 0.85cqi, 12px) / 1.15 Inter,
    system-ui,
    sans-serif;
  letter-spacing: 0.23em;
  padding-left: 6px;
}
.stripe {
  flex: 1;
  height: 14px;
  transform: skewX(-17deg);
  background: linear-gradient(
    90deg,
    var(--print) 0 10px,
    transparent 10px 14px,
    var(--print) 14px 24px,
    transparent 24px 28px,
    var(--print) 28px 38px,
    transparent 38px 44px,
    #343c3f 44px
  );
  mask-image:
    linear-gradient(90deg, black 44px, transparent 44px),
    repeating-linear-gradient(transparent 0 1px, black 1px 3px, transparent 3px 5px);
}
header output {
  font: 750 15px / 1.2 var(--readout);
  background: linear-gradient(#252c28, #38403c);
  color: #d7efa7;
  border-radius: 4px;
  border: 2px solid #545954;
  padding: 8px 12px;
  box-shadow:
    inset 0 2px 4px #020603,
    0 1px 0 #fff9;
  text-shadow: 0 0 4px #d7efa73b;
  height: 41px;
}
header output {
  min-width: 17em;
  display: flex;
  align-items: center;
  justify-content: center;
  white-space: pre;
  font-size: 13px;
}
header output::before {
  content: "";
  display: inline-block;
  width: 0.6em;
  height: 0.6em;
  margin-right: 9px;
  background: #93665b;
  border-radius: 50%;
  box-shadow: inset 0 1px 2px #18191890;
}
header output[data-live]::before {
  background: #ff7254;
  box-shadow: 0 0 5px #ff694d;
}
.layout {
  display: grid;
  align-items: start;
  grid-template-columns: minmax(0, 43fr) minmax(0, 57fr);
  gap: clamp(9px, 1.45cqi, 22px);
}
.title,
.tools,
.modes,
nav {
  display: flex;
  align-items: center;
  gap: var(--gap);
}
button,
:is(select, music-dropdown) {
  padding: 7px 9px;
  min-height: 35px;
  cursor: pointer;
  font: 650 13px / 1.25 system-ui;
}
button:focus-visible,
:is(select, music-dropdown):focus-visible,
input:focus-visible {
  outline: 2px solid var(--green);
  outline-offset: 2px;
}
/* The image is painted once, behind the grid. Opaque rims mask the gutters. */
.rubber {
  --gap: clamp(5px, 0.59cqi, 9px);
  position: relative;
  isolation: isolate;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: var(--gap);
  grid-auto-rows: 1fr;
  padding: var(--edge);
  border-radius: 7px;
  background: #141819;
  border: 1px solid #4a4e4c;
  box-shadow:
    0 2px 0 #ffffff88,
    inset 0 2px 5px #000c,
    0 -1px #888880;
}
.rubber::before {
  content: "";
  position: absolute;
  inset: var(--edge);
  z-index: -1;
  background:
    var(--cascade, none) 47% 50% / cover no-repeat,
    #344041;
  filter: grayscale(0.74) contrast(1.36) brightness(1.16);
  /* Hide the print at the rounded intersections between adjacent pads. */
  mask:
    radial-gradient(circle, transparent var(--gap), black calc(var(--gap) + 1px)) center /
    calc(25% + var(--gap) / 4) calc(25% + var(--gap) / 4);
}
.rubber button {
  display: grid;
  grid-template-rows: auto 1fr auto;
  position: relative;
  text-align: left;
  user-select: none;
  touch-action: none;
  aspect-ratio: 1 / 1.02;
  width: 100%;
  min-height: clamp(84px, 10.6cqi, 145px);
  padding: clamp(5px, 0.69cqi, 10px);
  gap: 3px;
  font-size: clamp(11px, 1.21cqi, 17px);
  font-family: Inter, system-ui, sans-serif;
  border-radius: clamp(5px, 0.65cqi, 10px);
  background:
    radial-gradient(#0a141951 0.6px, transparent 0.9px) 0 0 / 3px 3px,
    linear-gradient(180deg, #18313e40, #17424f20 40%, #0d1c2299 78%, #0c1319d1);
  border: 1px solid #667477;
  --rim:
    inset 0 1px 1px #ffffff3d, inset 0 -3px 1px #0007, 0 2px 0 1px #090c0d,
    0 0 0 calc(var(--gap) * 0.6) #141819;
  box-shadow: var(--rim);
  color: #fffcf5;
  text-shadow:
    0 1px 3px black,
    0 1px 1px #101418;
  -webkit-tap-highlight-color: transparent;
}
.rubber span {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font: 750 1em / 1 var(--readout);
  letter-spacing: -0.02em;
}
.rubber b,
.rubber small {
  padding: 0.14em 0.23em;
  border-radius: 2px;
  background: #11191ce0;
}
.rubber b {
  color: var(--cap);
}
.rubber small {
  color: #f5f6ee;
  font-size: 0.87em;
}
.rubber svg {
  align-self: end;
  height: clamp(15px, 1.9cqi, 28px);
  width: 100%;
  fill: none;
  stroke: var(--cap);
  stroke-width: 1.7;
  filter: drop-shadow(0 1px 1px #0b1316);
}
.rubber strong {
  font-weight: 730;
  letter-spacing: -0.03em;
  line-height: 1.15;
  overflow-wrap: anywhere;
}
.rubber button[aria-pressed="true"] {
  z-index: 1;
  border-color: var(--cap);
  box-shadow:
    inset 0 -4px var(--cap),
    0 0 0 2px var(--cap),
    var(--rim);
  background-color: color-mix(in srgb, var(--cap) 32%, transparent);
}
.rubber button[aria-pressed="true"] b {
  background: var(--cap);
  color: #111616;
  text-shadow: none;
}
.rubber button:focus-visible {
  outline-color: #fff;
  z-index: 2;
}
@media (hover: hover) {
  .rubber button:hover {
    border-color: #faf9eb;
  }
}
.rubber button:is(:active, [data-hit]) {
  z-index: 2;
  background-color: var(--cap);
  box-shadow:
    0 0 0 2px #fffbe9,
    0 0 13px var(--cap),
    var(--rim);
  transform: translateY(1px);
}
footer {
  display: flex;
  gap: clamp(14px, 2cqi, 32px);
  align-items: center;
  justify-content: center;
  height: clamp(32px, 4.1cqi, 56px);
  color: #363c3c;
  padding-inline: 10px;
}
footer::before,
footer::after {
  content: "";
  flex: 1;
  height: 14px;
  background: repeating-linear-gradient(100deg, transparent 0 4px, #343837 4px 7px, #fff7 7px 8px);
}
.wordmark {
  width: clamp(145px, 17cqi, 225px);
  filter: drop-shadow(0 1px 0 #fff9);
}
@container (width < 990px) {
  header::before,
  header::after {
    display: none;
  }
  .layout {
    grid-template-columns: 39fr 61fr;
  }
  .rubber button {
    aspect-ratio: auto;
    min-height: 94px;
  }
  .rubber strong {
    min-height: 2.3em;
    display: flex;
    align-items: end;
  }
}
@container (width < 820px) {
  .layout {
    grid-template-columns: 1fr;
    gap: 0;
  }
  .rubber button {
    min-height: clamp(65px, 21cqi, 120px);
    padding: clamp(5px, 1.45cqi, 10px);
    font-size: clamp(10.5px, 3.05cqi, 16px);
  }
  .rubber svg {
    height: clamp(12px, 4.3cqi, 26px);
  }
  .rubber strong {
    min-height: 0;
  }
  header output {
    margin-left: auto;
    font-size: 11px;
    min-width: 0;
    padding: 6px;
  }
  .stripe {
    display: none;
  }
  .badge span {
    letter-spacing: 0.12em;
  }
}
@container (width < 620px) {
  header {
    display: grid;
    grid-template-columns: 1fr;
    gap: 5px;
  }
  header output {
    margin-left: 0;
    padding: 0;
    justify-content: start;
    border: 0;
    box-shadow: none;
    text-shadow: none;
    color: #282e2f;
    background: none;
    height: 16px;
    font-size: 10px;
  }
  header output::before {
    background: #ad3929;
    margin-right: 5px;
  }
  .badge span {
    display: none;
  }
}
@container (width < 540px) {
  .rubber button {
    gap: 2px;
  }
  .rubber strong {
    min-height: 2.2em;
  }
  .rubber b,
  .rubber small {
    padding: 0.12em 0.2em;
  }
}
@container (width < 325px) {
  .badge strong {
    font-size: 17px;
  }
  .rubber button {
    font-size: 10px;
    padding: 4px;
  }
}

/* Sampler layout and responsive control groups. */
.panel {
  padding: clamp(9px, 1.2cqi, 17px);
}
.title span {
  font-size: 12px;
}
.title span:last-child {
  flex: none;
  margin-left: auto;
}
.title strong {
  font-size: clamp(16px, 1.6cqi, 23px);
}
.title b {
  font-size: 17px;
}
.scope,
.envelope,
.velocity svg {
  display: block;
  width: 100%;
}
.scope {
  height: clamp(84px, 8.6cqi, 133px);
  touch-action: none;
  cursor: ew-resize;
}
nav button {
  flex: 1;
}
.tools {
  flex-wrap: wrap;
  gap: 6px;
  margin: 9px 0;
}
.tools .modes {
  gap: 3px;
  margin-right: auto;
}
.tools button {
  flex: auto;
}
.tools .pick,
.tools .slider {
  flex: 1 1 122px;
}
.tools .pick {
  display: flex;
  gap: 5px;
  align-items: center;
}
.tools .pick :is(select, music-dropdown) {
  flex: auto;
}
.controls {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
  margin: 11px 0;
}
.controls.four {
  grid-template-columns: repeat(4, minmax(0, 1fr));
  margin-bottom: 0;
}
.slider,
.pick {
  font-size: 12px;
  font-weight: 600;
  display: grid;
  gap: 3px;
}
.slider {
  grid-template-columns: 1fr auto;
  align-items: center;
  padding: 7px 9px 3px;
}
.slider output {
  font: 650 12px monospace;
  color: var(--cap);
}
.slider span {
  overflow-wrap: anywhere;
}
input[type="range"] {
  grid-column: 1 / -1;
  appearance: none;
  width: 100%;
  margin: 0;
  height: 21px;
  background: transparent;
  accent-color: var(--cap);
  cursor: ew-resize;
  touch-action: none;
}
.envelope {
  height: 58px;
}
.slices {
  display: grid;
  grid-template-columns: repeat(8, minmax(0, 1fr));
  gap: 5px;
  margin-block: 12px;
}
.slices button {
  font: 650 14px monospace;
  padding-inline: 2px;
  min-height: 42px;
}
.matrix > div {
  display: grid;
  grid-template-columns: 14px 1fr 1fr 1.2fr;
  align-items: center;
  gap: 7px;
  margin-block: 6px;
}
.matrix b {
  font: bold 12px monospace;
}
.matrix .pick span,
.matrix .slider span {
  display: none;
}
.matrix .slider {
  display: flex;
  flex-direction: row-reverse;
  gap: 5px;
  align-items: center;
  padding: 6px;
}
.matrix .slider output {
  min-width: 30px;
  text-align: right;
}
.matrix [data-active="false"] :is(select, music-dropdown) {
  color: #a6b6bc;
}
.velocity {
  display: grid;
  grid-template-columns: 1fr 1.45fr;
  gap: var(--gap);
}
.velocity svg {
  height: 100%;
}
.velocity .controls {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  margin: 0;
}
@container (width < 990px) {
  .controls.four {
    grid-template-columns: 1fr 1fr;
  }
  .tools button {
    padding-inline: 5px;
  }
}
@container (width < 820px) {
  .title span {
    font-size: 11px;
  }
  nav button {
    font-size: 13px;
    min-height: 39px;
  }
  .panel {
    padding: 10px;
  }
  .tools button {
    min-height: 40px;
  }
}
@container (width < 540px) {
  .scope {
    height: 75px;
  }
  .controls {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .matrix > div {
    grid-template-columns: 1fr 1fr;
    gap: 4px;
    border-top: 1px solid #344048;
    padding-top: 7px;
  }
  .matrix b {
    display: none;
  }
  .matrix .slider {
    grid-column: 1 / -1;
  }
  .tools .modes {
    width: 100%;
  }
  .tools .pick {
    flex-basis: 100%;
  }
  .velocity {
    grid-template-columns: 1fr;
  }
  .velocity svg {
    height: 112px;
  }
  .slices {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
  .title strong {
    font-size: 15px;
  }
  .title span {
    font-size: 10px;
  }
  .slider {
    padding-inline: 6px;
    font-size: 11px;
  }
  .slider output {
    font-size: 11px;
  }
}
@container (width < 325px) {
  .title span:last-child {
    display: none;
  }
}
.tuning {
  display: grid;
  grid-template-columns: 82px 88px minmax(0, 1fr);
  align-items: center;
  gap: 10px;
}
.tuning .slider output,
.tuning .slider span {
  font-size: 14px;
}
.tuning :is(.note, .pick) {
  font-size: 11px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  font-weight: 720;
  display: grid;
  gap: 4px;
}
.tuning :is(select, music-dropdown),
.tuning input {
  width: 100%;
  border-radius: 5px;
}
.tuning input[type="number"],
.ow-controls input[type="number"] {
  font: 650 14px var(--readout);
  height: 35px;
  padding: 6px 8px;
}
.tuning input[type="number"]::-webkit-inner-spin-button {
  opacity: 0.5;
}
.tuning :is(select, music-dropdown) {
  height: 35px;
  padding: 5px 8px;
}
.title span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.title strong {
  white-space: nowrap;
}
.loopRead {
  display: flex;
  gap: 5px;
  justify-content: space-between;
  align-items: center;
  padding: 10px;
  font: 600 13px var(--readout);
  margin-top: 8px;
}
.controls.pairs {
  grid-template-columns: 1fr 1fr;
}
.ow-controls {
  --ow-mono: var(--readout);
  container: wave / inline-size;
}
.ow-time {
  padding: 10px;
  gap: 10px;
}
.ow-controls .ow-time :is(select, music-dropdown, button, input[type="number"]) {
  min-height: 32px;
  font-size: 12px;
}
.wt-grains {
  gap: 8px;
}
@container (width < 600px) {
  .tuning {
    grid-template-columns: 62px 67px minmax(0, 1fr);
    gap: 5px;
  }
  .tuning .slider output,
  .tuning .slider span {
    font-size: 11px;
  }
  .tuning input[type="number"],
  .tuning :is(select, music-dropdown) {
    padding: 3px 5px;
  }
  nav {
    display: flex;
    flex-wrap: wrap;
  }
  nav button {
    flex: 1 1 21%;
    font-size: 12px;
  }
  .loopRead {
    font-size: 11px;
    padding: 9px 4px;
  }
  .loopRead span {
    font-size: 10px;
  }
}

/* DRUMWELT · graphite keycaps, a single recessed LCD and printed fader scales. */
.panel {
  --ink: #202e28;
  --graphite: #313839;
  --bezel: #343938;
  --phosphor: #bed599;
  --glass:
    radial-gradient(#394e3333 0.65px, transparent 0.95px) 0 0 / 3px 3px,
    linear-gradient(100deg, #7e97571c, #f3ffca24 47%, #68835126), var(--phosphor);
  --key-top: #535c5b;
  --well: inset 0 2px 2px #10160942, 0 1px #fcf8e6a1;
  --key-edge: inset 0 1px #ffffff42, inset 0 -2px #0002, 0 2px #161b1c, 0 3px #fff5;
  --green: #96362a;
  color: #222a2b;
  color-scheme: light;
  background:
    repeating-linear-gradient(#fff1 0 1px, transparent 1px 3px),
    linear-gradient(135deg, #e3dfd2, #c8c7bf 55%, #b7b9b5);
  border: 1px solid #636862;
  border-radius: 7px;
  box-shadow:
    inset 0 2px 1px #fff9,
    inset 0 -2px 0 #777974,
    0 2px 5px #14191c66;
}
.panel :where(.title, .tuning, .scope, .loopRead, .envelope, .velocity svg) {
  color: var(--ink);
  font-family: var(--readout);
  background: var(--glass);
  border: 4px solid var(--bezel);
  border-radius: 4px;
  box-shadow: var(--well);
}
.panel .title {
  padding: 5px 8px;
  margin: 0;
  border-bottom: 1px solid #526b4b;
  border-radius: 5px 5px 0 0;
  text-transform: uppercase;
  box-shadow:
    inset 0 3px 5px #10180948,
    0 -1px #64685e;
}
.panel .title b {
  font-weight: 800;
  padding: 0.18em 0.35em;
  background: var(--ink);
  color: var(--phosphor);
  border-radius: 1px;
}
.panel .title strong {
  letter-spacing: 0.025em;
  font-weight: 800;
}
.panel .title span,
.panel .loopRead span,
.panel .tuning :is(.note, .pick, .slider, .slider output) {
  color: var(--ink);
  text-shadow: none;
}
.panel .tuning {
  margin: 0;
  padding: 6px 8px 7px;
  border-block: 0;
  border-radius: 0;
  box-shadow: none;
}
.panel .tuning .slider {
  font-family: var(--readout);
  background: transparent;
  box-shadow: none;
  border: 0;
  border-left: 1px dotted #5e764b;
  padding: 0 1px 0 10px;
  text-transform: uppercase;
}
.panel .tuning :is(select, music-dropdown, input[type="number"]) {
  border-radius: 1px;
  background: #34412a1a;
  color: var(--ink);
  border: 1px solid #38472e;
  font: 800 15px var(--readout);
  box-shadow: none;
}
.panel .tuning .pick option {
  color: var(--ink);
  background: var(--phosphor);
}
.panel .scope {
  border-top: 1px solid #526b4b;
  border-radius: 0 0 5px 5px;
  box-shadow:
    inset 0 -3px 5px #17270e26,
    0 2px 0 #fff8;
}
.panel .scope path[stroke="currentColor"] {
  mask: repeating-linear-gradient(#000 0 2.5px, #0009 2.5px 3px);
  filter: none;
  shape-rendering: crispEdges;
}
.panel .scope .division {
  stroke: #465e3e57;
  stroke-dasharray: 2 2;
}
.panel .scope .outside {
  fill: #273d2059;
}
.panel .scope .marker {
  stroke: #15261e;
  filter: drop-shadow(1px 0 0 #e6ffc5) drop-shadow(-1px 0 0 #e6ffc5);
}
.panel .scope .marker:focus-visible {
  stroke: #9e2e12;
  stroke-width: 4;
  outline: 2px solid #fffde7;
  outline-offset: 2px;
}
.panel nav {
  counter-reset: softkey;
  border: 0;
  border-radius: 4px;
  padding: 4px 4px 6px;
  gap: 5px;
  margin: 8px 0 13px;
  background: #787e7b;
  box-shadow:
    inset 0 2px 4px #0009,
    0 1px #fff9;
}
.panel button {
  border: 1px solid #24292a;
  border-radius: 4px;
  background: linear-gradient(180deg, var(--key-top), var(--graphite));
  box-shadow: var(--key-edge);
  color: #fffdf4;
  font-family: "Arial Narrow", "Liberation Sans", system-ui, sans-serif;
  letter-spacing: 0.01em;
  text-shadow: 0 1px 1px #101416b3;
}
.panel nav button {
  position: relative;
  counter-increment: softkey;
  letter-spacing: 0.025em;
  padding: 15px 2px 5px;
  font-size: clamp(11px, 1cqi, 14px);
  text-transform: uppercase;
}
.panel nav button::before {
  content: counter(softkey, decimal-leading-zero) / "";
  position: absolute;
  top: 3px;
  left: 6px;
  font: bold 10px / 1 var(--readout);
  color: #c1c6c3;
}
.panel nav button::after {
  content: "";
  position: absolute;
  top: 5px;
  right: 6px;
  width: 12px;
  height: 4px;
  border-radius: 1px;
  background: #191f20;
  box-shadow:
    inset 0 1px 2px #090d0e,
    0 1px #fff3;
}
.panel nav button[aria-pressed="true"]::after {
  background: var(--cap);
  box-shadow: 0 0 6px var(--cap);
}
.panel button[aria-pressed="true"] {
  color: #1a201d;
  text-shadow: 0 1px #ffffff50;
  border-color: #373c39;
  background: linear-gradient(#ffffff2e, #00000015), var(--cap);
  box-shadow:
    inset 0 1px 3px #252e2640,
    0 1px #192121,
    0 2px #fff6;
}
.panel nav button[aria-pressed="true"] {
  background: #202929;
  color: var(--cap);
  box-shadow:
    inset 0 2px 3px #0b1011,
    0 1px 0 #fff3;
  text-shadow: none;
}
.panel button:active {
  translate: 0 1px;
  box-shadow:
    inset 0 2px 3px #0005,
    0 1px #fff3;
}
.panel :is(button, select, music-dropdown, input):focus-visible {
  outline-color: #9e2a1e;
}
.panel :is(.pick, .slider, .matrix b) {
  color: #313735;
}
.panel .slider {
  border: 1px solid #969991;
  border-radius: 3px;
  background: #e6e4db70;
  box-shadow:
    inset 0 1px 0 #fff9,
    0 1px #f4f0e780;
}
.panel .slider:focus-within {
  border-color: #853827;
}
.panel .slider output {
  color: #253228;
  font-weight: 750;
  font-family: var(--readout);
}
.panel input[type="range"] {
  background:
    repeating-linear-gradient(90deg, #4c504b75 0 1px, transparent 1px 5%) left center / 100% 9px no-repeat;
}
.panel input[type="range"]::-webkit-slider-runnable-track {
  background: #414543;
  height: 4px;
  box-shadow:
    inset 0 1px 1px #0009,
    0 1px #fff8;
}
.panel input[type="range"]::-webkit-slider-thumb {
  appearance: none;
  width: 14px;
  height: 17px;
  margin-top: -6.5px;
  border-radius: 2px;
  border: 1px solid #222729;
  background: linear-gradient(90deg, #3a3f3f, #656b6c 38%, var(--cap) 40% 60%, #444948 62%, #202521);
  box-shadow:
    inset 0 1px #fff5,
    0 2px 2px #0005;
}
.panel input[type="range"]::-moz-range-thumb {
  background: var(--graphite);
  border: 1px solid #172020;
  border-radius: 2px;
}
.panel .tuning input[type="range"]::-webkit-slider-thumb {
  background: var(--ink);
  border-radius: 0;
  box-shadow: none;
}
.panel .matrix [data-active="true"] b {
  color: #8a301f;
}
.panel :is(select, music-dropdown),
.panel .ow-controls input[type="number"] {
  border: 1px solid #222b2a;
  background: #293231;
  color: #fffdf4;
  border-radius: 3px;
  color-scheme: dark;
  box-shadow: var(--well);
}
.panel .tuning :is(select, music-dropdown) {
  color-scheme: light;
}
.panel .ow-controls {
  --ow-mint: #bef6c8;
  --ow-gold: #ffce8d;
  --ow-ink: #1e2826;
}
.panel .ow-time {
  background: linear-gradient(#4c5554, #363f3e);
  border-color: #171e1d;
}
@media (hover: hover) {
  .panel button:hover {
    border-color: #121619;
    filter: brightness(1.12);
  }
}
@container (width < 600px) {
  .panel .title strong {
    font-size: 13px;
    letter-spacing: 0;
  }
  .panel .title {
    padding-inline: 4px;
    gap: 4px;
  }
  .panel .tuning {
    padding-inline: 4px;
  }
  .panel .tuning .slider {
    padding-left: 5px;
  }
  .panel nav {
    gap: 4px;
  }
  .panel nav button {
    font-size: 11px;
    letter-spacing: 0;
  }
}

.panel .tuning input[type="range"]::-webkit-slider-runnable-track {
  background: linear-gradient(90deg, var(--ink) var(--fill), #63735455 var(--fill));
  box-shadow: none;
}
.panel button[aria-pressed="true"]::before {
  color: var(--cap);
}
.panel .ow-controls .wt-map input[type="range"]::-webkit-slider-runnable-track {
  background: transparent;
  box-shadow: none;
}
.panel .ow-controls .wt-map input[type="range"] {
  background: none;
}
`
