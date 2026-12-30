import { focusedKey } from '@waterfallsim/sdk/input/focus'
import { html, svg } from 'lit'
import type { Draw, Face } from '@waterfallmusic/sdk/constellation/faces/types'
import {
  assign,
  destination,
  destinations,
  device,
  fieldAt,
  lanes,
  motors,
  paths,
  position,
  reset,
  response,
  retime,
  sample,
  seek,
  slots,
  speed,
  timing,
  type Motor,
  type Point,
} from '@waterfallmusic/sdk/constellation/compassrose'

type Reading = ReturnType<typeof sample>
type Field = ReturnType<typeof fieldAt>
const brass = '#ffda88'
const ivory = '#fff3d4'
const jade = '#78fbdc'
const rose = '#ff9a96'
const card = 'display:grid;align-content:center;gap:7px;min-width:0'
const pair = 'display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px'
const panels = 'display:grid;grid-template-columns:repeat(auto-fit,minmax(min(220px,100%),1fr));gap:10px'
const row = 'display:flex;align-items:center;justify-content:space-between;gap:4px;flex-wrap:wrap'
const well =
  'border:1px solid #b496595e;border-radius:6px;padding:6px;background:#001d20aa;box-shadow:inset 0 2px 4px #0006'
const choice =
  'width:100%;color:#ffedc6;background:#062729;border-color:#a58c59;padding:3px;font:600 12px system-ui;text-overflow:ellipsis'
const readout = 'color:#79ffe2;font:600 12px ui-monospace,monospace'
const legend = 'font:700 13px Georgia,serif;color:#ffdc8e;letter-spacing:.5px'
const dial = (key: string) => device.dials.find(d => d.key === key)!
const percent = (n: number) => Math.round(n * 100) + '%'
const pathPoints = (points: readonly Point[], scale: number) =>
  points.map(p => (p.x * scale).toFixed(2) + ',' + (-p.y * scale).toFixed(2)).join(' ')

function keyStyle(active: boolean, tint = ivory) {
  const fill = active
    ? 'linear-gradient(#fff1c0,#e9b957 70%,#b87832)'
    : 'linear-gradient(#20524d,#0b322f 65%,#092120)'
  return `background:${fill};color:${active ? '#28190d' : tint};font:600 11px system-ui;
    border:1px solid ${active ? '#fff1b6' : '#9f8b58'};padding:2px;min-width:0;border-radius:5px;
    box-shadow:inset 0 1px #fff2,0 2px 2px #001415;cursor:pointer`
}

const suits = [
  'M0-11C-3-6-10-3-10 2A5 5 0 0 0-1 5L-4 11H4L1 5A5 5 0 0 0 10 2C10-3 3-6 0-11Z',
  'M0-5C-5-14-14-7-9 1L0 11L9 1C14-7 5-14 0-5Z',
  'M0-12L8 0L0 12L-8 0Z',
  'M-3-2A5 5 0 1 1 3-2A5 5 0 1 1 1 5L4 11H-4L-1 5A5 5 0 1 1-3-2Z',
]

