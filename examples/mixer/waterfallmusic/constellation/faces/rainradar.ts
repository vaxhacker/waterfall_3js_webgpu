import { html, svg } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { focusedKey } from '@waterfallsim/sdk/input/focus'
import { generate, lanes, scan, texture } from '@waterfallmusic/sdk/constellation/rainradar'
import type { DevicePatch as Patch, Pulse } from '@waterfallmusic/sdk/constellation/parameters'
import type { Surface } from '@waterfallmusic/sdk/constellation/faces/surface'
import type { Draw, Face } from '@waterfallmusic/sdk/constellation/faces/types'

const colors = ['#ffcc76', '#9ce7ff', '#ff9eae', '#d2ff85']
const phosphor = [
  '#041a1c',
  '#07282a',
  '#073633',
  '#084636',
  '#0a5941',
  '#107657',
  '#279061',
  '#51a86c',
  '#87bc6f',
  '#dbbe6e',
  '#ffa563',
]
const clamp = (n: number) => Math.max(0, Math.min(1, n))
const coord = (point: ReturnType<typeof scan>) =>
  (point.x * 400).toFixed(2) + ' ' + (point.y * 200).toFixed(2)

// Batch the raster into one path per phosphor level. Only a different field
// needs a new raster, even while the heads and line positions are moving.
function field(p: Patch) {
  const paths = phosphor.map(() => '')
  for (let y = 0; y < 80; y++) {
    let start = 0
    let band = -1
    for (let x = 0; x <= 160; x++) {
      const level =
        x === 160 ? -1 : Math.round(texture(p, (x + 0.5) / 160, (y + 0.5) / 80).light * (paths.length - 1))
      if (level === band) continue
      if (band >= 0) paths[band] += 'M' + start + ' ' + y + 'H' + x + 'v1H' + start + 'Z'
      start = x
      band = level
    }
  }
  return svg`<g transform="scale(2.5)" shape-rendering="crispEdges">
    ${paths.map((path, i) => svg`<path fill=${phosphor[i]} d=${path}/>`)}
  </g>`
}

const reticle = html`<svg class="rr-reticle" viewBox="-100 -100 200 200" fill="none"
  stroke="#b5ffce" stroke-width=".8" aria-hidden="true">
  ${[22, 47, 72, 97].map(r => svg`<circle r=${r}/>`)}
  <path d="M-69-69L69 69M69-69L-69 69" stroke-dasharray="2 4"/>
  ${Array.from(
    { length: 72 },
    (_, i) => svg`
    <path transform="rotate(${i * 5})" d=${i % 3 ? 'M0-94v2' : 'M0-97v8'}/>`,
  )}
  <path stroke-width="2" d="M-6 0H6M0-6V6"/>
</svg>`

function keyboard(event: KeyboardEvent, value: number, set: (v: number) => void) {
  const n = event.shiftKey ? 10 : 1
  switch (event.key) {
    case 'ArrowLeft':
    case 'ArrowUp':
      set(value - n)
      break
    case 'ArrowRight':
    case 'ArrowDown':
      set(value + n)
      break
    case 'PageUp':
      set(value - 10)
      break
    case 'PageDown':
      set(value + 10)
      break
    case 'Home':
      set(0)
      break
    case 'End':
      set(100)
      break
    default:
      return
  }
  event.stopPropagation()
  event.preventDefault()
}

// The letter and its entire trace share one drag target. Keep the initial
// offset when grabbing near either end of an inclined line.
function drag(event: PointerEvent, key: string, start: number, set: (v: number) => void) {
  if (event.button !== 0 || !event.isPrimary || !(event.currentTarget instanceof Element)) return
  const screen = event.currentTarget.closest('.rr-field')
  const target = screen?.querySelector<HTMLElement>('[data-key="' + key + '"]')
  const height = screen?.getBoundingClientRect().height
  if (!target || !height) return
  event.preventDefault()
  target.focus({ preventScroll: true })
  target.setPointerCapture(event.pointerId)
  const abort = new AbortController()
  const { signal } = abort
  let last = start
  target.addEventListener(
    'pointermove',
    move => {
      if (move.pointerId !== event.pointerId) return
      const next = Math.round(100 * clamp(start / 100 + (move.clientY - event.clientY) / height))
      if (next === last) return
      last = next
      set(next)
    },
    { signal },
  )
  target.addEventListener('lostpointercapture', () => abort.abort(), { signal, once: true })
}

