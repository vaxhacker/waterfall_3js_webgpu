import { choiceMenu } from '@waterfallmusic/sdk/choice'
import { illustratedDial } from '@waterfallmusic/sdk/illustrated'
import { waveDials } from '@waterfallmusic/sdk/devices/one-model'
import type { Patch } from '@waterfallmusic/sdk/devices/types'
import { rangeInput, toggleButton } from '@waterfallsim/sdk/controls'
import { css, html, type TemplateResult } from 'lit'

const fields = new Map(waveDials.map(d => [d.key, d]))
function field(key: string) {
  const dial = fields.get(key)
  if (!dial) throw new RangeError(`Unknown modulation control ${key}`)
  return dial
}

const shapes = ['Sine', 'Triangle', 'Saw', 'Square', 'Sample & hold']
const divisions = ['1/32', '1/16', '1/8', '1/4', '1/2', '1 bar', '2 bars', '4 bars']
export const modulationSources = [
  'Off',
  'LFO 1',
  'LFO 2',
  'Filter env',
  'Pitch env',
  'FM env',
  'Velocity',
  'Key',
  'Mod wheel',
  'Pressure',
  'Random',
  'Slide',
]
const targets = ['Cutoff', 'Pitch', 'Wave position', 'FM amount', 'Volume', 'Pan', 'Resonance', 'Drive']

// Shape previews use a fixed phase window. Sample & hold illustrates the
// steps without generating new random values when a control is dragged.
const traces = [
  'M0 0 C8 -29 16 -29 24 0 S40 29 48 0 S64 -29 72 0 S88 29 96 0 S112 -29 120 0 S136 29 144 0',
  'M0 0 L12 -22 36 22 60 -22 84 22 108 -22 132 22 144 0',
  'M0 0 L24 -22 V22 L72 -22 V22 L120 -22 V22 L144 0',
  'M0 -22 H24 V22 H48 V-22 H72 V22 H96 V-22 H120 V22 H144',
  'M0 8 H18 V-18 H36 V-6 H54 V13 H72 V4 H90 V-22 H108 V18 H126 V-11 H144',
]

function scope(name: string, shape: number, depth: number) {
  const trace = depth ? traces[shape] : 'M0 0H144'
  return html`<svg class="ow-lfo-scope" viewBox="0 -30 144 60" preserveAspectRatio="none"
    role="img" aria-label=${`${name} ${shapes[shape]} at ${depth}% depth`}>
    <path d="M0 0H144 M72 -30V30" stroke="currentColor" opacity=".22" fill="none"></path>
    <path d=${trace} stroke="currentColor" opacity=".26" stroke-dasharray="2 3" fill="none"></path>
    <g transform=${`scale(1 ${depth / 100 || 1})`} fill="none" stroke="currentColor" stroke-linejoin="round">
      <path d=${trace} opacity=".13" stroke-width="6" vector-effect="non-scaling-stroke"></path>
      <path d=${trace} stroke-width="1.7" vector-effect="non-scaling-stroke"></path>
    </g>
  </svg>`
}

