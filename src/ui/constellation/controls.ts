import { deviceDefaults, deviceProgram, type DeviceDefinition } from '@waterfallsim/sdk/parameters'
import { css, html } from 'lit'
import { waterfallMark } from '@waterfallsim/studio/ui/waterfall-mark'

/** A shared enamel plate and a second, faint casting behind the controls. */
export const makerPlate = html`<div class="plate"><i></i>${waterfallMark}<i></i></div>
  <div class="casting" aria-hidden="true">${waterfallMark}</div>`

import { rangeInput } from '@waterfallsim/sdk/controls'
import type { Dial, Patch } from '@waterfallsim/studio/scene/constellation/types'

export const trim = css`
  :host { display:block; color:#ebf0ef; font:13px/1.4 system-ui,sans-serif; color-scheme:dark; min-width:0 }
  * { box-sizing:border-box }
  article { --ink:#0c1014; --rule:#414750; padding:12px 12px 35px; background:#191e24; border-radius:7px;
    box-shadow:inset 0 1px #fff2; container-type:inline-size; accent-color:var(--accent); min-width:0 }
  article { position:relative; isolation:isolate; background:
    linear-gradient(108deg,color-mix(in srgb,var(--accent) 9%,transparent),transparent 55%),
    linear-gradient(180deg,#242931,#14191f);border:1px solid #ffffff21;box-shadow:inset 0 2px #ffffff18,inset 0 -3px #0004; }
  .plate {display:flex;gap:12px;align-items:center;color:var(--accent);margin:0 0 14px}
  .plate::before,.plate::after {content:"";flex:1;height:1px;background:linear-gradient(to right,transparent,currentColor);opacity:.33}
  .plate::after {transform:scaleX(-1);order:2}
  .plate i {width:8px;height:8px;background:linear-gradient(135deg,#595e63 40%,#1d2026 41% 59%,#595e63 60%);box-shadow:0 1px 1px #fff4,0 -1px #000;border-radius:50%;order:-1}
  .plate i:last-child {order:3;transform:rotate(73deg)}
  .plate .wordmark {width:132px;filter:drop-shadow(0 1px #000)}
  .casting {position:absolute;inset:auto 0 7px;margin:auto;width:min(50%,208px);opacity:.19;pointer-events:none;color:var(--accent);z-index:-1}
  .casting svg {width:100%;display:block}
  .topline,.switches,.status,.patches {display:flex;align-items:center;flex-wrap:wrap;gap:6px}
  .topline { border-bottom:1px solid var(--rule); padding-bottom:9px; gap:10px }
  .topline strong {font-size:18px;letter-spacing:-.3px;line-height:1.1;margin-right:auto}
  .model {font:bold 10px monospace;letter-spacing:1.2px;text-transform:uppercase;color:var(--accent)}
  .switches {margin-top:10px} .sockets select {min-height:38px}
  button,select,input {font:inherit;color:inherit;max-width:100%;min-width:0}
  button,select {border:1px solid #525961; background:#272d35;min-height:32px; border-radius:4px;padding:5px 9px}
  button {cursor:pointer; box-shadow:inset 0 1px #fff1}
  button:hover,select:hover { border-color:var(--accent); color:white }
  button[aria-pressed=true],button[aria-selected=true]{color:#10151a;background:var(--accent);border-color:transparent}
  :focus-visible {outline:2px solid var(--accent);outline-offset:2px}
  .switches select {flex:1}
  .status {font:11px/1.4 monospace;color:#c5ced6;margin:8px 0}
  .status span {margin-left:auto;color:var(--accent)}
  .scope {background:var(--ink); box-shadow:inset 0 0 0 1px #fff2; border-radius:5px;overflow:auto;padding:6px; margin:10px 0; min-width:0}
  .scope svg {max-width:100%}
  .patches {padding:8px;border:1px solid var(--seam);border-top:0;border-radius:0 0 var(--corner) var(--corner);
    background:linear-gradient(#0003,transparent 22%),var(--hull);box-shadow:inset 0 -2px #0003}
  .patches .model{padding:0 3px}
  .patches button{flex:1 0 auto}
  .patches button:last-child{flex-grow:0}
  .patches button {font-size:12px;overflow-wrap:anywhere}
  .sockets {display:grid;gap:1px;background:var(--seam);border:1px solid var(--seam);border-top:0}
  .sockets label {padding:7px 10px;background:var(--hull);font:var(--legend)}
  .sockets select {box-shadow:inset 0 1px 3px #0006}
  .switches.track button {flex:1 1 auto}
  .switches .channel {padding:0;background:none;box-shadow:none;flex:2 1 218px}
  .switches .channel label {grid-template-columns:auto minmax(0,1fr);align-items:center;gap:8px}
  .switches .channel select {background:linear-gradient(color-mix(in srgb,var(--accent) 12%,var(--hull)),var(--hull));
    color:var(--light);font:var(--legend);border-radius:var(--corner)}
  .switches.track span {font:var(--legend);color:var(--light)}
  .scope .parameters {display:grid;gap:5px;min-width:0}
  .scope .parameters label {display:grid;min-width:0;gap:4px;align-content:end}
  .scope .parameters label>span {display:flex;flex-wrap:wrap;align-items:center;gap:2px 6px;justify-content:space-between;font-size:12px}
  .scope .parameters output {font:12px monospace;color:var(--accent)}
  .scope .parameters input {width:100%;margin:0;height:26px}
  article > .parameters {display:flex;flex-wrap:wrap;gap:1px;
    background:var(--seam);border:1px solid var(--seam);border-top:0;overflow:hidden;
    margin:0}
  article > .parameters:empty{display:none}
  .channel {min-width:0;flex:1 1 170px;display:flex;flex-direction:column;justify-content:space-between;gap:2px;padding:8px 10px 9px;
    background:linear-gradient(165deg,color-mix(in srgb,var(--accent) 10%,var(--hull)),var(--hull) 72%);
    box-shadow:inset 0 1px #ffffff21,inset -1px -2px #03090d30}
  .channel label{min-width:0;display:grid;gap:3px;align-content:start;height:100%}
  .channel label>span{display:flex;flex-wrap:wrap;align-items:center;gap:2px 6px;justify-content:space-between;
    font:var(--legend);letter-spacing:.2px;line-height:16px;overflow-wrap:anywhere}
  .channel output{font:600 12px/16px monospace;color:var(--light);font-variant-numeric:tabular-nums;
    padding:1px 4px;background:#071018c9;box-shadow:inset 0 1px 2px #0009,0 1px #ffffff20;border-radius:3px}
  .channel select{width:100%;text-overflow:ellipsis;align-self:end;background:var(--hull);border-color:var(--seam)}
  .scope input[type=range]{appearance:none;background:transparent}
  .channel input[type=range]{width:100%;margin:0;height:30px;cursor:pointer;appearance:none;
    background:repeating-linear-gradient(90deg,#c8d5dd6e 0 1px,transparent 1px 10%) 50% 85% / calc(100% - 18px) 4px no-repeat}
  :is(.channel,.scope) input[type=range]::-webkit-slider-runnable-track{height:7px;border-radius:4px;background:#060c10;box-shadow:inset 0 2px 3px #000,0 1px #ffffff38}
  :is(.channel,.scope) input[type=range]::-webkit-slider-thumb{appearance:none;width:17px;height:21px;margin-top:-7px;
    border-radius:var(--cap);border:1px solid #030708;box-shadow:inset 0 1px #ffffffdc,0 2px 3px #0009;
    background:linear-gradient(to right,transparent 41%,#161e25 41% 59%,transparent 59%),
      linear-gradient(to bottom,var(--light),var(--accent) 53%,color-mix(in srgb,var(--accent),black 28%))}
  :is(.channel,.scope) input[type=range]::-moz-range-track{height:7px;border-radius:4px;background:#060c10}
  :is(.channel,.scope) input[type=range]::-moz-range-thumb{width:16px;height:20px;border-radius:var(--cap);background:var(--accent);border:1px solid black}
  .channel:has(select){justify-content:center}
  .channel:has(select) label{height:auto}
  parameter-routes{min-width:0;--unused-routes:flex;--aqua:var(--accent)}
  parameter-routes::part(sockets){width:100%;gap:3px}
  parameter-routes::part(socket){height:28px;min-width:0;flex:1 1 28px;font-size:11px}
  article{--hull:var(--enamel,#14262e);--light:color-mix(in srgb,var(--accent),white 25%);
    --seam:color-mix(in srgb,var(--accent) 43%,var(--hull));--rule:var(--seam);
    --legend:600 12px var(--letter,system-ui);--cap:var(--knurl,4px);--corner:var(--curve,6px);
    background:linear-gradient(130deg,color-mix(in srgb,var(--accent) 12%,var(--hull)),transparent 60%),
      linear-gradient(var(--hull),color-mix(in srgb,var(--hull) 68%,#080c10));border-radius:var(--corner)}
  article > .scope{background:var(--hull);border:1px solid var(--seam);margin:8px 0 0;
    border-radius:var(--corner) var(--corner) 0 0;padding:4px}
  article > .status{background:var(--hull);border:1px solid var(--seam);margin:0;padding:6px 8px}
  article > .topline strong{font-family:var(--letter,system-ui)}
  article > .switches :is(button,select), article > .patches button, article > .sockets select, article > button,
    article > .topline button {border-radius:var(--corner);border-color:var(--seam);font-family:var(--letter,system-ui)}
  article > .switches :is(button,select):not([aria-pressed=true]),article > .patches button:not([aria-pressed=true]),
    article > .sockets select,article > button,article > .topline button:not([aria-pressed=true]){
    background:linear-gradient(color-mix(in srgb,var(--accent) 12%,var(--hull)),var(--hull))}
  article > .roll {display:block;width:100%;background:#071116;border-inline:1px solid var(--seam)}
  @media(pointer:coarse){parameter-routes::part(socket){height:36px}}
  @media(forced-colors:active){:is(.channel,.scope) input[type=range]{appearance:auto}}
  .sockets {grid-template-columns:repeat(auto-fit,minmax(min(200px,100%),1fr))}
  .sockets label {min-width:0;display:grid;gap:4px;color:#becad2;font-size:12px}
  .sockets select {width:100%;text-overflow:ellipsis}
  .scope .keys {max-width:100%}
  article > .switches > select {min-width:min(148px,100%);text-overflow:ellipsis}
  article > .switches.track > select {flex:4 1 190px}
  article > .switches {background:var(--hull);border:1px solid var(--seam);padding:7px 8px;
    border-radius:var(--corner) var(--corner) 0 0}
  article > .switches + .scope, article > .status + .scope {margin-top:0;border-radius:0;border-top:0}
  article > .switches + .status, article > .scope + .status {border-top:0}
  article > .topline + .status {margin-top:9px;border-radius:var(--corner) var(--corner) 0 0}
  article > .switches button:disabled{opacity:.6;cursor:default}
  article > .topline button {min-width:70px;font-weight:600;min-height:36px}
  article > .topline button::before {content:'';display:inline-block;width:7px;height:7px;background:#0d141b;
    border-radius:50%;box-shadow:inset 0 1px 2px #000,0 1px #fff4;margin-right:7px;vertical-align:2px}
  article > .topline button[aria-pressed=true]::before {background:#fefff6;box-shadow:0 0 0 1px #12191880,0 0 5px #fff}
  article > .patches {gap:7px;padding-bottom:7px}
  article > .patches button {font-weight:500}
  article > .status {font-size:12px;gap:6px 10px}
  article > .status span {font-variant-numeric:tabular-nums}
  @media (pointer:coarse) {
    article > .parameters input, article > .parameters select, article > .switches select,
    article > .topline button, article > .patches button, article > .switches button, article > button {min-height:40px}
  }
  @container (max-width:340px) {
    article > .switches.track > select {flex-basis:100%}
    article .channel {flex-basis:100%;padding:7px 8px}
    article:not([data-instrument]) .channel:has(parameter-routes){display:grid;grid-template-columns:minmax(0,1fr) minmax(146px,59%);gap:5px;align-items:end}
    article:not([data-instrument]) .channel:has(parameter-routes) label{display:contents}
    article:not([data-instrument]) .channel:has(parameter-routes) label>span{grid-column:1/-1}
    article .channel:has(parameter-routes) input{min-height:36px}
    article .channel:has(parameter-routes) parameter-routes{align-self:center}
    article .channel:has(parameter-routes) parameter-routes::part(socket){height:35px}
    article > .topline {display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 8px}
    article > .topline strong {font-size:16px;grid-column:1;overflow-wrap:anywhere}
    article > .topline button {grid-column:2;grid-row:1/3}
    article > .status span {margin-left:0}
    .model {letter-spacing:0}
    button,select {min-height:36px}
  }
  /* The device owns the shape, finish, group arrangement and typography. */
  article[data-instrument]{padding:0 0 29px;border:none;border-radius:0;box-shadow:none;background:var(--hull);min-width:0}
  [data-instrument] .instrument-name{overflow-wrap:anywhere;min-width:0;line-height:1.08}
  [data-instrument] .topline{display:inline-flex;border:0;gap:0;padding:0;margin:0;vertical-align:middle}
  [data-instrument] .power {display:inline-flex;align-items:center;justify-content:center;gap:5px;
    min-height:36px;min-width:56px;font:600 12px var(--letter);padding:6px 8px;border:1px solid var(--seam);
    background:#101617;color:var(--light);border-radius:var(--corner);box-shadow:inset 0 1px 2px #fff3,0 1px 3px #0007}
  [data-instrument] .power[aria-pressed=true]{background:var(--accent);color:#101615}
  [data-instrument] .imprint{display:inline-flex;align-items:center;color:var(--light);max-width:92px;width:100%;min-width:0}
  [data-instrument] .imprint svg{width:100%;height:auto;display:block}
  [data-instrument] .casting{inset:auto 0 5px;width:min(48%,178px);opacity:.22;z-index:0}
  [data-instrument] .warning{display:block;color:#ffcf86;padding:4px 0}
  [data-instrument] .scope{margin:0;background:none;border:none;border-radius:0;padding:0;box-shadow:none;min-width:0;max-width:100%;overflow:auto}
  [data-instrument] .cluster{container:devices / inline-size;display:grid;gap:6px 10px;align-items:stretch;min-width:0;
    grid-template-columns:repeat(auto-fit,minmax(min(100%,154px),1fr))}
  [data-instrument] .cluster .channel parameter-routes::part(socket){height:32px}
  [data-instrument] .scope parameter-routes{min-width:min(100%,156px);flex:1 0 156px;max-width:100%}
  [data-instrument] .channel{display:flex;min-width:0;padding:3px 0;gap:5px;background:none;box-shadow:none;justify-content:space-between}
  [data-instrument] .channel label{display:grid;gap:4px;align-content:space-between;color:#f2f4ef}
  [data-instrument] .channel label>span{grid-column:auto}
  [data-instrument] .channel output{white-space:normal;overflow-wrap:anywhere;max-width:100%;color:var(--light)}
  [data-instrument] .channel :is(select,input),[data-instrument] .connections select{min-height:34px}
  [data-instrument] .connections{display:flex;gap:6px 9px;align-items:end;flex-wrap:wrap;min-width:0}
  [data-instrument] .connections>*, [data-instrument] .connections .channel{flex:1 1 115px;margin:0;padding:0}
  [data-instrument] .connections label{display:grid;min-width:0;gap:3px;font:var(--legend);color:var(--light)}
  [data-instrument] .connections select,[data-instrument] .sockets select,[data-instrument] .channel select{width:100%;min-width:0;max-width:100%;text-overflow:ellipsis;border-color:var(--seam);color:var(--light);background:color-mix(in srgb,var(--hull),black 30%);font:var(--legend)}
  [data-instrument] .patches,[data-instrument] .sockets{background:none;box-shadow:none;border:none;gap:5px;padding:0;margin:0}
  [data-instrument] .patches button,[data-instrument] .switches.track button{font:var(--legend);border-radius:var(--corner);border-color:var(--seam);min-height:34px;padding:6px 9px}
  [data-instrument] .patches button:not([aria-pressed=true]),[data-instrument] .switches.track button:not([aria-pressed=true]){background:linear-gradient(color-mix(in srgb,var(--accent) 14%,var(--hull)),var(--hull))}
  [data-instrument] .sockets label{padding:3px 0;background:none}
  [data-instrument] .switches.track{margin:0;gap:6px}
  [data-instrument] .switches.track button:disabled{opacity:.55}
  [data-instrument] .channel:has(parameter-routes) parameter-routes{width:100%;display:block}
  [data-instrument] .cluster[data-style=rail] .channel:not(:has(select)) label{align-content:space-between}
  [data-instrument] [data-style=rail] .channel input[type=range]{writing-mode:vertical-lr;direction:rtl;height:78px;width:40px;justify-self:center;
    background:repeating-linear-gradient(#c8d5dd77 0 1px,transparent 1px 10%) 15% 50%/6px calc(100% - 18px) no-repeat}
  [data-instrument] [data-style=rail] input[type=range]::-webkit-slider-runnable-track{width:7px;height:auto}
  [data-instrument] [data-style=rail] input[type=range]::-webkit-slider-thumb{width:23px;height:16px;margin:0 0 0 -8px;
    background:linear-gradient(transparent 39%,#151c21 40% 60%,transparent 61%),linear-gradient(var(--light),var(--accent))}
  [data-instrument] .rotor{position:relative;display:grid;justify-self:center;width:66px;height:66px;isolation:isolate;border-radius:50%;
    background:radial-gradient(circle,var(--hull) 58%,transparent 60%),conic-gradient(from 220deg,var(--accent) var(--travel),#85969455 var(--travel) 280deg,transparent 281deg)}
  .rotor::before,.rotor::after{content:"";position:absolute;border-radius:50%;pointer-events:none}
  .rotor::before{inset:7px;background:radial-gradient(circle at 40% 20%,#ffffff40,#ffffff02 55%),repeating-conic-gradient(#232930 0 4deg,#3e484b 5deg 8deg);box-shadow:0 4px 5px #000b,inset 0 2px 2px #fff6}
  .rotor::after{inset:11px;transform:rotate(calc(var(--travel) - 140deg));box-shadow:inset 0 0 2px #fff9;
    background:linear-gradient(var(--light),var(--light)) 50% 2px/3px 14px no-repeat,radial-gradient(circle,#252d31,#101517)}
  [data-instrument] .channel .rotor input[type=range]{position:absolute;inset:0;z-index:1;width:100%;height:100%;margin:0;opacity:0;touch-action:none;cursor:ns-resize}
  .rotor:focus-within{outline:2px solid var(--light);outline-offset:2px}
  @media(forced-colors:active){[data-instrument] .channel .rotor input[type=range]{opacity:1}.rotor::before,.rotor::after{display:none}}
  @container devices (min-width:236px) and (max-width:317px){
    [data-instrument] .cluster:not([data-style=slide]) .channel:has(parameter-routes){display:grid;grid-template-columns:74px minmax(0,1fr);align-items:center}
    [data-instrument] .cluster:not([data-style=slide]) .channel:has(parameter-routes) label{display:contents}
    [data-instrument] .cluster:not([data-style=slide]) .channel:has(parameter-routes) label>span{grid-column:1/-1}
  }
`