function line(state: Face, lane: number, length: number, hits: readonly Pulse[]) {
  const { key, label } = lanes[lane]!
  const { patch, change } = state
  const value = patch[key]!
  const set = (n: number) => change({ [key]: Math.round(100 * clamp(n / 100)) })
  const press = (e: PointerEvent) => drag(e, key, value, set)
  const at = (phase: number) => scan(patch, lane, phase)
  const start = at(0)
  const end = at(1)
  const d = 'M' + coord(start) + 'L' + coord(end)
  // Separate the grips even at minimum span or when all four lines coincide.
  const x = (lane + 0.5) / lanes.length
  // At an edge, the very end of a tilted trace can stay pinned while the
  // midpoint moves. A grip slightly inside that end still follows the drag.
  const anchor = at(Math.min(0.9, Math.max(0.1, (x - start.x) / (end.x - start.x))))
  const ink = colors[lane]!
  // A ratchet reads one pixel. All its attacks remain visible in the velocity strip.
  const samples = new Set(hits.map(hit => Math.floor(hit.at)))
  const marks = Array.from(samples, step => 'M' + coord(at(step / length)) + 'h.01').join('')
  const trace = svg`<g fill="none" stroke-linecap="round" stroke=${ink} pointer-events="none">
    <path d="M${coord(anchor)}H${x * 400}" stroke-dasharray="2 3" stroke-width="1.6"/>
    <path d=${d} stroke="#031518" stroke-width="4" vector-effect="non-scaling-stroke"/>
    <path d=${d} stroke-width="1.7" vector-effect="non-scaling-stroke"/>
    <path d=${marks} stroke="#031518" stroke-width="8" vector-effect="non-scaling-stroke"/>
    <path d=${marks} stroke-width="5.5" vector-effect="non-scaling-stroke"/>
    <path d=${d} stroke="transparent" stroke-width="28" vector-effect="non-scaling-stroke"
      pointer-events="stroke" class="rr-trace" @pointerdown=${press}/>
  </g>`
  const grip = html`<div role="slider" class="rr-grip" data-key=${key}
    style="--lane:${ink};left:${100 * x}%;top:${anchor.y * 100}%"
    tabindex="0" aria-label=${label + ' scan position'} aria-orientation="vertical"
    aria-valuemin="0" aria-valuemax="100" aria-valuenow=${value}
    aria-valuetext=${value + '% from top'} title=${label + ' · ' + value + '%'}
    @pointerdown=${press}
    @keydown=${focusedKey((event: KeyboardEvent) => keyboard(event, value, set))}>
      <b>${label[0]}</b>
  </div>`
  return { grip, trace }
}

function velocities(hits: readonly Pulse[], length: number) {
  const bars = hits
    .map(hit => {
      const x = (400 * hit.at) / length
      return 'M' + x.toFixed(2) + ' 24V' + (23 - (22 * hit.velocity) / 127).toFixed(2)
    })
    .join('')
  return svg`<path d=${bars} stroke="currentColor" stroke-width=${Math.min(9, 188 / length)}/>`
}

export const face: Draw = state => {
  const { patch, tick, sockets } = state
  const length = Math.max(1, state.length ?? 16)
  const phase = (((tick % length) + length) % length) / length
  const sweep = scan(patch, 0, phase).x
  const beats = generate(patch, length)
  const grid = Array.from(
    { length: Math.ceil(length / 4) },
    (_, i) => 'M' + ((1600 * i) / length).toFixed(2) + ' 0v24',
  ).join('')
  const rows = lanes.map(({ key, label, note }, i) => {
    const hits = beats.filter(hit => hit.note === note)
    const head = scan(patch, i, phase)
    const strike = hits.find(hit => phase * length >= hit.at && phase * length < hit.at + hit.length)
    const radius = 6 + (strike && tick ? (4 * strike.velocity) / 127 : 0)
    return {
      ...line(state, i, length, hits),
      head: html`<i class="rr-head" aria-hidden="true"
        style="left:${100 * head.x}%;top:${100 * head.y}%;color:${colors[i]};--size:${2 * radius}px"></i>`,
      meter: html`<div class="rr-lane" style="--lane:${colors[i]}">
        <div class="rr-pulses">
          <b>${label}</b>
          <span title="Scan position">${patch[key]}%</span>
          <svg viewBox="-5 0 410 24" preserveAspectRatio="none" role="img"
            aria-label=${label + ' velocities, ' + hits.length + ' hits'}>
            <path d=${grid} stroke="#98dcca" opacity=".28" vector-effect="non-scaling-stroke"/>
            ${velocities(hits, length)}
            <path d="M${phase * 400} 0v24" stroke="#fffbe1" stroke-width="1.5" vector-effect="non-scaling-stroke"/>
          </svg>
          <span title="Hits">${hits.length}</span>
        </div>
        ${sockets?.(key)}
      </div>`,
    }
  })
  return html`<div class="rr-monitor">
    <div class="rr-glass">
      <div class="rr-field">
        <svg class="rr-chart" viewBox="0 0 400 200" preserveAspectRatio="none" aria-hidden="true">
          ${guard([patch.texture], () => field(patch))}
          <path d="M0 100H400M200 0V200M0 50H400M0 150H400M100 0V200M300 0V200"
            stroke="#b8ffdb" opacity=".34" stroke-dasharray="2 3"/>
        </svg>
        <div class="rr-sweep" style="width:${sweep * 100}%" aria-hidden="true"></div>
        ${reticle}
        <svg class="rr-chart" viewBox="0 0 400 200" preserveAspectRatio="none" aria-hidden="true">
          ${rows.map(r => r.trace)}
        </svg>
        ${rows.map(r => r.head)}
        ${rows.map(r => r.grip)}
      </div>
    </div>
    ${rows.map(r => r.meter)}
  </div>`
}

