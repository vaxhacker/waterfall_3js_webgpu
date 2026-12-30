import { css, html, nothing, type TemplateResult } from 'lit'
import { rangeInput, toggleButton } from '@waterfallsim/sdk/controls'
import { waveDials } from '@waterfallmusic/sdk/devices/one-model'
import { curve } from '@waterfallmusic/sdk/devices/one-mod'
import type { Dial, Patch } from '@waterfallmusic/sdk/devices/types'

const cards = [
  { id: 'amp', title: 'Amp', accent: '#97eccd' },
  { id: 'filter', title: 'Filter', accent: '#ffcf68' },
  { id: 'pitch', title: 'Pitch', accent: '#8dd5ff' },
  { id: 'fm', title: 'FM', accent: '#ffa18b' },
] as const
const levels = ['Initial', 'Peak', 'End'] as const
const stages = ['Attack', 'Decay', 'Sustain', 'Release'] as const
const dials = new Map(waveDials.map(d => [d.key, d]))
const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x))

// A logarithmic time scale keeps short transients editable. Sustain has no
// fixed duration, so its right edge anchors the start of release.
function timeAxis(dial: Dial, origin: number, span: number) {
  const scale = Math.log1p((dial.max - dial.min) / 12)
  return {
    x: (ms: number) => origin + (span * Math.log1p((ms - dial.min) / 12)) / scale,
    ms: (x: number) => dial.min + 12 * Math.expm1(scale * clamp((x - origin) / span, 0, 1)),
  }
}

function snapped(d: Dial, value: number) {
  return clamp(d.min + d.step * Math.round((value - d.min) / d.step), d.min, d.max)
}

type Point = { x: number; y: number }
function segment(from: Point, to: Point, shape: number) {
  let path = ''
  for (let i = 1; i <= 32; i++) {
    const t = i / 32
    const x = from.x + (to.x - from.x) * t
    const y = from.y + (to.y - from.y) * curve(t, shape)
    path += `L${x.toFixed(2)} ${y.toFixed(2)}`
  }
  return path
}