export function modulationPanel(p: Patch, change: (patch: Patch) => void): TemplateResult {
  const value = (key: string) => p[key] ?? field(key).value
  const set = (key: string, next: number) => {
    if (value(key) !== next) change({ [key]: next })
  }
  const choice = (key: string, names: string[], hint?: string) =>
    illustratedDial({ key, label: field(key).label, choices: names }, value(key), next => set(key, next)) ??
    choiceMenu(html, { label: field(key).label, setting: key, hint, choices: names }, value(key), next =>
      set(key, next),
    )

  const slider = (key: string, text: string, unit: string, tip: string) => {
    const { min, max, step, label } = field(key)
    const v = value(key)
    const progress = ((v - min) * 100) / (max - min)
    const sign = min < 0 && v > 0 ? '+' : ''
    const readout =
      unit === 'ms' && v >= 1000 ? `${v / 1000} s` : sign + v + (unit === '%' ? '%' : ` ${unit}`)
    return html`<label class="ow-slider" data-field=${key} title=${tip} style=${`--progress:${progress}%`}>
      <span>${text}</span><b aria-hidden="true">${readout}</b>
      ${rangeInput({ label, value: v, min, max, step, unit, tip, change: n => set(key, n) })}
    </label>`
  }

  const lfo = (n: number) => {
    const prefix = `lfo${n}`
    const title = `LFO ${n}`
    const toggle = (text: string, hint: string) => {
      const key = prefix + text
      const pressed = !!value(key)
      return toggleButton({ setting: key, text, label: field(key).label, hint, pressed }, () =>
        set(key, pressed ? 0 : 1),
      )
    }
    return html`<section data-lfo=${n} aria-label=${title}>
      <div class="ow-lfo-head">
        <h4>${title}</h4>
        ${choice(`${prefix}Shape`, shapes)}
      </div>
      ${scope(title, value(`${prefix}Shape`), value(`${prefix}Depth`))}
      <div class="ow-lfo-switches">
        ${toggle('Sync', 'Follow the transport subdivision')}
        ${toggle('Retrig', 'Restart the cycle at each note')}
      </div>
      ${
        value(`${prefix}Sync`)
          ? html`<label class="ow-lfo-time">Division
            ${choice(`${prefix}Division`, divisions, 'Length of one cycle in 4/4')}
          </label>`
          : slider(`${prefix}Rate`, 'Rate', 'Hz', 'Cycles per second')
      }
      ${slider(`${prefix}Depth`, 'Depth', '%', 'Scale this LFO in every route')}
      ${slider(`${prefix}Fade`, 'Fade', 'ms', 'Time to reach full depth')}
    </section>`
  }

  const route = (n: number) => {
    const prefix = `route${n}`
    const title = `Route ${n}`
    const source = value(`${prefix}Source`)
    const depth = value(`${prefix}Depth`)
    return html`<div data-route=${n} data-source=${source} ?data-negative=${depth < 0}
      class="ow-mod-row" role="group" aria-label=${title}>
      <b aria-hidden="true">${n}</b>
      ${choice(`${prefix}Source`, modulationSources, 'Off bypasses the route. Random chooses a value per note. Slide follows note timbre or CC74, centered at 64.')}
      ${choice(`${prefix}Target`, targets)}
      ${slider(`${prefix}Depth`, 'Depth', '%', 'Negative depth reverses the modulation')}
    </div>`
  }

  return html`<div class="ow-mod">
    <div class="ow-mod-layout">
      <div class="ow-lfos">${lfo(1)}${lfo(2)}</div>
      <section class="ow-matrix" aria-label="Modulation matrix">
        <div class="ow-mod-head">
          <h4>Modulation</h4>
          ${slider('modAmount', 'Amount', '%', 'Scale all six modulation routes')}
        </div>
        <div class="ow-mod-row ow-mod-columns" aria-hidden="true">
          <span></span><span>Source</span><span>Target</span><span>Depth</span>
        </div>
        ${[1, 2, 3, 4, 5, 6].map(route)}
      </section>
    </div>
  </div>`
}