function bezel() {
  return svg`<defs>
    <linearGradient id="cr-brass" x1="0" y1="0" x2=".7" y2="1">
      <stop stop-color="#8c4519"/><stop offset=".18" stop-color="#ffed9d"/><stop offset=".31" stop-color="#d59e46"/>
      <stop offset=".53" stop-color="#fff3c0"/><stop offset=".7" stop-color="#8a441d"/><stop offset=".89" stop-color="#f7c370"/>
      <stop offset="1" stop-color="#9b561d"/>
    </linearGradient>
    <radialGradient id="cr-sea">
      <stop stop-color="#125256"/><stop offset=".82" stop-color="#062c31"/><stop offset="1" stop-color="#021418"/>
    </radialGradient>
    <radialGradient id="cr-ball" cx=".32" cy=".23" r=".82">
      <stop stop-color="#fff"/><stop offset=".4" stop-color="#fff3a5"/><stop offset=".78" stop-color="#ffb02d"/>
      <stop offset="1" stop-color="#a84319"/>
    </radialGradient>
  </defs>
  <path d="M-138-86V-132L-132-138H-86 M86-138H132L138-132V-86 M138 86V132L132 138H86 M-86 138H-132L-138 132V86"
    stroke="url(#cr-brass)" stroke-width="1.5" fill="none"/>
  ${suits.map(
    (d, j) => svg`<g transform=${'translate(' + (j % 2 ? 118 : -118) + ' ' + (j < 2 ? -118 : 118) + ')'}>
    <circle r="16" fill="#0a2927" stroke="#bb904a"/>
    <path d=${d} fill=${j === 1 || j === 2 ? '#fa7971' : '#ffe9b5'}/>
  </g>`,
  )}
  <circle cy="2" r="137" fill="#020e11"/>
  <circle r="136" fill="url(#cr-brass)" stroke="#fbe594"/>
  <circle r="131" fill="#2e1611" stroke="#593311" stroke-width="2"/>
  ${Array.from(
    { length: 32 },
    (_, j) => svg`<g transform=${'rotate(' + 11.25 * j + ')'}>
    <path d="M-12.75-129.3A130 130 0 0 1 12.75-129.3L11.4-115.4A116 116 0 0 0-11.4-115.4Z"
      fill=${j % 8 === 0 ? '#307e69' : j % 2 ? '#a82639' : '#161823'} stroke="#e4b86a" stroke-width=".75"/>
    ${
      j % 8 === 0
        ? svg`<path d="M0-128L4-123L0-118L-4-123Z" fill="#fff5cf"/>`
        : svg`<circle cy="-123" r="2.1" fill="#ffd994"/>`
    }
  </g>`,
  )}
  <circle r="115" fill="url(#cr-sea)" stroke="url(#cr-brass)" stroke-width="3"/>
  ${['N', 'E', 'S', 'W'].map(
    (name, j) => svg`<text text-anchor="middle" dominant-baseline="central"
    x=${[0, 104, 0, -104][j]} y=${[-104, 0, 104, 0][j]} font-size="15" font-weight="bold" font-family="Georgia,serif"
    fill=${j === 0 ? '#ff8d78' : '#ffebae'}>${name}</text>`,
  )}
  ${Array.from({ length: 72 }, (_, j) =>
    j % 18 !== 0 && j % 18 !== 1 && j % 18 !== 17
      ? svg`<path transform=${'rotate(' + j * 5 + ')'} d=${j % 3 ? 'M0-110v4' : 'M0-110v9'} stroke="#cfa666"/>`
      : null,
  )}
  <g stroke="#e1bb79" fill="none" opacity=".45">
    <circle r="96"/><circle r="72" stroke-dasharray="1 3"/><circle r="48"/><circle r="24"/>
    <path d="M-96 0H96M0-96V96"/>
  </g>
  ${Array.from({ length: 16 }, (_, j) => {
    const end = j % 2 ? 46 : j % 4 ? 68 : 91
    return svg`<g transform=${'rotate(' + j * 22.5 + ')'} opacity=${j % 2 ? 0.42 : 0.73}>
      <path d=${'M0 0L-10-16L0-' + end + 'Z'} fill=${j ? '#b3894c' : '#c14c47'}/>
      <path d=${'M0 0L10-16L0-' + end + 'Z'} fill="#062730" stroke="#a68f56" stroke-width=".7"/>
    </g>`
  })}
  <circle r="9" fill="#102421" stroke="url(#cr-brass)" stroke-width="2"/>
  <circle r="4" fill="url(#cr-brass)"/>`
}

const engraving = bezel()

