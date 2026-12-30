import { html, svg } from 'lit'
import { keyed } from 'lit/directives/keyed.js'
import { rangeInput } from '@waterfallsim/sdk/controls'
import { focusedKey } from '@waterfallsim/sdk/input/focus'
import type { Pulse } from '@waterfallmusic/sdk/constellation/parameters'
import { editKey, generate, voices } from '@waterfallmusic/sdk/constellation/junglegym'
import type { Surface } from '@waterfallmusic/sdk/constellation/faces/surface'
import type { Draw, Face } from '@waterfallmusic/sdk/constellation/faces/types'

const inks = ['#ddfa72', '#ffa275', '#6de9e4', '#9bbcff', '#ff90bc', '#ffdc74']
const digits = (v: number) => String(v).padStart(2, '0')

// The ball lands on each quarter note of the host transport.
function rebound(position: number) {
  const x = (position % 4) / 4
  const y = 36 - 80 * x * (1 - x)
  return html`<svg viewBox="0 0 128 52" aria-hidden="true" fill="none">
    <path d="M2 12H47M13 22H52M0 32H41" stroke="#102936" stroke-width="3"/>
    <path d="M18 47H124" stroke="#102936" stroke-width="2"/>
    <path d="M28 39L41 7L60 4Q61 16 67 21L88 31Q97 33 95 42H25Z"
      fill="#ff8547" stroke="#102936" stroke-width="3" stroke-linejoin="round"/>
    <path d="M39 13L56 10L56 16L37 19ZM31 31L51 26L65 30L46 34Z" fill="#102936"/>
    <path d="M38 21L53 18L47 24L36 27ZM27 36Q61 40 94 35L95 43L24 44Z"
      fill="#fffbe0" stroke="#102936" stroke-width="2"/>
    <path d="M54 23L64 18M60 26L70 22M66 29L76 25" stroke="#fffbe0" stroke-width="3"/>
    <ellipse cx="112" cy="46" rx=${y / 3} ry="2" fill="#102936" opacity=".55"/>
    <g transform=${'translate(112 ' + y + ') rotate(' + 360 * x + ')'} stroke="#102936">
      <circle r="11" fill="#ff7b47" stroke-width="2.5"/>
      <path d="M0 -11V11M-11 0H11M-7 -8Q-1 0 -7 8M7 -8Q1 0 7 8" stroke-width="1.6"/>
    </g>
  </svg>`
}

function track(events: readonly Pulse[], length: number, position: number) {
  const width = length * 20
  return html`<svg aria-hidden="true" viewBox="0 0 ${width} 26" preserveAspectRatio="none" width="100%" height="26">
    ${Array.from(
      { length },
      (_, i) => svg`
      <rect x=${20 * i + 1} y="1" width="18" height="24" rx="1"
        fill=${i === Math.floor(position) ? '#42565e' : i % 4 ? '#142b37' : '#27424d'}/>
      ${i % 16 ? null : svg`<path d="M${i * 20} 0v26" stroke="#9cb0b8" vector-effect="non-scaling-stroke"/>`}
    `,
    )}
    ${events.map(n => {
      const height = 5 + (n.velocity / 127) * 17
      return svg`<rect x=${20 * n.at + 1} y=${24 - height} height=${height}
        width=${Math.max(4, 18 * n.length)} rx="1" fill="currentColor" opacity=${0.5 + n.velocity / 254}/>`
    })}
    <path d="M${position * 20} 0v26" stroke="white" stroke-width="1.5" vector-effect="non-scaling-stroke"/>
  </svg>`
}

// Cross a row of drum keys or locks without tabbing through every fader.
// Native ranges keep their arrow keys for fine velocity edits.
function stepAcross(e: KeyboardEvent) {
  if (!(e.target instanceof HTMLButtonElement) || e.altKey || e.ctrlKey || e.metaKey) return
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
  const pad = e.target.parentElement
  const next = e.key === 'ArrowLeft' ? pad?.previousElementSibling : pad?.nextElementSibling
  const key = e.target.classList.contains('jg-hit') ? '.jg-hit' : '.jg-pin'
  e.preventDefault()
  e.stopPropagation()
  next?.querySelector<HTMLButtonElement>(key)?.focus()
}

