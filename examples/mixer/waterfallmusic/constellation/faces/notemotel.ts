import { choiceMenu } from '@waterfallmusic/sdk/choice'
import { html, svg } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import { rangeInput, toggleButton } from '@waterfallsim/sdk/controls'
import { device, lanes, position, slots, type Lane } from '@waterfallmusic/sdk/constellation/notemotel'
import type { Surface } from '@waterfallmusic/sdk/constellation/faces/surface'
import type { Draw, Face } from '@waterfallmusic/sdk/constellation/faces/types'

const fields = new Map(device.dials.map(d => [d.key, d]))
const counts = slots.map(i => String(i + 1))
const paint = {
  pitch: '#ffc481',
  duration: '#63f4dc',
  velocity: '#cfb0ff',
  mute: '#ff8ba4',
}
const captions = {
  pitch: 'Pitch · st',
  duration: 'Gate · 1/16',
  velocity: 'Velocity',
  mute: 'Mute',
}

const palm = svg`
  <path d="M0 0Q11 29 6 63H-2Q6 37 0 0Z"/>
  <path d="M0 0Q-13-23-32-6Q-18-10-14-4L-11-7L-11-4Z
    M0 0Q-24-8-36 16L-21 9L-20 5L-16 7Z
    M0 0Q-17 0-14 24L-8 15L-9 11L-6 13Z
    M0 0Q-7-21 12-23L6-15L3-15L5-12Z
    M0 0Q18-24 36-8L24-9L21-6L20-9Z
    M0 0Q21-8 35 14L18 8L15 4L15 7Z
    M0 0Q17 0 20 24L12 15L12 12L9 13Z"/>
`

// The strip of cabins is the mute cycle. Each open room has light on the
// water. The white lintel follows the cursor even when that room is dark.
function waterfront({ patch }: Face, column: number) {
  const count = patch.muteLength!
  const current = column < 0 ? -1 : column % count
  return html`
    <svg class="nm-pool" viewBox="0 0 600 96" aria-hidden="true">
      <circle cx="114" cy="53" r="43" fill="#ff956e" opacity=".2"/>
      <circle cx="114" cy="53" r="36" fill="#ffbb70"/>
      <path d="M78 47H150M78 53H150M78 60H150M78 68H150" stroke="#ff6a77" stroke-width="3"/>
      <path fill="#5c335e" d="M0 32 49 57 70 51 115 67 178 41 206 46 249 21 287 44
        333 18 363 38 402 29 465 53 544 19 600 39V78H0Z"/>
      <path fill="#301f48" d="M0 73 61 56 80 67 121 62 146 46 178 61 221 36 278 49
        379 33 406 48 426 42 470 58 536 25 574 41 600 26V80H0Z"/>
      <path d="M0 72H600V96H0Z" fill="#191438"/>
      <path d="M36 73H190M64 77H139M89 82H154M78 87H126M105 92H137"
        stroke="#ff9c76" stroke-width="2" stroke-linecap="round"/>
      <path d="M0 76H55M140 79H600M168 91H206M24 88H70M292 91H517" stroke="#733d75"/>
      <g fill="#120f2d">
        <g transform="translate(35 23) rotate(-7)">${palm}</g>
        <g transform="translate(66 45) scale(.52)">${palm}</g>
        <g transform="translate(186 27) rotate(12) scale(.8)">${palm}</g>
        <g transform="translate(571 30) scale(.85)">${palm}</g>
      </g>
      <path fill="#191533" d="M203 69V37H551V69Z"/>
      <path d="M196 36H557M201 71H553" stroke="#fa548c" stroke-width="5"/>
      <path d="M196 35H557M201 70H553" stroke="#ffdfb1" stroke-width="1.6"/>
      <path d="M203 41H551M206 66H548" stroke="#7ae5ea" stroke-width="2"/>
      ${slots.map(i => {
        const lit = i < count && !patch['mute' + i]
        const beam = current === i
        const light = beam ? '#fff7d3' : '#ffb463'
        return svg`<g transform="translate(${209 + i * 21.2} 45)">
          <path d="M0 20V1H11V20ZM13 20V0H18V20Z" fill=${lit ? light : '#493355'}/>
          <path d="M5 1V20M0 8H11" stroke="#311937" opacity=".68"/>
          ${
            lit
              ? svg`<path d="M1 32H16M5 36H19M0 41H12M4 46H9"
            stroke=${light} stroke-width="2" opacity=${beam ? 1 : 0.6}/>`
              : null
          }
          ${
            beam
              ? svg`<path d="M-2 21V-3H20V21Z" fill="none" stroke="white" stroke-width="2"/>
            <path d="M9-28 11-20 19-18 11-16 9-10 7-16-1-18 7-20Z" fill="#ffffdb"/>`
              : null
          }
        </g>`
      })}
      <path d="M156 13h7m-3.5-4v8M300 9h5m-2.5-3v6M470 18h9m-4.5-5v10M520 5h3"
        stroke="#ffe8af" stroke-width="1.6"/>
      <path d="M0 71Q33 60 85 73L0 91ZM600 65Q554 62 524 74L600 93Z" fill="#100f26"/>
    </svg>`
}