import type { Settings } from '@waterfallsim/studio/scene/settings'
import { devicePath, deviceAddress, deviceParameter } from '@waterfallsim/studio/scene/device-routes'
import { routeSockets } from '@waterfallsim/studio/ui/parameter-routes'

// Match the casting and type to the drawing, including program and input keys.
const finishes = [
  ['#102b2b', '4px', '3px', 'monospace', 'rainradar rainradarbox'],
  ['#21291e', '2px', '2px', 'system-ui', 'junglegym junglegymbox'],
  ['#2f1932', '8px', '7px', 'Georgia', 'notemotel notemotelbox'],
  ['#102e39', '12px', '5px', 'Georgia', 'darwin'],
  ['#142936', '4px', '4px', 'monospace', 'chopmarina'],
  ['#292442', '5px', '7px', 'system-ui', 'wetheaven'],
  [
    '#0d3538',
    '6px',
    '3px',
    'monospace',
    'sluicebox knobcreek catchwater foamreader forklight lockstep facets ferry headwater loadeddice fourshores rill fourfalls gyre watershed',
  ],
  [
    '#342224',
    '4px',
    '2px',
    'Georgia',
    'stackshack looptavern oxbow floodbell millwheel slatequarry threeweirs bloomtap murmur meander',
  ],
  [
    '#10283a',
    '9px',
    '8px',
    'system-ui',
    'trailglass sunbreak springheads onedrop braided glasslake mangrove shoal icesieve wavebuoys mistcell sluice',
  ],
  [
    '#291d39',
    '8px',
    '12px',
    'system-ui',
    'fogparlor luckycrate splitcurrent pebblegrid negspace opalfall spillway fourotters highmist sprayglass pitchpool undertide bendbank',
  ],
  [
    '#372539',
    '12px',
    '10px',
    'Georgia',
    'cinderpool foldwater mouthriver patchcreek chophouse eddyfield ebb ricochet',
  ],
  [
    '#13354a',
    '4px',
    '4px',
    'Georgia',
    'tinharp roadbook windover beaconrock fishladder floodgate eightings tributary',
  ],
  [
    '#122c29',
    '5px',
    '2px',
    'Georgia',
    'spinrack wildrice bentreed compassrose sounding tracefossil manymouths longrapids cairn spawning',
  ],
  [
    '#13232a',
    '5px',
    '3px',
    'monospace',
    'gritmill spincycle foreverfalls glaciermill cavern prismist cascade8 hexaflow confluence frosthold ripplewell acidrain',
  ],
] as const
export function deviceFinish(spec: { id: string; accent: string }) {
  const [hull, corner, knurl, letter] = finishes.find(entry => entry[4].split(' ').includes(spec.id)) ?? [
    '#151c25',
    '4px',
    '2px',
    'system-ui',
  ]
  return (
    '--accent:' +
    spec.accent +
    ';--enamel:' +
    hull +
    ';--curve:' +
    corner +
    ';--knurl:' +
    knurl +
    ';--letter:' +
    letter
  )
}