function laneEditor(state: Face, lane: number, length: number, events: readonly Pulse[], now: number) {
  const { patch, change } = state
  const pages = Math.min(4, Math.ceil(length / 16))
  const bar = Math.min(pages - 1, Math.max(0, Math.round(patch.bar ?? 0)))
  const start = bar * 16
  const steps = Array.from({ length: Math.min(16, length - start) }, (_, i) => i + start)
  const name = voices[lane]!.name
  const velocity = new Map(events.map(n => [n.at, n.velocity]))
  return html`<div class="jg-edit" style=${'--lane:' + inks[lane]}>
    <div class="jg-tools">
      <b>${name} · velocity</b>
      ${
        pages > 1
          ? html`<div role="group" aria-label="Edit bar">
        ${Array.from(
          { length: pages },
          (_, i) => html`<button type="button"
          aria-pressed=${bar === i} @click=${() => change({ bar: i })}>Bar ${i + 1}</button>`,
        )}
      </div>`
          : null
      }
      <button type="button" title=${'Restore generated ' + name + ' in bar ' + (bar + 1)}
        @click=${() => change(Object.fromEntries(steps.map(at => [editKey(lane, at), 0])))}>Auto bar</button>
    </div>
    <div class="jg-pads" role="group" @keydown=${focusedKey(stepAcross)} aria-label=${name + ' hits in bar ' + (bar + 1)}>
      ${steps.map(at => {
        const key = editKey(lane, at)
        const v = velocity.get(at) ?? 0
        const fixed = !!patch[key]
        const label = name + ' step ' + (at + 1)
        const text = v ? String(v) : 'Rest'
        const set = (value: number) => change({ [key]: value || -1 })
        const lock = (fixed ? 'Restore automatic ' : 'Lock ') + label
        return keyed(
          key,
          html`<div class="jg-pad" ?data-now=${at === now}>
          <button type="button" class="jg-hit" aria-label=${label} title=${label + ' · ' + text}
            aria-pressed=${!!v} @click=${() => set(v ? 0 : (patch.velocity ?? 98))}>${digits(at + 1)}</button>
          <div class="jg-fader" style=${'--height:' + (v * 100) / 127 + '%'}>
            ${rangeInput({
              label: label + ' velocity',
              value: v,
              step: 1,
              min: 0,
              max: 127,
              unit: '',
              valueText: text,
              tip: 'Velocity · zero plays a rest',
              change: set,
            })}
          </div>
          <output>${v || '–'}</output>
          <button type="button" class="jg-pin" aria-pressed=${fixed} aria-label=${'Lock ' + label}
            title=${lock} @click=${() => (fixed ? change({ [key]: 0 }) : set(v))}>
            ${
              fixed
                ? html`<svg aria-hidden="true" viewBox="0 0 18 18" width="16" height="16" fill="currentColor">
              <rect x="3" y="7" width="12" height="10" rx="2"/>
              <path d="M5 8V6a4 4 0 0 1 8 0v2" fill="none" stroke="currentColor" stroke-width="2"/>
            </svg>`
                : 'Auto'
            }
          </button>
        </div>`,
        )
      })}
    </div>
  </div>`
}

export const face: Draw = state => {
  const { patch, change, tick, editor } = state
  const length = Math.max(1, state.length ?? 64)
  const notes = state.notes ?? generate(patch, length)
  const active = voices.slice(0, Math.max(2, Math.round(patch.voices ?? voices.length)))
  const lane = Math.min(active.length - 1, Math.max(0, Math.round(patch.lane ?? 0)))
  const position = ((tick % length) + length) % length
  const seed = patch.seed ?? 27
  const rows = active.map(voice => notes.filter(n => n.note === voice.note))
  return html`<div class="jg-court">
    <div class="jg-board">
      <button type="button" aria-label="Reshuffle" title="Reshuffle unlocked hits"
        @click=${() => change({ seed: (seed + 1) % 10000 })}>
        ${rebound(position)}Reshuffle
      </button>
      <div>Seed<strong>${String(seed).padStart(4, '0')}</strong></div>
      <div>Hits<strong>${digits(notes.length)}</strong></div>
      <div>Step<strong>${digits(Math.floor(position) + 1)}</strong></div>
    </div>
    <div class="jg-tracks" role="group" aria-label="Drum lanes">
      ${active.map((voice, i) => {
        const events = rows[i]!
        const label = voice.name + ' · ' + events.length + (events.length === 1 ? ' hit' : ' hits')
        const style = '--lane:' + inks[i]
        const strip = html`<span>${voice.name}</span>${track(events, length, position)}`
        return editor
          ? html`<button type="button" style=${style} aria-label=${label} aria-pressed=${lane === i}
              @click=${() => change({ lane: i })}>${strip}</button>`
          : html`<div style=${style} role="img" aria-label=${label}>${strip}</div>`
      })}
    </div>
    ${editor ? laneEditor(state, lane, length, rows[lane]!, Math.floor(position)) : null}
  </div>`
}

