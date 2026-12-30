import { html, svg } from 'lit'
import { keyed } from 'lit/directives/keyed.js'
import { rangeInput } from '@waterfallsim/sdk/controls'
import {
  directions,
  lanes,
  modes,
  modulate,
  outputs,
  position,
  randomize,
  slewTicks,
  source,
} from '@waterfallsim/studio/scene/constellation/wetheaven'
import type { Surface } from '@waterfallsim/studio/ui/constellation/surface'
import type { Draw, Face } from '@waterfallsim/studio/ui/constellation/types'

const colors = ['#89e0ff', '#ffbd99', '#bdf5c8']
const letter = (i: number) => 'ABC'[i]!
const percent = (v: number) => Math.round(v * 100) + '%'
const steps = Array.from({ length: 8 }, (_, j) => j)
const rates = Array.from({ length: 16 }, (_, j) => j + 1 + '/16')
const lengths = steps.map(j => j + 1 + (j ? ' steps' : ' step'))

// Three flights in perspective. The lit treads and floating star follow the
// source itself, including weighted choices and direct performance gestures.
function flight(i: number, level: number) {
  const color = colors[i]!
  const height = 116 - 78 * level
  return svg`<g transform=${`translate(${100 + i * 200} 0)`} fill=${color} stroke=${color}>
    <ellipse cy="56" rx="113" ry="91" stroke="none" fill=${`url(#wh-light-${i})`}/>
    <g fill="none">
      <path d="M-31 71V41a31 31 0 0 1 62 0V71M-27 68V41a27 27 0 0 1 54 0V68" opacity=".7"/>
      <path d="M-23 42A23 23 0 0 1 23 42L54 124H-54Z" fill=${color} fill-opacity=".26" stroke="none"/>
      <path d="M-40 41h-9m89 0h9M0 1v13M-25 16l-5-5M25 16l5-5" opacity=".75"/>
      <path d="M-24 41L-68 120M24 41L68 120M-65 67L-91 120M65 67L91 120" opacity=".28"/>
      <ellipse cy="125" rx="93" ry="15" opacity=".28"/>
      <ellipse cy="125" rx="77" ry="10" opacity=".65"/>
    </g>
    ${steps.map(j => {
      const y = 40 + 6 * j + 0.44 * j * j
      const w = 16 + 3 * j + 0.42 * j * j
      const t = Math.min(1, Math.max(0, level * 8 - (7 - j)))
      return svg`<g transform=${`translate(0 ${y})`}>
        <path d=${`M-${w} 0H${w}v14H-${w}Z`} fill="#0a1830" stroke-width=".7"/>
        <path d=${`M-${w} 0H${w}v11H-${w}Z`} stroke="none" opacity=${0.07 + 0.51 * t}/>
        <path d=${`M-${w} 0l4 -4h${w * 2 - 8}l4 4Z`} fill="#fffff2" fill-opacity=${0.1 + 0.88 * t} stroke-width=".85"/>
        <path d=${`M-${w + 8} 0h-7M${w + 8} 0h7`} opacity=${0.25 + 0.75 * t}/>
      </g>`
    })}
    <g transform=${`translate(0 ${height})`}>
      <circle r="21" fill="url(#wh-halo)" stroke="none"/>
      <path d="M0-14Q1-1 11 0Q1 1 0 14Q-1 1-11 0Q-1-1 0-14" fill="white" stroke="#fffceb"/>
    </g>
  </g>`
}

const sky = svg`<defs>
  <linearGradient id="wh-sky" x2="0" y2="1">
    <stop stop-color="#030e20"/><stop offset=".6" stop-color="#253960"/>
    <stop offset=".83" stop-color="#426684"/><stop offset=".84" stop-color="#102642"/><stop offset="1" stop-color="#0a1628"/>
  </linearGradient>
  <radialGradient id="wh-halo"><stop stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
  ${colors.map(
    (color, i) => svg`<radialGradient id=${`wh-light-${i}`}>
    <stop stop-color=${color} stop-opacity=".75"/><stop offset="1" stop-color=${color} stop-opacity="0"/>
  </radialGradient>`,
  )}
</defs>
<rect width="600" height="144" fill="url(#wh-sky)"/>
<path d="M0 70Q27 44 69 91Q98 59 150 77Q164 51 193 62Q209 33 250 75Q314 60 370 90Q408 37 440 79Q502 52 544 90Q590 46 600 59V121H0Z" fill="#a3cffb" opacity=".15"/>
<path d="M0 88Q48 72 72 112Q130 76 159 95Q194 58 221 94Q277 80 322 98Q378 67 391 89Q474 61 501 95Q539 59 581 86L600 79V121H0Z" fill="#0a1f3a" opacity=".7"/>
${Array.from(
  { length: 64 },
  (_, j) => svg`<circle cx=${(j * 137) % 600} cy=${4 + ((j * 43) % 90)}
  fill="#effaff" opacity=${0.26 + (j % 5) * 0.14} r=${j % 6 ? 0.85 : 1.5}/>`,
)}
<path d="M0 121h600M5 130h37m124 2h77m132-6h55m118 5h52M0 139h112m41 0h191m26 0h142m20 0h68"
  stroke="#b8e6ff" opacity=".36"/>`

function select(
  { patch, change }: Face,
  i: number,
  id: string,
  label: string,
  choices: readonly string[],
  min = 0,
) {
  const key = id + i
  return html`<select aria-label=${`Source ${letter(i)} ${label}`} title=${label} data-key=${key}
    @change=${(e: Event) => change({ [key]: Number((e.currentTarget as HTMLSelectElement).value) })}>
    ${choices.map((name, n) => html`<option value=${min + n} .selected=${min + n === patch[key]}>${name}</option>`)}
  </select>`
}

function fader({ patch, change }: Face, key: string, label: string, min: number, valueText: string) {
  return rangeInput({
    label,
    min,
    max: 100,
    step: 1,
    value: patch[key]!,
    valueText,
    unit: '%',
    tip: label,
    change: v => change({ [key]: v }),
  })
}

// Keep native keyboard editing and let one stroke paint adjacent faders.
// A captured stroke stays within its own lane, even above or below the bars.
function paint(e: PointerEvent) {
  const strip = e.currentTarget as HTMLElement
  if (!e.isPrimary) return
  if (e.type === 'pointerdown') {
    if (e.button !== 0 || !(e.target instanceof HTMLInputElement)) return
    e.preventDefault()
    e.target.focus({ preventScroll: true })
    strip.setPointerCapture(e.pointerId)
  } else if (!strip.hasPointerCapture(e.pointerId)) return
  const inputs = strip.querySelectorAll<HTMLInputElement>('input')
  if (!inputs.length) return
  const { left, bottom, height } = inputs[0]!.getBoundingClientRect()
  const { right } = inputs[inputs.length - 1]!.getBoundingClientRect()
  if (!height || right <= left) return
  const index = Math.floor(((e.clientX - left) * inputs.length) / (right - left))
  const input = inputs[Math.max(0, Math.min(inputs.length - 1, index))]!
  const value = Math.max(0, Math.min(100, Math.round(((bottom - e.clientY) * 100) / height)))
  if (value === input.valueAsNumber) return
  input.valueAsNumber = value
  input.dispatchEvent(new Event('input', { bubbles: true, composed: true }))
}

function cells(state: Face, i: number, type: 'step' | 'weight' | 'value') {
  const p = state.patch
  const active = position(p, state.tick, i)
  const sequence = type === 'step'
  const heading = sequence ? 'Step' : type === 'weight' ? 'Weight' : 'Value'
  const indices = sequence ? steps : steps.slice(0, 5)
  const total = type === 'weight' ? indices.reduce((sum, j) => sum + p[`weight${i}_${j}`]!, 0) : 0
  return html`<div class="wh-cells" role="group" @pointerdown=${paint} @pointermove=${paint}
    aria-label=${`Source ${letter(i)} ${heading.toLowerCase()}s`}>
    ${sequence ? null : html`<span>${heading}</span>`}
    ${indices.map(j => {
      const key = `${type}${i}_${j}`
      const value = p[key]!
      const label = `Source ${letter(i)} ${type} ${j + 1}`
      const text =
        type === 'weight'
          ? `${value} · ${total ? Number(((100 * value) / total).toFixed(1)) : 0}% chance`
          : value + '%'
      const outside = sequence && j >= p['length' + i]!
      return html`<div class="wh-cell" data-key=${key} style=${`--fill:${value}%`}
        ?data-lit=${j === active} ?data-outside=${outside} title=${`${label} · ${text}`}>
        <span>${value}</span>
        ${sequence && !state.editor ? null : fader(state, key, label, 0, text)}
      </div>`
    })}
  </div>`
}

function lane(state: Face, i: number) {
  const { patch: p, tick, change } = state
  const mode = p['mode' + i]!
  const name = letter(i)
  const level = source(p, tick, i)
  return html`<section class="wh-lane" style=${`--accent:${colors[i]}`} aria-label=${`Source ${name}`}>
    <div class="wh-switches" data-mode=${mode} data-source=${name}>
      <strong>${name} <span>${percent(level)}</span></strong>
      ${select(state, i, 'mode', 'mode', modes)}
      ${mode === 2 ? null : select(state, i, 'rate', 'step duration', rates, 1)}
      ${
        mode === 0
          ? html`
        ${select(state, i, 'length', 'length', lengths, 1)}
        ${select(state, i, 'direction', 'direction', directions)}`
          : mode === 1
            ? html`<button type="button" aria-label=${`Randomize source ${name} weights`}
          @click=${() => change(randomize(p, i))}>Reroll weights</button>`
            : null
      }
    </div>
    ${keyed(
      mode,
      mode === 0
        ? cells(state, i, 'step')
        : mode === 1
          ? html`<div class="wh-weighted">
          ${cells(state, i, 'value')}${cells(state, i, 'weight')}
          ${position(p, tick, i) < 0 ? html`<span role="status">No weight · neutral at 50%</span>` : null}
        </div>`
          : html`<div class="wh-gesture" aria-hidden="true" style=${`--fill:${percent(level)}`}></div>`,
    )}
  </section>`
}

function time(value: number, tempo?: number) {
  if (value === 0) return '0'
  const ticks = slewTicks(value)
  if (!tempo) return Number(ticks.toFixed(2)) + 't'
  const ms = (ticks * 15000) / tempo
  return ms < 1000 ? Math.round(ms) + 'ms' : Number((ms / 1000).toFixed(2)) + 's'
}

function amount(state: Face, out: number, key: string, name: string, color: string, signed = false) {
  const v = state.patch[key]!
  const edge = key.startsWith('rise') || key.startsWith('fall')
  const value = edge ? time(v, state.tempo) : (signed && v > 0 ? '+' : '') + v + '%'
  const spoken = edge ? (v ? slewTicks(v).toFixed(2) + ' sixteenths' : 'Instant') : value
  const label = `Output ${out + 1} ${name}`
  const neutral = signed || edge ? 0 : 50
  const start = signed ? 50 + Math.min(v, 0) / 2 : 0
  const fill = signed ? Math.abs(v) / 2 : v
  return html`<div class="wh-amount" data-key=${key} ?data-signed=${signed}
    title=${`${label} · ${spoken} · Double-click for ${neutral}${edge ? ' ms' : '%'}`}
    @dblclick=${() => state.change({ [key]: neutral })}
    style=${`--accent:${color};--start:${start}%;--fill:${fill}%`}>
    <span>${value}</span>
    ${fader(state, key, label, signed ? -100 : 0, spoken)}
  </div>`
}

function row(state: Face, out: number) {
  const level = percent(modulate(state.patch, state.tick, out))
  const dest = state.targets[out]?.name || 'Unassigned'
  return html`<div class="wh-row" role="group" aria-label=${`Output ${out + 1} · ${dest}`}>
    <div class="wh-dest" style=${`--fill:${level}`}>
      <b>${out + 1}</b><span title=${dest}>${dest}</span><span>${level}</span>
    </div>
    ${lanes.map(i => amount(state, out, `mix${out}_${i}`, 'mix ' + letter(i), colors[i]!, true))}
    ${amount(state, out, 'offset' + out, 'offset', '#e2ebff')}
    ${amount(state, out, 'rise' + out, 'rise', '#ffe59e')}
    ${amount(state, out, 'fall' + out, 'fall', '#d5c5ff')}
  </div>`
}

export const face: Draw = state => html`
  <div class="wh-sources">
    <svg class="wh-sky" viewBox="0 0 600 144" aria-hidden="true">
      ${sky}
      ${lanes.map(i => flight(i, source(state.patch, state.tick, i)))}
    </svg>
    ${lanes.map(i => lane(state, i))}
  </div>
  <section class="wh-matrix" aria-label="Output mixes">
    <div class="wh-row wh-head">
      <span>Output</span>
      ${lanes.map(i => html`<span style=${`color:${colors[i]}`}>${letter(i)}</span>`)}
      <span>Offset</span><span>Rise</span><span>Fall</span>
    </div>
    ${outputs.map(out => row(state, out))}
  </section>`

export const surface: Surface = p => html`
  <section class="wh-instrument">
    <style>
      .wh-instrument {
        --accent:#89e0ff;--light:#e3f8ff;--seam:#587393;--hull:#11203a;
        --letter:'Trebuchet MS',system-ui,sans-serif;--legend:600 12px var(--letter);
        --digits:600 12px/1.25 ui-monospace,monospace;--corner:5px;
        background:radial-gradient(ellipse at 50% 0,#29456b,transparent 34%),linear-gradient(#091329,#14233d);
        padding:7px;color:#e3f2ff;min-width:0
      }
      .wh-title {display:flex;gap:8px;align-items:center;padding:4px 2px 10px}
      .wh-title .instrument-name {
        flex:1;min-width:0;letter-spacing:-.032em;color:#fff8e1;
        font:italic bold clamp(21px,5.8cqi,36px)/1.08 Georgia,serif;
        text-shadow:0 2px #15223e,0 0 16px #94cfff75
      }
      .wh-title .instrument-name::after {
        content:'';display:block;height:1px;margin-top:5px;
        background:linear-gradient(90deg,#89e0ff,#ffbd99,#bdf5c8,transparent)
      }
      .wh-gestures {margin:6px 0;padding:3px 0}
      .wh-gestures .channel {border-bottom:2px solid #47617c}
      .wh-instrument:has([data-source="A"][data-mode="2"]) .wh-gestures .channel:nth-child(1),
      .wh-instrument:has([data-source="B"][data-mode="2"]) .wh-gestures .channel:nth-child(2),
      .wh-instrument:has([data-source="C"][data-mode="2"]) .wh-gestures .channel:nth-child(3) {
        border-color:var(--accent);box-shadow:0 4px 7px -5px var(--accent)
      }
      .wh-gestures .channel:nth-child(2) {--accent:#ffbd99;--light:#ffdfc0}
      .wh-gestures .channel:nth-child(3) {--accent:#bdf5c8;--light:#d4ffdd}
      .wh-sources {background:#0a182d;border:1px solid #415879;border-radius:9px 9px 0 0;overflow:hidden}
      .wh-sky {display:block;width:100%}
      .wh-lane {
        display:grid;grid-template-columns:203px minmax(0,1fr);align-items:center;gap:9px;
        border-top:1px solid #3a5272;padding:7px;
        background:linear-gradient(108deg,color-mix(in srgb,var(--accent) 10%,transparent),transparent 60%)
      }
      .wh-switches {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px;align-items:center}
      .wh-switches strong {
        display:flex;align-items:center;justify-content:space-between;gap:3px;padding:0 6px;
        color:var(--accent);font:bold 20px/1 Georgia,serif
      }
      .wh-switches strong span {font:var(--digits)}
      .wh-switches :is(select,button) {
        width:100%;font:var(--legend);color:#ecf5ff;background:#0c1a2f;
        border-color:#556d8b;min-height:32px;padding:3px 2px
      }
      .wh-switches :is(select,button):hover {border-color:var(--accent)}
      .wh-switches button {grid-column:1/-1;color:var(--accent);background:#172b45}
      .wh-switches[data-mode="0"] strong {grid-column:1/-1}
      .wh-switches[data-mode="1"] > :nth-child(2) {grid-column:2;grid-row:1}
      .wh-switches[data-mode="1"] > :nth-child(3) {grid-column:1;grid-row:2}
      .wh-switches[data-mode="1"] button {grid-column:2;grid-row:2}
      .wh-gesture {
        height:22px;box-shadow:inset 0 1px 2px #030915;border:2px solid #071122;border-radius:4px;
        background:repeating-linear-gradient(90deg,transparent 0 calc(5% - 3px),#091629 calc(5% - 3px) 5%),
          linear-gradient(90deg,var(--accent) var(--fill),#213450 var(--fill))
      }
      .wh-weighted {display:grid;gap:4px;min-width:0;color:var(--accent);font:var(--legend)}
      .wh-cells {display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:3px;align-items:center}
      .wh-weighted .wh-cells {grid-template-columns:45px repeat(5,minmax(0,1fr))}
      .wh-cell,.wh-amount {
        position:relative;display:grid;place-items:center;border-radius:3px;color:var(--accent);
        background:#040d1e;box-shadow:inset 0 0 0 1px #415371;min-width:0;isolation:isolate;
        font:var(--digits);font-size:clamp(11px,2.3cqi,13px)
      }
      .wh-cell {height:89px;align-items:end;padding-bottom:4px;user-select:none}
      .wh-cell span {text-shadow:0 1px 2px #071223}
      .wh-weighted .wh-cell {height:40px}
      .wh-cell::before {
        position:absolute;content:'';bottom:1px;inset-inline:1px;border-radius:2px;
        height:clamp(2px,var(--fill),calc(100% - 2px));z-index:-1;
        box-shadow:inset 0 3px var(--accent);
        background:linear-gradient(color-mix(in srgb,var(--accent) 49%,#091423),#13243a)
      }
      .wh-cell[data-lit] {box-shadow:inset 0 0 0 2px var(--accent),0 0 9px color-mix(in srgb,var(--accent) 34%,transparent)}
      .wh-cell[data-lit] span {text-shadow:none;color:#08172b;background:var(--accent);padding:0 2px;border-radius:2px}
      .wh-cell[data-outside]::before {opacity:.25}
      .wh-cell[data-outside] {color:#b2bfd8;background:repeating-linear-gradient(135deg,#091424 0 5px,#18263c 5px 6px)}
      .wh-matrix {padding:6px;border:1px solid #415879;border-top:0;background:#0b1428}
      .wh-row {
        display:grid;align-items:center;gap:4px;grid-template-columns:minmax(118px,2fr) repeat(6,minmax(0,1fr));
        font:var(--legend);text-align:center
      }
      .wh-row+.wh-row {margin-top:4px}
      .wh-head span:first-child {text-align:left;padding-left:4px}
      .wh-dest {
        position:relative;display:flex;align-items:center;gap:4px;height:34px;padding:0 4px;
        font:var(--digits);font-size:11px;color:#e6f9ff;min-width:0
      }
      .wh-dest b {color:var(--accent);font:700 15px Georgia,serif}
      .wh-dest span:first-of-type {
        flex:1;text-align:left;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;
        color:#d5e3f4;font:11px var(--letter)
      }
      .wh-dest::after {
        content:'';position:absolute;inset:auto 3px 1px;height:2px;
        background:linear-gradient(90deg,var(--accent) var(--fill),#344660 var(--fill))
      }
      .wh-amount {height:34px;padding-bottom:5px}
      .wh-amount::before {
        content:'';position:absolute;inset:auto 3px 4px;height:4px;border-radius:1px;
        background:linear-gradient(90deg,#344660 var(--start),var(--accent) var(--start) calc(var(--start) + var(--fill)),#344660 0)
      }
      .wh-amount[data-signed]::after {content:'';position:absolute;bottom:3px;left:50%;height:6px;border-left:1px solid #d8e2f4}
      .wh-instrument :is(.wh-cell,.wh-amount) input[type=range] {
        position:absolute;inset:0;margin:0;width:100%;height:100%;opacity:0;cursor:ew-resize;
        touch-action:pan-y;z-index:1
      }
      .wh-instrument .wh-cell input[type=range] {writing-mode:vertical-lr;direction:rtl;cursor:ns-resize;touch-action:none}
      .wh-instrument .wh-cell input[type=range]::-webkit-slider-runnable-track {height:auto;width:8px}
      .wh-instrument .wh-cell input[type=range]::-webkit-slider-thumb {height:5px;width:8px;margin:0}
      .wh-instrument .wh-amount input[type=range]::-webkit-slider-thumb {width:5px}
      .wh-instrument :is(.wh-cell,.wh-amount):focus-within {outline:2px solid white;outline-offset:-2px}
      .wh-instrument :is(.wh-cell:has(input),.wh-amount):hover {background:#25364f}
      .wh-footer {display:flex;gap:12px;align-items:center;background:#0c1728;padding:6px;margin:7px 0}
      .wh-instrument .sockets {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px 10px}
      @container (min-width:624px) {
        .wh-instrument .sockets {grid-template-columns:repeat(4,minmax(0,1fr))}
      }
      @container (max-width:360px) {
        .wh-instrument .sockets {grid-template-columns:minmax(0,1fr)}
      }
      .wh-footer>div {min-width:0;flex:1}
      .wh-footer .channel:first-child {--accent:#ffdc9c;--light:#ffebc9}
      @container (max-width:500px) {
        .wh-lane {grid-template-columns:minmax(0,1fr);gap:6px}
        .wh-switches {grid-template-columns:repeat(3,minmax(0,1fr))}
        .wh-switches[data-mode="0"] strong {grid-column:auto}
        .wh-switches[data-mode="0"] :nth-child(5) {grid-column:2/-1}
        .wh-switches[data-mode="1"] > :nth-child(3) {grid-column:3;grid-row:1}
        .wh-switches[data-mode="1"] button {grid-column:1/-1}
        .wh-switches[data-mode="2"] select {grid-column:2/-1}
        .wh-row {grid-template-columns:repeat(6,minmax(0,1fr));gap:2px;font-size:11px}
        .wh-head span:first-child {display:none}
        .wh-dest {grid-column:1/-1;height:27px}
        .wh-amount {font-size:11px}
        .wh-footer {display:grid;gap:6px}
      }
      @container (max-width:345px) {
        .wh-switches {grid-template-columns:repeat(2,minmax(0,1fr))}
        .wh-switches[data-mode="0"] strong {grid-column:1/-1}
        .wh-switches[data-mode="0"] :nth-child(5) {grid-column:auto}
        .wh-switches[data-mode="1"] > :nth-child(3) {grid-column:1;grid-row:2}
        .wh-switches[data-mode="1"] button {grid-column:2}
        .wh-cells {gap:2px}
        .wh-lane,.wh-matrix {padding:5px}
      }
      @media (forced-colors:active) {
        .wh-instrument :is(.wh-cell,.wh-amount) input[type=range] {opacity:1}
      }
    </style>
    <div class="wh-title">${p.name}${p.power}</div>
    ${p.programs}${p.inlet}${p.notice}
    <div class="wh-gestures">${p.dials('gesture0 gesture1 gesture2')}</div>
    ${p.art}
    <div class="wh-footer"><div>${p.dials('seed $level')}</div>${p.brand}</div>
    ${p.outlets}${p.performance}
  </section>`