export const modulationStyles = css`
  .ow-mod {
    --ice: #79e5fa;
    --iris: #c2a5ff;
    --amber: #ffb979;
    min-width: 0;
    margin-top: 8px;
    border-top: 1px solid var(--ow-line);
    padding-top: 9px;
  }
  .ow-mod .ow-mod-layout, .ow-mod .ow-lfos {
    display: grid;
    gap: 8px;
    grid-template-columns: minmax(0, .88fr) minmax(0, 1.12fr);
  }
  .ow-mod .ow-lfos {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .ow-mod section {
    background: #102b30;
    border: 1px solid var(--ow-line);
    border-radius: 6px;
    min-width: 0;
    padding: 7px;
    --ow-fill: var(--ow-mint);
  }
  .ow-mod h4 {
    margin: 0;
    color: var(--ow-fill);
    font: 700 12px/18px var(--ow-mono);
    white-space: nowrap;
    letter-spacing: .05em;
    text-transform: uppercase;
  }
  .ow-mod :is(select, music-dropdown) {
    color: #e7f5ed;
    font: 550 12px/1.2 system-ui, sans-serif;
    background-color: #0a2227;
    width: 100%;
    padding: 3px 2px;
    min-height: 29px;
    min-width: 0;
  }
  .ow-mod :is(select, music-dropdown):hover { border-color: var(--ow-fill) }
  .ow-mod [data-lfo] { display: grid; grid-template-columns: minmax(0, 1fr); gap: 5px; align-items: center }
  .ow-mod [data-lfo="1"], .ow-mod [data-source="1"] { --ow-fill: var(--ice) }
  .ow-mod [data-lfo="2"], .ow-mod [data-source="2"] { --ow-fill: var(--iris) }
  .ow-mod .ow-lfo-head, .ow-mod .ow-lfo-switches, .ow-mod .ow-lfo-time {
    display: flex;
    align-items: center;
    gap: 4px;
  }
  .ow-mod .ow-lfo-time { min-height: 39px; justify-content: space-between; font: inherit }
  .ow-mod .ow-lfo-switches button {
    flex: 1 1 auto;
    font-size: 11px;
    min-height: 29px;
    padding: 4px 3px;
  }
  .ow-mod .ow-lfo-switches button[aria-pressed=true] {
    background: var(--ow-fill);
    border-color: var(--ow-fill);
    color: var(--ow-ink);
  }
  .ow-mod svg.ow-lfo-scope {
    display: block;
    width: 100%;
    min-width: 0;
    height: 58px;
    color: var(--ow-fill);
    border: 1px solid #345157;
    border-radius: 4px;
    background:
      linear-gradient(to right, #6eaeae22 1px, transparent 1px) center / 8.3333% 100%,
      linear-gradient(#6eaeae22 1px, transparent 1px) center / 100% 25%,
      #061b20;
    box-shadow: inset 0 2px 5px #0005;
  }
  .ow-mod .ow-matrix {
    display: grid;
    gap: 4px;
    grid-template-columns: minmax(0, 1fr);
    align-items: center;
  }
  .ow-mod .ow-mod-head {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    gap: 14px;
    align-items: center;
  }
  .ow-mod .ow-mod-row {
    display: grid;
    grid-template-columns: 14px minmax(0, .95fr) minmax(0, 1.08fr) minmax(0, 1.2fr);
    gap: 5px;
    align-items: center;
  }
  .ow-mod .ow-mod-columns {
    color: #b2ceca;
    font: 600 10px/1.5 var(--ow-mono);
    text-transform: uppercase;
    letter-spacing: .07em;
  }
  .ow-mod .ow-mod-row > b { color: var(--ow-fill); text-align: center; font: 600 11px var(--ow-mono) }
  .ow-mod [data-source="0"] { --ow-fill: #9fb9b6 }
  .ow-mod [data-source="0"] :is(select, music-dropdown) { color: #b1c6c3 }
  .ow-mod [data-source]:not([data-source="0"]) :is(select, music-dropdown):first-of-type { color: var(--ow-fill) }
  .ow-mod .ow-slider { color: #cee2dc; font-family: system-ui, sans-serif }
  .ow-mod .ow-mod-row .ow-slider { grid-template-columns: minmax(0, 1fr) 40px; align-items: center }
  .ow-mod .ow-mod-row .ow-slider span { display: none }
  .ow-mod .ow-mod-row .ow-slider b { text-align: right }
  .ow-mod [data-negative] .ow-slider { --ow-fill: var(--amber) }
  .ow-mod .ow-mod-row input[type=range] {
    grid-column: 1;
    grid-row: 1;
    min-height: 28px;
    background:
      linear-gradient(#d3e8de 0 0) center / 1px 11px no-repeat,
      linear-gradient(to right, #476461 min(50%, var(--progress)), currentColor 0,
        currentColor max(50%, var(--progress)), #476461 0) center / 100% 3px no-repeat;
  }
  @container wave (max-width: 691px) {
    .ow-mod .ow-mod-layout { grid-template-columns: minmax(0, 1fr) }
  }
  /* Above the stack breakpoint, the LFO pair occupies 44% of the row after the gap. */
  @container wave (width <= 348px) or (691px < width <= 799px) {
    .ow-mod .ow-lfo-head { display: grid; grid-template-columns: minmax(0, 1fr) }
    .ow-mod [data-lfo] { padding: 5px }
    .ow-mod [data-lfo] :is(select, music-dropdown), .ow-mod .ow-lfo-time { font-size: 11px }
    .ow-mod .ow-lfo-time { display: grid; gap: 0 }
  }
  @container wave (max-width: 247px) {
    .ow-mod .ow-lfo-switches { flex-wrap: wrap }
    .ow-mod .ow-slider { grid-template-columns: minmax(0, 1fr) }
  }
  @container wave (max-width: 366px) {
    .ow-mod .ow-mod-row { grid-template-columns: 13px repeat(2, minmax(0, 1fr)); gap: 0 5px }
    .ow-mod .ow-mod-columns span:last-child { display: none }
    .ow-mod .ow-mod-row .ow-slider { grid-column: 2/-1; grid-template-columns: auto minmax(0, 1fr) 40px }
    .ow-mod .ow-mod-row .ow-slider span { display: block; font-size: 11px }
    .ow-mod .ow-mod-row input[type=range] { grid-column: 2 }
    .ow-mod .ow-mod-head { gap: 8px }
    .ow-mod :is(select, music-dropdown) { font-size: 11px }
  }
  @media (pointer: coarse) {
    .ow-mod :is(select, music-dropdown), .ow-mod .ow-lfo-switches button { min-height: 38px }
  }
`