export type DeviceWiring = { id: string; settings: Settings; track?: number; scene?: object }
export function deviceSockets(wiring: DeviceWiring | undefined, d: Dial, value: number, trim = false) {
  if (!wiring || d.choices) return null
  const key = devicePath(wiring.id, trim ? '$level' : d.key, wiring.track)
  return deviceAddress(key)
    ? routeSockets(wiring.settings, deviceParameter(key), d.label, wiring.scene, false, undefined, value)
    : null
}
// Retain the native range for assistive technology, keyboard editing and the
// SDK's input contract. Only the dial's vertical drag needs custom tracking.
function turnDial(event: PointerEvent) {
  if (event.button !== 0 || !event.isPrimary || !(event.target instanceof HTMLInputElement)) return
  const input = event.target
  event.preventDefault()
  input.focus({ preventScroll: true })
  input.setPointerCapture(event.pointerId)
  const abort = new AbortController()
  const { signal } = abort
  const start = input.valueAsNumber
  input.addEventListener(
    'pointermove',
    move => {
      if (move.pointerId !== event.pointerId) return
      const motion = event.clientY - move.clientY + move.clientX - event.clientX
      input.valueAsNumber =
        start + (motion * (Number(input.max) - Number(input.min))) / (move.shiftKey ? 1300 : 130)
      input.dispatchEvent(new Event('input', { bubbles: true, composed: true }))
    },
    { signal },
  )
  input.addEventListener(
    'lostpointercapture',
    () => {
      abort.abort()
      input.dispatchEvent(new Event('change', { bubbles: true, composed: true }))
    },
    { signal },
  )
}
export function control(
  d: Dial,
  value: number,
  change: (n: number) => void,
  wiring?: DeviceWiring,
  trim = false,
  mode: 'slide' | 'rail' | 'dial' = 'slide',
) {
  const { min, max, step, label, choices } = d
  if (choices) {
    // Keep the source name legible in a narrow deck. The open list and
    // accessible name retain the library, including when switching banks.
    const selected = choices[Math.round((value - min) / step)] ?? ''
    const prefix = 'Legowelt · '
    const compact = d.sourceMenu && selected.startsWith(prefix)
    return html`<div class="channel"><label data-key=${d.key} ?data-level=${trim}>
    <span>${label}${compact ? html`<small>Legowelt</small>` : null}</span><select aria-label=${label} title=${selected}
    @change=${(e: Event) => change(Number((e.currentTarget as HTMLSelectElement).value))}>
    ${choices.map((s, i) => html`<option value=${min + i * step} .selected=${min + i * step === value} aria-label=${s}>${compact && s === selected ? s.slice(prefix.length) : s}</option>`)}
  </select></label></div>`
  }
  const valueText = d.display?.(value) ?? String(Number(value.toFixed(4))) + (d.unit ?? '')
  const field = rangeInput({
    label,
    value,
    valueText,
    min,
    max,
    step,
    unit: d.unit ?? '',
    tip: label,
    change,
  })
  return html`<div class="channel"><label data-key=${d.key} ?data-level=${trim}><span>${label}<output>${valueText}</output></span>
    ${mode === 'dial' ? html`<i class="rotor" style=${'--travel:' + (280 * (value - min)) / (max - min) + 'deg'} @pointerdown=${turnDial}>${field}</i>` : field}</label>
    ${deviceSockets(wiring, d, value, trim)}</div>`
}