function compass({ patch: p, change }: Face, reading: Reading) {
  const { read, spin } = reading
  const x = 94 * reading.x
  const y = -94 * reading.y
  const { points, name } = paths[p.path!]!
  const vertical = !!p['axis' + p.lane!]
  const shift = (n: number) => change({ readPhase: (100 + Math.round(p.readPhase! + n * 100)) % 100 })
  const scrub = (event: PointerEvent) => {
    const wheel = event.currentTarget as SVGSVGElement
    const transform = wheel.getScreenCTM()
    if (!transform) return
    const pt = new DOMPoint(event.clientX, event.clientY).matrixTransform(transform.inverse())
    if (event.type === 'pointerdown') {
      if (event.button !== 0 || Math.hypot(pt.x, pt.y) > 113) return
      wheel.setPointerCapture(event.pointerId)
    } else if (!wheel.hasPointerCapture(event.pointerId)) return
    shift(seek(points, spin, { x: pt.x / 94, y: -pt.y / 94 }) - read)
  }
  const key = (e: KeyboardEvent) => {
    switch (e.key) {
      case 'ArrowLeft':
      case 'ArrowDown':
        shift(-0.01)
        break
      case 'ArrowRight':
      case 'ArrowUp':
        shift(0.01)
        break
      case 'Home':
        shift(-read)
        break
      case 'End':
        shift(0.99 - read)
        break
      default:
        return
    }
    e.preventDefault()
    e.stopPropagation()
  }
  const travel = Math.sign(speed(p, 'read'))
  return html`<svg viewBox="-142 -142 284 284" class="compass" role="slider" tabindex="0"
    aria-label="Read position" aria-valuemin="0" aria-valuemax="100" aria-valuenow=${Math.round(read * 100)}
    aria-valuetext=${name + ' · ' + percent(read) + ' of lap'} @keydown=${focusedKey(key)}
    @pointerdown=${scrub} @pointermove=${scrub}
    style="display:block;width:100%;max-width:308px;align-self:center;justify-self:center;touch-action:none;cursor:crosshair;outline-offset:-2px">
    ${engraving}
    <g transform=${'rotate(' + spin * 360 + ')'} stroke-linejoin="round" fill="none">
      <polygon points=${pathPoints(points, 94)} stroke="#001a22" stroke-width="6"/>
      <polygon points=${pathPoints(points, 94)} stroke=${jade} stroke-width="2.8"/>
      ${points.map(pt => svg`<circle cx=${pt.x * 94} cy=${-pt.y * 94} r="3.2" fill="#fff5ca" stroke="#202d2e"/>`)}
    </g>
    <path d=${'M-96 ' + y + 'H96'} stroke=${vertical ? rose : ivory} stroke-width=${vertical ? 1.6 : 0.7} stroke-dasharray="3 3"/>
    <path d=${'M' + x + ' -96V96'} stroke=${vertical ? ivory : brass} stroke-width=${vertical ? 0.7 : 1.6} stroke-dasharray="3 3"/>
    ${
      travel
        ? [4, 3, 2, 1].map(j => {
            const pt = position(points, read - (travel * j * 0.08) / points.length, spin)
            return svg`<circle cx=${pt.x * 94} cy=${-pt.y * 94} r=${4.7 - 0.8 * j} fill="#fff9dd" opacity=${1 - j * 0.14}/>`
          })
        : null
    }
    <circle cx=${x} cy=${y} r="12" fill="#ffbd4159" stroke="#fff7db" stroke-opacity=".5"/>
    <circle cx=${x} cy=${y} r="8.6" fill="url(#cr-ball)" stroke="#36210c" stroke-width="1.8"/>
  </svg>`
}

function select({ patch: p, tick, change }: Face, key: string) {
  const d = dial(key)
  return html`<select style=${choice} aria-label=${d.label}
    @change=${(e: Event) => change(retime(p, tick, { [key]: Number((e.currentTarget as HTMLSelectElement).value) }))}>
    ${d.choices!.map((s, i) => html`<option value=${i} .selected=${p[key] === i}>${s}</option>`)}
  </select>`
}