type Change = (patch: Patch) => void
function card({ id, title, accent }: (typeof cards)[number], p: Patch, change: Change) {
  const field = (part: string) => {
    const key = id === 'amp' && part !== 'Curve' ? part.toLowerCase() : id + part
    return dials.get(key)!
  }
  const name = (part: string) => (id === 'amp' ? part : title + ' ' + part.toLowerCase())
  const value = (d: Dial) => p[d.key] ?? d.value
  const enabled = id === 'amp' || !!value(field('Env'))
  const amount = id === 'filter' || id === 'pitch'
  const attack = field('Attack')
  const decay = field('Decay')
  const sustain = field('Sustain')
  const release = field('Release')
  const bend = value(field('Curve'))
  const attackAxis = timeAxis(attack, 14, 39)
  const pitch = id === 'pitch'
  const looping = pitch && !!value(field('Loop'))
  const levelY = (part: string) => 91 - 0.82 * value(field(part))
  const base = { x: 5, y: pitch ? levelY('Initial') : 91 }
  const a = { x: attackAxis.x(value(attack)), y: pitch ? levelY('Peak') : 9 }
  const decayAxis = timeAxis(decay, a.x + 19, 44)
  const d = { x: decayAxis.x(value(decay)), y: 91 - 0.82 * value(sustain) }
  const s = { x: 135, y: d.y }
  const releaseAxis = timeAxis(release, s.x + 17, 39)
  const r = { x: releaseAxis.x(value(release)), y: pitch ? levelY('End') : 91 }
  const points = [a, d, s, r]
  // The sustain area shows a second attack and decay when pitch repeats.
  // Keep the primary handles on the same axes when switching loop modes.
  const instant = pitch && value(attack) === 0
  const rise = instant ? `V${a.y}H${a.x}` : segment(base, a, bend)
  let held = `L${s.x} ${s.y}`
  if (looping) {
    const reset = { x: d.x, y: base.y }
    const peak = { x: d.x + ((a.x - base.x) * (s.x - d.x)) / (d.x - base.x), y: a.y }
    held = instant
      ? `V${a.y}${segment({ x: d.x, y: a.y }, s, bend)}`
      : `V${reset.y}${segment(reset, peak, bend)}${segment(peak, s, bend)}`
  }
  const path = `M5 ${base.y}${rise}${segment(a, d, bend)}${held}${segment(s, r, bend)}`
  const gradient = 'ow-fill-' + id

  // Keep capture on the plot, so a moving handle and a re-render cannot
  // change the selected stage. Preserve the grab offset on small handles.
  const drag = (e: PointerEvent) => {
    const plot = e.currentTarget as HTMLElement
    if (!e.isPrimary || plot.closest('fieldset:disabled')) return
    if (e.type !== 'pointerdown' && !plot.hasPointerCapture(e.pointerId)) return
    const rect = plot.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    const x = ((e.clientX - rect.left) * 200) / rect.width
    const y = ((e.clientY - rect.top) * 100) / rect.height
    if (e.type === 'pointerdown') {
      if (e.button !== 0) return
      const nearest = points.map(pt =>
        Math.hypot(((x - pt.x) * rect.width) / 200, ((y - pt.y) * rect.height) / 100),
      )
      const index = nearest.indexOf(Math.min(...nearest))
      const handle = points[index]!
      plot.dataset.point = stages[index]!
      plot.dataset.dx = String(x - handle.x)
      plot.dataset.dy = String(y - handle.y)
      plot.setPointerCapture(e.pointerId)
      e.preventDefault()
      return
    }
    const t = x - Number(plot.dataset.dx)
    const height = (91 - y + Number(plot.dataset.dy)) / 0.82
    const changes: Patch = {}
    // Send a stable pair of keys for the diagonal handle so undo groups
    // both axes even when one stops moving before the other.
    let moved = false
    const set = (dial: Dial, next: number) => {
      const n = snapped(dial, next)
      if (value(dial) !== n) moved = true
      changes[dial.key] = n
    }
    switch (plot.dataset.point) {
      case 'Attack':
        set(attack, attackAxis.ms(t))
        break
      case 'Decay':
        set(decay, decayAxis.ms(t))
        set(sustain, height)
        break
      case 'Sustain':
        set(sustain, height)
        break
      case 'Release':
        set(release, releaseAxis.ms(t))
        break
    }
    if (moved) change(changes)
  }

  const numeric = (stage: (typeof stages)[number] | (typeof levels)[number]) => {
    const d = field(stage)
    const label = name(stage)
    const level = stage === 'Initial' || stage === 'Peak' || stage === 'End'
    const unit = stage === 'Sustain' || level ? '%' : 'ms'
    const commit = (e: Event) => {
      const input = e.currentTarget as HTMLInputElement
      if (e.type === 'input' && !input.validity.valid) return
      const entered = input.valueAsNumber
      const next = Number.isFinite(entered) ? snapped(d, entered) : value(d)
      if (e.type === 'change') input.value = String(next)
      if (next !== value(d)) change({ [d.key]: next })
    }
    return html`<label title=${label + ' (' + unit + ')'}>
      <span>${level ? stage : html`${stage[0]}<small>${unit}</small>`}</span>
      <input type="number" required inputmode="numeric" aria-label=${label}
        aria-description=${unit === 'ms' ? 'Milliseconds' : 'Percent'}
        min=${d.min} max=${d.max} step=${d.step} .value=${String(value(d))}
        @input=${commit} @change=${commit}
        @keydown=${(e: KeyboardEvent) => {
          if (e.key === 'Enter') {
            e.preventDefault()
            ;(e.currentTarget as HTMLInputElement).blur()
          }
        }}>
    </label>`
  }
  const slider = (part: 'Curve' | 'Amount') => {
    const d = field(part)
    const n = value(d)
    const unit = part === 'Amount' ? 'st' : '%'
    const tip = part === 'Amount' ? title + ' modulation in semitones' : 'Shape of the envelope segments'
    return html`<label class="ow-env-slider" title=${tip}>
      <span>${part}</span>
      ${rangeInput({ ...d, value: n, unit, tip, change: v => change({ [d.key]: v }) })}
      <b>${n > 0 ? '+' : ''}${n}${unit}</b>
    </label>`
  }
  return html`<div class="ow-env" data-env=${id} role="group" aria-label=${title + ' envelope editor'}
    style=${'--env-accent:' + accent}>
    <div class="ow-env-head">
      <span>${title}</span>
      ${
        id === 'amp'
          ? html`<small>Level</small>`
          : toggleButton(
              {
                text: enabled ? 'On' : 'Off',
                label: title + ' envelope',
                setting: id + 'Env',
                pressed: enabled,
              },
              () => change({ [id + 'Env']: enabled ? 0 : 1 }),
            )
      }
    </div>
    <div class="ow-env-graph" role="img" aria-label=${title + ' envelope shape'}
      @pointerdown=${drag} @pointermove=${drag} @pointerup=${drag}>
      <svg viewBox="0 0 200 100" preserveAspectRatio="none" aria-hidden="true">
        <defs><linearGradient id=${gradient} x1="0" y1="0" x2="0" y2="1">
          <stop stop-color="currentColor" stop-opacity=".42"></stop>
          <stop offset="1" stop-color="currentColor" stop-opacity=".04"></stop>
        </linearGradient></defs>
        <path d=${path + (pitch ? 'V91H5Z' : 'Z')} fill=${'url(#' + gradient + ')'}></path>
        <path d=${'M' + s.x + ' 6V94'} stroke="currentColor" stroke-dasharray="3 4" opacity=".5"></path>
        <path d=${path} stroke="currentColor" stroke-width="1.65" vector-effect="non-scaling-stroke" fill="none"></path>
      </svg>
      ${points.map(
        (pt, index) => html`<i data-stage=${stages[index]} title=${name(stages[index]!)}
        style=${'left:' + pt.x / 2 + '%;top:' + pt.y + '%'}></i>`,
      )}
    </div>
    <div class="ow-env-values">${stages.map(numeric)}</div>
    <div class="ow-env-shape">${slider('Curve')}${amount ? slider('Amount') : nothing}</div>
    ${
      pitch
        ? html`<div class="ow-env-values ow-env-levels" role="group" aria-label="Pitch levels in percent">
      ${levels.map(numeric)}
      <div class="ow-env-loop">
        <span>Loop</span>
        ${toggleButton(
          {
            text: looping ? 'On' : 'Off',
            label: 'Pitch loop',
            setting: 'pitchLoop',
            pressed: looping,
            hint: 'Repeat attack and decay from the initial level until key release',
          },
          () => change({ pitchLoop: looping ? 0 : 1 }),
        )}
      </div>
    </div>`
        : nothing
    }
  </div>`
}