export function sourceMenus(dials: Dial[], patch: Patch, change: (p: Patch) => void) {
  return dials
    .filter(d => !d.hidden && d.sourceMenu)
    .map(d => control(d, patch[d.key]!, v => change({ [d.key]: v })))
}

export function parameters(dials: Dial[], patch: Patch, change: (p: Patch) => void, wiring?: DeviceWiring) {
  return dials
    .filter(d => !d.hidden && !d.sourceMenu)
    .map(d => control(d, patch[d.key]!, v => change({ [d.key]: v }), wiring))
}

export function deviceHeading(kind: string, title: string, label: string, on: boolean, toggle: () => void) {
  return html`${makerPlate}<div class="topline">
    <span class="model">${kind}</span><strong>${title}</strong>
    <button type="button" aria-pressed=${on} @click=${toggle}>${label}</button>
  </div>`
}

const factory = new WeakMap<DeviceDefinition, Patch[]>()
// Existing embeds can pass a list of partial patches. A complete device
// definition also gives us factory defaults for Reset and exact recall.
export function programs(
  source: DeviceDefinition | { name: string; patch: Patch }[],
  patch: Patch,
  load: (p: Patch) => void,
  undo?: () => void,
) {
  const spec = Array.isArray(source) ? undefined : source
  const presets = Array.isArray(source) ? source : source.presets
  let bank = spec && factory.get(spec)
  if (spec && !bank) {
    bank = spec.presets.map((_, i) => deviceProgram(spec, i))
    factory.set(spec, bank)
  }
  return html`<nav class="patches" aria-label="Programs">

    ${presets.map((p, i) => {
      const values = bank?.[i] ?? p.patch
      const pressed = spec
        ? spec.dials.every(d => patch[d.key] === values[d.key])
        : Object.entries(values).every(([key, v]) => patch[key] === v)
      return html`<button type="button" aria-pressed=${pressed}
        @click=${() => load({ ...values })}>${p.name}</button>`
    })}
    <button type="button" @click=${() => load(spec ? deviceDefaults(spec) : {})}>Reset</button>
    ${undo ? html`<button @click=${undo}>Undo program</button>` : null}
  </nav>`
}