function readout(lane: Lane, value: number) {
  if (lane === 'duration') return value ? value + '/16' : 'Input'
  if (lane === 'mute') return value ? 'Muted' : 'Open'
  return (value > 0 ? '+' : '') + value
}

// In the preset player each trace spans one cycle. Keep its duration
// visible as the cursor moves, even if another lane has just wrapped.
function trace({ patch }: Face, lane: Lane, count: number, cursor: number) {
  const { min, max } = fields.get(lane + '0')!
  const values = slots.slice(0, count).map(i => patch[lane + i]!)
  const top = (value: number) => 4 + (30 * (max - value)) / (max - min)
  const zero = top(0)
  const width = 320 / count
  return html`
    <div class="nm-caption">
      <strong>${captions[lane]}</strong>
      <span>${cursor < 0 ? '—' : readout(lane, values[cursor]!)} · ${cursor + 1}/${count}</span>
    </div>
    <svg class="nm-trace" viewBox="0 0 320 40" preserveAspectRatio="none" role="img"
      aria-label=${values.map(value => readout(lane, value)).join(', ')}>
      ${values.map((value, i) => {
        const y = top(value)
        const current = cursor === i
        return svg`<g transform="translate(${i * width + 1} 0)" fill="currentColor">
          <rect width=${width - 2} height="40" rx="2" opacity=${current ? 0.3 : 0.08}/>
          <rect x="2" y=${Math.min(y, zero)} width=${width - 6} height=${Math.abs(y - zero)}
            opacity=${current ? 0.9 : 0.55}/>
          <rect x="2" y=${y - 1.5} width=${width - 6} height="3" rx="1" fill=${current ? '#fff' : 'currentColor'}/>
          ${current ? svg`<path d="M0 39H${width - 2}" stroke="white" stroke-width="2"/>` : null}
        </g>`
      })}
    </svg>`
}

function room(state: Face, lane: Lane, i: number, count: number, cursor: number) {
  const key = lane + i
  const { label, min, max, step } = fields.get(key)!
  const value = state.patch[key]!
  const text = readout(lane, value)
  const reading = lane === 'pitch' ? text + ' semitones' : text
  const title = label + ' · ' + reading + (i < count ? '' : ' · Outside cycle')
  const change = (next: number) => state.change({ [key]: next })
  const y = (100 * (max - value)) / (max - min)
  const zero = (100 * max) / (max - min)
  return html`
    <div class="nm-room" data-key=${key} ?data-current=${cursor === i} ?data-spare=${i >= count} title=${title}>
      <span class="nm-number">${counts[i]}</span>
      ${
        lane === 'mute'
          ? toggleButton({ text: value ? '×' : '•', label, pressed: !!value, hint: title }, () =>
              change(1 - value),
            )
          : html`
          <div class="nm-glass" style=${'--stop:' + y + '%;--zero:' + zero + '%'}>
            <i></i>
            ${rangeInput({ label, min, max, step, value, valueText: reading, unit: '', tip: title, change })}
          </div>
          <span class="nm-value">${lane === 'duration' ? value || 'In' : text}</span>`
      }
    </div>`
}

function floor(state: Face, lane: Lane, column: number) {
  const key = lane + 'Length'
  const count = state.patch[key]!
  const { label } = fields.get(key)!
  const cursor = column < 0 ? -1 : column % count
  return html`
    <div class="nm-floor" role="group" aria-label=${label} style=${'--tube:' + paint[lane]}>
      ${
        state.editor
          ? html`
        <div class="nm-caption">
          <strong>${captions[lane]}</strong>
          <label data-key=${key}>Steps ${choiceMenu(html, { label, min: 1, choices: counts }, count, next =>
            state.change({ [key]: next }),
          )}</label>
        </div>
        <div class="nm-rooms">
          ${repeat(
            slots,
            i => i,
            i => room(state, lane, i, count, cursor),
          )}
        </div>`
          : trace(state, lane, count, cursor)
      }
    </div>`
}