export function envelopes(p: Patch, change: Change): TemplateResult {
  return html`<div class="ow-envs"><div class="ow-env-grid">${cards.map(c => card(c, p, change))}</div></div>`
}

export const envelopeStyles = css`
  .ow-envs {
    margin: 7px 0;
    min-width: 0;
    font: 600 12px/1.2 system-ui, sans-serif;
  }
  .ow-env-grid {
    display: grid;
    grid-template-columns: repeat(4,minmax(0,1fr));
    gap: 7px;
  }
  .ow-env {
    min-width: 0;
    color: var(--env-accent);
    background: linear-gradient(#163337,#102a2e);
    border: 1px solid #355656;
    padding: 5px 7px;
    border-radius: 6px;
    box-shadow: inset 0 1px #ffffff0a;
  }
  .ow-env-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    height: 24px;
    margin-bottom: 5px;
  }
  .ow-env-head span {
    font-size: 11px;
    font-weight: 750;
    letter-spacing: .1em;
    text-transform: uppercase;
  }
  .ow-env-head small { font-size: 10px; letter-spacing: .04em; color: #bad1cc }
  .ow-env .ow-env-head button {
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    gap: 5px;
    width: 46px;
    min-height: 24px;
    padding: 2px;
    font: 650 11px/1 system-ui, sans-serif;
    border: 1px solid #476766;
    background: #0d2224;
    border-radius: 4px;
    color: #c1d4d0;
    box-shadow: none;
  }
  .ow-env .ow-env-head button::before {
    content: '';
    width: 6px;
    height: 6px;
    background: #62817c;
    border-radius: 50%;
  }
  .ow-env .ow-env-head button[aria-pressed=true] {
    color: #0c2221;
    border-color: var(--env-accent);
    background: var(--env-accent);
  }
  .ow-env .ow-env-head button[aria-pressed=true]::before { background: currentColor }
  .ow-env .ow-env-head button:hover { border-color: var(--env-accent) }
  .ow-env-graph {
    position: relative;
    isolation: isolate;
    height: clamp(74px,45cqi,108px);
    background:
      linear-gradient(to right,#284b4c88 1px,transparent 1px) 0 0 / 12.5% 100%,
      linear-gradient(#284b4c88 1px,transparent 1px) 0 0 / 100% 25%,
      #061b1e;
    box-shadow: inset 0 1px 6px #0006,0 1px #ffffff15;
    border-radius: 4px;
    user-select: none;
    touch-action: none;
    cursor: crosshair;
  }
  .ow-env-graph svg { display: block; width: 100%; height: 100%; pointer-events: none; color: inherit }
  .ow-env-graph i {
    position: absolute;
    transform: translate(-50%,-50%);
    display: grid;
    place-items: center;
    width: 17px;
    height: 17px;
    cursor: ew-resize;
  }
  .ow-env-graph i[data-stage=Decay] { cursor: move }
  .ow-env-graph i[data-stage=Sustain] { cursor: ns-resize }
  .ow-env-graph i::after {
    content: '';
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: currentColor;
    border: 1.5px solid #061b1e;
    box-shadow: 0 0 0 .5px currentColor;
  }
  .ow-env-graph i:hover::after {
    background: #fff;
    box-shadow: 0 0 0 1.5px currentColor, 0 0 7px currentColor;
  }
  .ow-env-values {
    display: grid;
    grid-template-columns: repeat(4,minmax(0,1fr));
    margin: 6px 0 4px;
    gap: 4px;
  }
  .ow-env-values label {
    display: grid;
    gap: 2px;
    color: var(--env-accent);
    font: 700 11px/1.1 var(--ow-mono, monospace);
    text-align: center;
    min-width: 0;
    grid-template-columns: minmax(0,1fr);
  }
  .ow-env-values small {
    font: 500 9px/1.2 var(--ow-mono, monospace);
    margin-left: 2px;
    color: #a8c2bf;
  }
  .ow-env-values input[type=number] {
    width: 100%;
    min-width: 0;
    appearance: textfield;
    -moz-appearance: textfield;
    text-align: center;
    font: 600 11px/1.1 var(--ow-mono, monospace);
    background: #0b2124;
    color: #f5f2df;
    border: 1px solid #345152;
    margin: 0;
    border-radius: 3px;
    padding: 2px 0;
    height: 24px;
    min-height: 0;
  }
  .ow-env-values input::-webkit-inner-spin-button,
  .ow-env-values input::-webkit-outer-spin-button { appearance: none; margin: 0 }
  .ow-env-values input[type=number]:hover { border-color: var(--env-accent) }
  .ow-env-shape { border-top: 1px solid #335153; padding-top: 2px }
  .ow-env-shape .ow-env-slider {
    display: grid;
    align-items: center;
    grid-template-columns: auto minmax(0,1fr) auto;
    gap: 5px;
    min-height: 24px;
    color: #d4e5e0;
    font: 600 11px/1.2 system-ui, sans-serif;
  }
  .ow-env-slider b {
    color: var(--env-accent);
    text-align: right;
    font: 500 10.5px/1.2 var(--ow-mono, monospace);
  }
  .ow-env-slider input[type=range] {
    min-width: 0;
    width: 100%;
    height: 24px;
    min-height: 0;
    border: 0;
    padding: 0;
    margin: 0;
    appearance: none;
    cursor: pointer;
    background:
      linear-gradient(#a1b7b3 0 0) center / 1px 9px no-repeat,
      linear-gradient(#506e6c 0 0) center / 100% 3px no-repeat;
    accent-color: var(--env-accent);
  }
  .ow-env-slider input::-webkit-slider-thumb {
    appearance: none;
    background: var(--env-accent);
    width: 9px;
    height: 14px;
    border-radius: 3px;
    box-shadow: 0 0 0 1px #07191b;
  }
  .ow-env-slider input::-moz-range-thumb {
    background: var(--env-accent);
    width: 9px;
    height: 14px;
    border-radius: 3px;
    border: 1px solid #07191b;
  }
  .ow-env-slider:only-child { grid-template-columns: 1fr auto; gap: 0; padding-top: 5px }
  .ow-env-slider:only-child input { grid-row: 2; grid-column: 1/-1 }
  .ow-env :is(input,button):focus-visible { outline: 2px solid var(--env-accent); outline-offset: 1px }
  @container wave (max-width: 543px) {
    .ow-env-grid { grid-template-columns: repeat(2,minmax(0,1fr)) }
  }
  @container wave (max-width: 263px) {
    .ow-env-grid { grid-template-columns: minmax(0,1fr) }
  }
  /* Use the stable controls container across preset changes. Each card has 16px of chrome. */
  @container wave (width <= 180px) or (263px < width <= 367px) or (543px < width <= 741px) {
    .ow-env-values { grid-template-columns: repeat(2,minmax(0,1fr)) }
    .ow-env-values label { grid-template-columns: 14px minmax(0,1fr); gap: 0 }
    .ow-env-values small { display: block; margin: 0; font-size: 8px }
    .ow-env-values input[type=number] { font-size: 10.5px }
    .ow-env-shape .ow-env-slider { font-size: 10px; gap: 2px }
    .ow-env-slider b { font-size: 10px }
  }
  .ow-env-values.ow-env-levels {
    grid-template-columns: repeat(4,minmax(0,1fr));
    border-top: 1px solid #526273;
    margin: 2px 0 0;
    padding-top: 5px;
  }
  .ow-env-levels .ow-env-loop, .ow-env-levels.ow-env-values label {
    min-width: 0;
    display: grid;
    grid-template-columns: minmax(0,1fr);
    gap: 3px;
    text-align: center;
    font: 600 10px/1.2 system-ui, sans-serif;
    color: var(--env-accent);
  }
  .ow-env .ow-env-levels .ow-env-loop button {
    min-width: 0;
    height: 24px;
    min-height: 0;
    padding: 0;
    border: 1px solid #476766;
    border-radius: 3px;
    font: 650 10px/1 system-ui, sans-serif;
    background: #152330;
    color: #dce7f3;
    box-shadow: none;
    text-shadow: none;
  }
  .ow-env .ow-env-levels .ow-env-loop button[aria-pressed=true] {
    background: var(--env-accent);
    border-color: var(--env-accent);
    color: #0c2221;
  }
  .ow-env .ow-env-levels .ow-env-loop button:hover { border-color: var(--env-accent) }
  @container wave (width <= 158px) {
    .ow-env-values.ow-env-levels { gap: 2px }
    .ow-env-levels .ow-env-loop, .ow-env-levels.ow-env-values label { font-size: 9px; letter-spacing: -.03em }
  }
  @media (pointer: coarse) {
    .ow-env .ow-env-levels .ow-env-loop button { min-height: 31px }
    .ow-env .ow-env-head button, .ow-env-values input[type=number],
    .ow-env-slider input[type=range], .ow-env-head { min-height: 31px }
  }
`