function slider({ patch: p, change }: Face, key: string, label: string, field?: Field) {
  const value = p[key]!
  const to = destination(key)
  const source = field?.sources[to]
  const linked = field !== undefined && source !== undefined
  return html`<label style="display:grid;min-width:0;align-content:end;gap:1px">
    <span style=${row}>${label}<output style=${readout}>${linked ? percent(field.effective[key]! / 100) : value + '%'}</output></span>
    ${
      linked
        ? html`<button type="button" style=${keyStyle(false, rose)}
          aria-label=${'Unlink ' + dial(key).label + ' from lane ' + (source + 1)}
          @click=${() => change({ [p['a' + source] === to ? 'a' + source : 'b' + source]: 0 })}>
        Unlink · ${source + 1}</button>`
        : html`<input type="range" min="0" max="100" step="1" .value=${String(value)}
          aria-label=${dial(key).label} aria-valuetext=${value + '%'}
          style="margin:0;width:100%;height:28px;cursor:pointer"
          @input=${(e: Event) => change({ [key]: (e.currentTarget as HTMLInputElement).valueAsNumber })}>`
    }
  </label>`
}

function motor(state: Face, m: Motor) {
  const { patch: p, change, tick } = state
  const reverse = m + 'Reverse'
  const fine = dial(m + 'Fine')
  const editFine = (e: Event) => {
    const input = e.currentTarget as HTMLInputElement
    if (Number.isFinite(input.valueAsNumber)) {
      const value = Math.round(Math.min(fine.max, Math.max(0, input.valueAsNumber)) * 1000) / 1000
      change(retime(p, tick, { [fine.key]: value }))
      input.value = String(value)
    } else input.value = String(p[fine.key])
  }
  return html`<div style=${card + ';' + well + ';align-content:start'}>
    <div style=${row}>
      <span style=${legend}>${m === 'read' ? 'Read' : 'Spin'}</span>
      <button type="button" aria-label=${'Reset ' + m} style=${keyStyle(false) + ';padding:3px 5px'}
        @click=${() => change(reset(p, tick, m))}>Reset</button>
    </div>
    ${select(state, m)}
    ${
      p[m] === timing.length - 1
        ? html`<label>Cycles/beat
        <input type="number" min="0" max=${fine.max} step=${fine.step} .value=${String(p[fine.key])}
          aria-label=${fine.label} style=${choice + ';height:32px;border:1px solid #aa955e;border-radius:5px'}
          @change=${editFine}>
      </label>`
        : null
    }
    <button type="button" style=${keyStyle(!!p[reverse])} aria-label=${dial(reverse).label} aria-pressed=${!!p[reverse]}
      @click=${() => change(retime(p, tick, { [reverse]: 1 - p[reverse]! }))}>Reverse</button>
    ${slider(state, m + 'Phase', 'Phase')}
    ${state.sockets?.(m + 'Phase')}
  </div>`
}