export const surface: Surface = p => html`
  <section class="jg-rack">
    <style>
      .jg-rack {
        --hull:#152f3d;--light:#e8ffac;--seam:#597485;--accent:#c9ed70;
        --letter:'Trebuchet MS',system-ui,sans-serif;--legend:700 12px var(--letter);
        --corner:3px;--cap:2px;--orange:#ffa275;
        padding:clamp(6px,1.6cqi,12px);color:#f7f9e8;
        background:
          repeating-linear-gradient(115deg,#fff0 0 3px,#fff1 4px,transparent 4.5px 9px) 0 0/100% 58px no-repeat,
          linear-gradient(110deg,#244357,#102733 43%,#193348);
        border-block:3px solid #547584;
      }
      .jg-head {display:flex;gap:8px;align-items:center;padding:3px 0 11px}
      .jg-head .instrument-name {
        font:italic 1000 clamp(19px,6cqi,40px)/1 var(--letter);
        text-transform:uppercase;letter-spacing:-.055em;color:#f8ffe0;
        text-shadow:-1px 2px #255167,-3px 4px #081824;
      }
      .jg-head::after {
        content:'';flex:1;order:1;transform:skew(-23deg);height:16px;
        background:linear-gradient(#ffa275 0 30%,transparent 30% 40%,#e8ffac 40% 70%,transparent 70% 80%,#6de9e4 80%);
      }
      .jg-head .topline {order:2}
      .jg-ports .connections {margin-bottom:6px}
      .jg-court {
        container:jungle / inline-size;margin:8px 0;padding:6px;
        background:radial-gradient(ellipse at 45% 0,#143440,transparent 55%),#071923;
        border:1px solid #070e15;border-radius:9px;box-shadow:0 2px #7492a277,inset 1px 2px 5px #000b;
        font:700 12px var(--letter);
      }
      .jg-court button {touch-action:manipulation}
      .jg-court button:is(:hover,:focus-visible) {border-color:#f7ffe2}
      .jg-court :focus-visible {outline:2px solid white;outline-offset:1px;z-index:1}
      .jg-board {
        display:grid;grid-template-columns:1.6fr 1.25fr 1fr 1fr;gap:4px;
        text-align:center;align-items:center;margin:1px 0 7px;
      }
      .jg-board button {
        display:flex;flex-wrap:wrap;align-items:center;justify-content:center;padding:3px;
        color:#102936;background:linear-gradient(#ebff8e,#bde760);
        box-shadow:inset 0 1px white,0 3px #6c9122;font:italic 900 clamp(11px,2.5cqi,15px)/1.2 var(--letter);
        border:1px solid #cef877;
      }
      .jg-board button:active {translate:0 2px;box-shadow:0 1px #6c9122}
      .jg-board svg {display:block;width:clamp(58px,16cqi,118px)}
      .jg-board>div {
        font:bold 11px/1.3 monospace;color:#abc6ce;text-transform:uppercase;
        letter-spacing:.09em;min-width:0;
      }
      .jg-board>div+div {border-left:1px dotted #527b86}
      .jg-board strong {
        display:block;font:900 clamp(17px,5.6cqi,33px)/1.1 ui-monospace,monospace;
        letter-spacing:-.05em;color:var(--orange);text-shadow:0 0 8px #f076323d;
      }
      .jg-board>div:last-child strong {color:#e2ff8c}
      .jg-tracks {display:grid;grid-template-columns:minmax(0,1fr);gap:3px}
      .jg-tracks>* {
        display:grid;grid-template-columns:clamp(72px,18cqi,108px) minmax(0,1fr);gap:6px;
        align-items:center;padding:2px 3px 2px 0;background:#081621;color:var(--lane);
        border:1px solid #294754;border-left:4px solid var(--lane);border-radius:3px;min-height:32px;
      }
      .jg-tracks span {font:italic 800 12px/1 var(--letter);text-align:left;padding-inline-start:6px}
      .jg-tracks button[aria-pressed=true] {color:var(--lane);border-color:currentColor;background:var(--lane)}
      .jg-tracks button[aria-pressed=true] span {color:#071923;text-decoration:underline;text-underline-offset:3px}
      .jg-tracks svg {background:#05131d}
      .jg-edit {margin:8px 0 1px;border-top:1px solid #476576}
      .jg-tools,.jg-tools>div {display:flex;align-items:center;gap:4px;flex-wrap:wrap}
      .jg-tools {margin:6px 0}
      .jg-tools b {margin-right:auto;color:var(--lane)}
      .jg-tools button {padding:3px 7px;min-height:30px;background:#203847;border-color:#526676}
      .jg-tools button[aria-pressed=true],.jg-pad button[aria-pressed=true] {background:var(--lane);color:#061a21}
      .jg-pads {display:grid;gap:6px 3px;grid-template-columns:repeat(16,minmax(0,1fr))}
      .jg-pad {
        position:relative;display:grid;grid-template-columns:minmax(0,1fr);gap:3px;
        border-top:3px solid #314858;padding-top:2px;text-align:center;
      }
      .jg-pad:nth-child(4n+1) {border-color:var(--lane)}
      .jg-pad[data-now] {border-color:white;box-shadow:0 -2px white;background:#395569}
      .jg-pad button {
        display:grid;place-items:center;min-height:30px;border:1px solid #43606c;
        padding:0;background:#1e3541;font:700 12px monospace;
      }
      .jg-pad .jg-pin {font:600 10px var(--letter);min-height:26px}
      .jg-pad output {font:bold 11px/1.1 ui-monospace,monospace;color:var(--lane)}
      .jg-fader {
        display:grid;position:relative;height:56px;
        background:repeating-linear-gradient(0deg,#07202c 0 1px,transparent 1px 5px),
          linear-gradient(to top,var(--lane) var(--height),#152c35 var(--height));
      }
      .jg-fader input[type=range] {
        writing-mode:vertical-lr;direction:rtl;cursor:ns-resize;touch-action:none;
        display:block;height:100%;width:100%;min-height:0;margin:0;opacity:0;
      }
      .jg-fader input[type=range]::-webkit-slider-runnable-track {height:auto;width:16px}
      .jg-fader input[type=range]::-webkit-slider-thumb {height:8px;width:16px;margin:0}
      .jg-fader input[type=range]::-moz-range-track {height:100%;width:16px}
      .jg-fader:focus-within {outline:2px solid white;outline-offset:0}
      .jg-fader::after {
        position:absolute;content:'';pointer-events:none;left:0;right:0;height:3px;
        bottom:clamp(0px,var(--height),100% - 3px);background:#f6ffe9;box-shadow:0 1px #09242f;
      }
      @container jungle (max-width:539px) {
        .jg-pads {grid-template-columns:repeat(8,minmax(0,1fr))}
        .jg-board button {flex-direction:column}
      }
      @container jungle (max-width:238px) {
        .jg-pads {grid-template-columns:repeat(4,minmax(0,1fr))}
        .jg-board {grid-template-columns:repeat(3,minmax(0,1fr))}
        .jg-board button {grid-column:1/-1;flex-direction:row}
      }
      @media (pointer:coarse) {
        .jg-court button {min-height:36px}
        .jg-court .jg-pin {min-height:32px}
      }
      @media (forced-colors:active) {
        .jg-fader input[type=range] {opacity:1;appearance:auto}
        .jg-fader::after {display:none}
        .jg-court button[aria-pressed=true] {border:2px solid Highlight}
      }
      .jg-main {
        container:jungle-dials / inline-size;
        margin:8px 0;padding:6px;border-inline-start:4px solid var(--accent);
        background:#091a2877;
      }
      @container jungle-dials (min-width:318px) {
        [data-instrument] .jg-main .cluster {grid-template-columns:repeat(2,minmax(0,1fr))}
      }
      @container jungle-dials (min-width:600px) {
        [data-instrument] .jg-main .cluster {grid-template-columns:repeat(4,minmax(0,1fr));column-gap:8px}
      }
      .jg-break {
        --accent:#ffa275;--light:#ffd2b1;padding:4px 6px;
        border-inline-start:4px solid var(--accent);background:#3e27394d;
      }
      .jg-tail {
        --accent:#6de9e4;--light:#c8fffd;padding:4px 6px;margin:6px 0;
        border-inline-start:4px solid var(--accent);background:#102834;
      }
      .jg-sign {display:flex;align-items:center;gap:10px;margin:8px 1px 1px}
      .jg-sign::before {content:'';flex:1;height:8px;transform:skew(-23deg);
        background:repeating-linear-gradient(90deg,#6de9e4 0 4px,transparent 4px 8px);opacity:.65}
    </style>
    <div class="jg-head">${p.name}${p.power}</div>
    <div class="jg-ports">${p.inlet}</div>
    ${p.notice}${p.programs}
    ${p.art}
    <div class="jg-main" role="group" aria-label="Break structure">
      ${p.dials('voices anchors density fill', 'dial')}
    </div>
    <div class="jg-break" role="group" aria-label="Variations">
      ${p.dials('ghosts chaos accents')}
    </div>
    <div class="jg-tail" role="group" aria-label="Note and output levels">
      ${p.dials('gate velocity $level')}
    </div>
    ${p.performance}${p.outlets}
    <div class="jg-sign">${p.brand}</div>
  </section>
`