export const face: Draw = state => {
  // The self-playing voice follows the song. The editor supplies the track length
  // and the original input attacks, including those the mute lane blocks.
  const { patch, tick, length = 16, notes } = state
  const column = position(patch, tick % Math.max(1, length), notes, state.barSteps)
  return html`
    <div class="nm-building">
      ${waterfront(state, column)}
      ${
        patch.stepSource && !notes?.length
          ? html`<div class="nm-fallback" role="status">Empty track · Pulse rhythm</div>`
          : null
      }
      ${repeat(
        lanes,
        lane => lane,
        lane => floor(state, lane, column),
      )}
    </div>`
}

export const surface: Surface = p => html`
  <section class="nm-motel">
    <style>
      .nm-motel {
        --accent:#ffbe78;--hull:#221933;--light:#ffe6bc;--seam:#93577b;--corner:6px;
        --letter:'Trebuchet MS',system-ui,sans-serif;--legend:bold 12px var(--letter);
        display:grid;grid-template-columns:minmax(0,1fr);gap:7px;padding:6px;
        color:#fff4e7;font:13px/1.25 var(--letter);
        background:radial-gradient(ellipse 66% 134px at 23% 0,#793456,transparent),
          linear-gradient(#271737,#130e26 55%,#251731)
      }
      .nm-marquee {display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:4px 1px 6px}
      .nm-sign {
        flex:1 1 152px;min-width:0;display:flex;align-items:center;justify-content:center;gap:2%;
        transform:skew(-7deg);border:2px solid #ffacc1;border-radius:18px 5px;padding:5px;
        background:#391832;box-shadow:0 0 6px #fa598b,inset 0 0 9px #ff488c94,0 4px #150f28;
        color:#fff0c6;text-shadow:0 1px #fa446c,0 0 7px #ff675d;
        text-align:center;letter-spacing:-.025em;font:italic bold clamp(18px,5.75cqi,35px)/1.1 Georgia,serif
      }
      .nm-sign strong {font:inherit}
      .nm-sign svg {flex:0 0 1.18em;width:1.18em;color:#8ffbe1;filter:drop-shadow(0 0 3px #4ee2c6)}
      .nm-motel .patches {padding-inline:1px}
      .nm-motel .patches button[aria-pressed=true] {background:#ffce90;box-shadow:0 0 8px #ff966066}
      .nm-building {
        container:motel / inline-size;border-radius:8px;background:#0d0a1b;
        padding:3px;box-shadow:inset 0 0 0 1px #6d3867;font:600 12px/1.2 ui-monospace,monospace
      }
      .nm-pool {
        width:100%;display:block;max-height:120px;border-radius:5px 5px 0 0;
        background:linear-gradient(#201345,#ae4073 51%,#ff9678 76%,#181232 77%)
      }
      .nm-floor {
        display:grid;grid-template-columns:minmax(0,1fr);gap:4px 8px;padding:5px 3px;
        background:linear-gradient(90deg,color-mix(in srgb,var(--tube) 9%,transparent),transparent 39%);
        border-top:1px solid #78426988
      }
      .nm-fallback {padding:5px;color:var(--light);text-align:center}
      .nm-trace {display:block;width:100%;height:40px;color:var(--tube)}
      .nm-caption,.nm-caption label {display:flex;align-items:center;gap:4px}
      .nm-caption {flex-wrap:wrap;justify-content:space-between;min-width:0;color:#ecdce7}
      .nm-caption strong {font:700 13px var(--letter);color:var(--tube)}
      .nm-caption :is(select, music-dropdown) {
        padding:2px 5px;min-width:48px;min-height:30px;background:#1c142e;
        border:1px solid color-mix(in srgb,var(--tube) 60%,#231a32);color:#fff5eb;cursor:pointer
      }
      .nm-rooms {
        display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:4px 3px;min-width:0
      }
      .nm-room {
        min-width:0;display:grid;position:relative;text-align:center;
        grid-template-columns:minmax(0,1fr);gap:1px;align-content:center;
        color:#fff5e7;background:color-mix(in srgb,var(--tube) 13%,#141125);
        border-radius:5px 5px 2px 2px;box-shadow:inset 0 0 0 1px #ffffff21;
        font-size:clamp(11px,2.15cqi,13px);letter-spacing:-.04em
      }
      .nm-number {
        color:var(--tube);font-size:11px;line-height:16px;border-radius:5px 5px 0 0;
        background:#0003
      }
      .nm-room[data-spare] {
        --tube:#b8acbf;color:#c6b8ce;background:repeating-linear-gradient(125deg,#20192d 0 3px,#171324 3px 7px)
      }
      .nm-room[data-current] {box-shadow:inset 0 0 0 1.5px var(--tube),0 0 8px color-mix(in srgb,var(--tube) 55%,transparent)}
      .nm-room[data-current] .nm-number {color:#130c26;background:var(--tube)}
      .nm-glass {
        position:relative;height:53px;margin:1px 0;
        background:linear-gradient(#ffffff40,#ffffff40) center var(--zero) / 68% 1px no-repeat,
          linear-gradient(#0b0a19,#0b0a19) center / 5px 100% no-repeat
      }
      .nm-glass i {
        position:absolute;inset:2px 0;pointer-events:none
      }
      .nm-glass i::before {
        content:'';position:absolute;inset:min(var(--stop),var(--zero)) 33% calc(100% - max(var(--stop),var(--zero)));
        background:var(--tube);opacity:.48
      }
      .nm-glass i::after {
        content:'';position:absolute;inset:var(--stop) 16% auto;height:4px;transform:translateY(-50%);
        border-radius:2px;background:var(--tube);box-shadow:0 1px #130d29,0 0 4px var(--tube)
      }
      .nm-value {line-height:18px}
      .nm-glass input[type=range] {
        position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:ns-resize;
        writing-mode:vertical-lr;direction:rtl;touch-action:none
      }
      .nm-motel .nm-glass input[type=range]::-webkit-slider-runnable-track {width:100%;height:100%}
      .nm-motel .nm-glass input[type=range]::-webkit-slider-thumb {margin:0;width:100%;height:4px}
      .nm-motel .nm-glass input[type=range]::-moz-range-thumb {height:4px}
      .nm-building .nm-room:hover {box-shadow:inset 0 0 0 1px #fff}
      .nm-room:focus-within {outline:2px solid white;outline-offset:1px;z-index:1}
      .nm-room button {
        display:grid;place-items:center;width:100%;min-height:34px;padding:0;line-height:1;
        border:none;border-radius:3px;background:transparent;color:var(--tube);font-size:21px
      }
      .nm-room button[aria-pressed=true] {color:#171028;background:var(--tube)}
      .nm-footer {display:flex;align-items:center;gap:8px;padding:5px 1px 0}
      .nm-footer::before {
        content:'';flex:1;height:6px;border-block:1px solid #69e7d1;
        background:radial-gradient(circle,#ffb398 1px,transparent 2px) left center/10px 6px
      }
      .nm-motel .nm-clock .cluster {grid-template-columns:repeat(auto-fit,minmax(min(100%,115px),1fr));gap:4px 7px}
      .nm-controls {--accent:#6ee9d6;--light:#a1fff0;--seam:#417f85}
      @container motel (max-width:225px) {
        .nm-rooms {grid-template-columns:repeat(4,minmax(0,1fr))}
      }
      @container motel (min-width:458px) {
        .nm-rooms {grid-template-columns:repeat(16,minmax(0,1fr))}
      }
      @container motel (min-width:568px) {
        .nm-floor:has(.nm-rooms) {grid-template-columns:99px minmax(0,1fr)}
        .nm-floor:has(.nm-rooms) .nm-caption {flex-direction:column;align-items:flex-start;justify-content:center}
      }
      @media (forced-colors:active) {
        .nm-motel .nm-glass input[type=range] {opacity:1;appearance:auto}
        .nm-room[data-current] .nm-number {text-decoration:underline}
        .nm-room button[aria-pressed=true] {border:2px solid ButtonText}
      }
    </style>
    <div class="nm-marquee">
      <div class="nm-sign">
        <svg viewBox="0 0 48 46" aria-hidden="true">
          <path d="M24 1 27 17 39 9 31 20 47 23 31 26 39 37 27 29 24 45 21 29 9 37 17 26 1 23 17 20 9 9 21 17Z"
            fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>
          <circle cx="24" cy="23" r="3.5" fill="#ffdea1"/>
        </svg>
        ${p.name}
      </div>
      ${p.power}
    </div>
    ${p.programs}
    ${p.notice}
    ${p.art}
    <div class="nm-clock">${p.dials('stepSource advance division reset')}</div>
    <div class="nm-controls">${p.dials('transpose $level')}</div>
    ${p.inlet}
    ${p.performance}
    ${p.outlets}
    <div class="nm-footer">${p.brand}</div>
  </section>`