function shape(state: Face, reading: Reading) {
  const { patch: p, tick, change } = state
  return html`<div style=${card}>
    <div style=${row}>
      <strong style="font:700 clamp(16px,3.1cqi,21px) Georgia,serif;color:#ffdf9a">${paths[p.path!]!.name}</strong>
      <div role="group" aria-label="Read interval" style=${pair + ';gap:3px'}>
        ${['Line', 'Lap'].map(
          (label, i) => html`<button type="button" style=${keyStyle(p.unit === i) + ';padding:3px 9px'}
          aria-pressed=${p.unit === i} @click=${() => change(retime(p, tick, { unit: i }))}>${label}</button>`,
        )}
      </div>
    </div>
    <div role="group" aria-label="Path" style="display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:3px">
      ${paths.map(
        ({ points, name }, i) => html`<button type="button" title=${name} aria-label=${name}
        aria-pressed=${p.path === i} style=${keyStyle(p.path === i, jade) + ';padding:1px'}
        @click=${() => change(retime(p, tick, { path: i }))}>
        <svg viewBox="-15 -15 30 30" aria-hidden="true" style="display:block;width:100%;max-height:32px">
          <polygon points=${pathPoints(points, 12)} fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>
        </svg>
      </button>`,
      )}
    </div>
    <div style=${panels}>${motors.map(m => motor(state, m))}</div>
    <div style=${row + ';padding:2px 4px;font:600 12px ui-monospace,monospace'}>
      <span style="color:#ffda88">X ${percent((reading.x + 1) / 2)}</span>
      <span style="color:#ffaaa1">Y ${percent((reading.y + 1) / 2)}</span>
      <span>Line ${1 + Math.floor(reading.read * paths[p.path!]!.points.length)}</span>
    </div>
  </div>`
}