export const surface: Surface = p => html`
  <section class="rr-console">
    <style>
      .rr-console {
        --accent:#68e3bf;--hull:#192e32;--light:#c9fce2;--seam:#547774;--corner:4px;
        --letter:'Trebuchet MS',system-ui,sans-serif;--legend:700 12px var(--letter);
        color:#f1efda;padding:clamp(6px,1.6cqi,12px);border-radius:8px;
        background:repeating-linear-gradient(0deg,#bffff905 0 1px,transparent 1px 3px),
          linear-gradient(135deg,#365258,#1a3034 36%,#15262b 74%,#22373a);
        box-shadow:inset 0 2px 1px #a9dbca66,inset 0 -3px 2px #0b181a
      }
      .rr-console .rr-nameplate {
        display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:5px;
        border-bottom:1px solid #88a398;padding:3px 1px 9px;margin-bottom:8px
      }
      .rr-console .rr-nameplate strong {
        flex:1 1 122px;min-width:0;letter-spacing:-.04em;color:#fcf6db;
        font:italic 900 clamp(19px,5.2cqi,34px)/1.04 var(--letter);
        text-shadow:0 2px #08191c
      }
      .rr-console .rr-nameplate svg.rr-dish {width:clamp(32px,9cqi,52px);color:var(--accent)}
      .rr-console .rr-nameplate .topline {--accent:#ffc478;--light:#ffdfa5}
      .rr-console .rr-program {margin:7px 0}
      .rr-console .rr-monitor {
        background:#0a191b;border-radius:12px 12px 5px 5px;padding:6px;
        box-shadow:inset 0 2px 4px #000c,inset 0 -1px #81b39f
      }
      .rr-console .rr-glass {
        padding:16px 12px;border-radius:9px;background:
          repeating-linear-gradient(90deg,#779987 0 1px,transparent 1px 2.5%) center 6px / calc(100% - 22px) 4px no-repeat,
          repeating-linear-gradient(90deg,#779987 0 1px,transparent 1px 2.5%) center calc(100% - 6px) / calc(100% - 22px) 4px no-repeat,
          #041c1b;
        border:1px solid #365752;box-shadow:inset 0 3px 8px #000b;margin-bottom:5px
      }
      .rr-console .rr-field {
        position:relative;height:clamp(172px,44cqi,322px);isolation:isolate;
        box-shadow:0 0 0 1px #669383;user-select:none
      }
      .rr-console .rr-field::before,.rr-console .rr-field::after {
        position:absolute;content:'';inset:0;pointer-events:none
      }
      .rr-console .rr-field::before {
        z-index:1;background:repeating-linear-gradient(#00171466 0 1px,transparent 1px 3px),
          radial-gradient(ellipse,#03151814 32%,#02141596);
        box-shadow:inset 0 1px 12px #021112b3
      }
      .rr-console .rr-field::after {
        z-index:2;background:linear-gradient(166deg,#caf8d91e 2%,#caf8d904 29%,transparent 29.3%)
      }
      .rr-console .rr-chart,.rr-console .rr-reticle {
        display:block;position:absolute;inset:0;width:100%;height:100%;overflow:visible
      }
      .rr-console .rr-sweep {
        position:absolute;inset:0 auto 0 0;pointer-events:none;z-index:2;
        border-right:1px solid #e3ffdaac;background:linear-gradient(to left,#9fffba70,transparent 56px)
      }
      .rr-console .rr-reticle {opacity:.52;pointer-events:none;z-index:2}
      .rr-console .rr-reticle+.rr-chart {z-index:3;pointer-events:none}
      .rr-console .rr-grip,.rr-console .rr-trace {touch-action:none;cursor:ns-resize}
      .rr-console .rr-grip,.rr-console .rr-head {
        position:absolute;transform:translate(-50%,-50%);border-radius:50%
      }
      .rr-console .rr-grip {
        z-index:5;display:grid;place-items:center;width:32px;height:32px;outline-offset:-2px;
        -webkit-tap-highlight-color:transparent
      }
      .rr-console .rr-grip b {
        display:grid;place-items:center;color:#051a19;background:var(--lane);
        width:21px;height:21px;border-radius:50%;font:900 13px/1 monospace;
        box-shadow:0 0 0 2px #041416,0 2px 4px #000
      }
      .rr-console .rr-grip:is(:focus-visible,:hover,:active) b {
        box-shadow:0 0 0 2px #031414,0 0 0 4px #fff,0 0 9px 4px var(--lane)
      }
      .rr-console .rr-head {
        pointer-events:none;z-index:4;width:var(--size);height:var(--size);
        border:2px solid currentColor;background:#fffde0;
        box-shadow:0 0 0 2px #071716,0 0 12px 4px currentColor
      }
      .rr-console .rr-lane {
        display:flex;align-items:center;gap:3px 8px;flex-wrap:wrap;min-width:0;
        color:var(--lane);padding:3px 2px;--accent:var(--lane)
      }
      .rr-console .rr-lane+.rr-lane {border-top:1px solid #284644}
      .rr-console .rr-lane parameter-routes {flex:1 0 156px}
      .rr-console .rr-pulses {
        flex:4 1 206px;min-width:0;display:grid;align-items:center;
        grid-template-columns:5ch 4ch minmax(0,1fr) 3ch;gap:4px;font:12px/1.25 ui-monospace,monospace
      }
      .rr-console .rr-pulses span {text-align:right}
      .rr-console .rr-pulses svg {
        display:block;width:100%;height:24px;background:#061011
      }
      .rr-console .rr-panel {
        display:flex;gap:8px;flex-wrap:wrap;margin:8px 0;
        border-block:1px solid #5b7973;padding:4px 0
      }
      .rr-console .rr-panel>div {display:grid;grid-template-columns:minmax(0,1fr);min-width:0;flex:1 1 318px}
      .rr-console .rr-panel>div+div {--accent:#ffc478;--light:#ffedc6}
      @container (min-width:492px) and (max-width:660px) {
        .rr-console .rr-panel .cluster {grid-template-columns:repeat(2,minmax(0,1fr))}
      }
      .rr-console .rr-out {display:flex;gap:8px;flex-wrap:wrap;align-items:center;min-width:0}
      .rr-console .rr-out>.cluster {flex:4 1 155px}
      .rr-console .rr-out .imprint {flex:1 1 74px}
      .rr-console .rr-out:has(.imprint:only-child) {padding:7px 0;flex-wrap:nowrap}
      .rr-out:has(.imprint:only-child)::before,.rr-out:has(.imprint:only-child)::after {
        content:'';height:1px;flex:1;background:var(--seam)
      }
    </style>
    <div class="rr-nameplate">
      <svg class="rr-dish" viewBox="0 0 50 42" fill="none" stroke="currentColor" aria-hidden="true">
        <g stroke-width="2.5" stroke-linecap="round">
          <path d="M13 38H37M20 38L24 25H29L33 38M27 29L14 40M24 28L38 40"/>
          <path d="M13 6L42 28Q16 40 13 6Z" fill="#80e1bd"/>
          <path d="M29 18L36 9M34 14L36 9L30 11" stroke="#ffd396"/>
          <path d="M22 4Q17 11 15 18M29 3Q35 2 40 6T46 16" stroke-dasharray="1 5"/>
          <path d="M32 5Q41 4 42 14" stroke="#ffd396"/>
        </g>
      </svg>
      ${p.name}${p.power}
    </div>
    ${p.inlet}${p.notice}
    <div class="rr-program">${p.programs}</div>
    ${p.art}
    <div class="rr-panel">
      <div role="group" aria-label="Scan geometry and hit density">
        ${p.dials('texture angle span density', 'dial')}
      </div>
      <div role="group" aria-label="Texture response">
        ${p.dials('warp light flow foam', 'slide')}
      </div>
    </div>
    <div class="rr-out">${p.dials('$level')}${p.brand}</div>
    ${p.performance}${p.outlets}
  </section>`
