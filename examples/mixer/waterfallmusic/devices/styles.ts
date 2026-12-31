import { css } from 'lit'

/** Adopt this sheet in the shadow root that displays a rackPanel. */
export const rackStyles = css`
.unit, .unit * { box-sizing: border-box; }
/* Shared hardware surrounds the instrument's own editor. */
.unit {
  --alloy: color-mix(in srgb, var(--surface) 80%, #90999d);
  --engraving: color-mix(in srgb, var(--light) 19%, #edf3f5);
  --cap: color-mix(in srgb, var(--surface) 52%, #8a959e);
  --rim: #cad6d9;
  --dial-face:
    radial-gradient(circle at 34% 22%, #ffffff5c, transparent 48%),
    linear-gradient(140deg, var(--cap) 25%, #0a1119);
  --lcd: color-mix(in srgb, var(--light) 8%, #05070a);
  --rack-brush: repeating-linear-gradient(0deg, #fff0 0 2px, #ffffff06 2px 3px, #00000008 3px 4px);
  flex: 1 0 100%;
  min-width: 0;
  max-width: 100%;
  container-type: inline-size;
  padding: clamp(7px, 1.1cqi, 13px);
  color: #fbfcff;
  color-scheme: dark;
  border-radius: 7px;
  border: 1px solid #050709;
  background:
    linear-gradient(90deg, #0005, transparent 4px calc(100% - 4px), #0007), var(--rack-brush),
    linear-gradient(168deg, var(--alloy), var(--surface) 32%, var(--alloy));
  box-shadow:
    inset 0 1px #ffffff65,
    inset 0 -2px 1px #080d10a0,
    0 2px 4px #0007;
}
.unit[data-view="1"] {
  --cap: #47342b;
  --rim: #e9bc88;
  --dial-face: conic-gradient(from 30deg, #5d463b, #cc9764, #47342b 45%, #efc28e 72%, #5d463b);
}
.unit[data-view="2"] {
  --cap: #748a9a;
  --rim: #e6f3fd;
  --dial-face:
    repeating-radial-gradient(circle, #0002 0 1px, transparent 1px 2px),
    linear-gradient(135deg, white, var(--cap) 47%, #293242);
}
.unit[data-view="3"] {
  --cap: #26292e;
  --rim: color-mix(in srgb, var(--light) 66%, white);
  --dial-face:
    radial-gradient(ellipse at 50% 17%, #ffffff4a, #ffffff14 36%, transparent 38%),
    radial-gradient(circle at 50% 30%, #0c121b, var(--cap) 67%, var(--light) 120%);
}
.unit[data-view="4"] {
  --cap: #80614d;
  --rim: #fce4ae;
  --dial-face:
    radial-gradient(circle, transparent 48%, #25160d7a 53%, transparent 58%),
    linear-gradient(155deg, var(--rim), var(--cap) 58%, #43261b);
}
.unit > .identity {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr) clamp(204px, 27%, 292px) auto;
  align-items: center;
  gap: 8px;
  padding-right: 12px;
  border-radius: 4px;
  border: 1px solid #06090d;
  background: var(--rack-brush), linear-gradient(175deg, var(--alloy), var(--surface) 65%, #080c10);
  box-shadow:
    inset 0 1px #ffffff32,
    0 1px #ffffff38;
}
.unit > .identity::before,
.unit > .identity::after {
  content: "";
  position: absolute;
  inset: 3px auto auto 3px;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  box-shadow:
    0 0 0 1px #05090c,
    0 1px 0 1px #ffffff57;
  background:
    linear-gradient(135deg, transparent 42%, #0b0f14 43% 56%, transparent 57%),
    radial-gradient(circle at 30% 20%, var(--rim), #2b333a 80%);
}
.unit > .identity::after {
  left: auto;
  right: 3px;
  transform: scaleX(-1);
}
.unit > .identity > div {
  --print: clamp(110px, 26cqi, 220px);
  position: relative;
  min-width: 0;
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: 3px 11px;
  align-content: center;
  min-height: 74px;
  padding: 10px var(--print) 10px 14px;
  overflow-wrap: anywhere;
  text-shadow: 0 1px 2px #000d;
  background:
    linear-gradient(108deg, var(--surface) 7%, transparent 27% 80%, var(--surface) 96%) right / var(--print)
    100% no-repeat,
    var(--cascade) right 46% / var(--print) auto no-repeat,
    linear-gradient(105deg, transparent, var(--surface) 57%);
}
.unit > .identity > div::after {
  content: "";
  position: absolute;
  inset: 1px 0 1px auto;
  width: var(--print);
  background:
    linear-gradient(158deg, #ffffff29, transparent 42%),
    repeating-linear-gradient(#0001 0 1px, transparent 1px 3px);
  box-shadow: inset 0 1px 7px #000b;
  mask-image: linear-gradient(108deg, transparent 7%, #000 23% 85%, transparent 97%);
}
.unit > .identity svg {
  grid-row: span 2;
  align-self: center;
  width: clamp(30px, 4.5cqi, 44px);
  color: var(--light);
  filter: drop-shadow(0 2px 1px #000a);
}
.unit > .identity small,
.unit > .identity label {
  font:
    bold 10px / 1.25 Arial,
    sans-serif;
  text-transform: uppercase;
  letter-spacing: 0.15em;
  color: var(--light);
}
.unit > .identity h3 {
  margin: 0;
  color: var(--engraving);
  font:
    900 clamp(22px, 4cqi, 36px) / 1.04 Arial,
    sans-serif;
  letter-spacing: -0.04em;
  text-shadow:
    0 1px #000,
    0 2px #000a,
    0 3px 4px #0008;
}
.unit[data-kind="generator"] > .identity h3 {
  font-style: italic;
  text-transform: uppercase;
}
.unit[data-kind="effect"] > .identity h3 {
  letter-spacing: 0.055em;
  font-size: clamp(19px, 3.4cqi, 32px);
  text-transform: uppercase;
}
.unit[data-kind="monitor"] > .identity h3,
.unit[data-kind="transform"] > .identity h3 {
  font-family: monospace;
}
.unit > .identity label {
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  gap: 3px;
  color: var(--engraving);
}
.unit > .identity b {
  font: 700 12px / 1 monospace;
  letter-spacing: 0.04em;
  color: var(--light);
}
.unit > .identity :is(select, music-dropdown),
.unit .deviceControls output {
  color: var(--light);
  background:
    repeating-linear-gradient(0deg, #0002 0 1px, transparent 1px 3px),
    linear-gradient(#0006, transparent 45%), var(--lcd);
  font: bold 12px / 1.15 monospace;
  border: 1px solid #040708;
  border-radius: 3px;
  box-shadow:
    inset 0 1px 3px #0008,
    0 1px #ffffff30;
  text-shadow: 0 0 6px color-mix(in srgb, var(--light) 38%, transparent);
}
.unit > .identity :is(select, music-dropdown) {
  grid-column: 1 / -1;
  min-height: 34px;
  min-width: 0;
  width: 100%;
  padding-inline: 7px;
}
.unit > .identity option {
  color: var(--engraving);
  background: var(--surface);
}
.unit > .identity :is(button, music-key),
.unit .deviceControls .selectorCap {
  background: linear-gradient(#ffffff2e, #ffffff0a 49%, #0001 51%, #0004), var(--alloy);
  border: 1px solid #060a0e;
  border-radius: 4px;
  box-shadow:
    inset 0 1px #ffffff48,
    0 2px 1px #0009,
    0 3px #ffffff25;
  color: var(--engraving);
  text-shadow: 0 1px 1px #000b;
}
.unit > .identity :is(button, music-key) {
  margin-top: 15px;
  min-height: 34px;
}
.unit > .identity :is(button, music-key):is(:active, [data-down]) {
  box-shadow: inset 0 2px 3px #000a;
  transform: translateY(1px);
}
.unit > .identity :is(button, music-key, select, music-dropdown):hover {
  border-color: var(--light);
}
.unit > .art {
  min-width: 0;
  overflow-wrap: anywhere;
}
@container (width < 668px) {
  .unit > .identity {
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 6px 8px;
    padding: 0 9px 10px;
  }
  .unit > .identity > div {
    grid-column: 1 / -1;
    --print: min(40%, 194px);
    padding-left: 2px;
    min-height: 62px;
  }
  .unit > .identity label {
    grid-template-columns: auto auto minmax(0, 1fr);
    gap: 6px;
  }
  .unit > .identity :is(select, music-dropdown) {
    grid-column: 3;
  }
  .unit > .identity :is(button, music-key) {
    margin-top: 0;
  }
}
@container (width < 395px) {
  .unit > .identity svg {
    display: none;
  }
  .unit > .identity > div {
    grid-template-columns: minmax(0, 1fr);
  }
  .unit > .identity small {
    letter-spacing: 0.06em;
  }
  .unit > .identity label {
    grid-template-columns: 1fr auto;
    gap: 3px;
  }
  .unit > .identity :is(select, music-dropdown) {
    grid-column: 1 / -1;
  }
  .unit > .identity :is(button, music-key) {
    margin-top: 15px;
  }
}

/* A continuous console with engraved separators and recessed numeric windows. */
.unit .deviceControls {
  --dial-size: clamp(42px, 6cqi, 50px);
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(146px, 100%), 1fr));
  margin-top: 10px;
  background: var(--rack-brush), linear-gradient(145deg, var(--alloy), var(--surface));
  border-radius: 4px;
  border: 1px solid #060a0f;
  box-shadow:
    inset 0 1px #ffffff4d,
    0 1px #ffffff33;
}
.unit .deviceControls label {
  position: relative;
  display: grid;
  min-width: 0;
  gap: 3px 7px;
  padding: 7px 9px 8px;
  align-items: center;
  align-content: center;
  min-height: 65px;
  overflow-wrap: anywhere;
  color: var(--engraving);
  font:
    600 12px / 1.16 system-ui,
    sans-serif;
  text-shadow: 0 1px 2px #000b;
  background: linear-gradient(#ffffff0d, transparent 25%, #0002);
  box-shadow:
    inset 1px 1px #ffffff20,
    inset -1px -1px #0007;
}
.unit .deviceControls label:hover,
.unit .deviceControls label:focus-within {
  background-color: color-mix(in srgb, var(--light) 8%, transparent);
}
.unit .deviceControls label:focus-within {
  outline: 2px solid #ffd791;
  outline-offset: -2px;
}
.unit .deviceControls output {
  justify-self: start;
  min-width: min(100%, 6ch);
  max-width: 100%;
  text-align: right;
  padding: 2px 5px;
}
.unit .deviceControls input,
.unit .deviceControls :is(select, music-dropdown) {
  margin: 0;
  width: 100%;
  min-width: 0;
  accent-color: var(--light);
  cursor: ew-resize;
}
.unit :is(.deviceControls, .rc-param, .sv-dial, .ib-lab) face-picker {
  width: 100%;
  --desk-field-bg: var(--lcd);
  --desk-field-ink: var(--engraving);
  --aqua: var(--light);
  --desk-corner: 4px;
}
.unit .deviceControls .selector {
  grid-template-columns: minmax(0, 1fr);
}
.unit .deviceControls .selectorCap {
  display: flex;
  align-items: center;
  padding: 5px 7px;
  gap: 7px;
  min-height: 31px;
}
.unit .deviceControls .selectorCap::after {
  content: "";
  margin-left: auto;
  border: 4px solid transparent;
  border-bottom: 0;
  border-top: 5px solid var(--light);
}
.unit .deviceControls .selectorCap i {
  flex: none;
  width: 21px;
  height: 11px;
  padding: 2px;
  border-radius: 2px;
  background: #060a0e;
  box-shadow: 0 1px #ffffff48;
}
.unit .deviceControls .selectorCap i::after {
  content: "";
  display: block;
  width: 8px;
  height: 7px;
  border-radius: 1px;
  background: linear-gradient(#d7e1e6, #74878d);
}
.unit .deviceControls .selectorCap i[data-position="1"]::after {
  margin-left: auto;
  background: var(--light);
  box-shadow: 0 0 5px var(--light);
}
.unit .deviceControls :is(select, music-dropdown) {
  cursor: pointer;
  position: absolute;
  inset: 0;
  opacity: 0;
  height: 100%;
}

/* The index rotates over a stationary knurled collar and brushed cap. */
.unit .deviceControls .dial {
  grid-template-columns: var(--dial-size) minmax(0, 1fr);
}
.unit .deviceControls .dial > i {
  position: relative;
  grid-row: span 2;
  width: var(--dial-size);
  height: var(--dial-size);
  border-radius: 50%;
  background: conic-gradient(
    from 225deg,
    var(--light) calc(var(--angle) + 135deg),
    #080c10 0 270deg,
    transparent 0
  );
}
.unit .deviceControls .dial > i::before {
  content: "";
  position: absolute;
  inset: -2px;
  border-radius: 50%;
  background: repeating-conic-gradient(from -1deg, var(--engraving) 0 2deg, transparent 2deg 15deg);
  mask-image:
    conic-gradient(from 225deg, #000 270deg, transparent 0),
    radial-gradient(circle closest-side, transparent calc(100% - 4px), #000 calc(100% - 3px));
  mask-composite: intersect;
}
.unit .deviceControls .dial > i::after {
  content: "";
  position: absolute;
  inset: 3px;
  border: 1px solid #070b0e;
  border-radius: 50%;
  background:
    repeating-conic-gradient(#0004 0 2deg, #ffffff18 2deg 5deg),
    linear-gradient(125deg, var(--rim), #1a2329 78%);
  box-shadow:
    0 2px 3px #000b,
    inset 0 1px 1px #fff9;
}
.unit .deviceControls .dial b {
  position: absolute;
  inset: 7px;
  z-index: 1;
  border-radius: 50%;
  background: var(--dial-face);
  box-shadow:
    0 1px 2px #000e,
    inset 0 1px var(--rim),
    inset 0 -1px 2px #0009;
}
.unit .deviceControls .dial b::before {
  content: "";
  position: absolute;
  top: 1px;
  left: calc(50% - 1.5px);
  width: 3px;
  height: calc(50% - 4px);
  transform-origin: 50% calc(100% + 3px);
  transform: rotate(var(--angle));
  border-radius: 1px;
  background: var(--light);
  box-shadow:
    0 0 1px 1px #0009,
    0 0 4px var(--light);
}
/* Show the underlying range travel while adjusting, including on touch. */
.unit .deviceControls .dial:is(:hover, :focus-within, :active)::after {
  content: "";
  position: absolute;
  inset: auto 8px 3px;
  height: 2px;
  background: linear-gradient(90deg, var(--light) var(--travel), #060c10 var(--travel));
}
.unit .deviceControls .dial input {
  position: absolute;
  inset: 0;
  z-index: 2;
  opacity: 0;
  height: 100%;
}
.unit .deviceControls .rail {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
}
.unit .deviceControls .rail input {
  --grip:
    linear-gradient(90deg, #0004, transparent 14% 41%, var(--light) 41% 59%, #0004 59% 68%, transparent 68%),
    linear-gradient(var(--rim), var(--cap) 30%, #11171e 83%, var(--cap));
  --relief: 0 2px 3px #000c, inset 0 0 0 1px #000a, inset 0 2px #fff6;
  appearance: none;
  height: 27px;
  background:
    linear-gradient(90deg, var(--light) var(--travel), #05080d var(--travel)) center / calc(100% - 16px) 3px
    no-repeat,
    linear-gradient(#030608 75%, #ffffff38 75%) center / 100% 7px no-repeat,
    repeating-linear-gradient(90deg, #dbe3e99e 0 1px, transparent 1px 10%) center / calc(100% - 16px) 13px
    no-repeat;
}
.unit .deviceControls .rail input::-webkit-slider-thumb {
  appearance: none;
  width: 16px;
  height: 23px;
  border-radius: 3px;
  background: var(--grip);
  box-shadow: var(--relief);
}
.unit .deviceControls .rail input::-moz-range-thumb {
  width: 16px;
  height: 23px;
  border: none;
  border-radius: 3px;
  background: var(--grip);
  box-shadow: var(--relief);
}
@container (width < 445px) {
  .unit .deviceControls {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .unit .deviceControls label {
    padding-inline: 6px;
    column-gap: 5px;
  }
}
@container (width < 310px) {
  .unit .deviceControls {
    --dial-size: 37px;
  }
  .unit .deviceControls label,
  .unit .deviceControls output {
    font-size: 11px;
  }
  .unit .deviceControls .dial {
    grid-template-columns: minmax(0, 1fr);
    justify-items: center;
    text-align: center;
  }
  .unit .deviceControls output {
    justify-self: center;
  }
}
@container (width < 225px) {
  .unit .deviceControls {
    grid-template-columns: 1fr;
  }
}
@media (forced-colors: active) {
  .unit .deviceControls .selectorCap,
  .unit .deviceControls .dial:is(:hover, :focus-within, :active)::after,
  .unit .deviceControls .dial > i {
    display: none;
  }
  .unit .deviceControls .dial {
    grid-template-columns: minmax(0, 1fr);
  }
  .unit .deviceControls :is(select, music-dropdown),
  .unit .deviceControls .dial input,
  .unit .deviceControls .rail input {
    appearance: auto;
    opacity: 1;
    position: static;
    height: 34px;
  }
  /* Its field lies over it. */
  .unit .deviceControls music-dropdown {
    position: relative;
  }
}
.face[data-off] .unit {
  border-style: dashed;
  border-color: var(--engraving);
}
.unit > .identity {
  margin-bottom: 8px;
}
.unit > .panelMode {
  display: flex;
  margin: 0 0 8px;
  gap: 3px;
}
.unit > .panelMode label {
  position: relative;
  padding: 8px 15px;
  background: linear-gradient(#36404c, #121a24);
  color: var(--engraving);
  font: 600 12px system-ui;
  border: 1px solid #080e13;
  border-radius: 4px;
  box-shadow: inset 0 1px #fff2;
  cursor: pointer;
}
.unit > .panelMode input {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  opacity: 0;
  margin: 0;
  cursor: pointer;
}
.unit > .panelMode label:has(:checked) {
  color: var(--light);
  background: var(--lcd);
  box-shadow: inset 0 -2px var(--light);
}
.unit > .panelMode label:has(:focus-visible) {
  outline: 2px solid white;
}
.unit:not(:has(> .panelMode input[value="values"]:checked)) > .deviceControls[data-advanced],
.unit:has(> .panelMode input[value="values"]:checked) > .art {
  display: none;
}
`