function buttons({ patch: p, change }: Face, values: Reading[]) {
  return html`<div role="group" aria-label="Readers" style=${panels + ';gap:6px'}>
    ${[0, 4].map(
      start => html`<div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px">
      ${lanes.slice(start, start + 4).map(i => {
        const active = p.lane === i
        const axis = p['axis' + i] ? 'Y' : 'X'
        const tint = axis === 'Y' ? rose : brass
        const label = 'Lane ' + (i + 1) + ' · ' + axis
        return html`<button type="button" aria-label=${label} aria-pressed=${active}
          title=${label + ' · ' + percent(values[i]!.value)}
          style=${keyStyle(active) + ';display:grid;gap:4px;justify-items:stretch;padding:5px 4px'}
          @click=${() => change({ lane: i })}>
          <span style="display:flex;align-items:center;justify-content:center;gap:5px">
            <span style=${`border-radius:50%;display:inline-grid;place-items:center;width:21px;height:21px;
              color:#fff3d5;font:700 13px Georgia,serif;background:${axis === 'Y' ? '#9c2336' : '#071d23'};
              border:1px dashed ${ivory};box-shadow:0 0 0 1px #0a1819`}>${i + 1}</span>
            <span style=${'color:' + (active ? '#25180d' : tint)}>${axis}</span>
          </span>
          <span style="display:block;background:#001619;height:5px;border-radius:3px;overflow:hidden">
            <span style=${'display:block;height:100%;background:' + (active ? jade : tint) + ';width:' + percent(values[i]!.value)}></span>
          </span>
        </button>`
      })}
    </div>`,
    )}
  </div>`
}

function transfer(state: Face, field: Field, reading: Reading) {
  const { patch: p, change } = state
  const i = p.lane!
  const y = (value: number) => 42 - 38 * value
  const curve = Array.from(
    { length: 81 },
    (_, j) => j + 5 + ',' + y(response(field.effective, i, j / 40 - 1)).toFixed(2),
  ).join(' ')
  return html`<div style=${card}>
    <div style=${row}>
      <span style=${legend}>Lane ${i + 1} trim</span>
      <svg viewBox="0 0 90 46" role="img" aria-label="Lane response" style="display:block;width:90px;background:#001b1d;border-radius:5px">
        <path d="M45 3V43M4 23H86" stroke="#946e45" stroke-dasharray="2 2"/>
        <polyline points=${curve} fill="none" stroke=${jade} stroke-width="2.2" stroke-linejoin="round"/>
        <circle cx=${45 + 40 * reading.coordinate} cy=${y(reading.value)} r="3.7" fill=${brass} stroke="#522b18"/>
      </svg>
      <output style=${readout}>${percent(reading.value)}</output>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr 1.4fr 1.6fr;gap:4px">
      ${['X', 'Y'].map(
        (name, j) => html`<button type="button" aria-pressed=${p['axis' + i] === j}
        aria-label=${'Lane ' + (i + 1) + ' axis ' + name} style=${keyStyle(p['axis' + i] === j)}
        @click=${() => change({ ['axis' + i]: j })}>${name}</button>`,
      )}
      ${['fold', 'invert'].map(
        k => html`<button type="button" aria-pressed=${!!p[k + i]}
        aria-label=${dial(k + i).label} style=${keyStyle(!!p[k + i])}
        @click=${() => change({ [k + i]: 1 - p[k + i]! })}>${k === 'fold' ? 'Fold' : 'Invert'}</button>`,
      )}
    </div>
    <div style=${pair}>
      ${slider(state, 'range' + i, 'Range', field)}
      ${slider(state, 'center' + i, 'Center', field)}
    </div>
  </div>`
}

function laneMotion(state: Face, field: Field) {
  const i = state.patch.lane!
  return html`<div style=${pair}>
    ${motors.map(
      m => html`<div style=${card}>
      <label style="display:grid;min-width:0;gap:5px">
        <span style=${legend}>${m === 'read' ? 'Read' : 'Spin'} speed</span>
        ${select(state, m + 'Ratio' + i)}
      </label>
      ${slider(state, m + 'Phase' + i, m === 'read' ? 'Read phase' : 'Spin phase', field)}
    </div>`,
    )}
  </div>`
}

function sockets({ patch: p, change, targets }: Face, field: Field) {
  const i = p.lane!
  const idle = targets.flatMap((target, j) =>
    target.name !== 'Unassigned' && field.sources[j + 1] === undefined ? ['Output ' + (j + 1)] : [],
  )
  return html`<div style=${pair}>
    ${slots.map(slot => {
      const key = slot + i
      const dest = p[key]!
      const selected = targets[dest - 1]?.name
      return html`<label style="display:grid;grid-template-columns:minmax(0,1fr);min-width:0;gap:3px;align-content:start">
        <span style=${legend}>Socket ${slot.toUpperCase()}</span>
        <select style=${choice} aria-label=${dial(key).label}
          @change=${(e: Event) => change(assign(p, key, Number((e.currentTarget as HTMLSelectElement).value)))}>
          ${destinations.map((label, j) => {
            const source = field.sources[j]
            const suffix =
              source === undefined || dest === j
                ? ''
                : ' · Replaces lane ' + (source + 1) + (p['a' + source] === j ? ' A' : ' B')
            return html`<option value=${j} .selected=${dest === j}>${label + suffix}</option>`
          })}
        </select>
        ${selected ? html`<span style="overflow-wrap:anywhere;color:#b6ded4;font-size:12px">${selected}</span>` : null}
      </label>`
    })}
    ${idle.length ? html`<span role="status" style="grid-column:1 / -1;color:${rose}">${idle.join(', ')} · No reader</span>` : null}
  </div>`
}

export const face: Draw = state => {
  const { patch: p, tick } = state
  const field = fieldAt(p, tick)
  const values = lanes.map(i => sample(field.effective, tick, i))
  const reading = values[p.lane!]!
  return html`<div style="display:grid;gap:10px;min-width:0;padding:clamp(6px,1.6cqi,10px);border:1px solid #d9af71;
    background:repeating-linear-gradient(44deg,#fff0 0 2px,#ffffff04 2px 3px),radial-gradient(ellipse at 32% 25%,#15544b,#082f2d 60%,#031c22);
    color:#f8e7c5;font:600 12px/1.25 system-ui;border-radius:8px;box-shadow:inset 0 0 0 3px #072929,inset 0 0 0 4px #b68a4d70">
    <div style=${panels}>${compass(state, reading)}${shape(state, reading)}</div>
    ${buttons(state, values)}
    <div style=${well + ';display:grid;gap:10px'}>
      <div style=${panels}>${transfer(state, field, reading)}${laneMotion(state, field)}</div>
      ${sockets(state, field)}
    </div>
  </div>`
}
