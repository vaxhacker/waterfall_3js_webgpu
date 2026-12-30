import { focusedKey } from '@waterfallsim/sdk/input/focus'
import { html, svg } from 'lit'
import type { Draw, Face } from '@waterfallsim/studio/ui/constellation/types'
import {
  audible,
  capacity,
  columns,
  duplicate,
  frequency,
  launch,
  location,
  readTrail,
  rename,
  rows,
  shape,
  sourceSeconds,
  spectrogram,
  strikeKey,
  templates,
  trailName,
  trails,
  writeTrail,
  type Point,
} from '@waterfallsim/studio/scene/constellation/trailglass'

const ink = '#102927',
  cream = '#ffedc3',
  brass = '#ffcf78'
const colors = ['#6affa9', '#ffaf76', '#8bdfff', '#ff88b8', '#fff085', '#cdadff', '#6cfff5', '#ffc986']
const phosphor = [
  '#132c3b',
  '#18414a',
  '#205961',
  '#297578',
  '#50a28e',
  '#87b98a',
  '#dbc67b',
  '#ffab71',
  '#ffe0a1',
]
const range = (n: number) => Array.from({ length: n }, (_, i) => i)
const unit = (x: number) => Math.max(0, Math.min(1, x))
const signed = (x: number) => (x > 0 ? '+' + x : String(x))
const note = (n: number) =>
  ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'][n % 12]! + (Math.floor(n / 12) - 1)
const grid = (n: number) => 'display:grid;gap:4px;grid-template-columns:repeat(' + n + ',minmax(0,1fr))'
const legend = 'font:700 11px/1.3 monospace;letter-spacing:1.1px;text-transform:uppercase;color:' + brass
const block =
  'display:grid;min-width:0;gap:7px;padding:8px 6px;border-radius:7px;' +
  'background:linear-gradient(140deg,#204744,#102d2d);box-shadow:inset 0 1px #fff3,0 2px 2px #00131377'
const select =
  'width:100%;padding:3px;min-width:0;min-height:36px;background:#f9e7be;color:#153531;' +
  'border:1px solid #091c1d;border-radius:5px;font:650 12px system-ui'
const key = (on = false, tint = brass, disabled = false) =>
  'padding:4px 1px;min-height:36px;min-width:0;font:700 clamp(11px,3cqi,13px)/1.1 system-ui;' +
  'border-radius:5px;letter-spacing:0;border:1px solid #071c1e;overflow-wrap:anywhere;' +
  (on
    ? 'color:' +
      ink +
      ';background:linear-gradient(#fff4,transparent),' +
      tint +
      ';box-shadow:inset 0 2px 3px #73492d66,0 1px #d6ffee55;'
    : 'color:' +
      cream +
      ';background:linear-gradient(#41625a,#203936);box-shadow:inset 0 1px #fffff54d,0 2px #061312;') +
  (disabled ? 'opacity:.55;cursor:default' : '')

// An enamel mountain survey dial. The needle takes its bearing from the selected drawing.
function compass(phase: number) {
  return html`<svg viewBox="0 0 480 68" aria-hidden="true" width="100%" style="display:block;border-radius:6px">
    <defs>
      <linearGradient id="tgDusk" x2="0" y2="1">
        <stop stop-color="#3e6077"/><stop offset=".58" stop-color="#ff9c6e"/><stop offset="1" stop-color="#ffd789"/>
      </linearGradient>
      <linearGradient id="tgGold" x2=".2" y2="1">
        <stop stop-color="#fdf2c8"/><stop offset=".42" stop-color="#ffb451"/>
        <stop offset=".7" stop-color="#a85925"/><stop offset="1" stop-color="#ffe9a5"/>
      </linearGradient>
    </defs>
    <rect width="480" height="68" fill="url(#tgDusk)"/>
    <circle cx="140" cy="29" r="22" fill="#ffe9a6"/>
    <path d="M0 27L43 34L85 14L118 37L175 23L220 41L352 12L412 38L459 15L480 27V68H0Z" fill="#ae5a51"/>
    <path d="M0 55L69 27L83 35L112 23L151 50L211 9L252 36L299 22L327 30L353 7L428 50L480 21V68H0Z" fill="#4d4755"/>
    <path d="M178 32L211 9L239 27L213 18L210 26L201 20ZM330 28L353 7L389 28L356 16L351 22L347 17Z" fill="#ffdab4"/>
    <path d="M0 58Q95 23 185 52L298 48L361 29L480 58V68H0Z" fill="#245052"/>
    <path d="M107 49H319Q301 60 268 60L227 68H60L153 58Z" fill="#86c2ac"/>
    <path d="M123 54H248M114 59H212M165 63H255" stroke="#ffe19a" stroke-width="2"/>
    ${range(31).map(i => {
      const x = i < 14 ? i * 8 : 300 + (i - 14) * 11
      const s = (10 + ((i * 11) % 36)) / 36
      return svg`<path d="M0 0L-12 32H-6L-15 43H-2V55H2V43H15L6 32H12Z"
        transform="translate(${x} ${68 - 54 * s}) scale(${s})" fill="#102f32"/>`
    })}
    <path d="M-2 65H482" stroke="#e4a65b" stroke-width="5"/>
    <g transform="translate(402 34)">
      <circle r="32" fill="url(#tgGold)" stroke="#502c20" stroke-width="2"/>
      <circle r="26" fill="#112f30" stroke="#8c5a28" stroke-width="2"/>
      ${range(24).map(
        i => svg`<path transform="rotate(${i * 15})" d=${i % 3 ? 'M0 -24v3' : 'M0 -24v6'}
        stroke="#ffe4aa" stroke-width=${i % 3 ? 1 : 2}/>`,
      )}
      <g transform="rotate(${phase * 300 - 150})">
        <path d="M0 -21L-5 1H5Z" fill="#ff7c57"/><path d="M0 21L-5 1H5Z" fill="#ffefc4"/>
      </g>
      <circle r="4" fill="url(#tgGold)" stroke="#392619"/>
    </g>
    <g fill="#ffedb2">
      <path d="M14 11l1 3 4 1-4 1-1 4-1-4-4-1 4-1Z"/>
      <path d="M287 6l1 3 4 1-4 1-1 4-1-4-4-1 4-1Z"/>
      <path d="M251 11l1 2 3 1-3 1-1 3-1-3-3-1 3-1Z"/>
    </g>
  </svg>`
}

const width = columns * 4,
  height = rows * 6
const line = (points: Point[]) =>
  points.map(pt => (pt.x * width).toFixed(1) + ',' + ((1 - pt.y) * height).toFixed(1)).join(' ')
const selected = (points: Point[], index: number) => Math.max(0, Math.min(index, points.length - 1))
function save(face: Face, points: Point[], index: number) {
  const n = face.patch.edit!
  const point = selected(points, Math.min(index, capacity - 1))
  face.change({
    ...writeTrail(n, points),
    point,
    ...(!points.length && face.patch.solo === n ? { solo: 0 } : {}),
  })
}

// Keep the pencil stroke local until release. A cancelled gesture leaves the saved drawing untouched.
function begin(e: PointerEvent, face: Face, points: Point[]) {
  if (!e.isPrimary || e.button !== 0) return
  const chart = e.currentTarget as SVGSVGElement
  const ghost = chart.querySelector<SVGPolylineElement>('[data-pencil]')!
  const original = chart.dataset.drawing
  const box = chart.getBoundingClientRect()
  if (!box.width || !box.height) return
  const xy = (event: PointerEvent) => ({
    x: unit((event.clientX - box.left) / box.width),
    y: unit(1 - (event.clientY - box.top) / box.height),
  })
  const first = xy(e),
    tool = face.patch.tool!
  const draft = tool ? points.slice() : []
  if (tool === 2 && draft.length >= capacity) return
  let index = 0
  if (tool === 1 && draft.length) {
    let distance = Infinity
    draft.forEach(({ x, y }, i) => {
      const d = ((x - first.x) * box.width) ** 2 + ((y - first.y) * box.height) ** 2
      if (d < distance) {
        index = i
        distance = d
      }
    })
  } else index = draft.length
  function drag(event: PointerEvent) {
    if (event.pointerId !== e.pointerId) return
    const point = xy(event)
    if (!tool) {
      const last = draft.at(-1)
      if (last && Math.abs(last.x - point.x) + Math.abs(last.y - point.y) < 0.002) return
      if (draft.length >= 8 * capacity) draft.splice(0, draft.length, ...draft.filter((_, j) => !(j % 2)))
      index = draft.length
    }
    draft[index] = point
    ghost.setAttribute('points', line(draft.length === 1 ? [point, point] : draft))
  }
  function end(event: PointerEvent) {
    if (event.pointerId !== e.pointerId) return
    chart.removeEventListener('pointermove', drag)
    chart.removeEventListener('lostpointercapture', end)
    chart.removeEventListener('pointercancel', end)
    chart.removeEventListener('pointerup', end)
    ghost.removeAttribute('points')
    if (event.type === 'pointerup' && chart.isConnected && original === chart.dataset.drawing)
      save(face, draft, index)
  }
  chart.focus({ preventScroll: true })
  chart.setPointerCapture(e.pointerId)
  chart.addEventListener('pointermove', drag)
  chart.addEventListener('lostpointercapture', end)
  chart.addEventListener('pointercancel', end)
  chart.addEventListener('pointerup', end)
  drag(e)
}

function addPoint(face: Face, points: Point[], index: number) {
  if (points.length >= capacity) return
  const next = points.slice()
  const a = points[index] ?? { x: 0.1, y: 0.5 }
  const b = points[index + 1] ?? { x: a.x > 0.8 ? a.x - 0.2 : a.x + 0.2, y: a.y }
  const i = points.length ? index + 1 : 0
  next.splice(i, 0, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })
  save(face, next, i)
}
function move(e: KeyboardEvent, face: Face, points: Point[], index: number) {
  const delta = (e.shiftKey ? 12 : 1) / 255
  const pt = points[index] ?? { x: 0.5, y: 0.5 }
  const edited = points.slice()
  switch (e.key) {
    case 'ArrowLeft':
      edited[index] = { ...pt, x: unit(pt.x - delta) }
      break
    case 'ArrowRight':
      edited[index] = { ...pt, x: unit(pt.x + delta) }
      break
    case 'ArrowDown':
      edited[index] = { ...pt, y: unit(pt.y - delta) }
      break
    case 'ArrowUp':
      edited[index] = { ...pt, y: unit(pt.y + delta) }
      break
    case 'Delete':
      edited.splice(index, 1)
      break
    case 'Insert':
      addPoint(face, points, index)
      break
    case 'PageDown':
      face.change({ point: selected(points, index + 1) })
      break
    case 'PageUp':
      face.change({ point: selected(points, index - 1) })
      break
    default:
      return
  }
  e.preventDefault()
  e.stopPropagation()
  if (e.key.startsWith('Arrow') || e.key === 'Delete') save(face, edited, index)
}

function markers({ tick, patch: p }: Face, n: number, points: Point[]) {
  const every = p['every' + n]!
  if (!every || !audible(p, n)) return []
  const now = Math.max(0, tick)
  return range(p['limit' + n]!).flatMap(i => {
    const ordinal = Math.floor(now / every) - i
    if (ordinal < 0) return []
    const motion = launch(p, n, ordinal)
    const age = (now - ordinal * every - motion.delay) / p['duration' + n]!
    if (age < 0 || age >= 1) return []
    return [location(points, motion, age)]
  })
}

function display(state: Face, paths: Point[][]) {
  const p = state.patch,
    n = p.edit!,
    points = paths[n - 1]!
  const index = selected(points, p.point!)
  const pt = points[index]
  const seconds = sourceSeconds(p.sourceCard!)
  const axis = p['axis' + n]
  const color = colors[n - 1]!
  const target = !pt
    ? '—'
    : axis
      ? signed(Math.round(100 * (2 * pt.y - 1))) + '%'
      : Math.round(frequency(pt.y) * 2 ** (p.focus! / 12)) + ' Hz'
  const hint = 'Arrow keys move a point, Page Up and Page Down select it, Insert adds and Delete removes.'
  return html`<div style="background:#0d2227;border-radius:8px;padding:5px;border:2px solid #b99054;
      box-shadow:inset 0 1px 7px #000,0 1px #ffe3aa77;min-width:0">
    <div style="display:flex;gap:3px;justify-content:space-between;flex-wrap:wrap;font:600 11px monospace;color:${color};padding:2px 1px 6px">
      <span>${axis ? 'PAN' : 'FILTER'} ${target}</span>
      <span>${pt ? (pt.x * seconds).toFixed(2) : '—'} / ${seconds.toFixed(2)} s</span>
    </div>
    <svg viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" width="100%" tabindex="0"
      role="group" aria-label="Path ${n} time and height editor. ${hint}" data-drawing="${n}/${p.tool}/${line(points)}"
      @pointerdown=${(e: PointerEvent) => begin(e, state, points)}
      @keydown=${focusedKey((e: KeyboardEvent) => move(e, state, points, index))}
      style="display:block;height:clamp(148px,46cqi,244px);touch-action:none;cursor:crosshair;
        background:linear-gradient(#071424,#0c2631);outline-offset:-2px;border-radius:4px">
      <title>${hint}</title>
      <g transform="scale(4 6)" shape-rendering="crispEdges">
        ${spectrogram(p.sourceCard!).map((path, i) => svg`<path d=${path} fill=${phosphor[i]}/>`)}
      </g>
      ${range(17).map(
        i => svg`<path d="M${(i * width) / 16} 0v${height}" opacity=${i % 4 ? 0.1 : 0.27}
        stroke="#a3e3df"/><path d="M${(i * width) / 16} 0v6" stroke="#acc7c5" stroke-width="2"/>`,
      )}
      ${range(7).map(i => svg`<path d="M0 ${(i + 1) * 24}h${width}" stroke="#d9fcf4" stroke-dasharray="3 4" opacity=".27"/>`)}
      ${[...trails.filter(i => i !== n), n].map(i => {
        const path = paths[i - 1]!,
          tint = colors[i - 1]!
        if (!path.length) return null
        const coords = line(path)
        return svg`<g fill="none" opacity=${i === n ? 1 : audible(p, i) ? 0.8 : 0.21}>
          <polyline points=${coords} stroke="#001517" stroke-width=${i === n ? 7 : 5} stroke-linejoin="round" opacity=".67"/>
          <polyline points=${coords} stroke=${tint} stroke-width=${i === n ? 3 : 2} stroke-linejoin="round"/>
          <circle cx=${path[0]!.x * width} cy=${(1 - path[0]!.y) * height} r="5" stroke=${tint} stroke-width="2" fill="#0c1b23"/>
          ${
            i === n && p.tool === 1
              ? path.map(
                  v => svg`<circle cx=${v.x * width} cy=${(1 - v.y) * height}
            r="2.8" stroke=${tint} fill="#17393a"/>`,
                )
              : null
          }
          ${markers(state, i, path).map(
            ({ x, y }) => svg`<g transform="translate(${x * width} ${(1 - y) * height})">
            <circle r="13" fill=${tint} opacity=".24"/><circle r="6" fill="white" stroke=${tint} stroke-width="3"/>
          </g>`,
          )}
        </g>`
      })}
      ${
        pt
          ? svg`<g transform="translate(${pt.x * width} ${(1 - pt.y) * height})" stroke="#fffad2" fill="none">
        <circle r="10" stroke-width="1.5"/><path d="M-16 0H-5M5 0H16M0 -16V-5M0 5V16" stroke-width="2"/>
      </g>`
          : null
      }
      <polyline data-pencil stroke="white" stroke-linecap="round" stroke-linejoin="round" stroke-width="4" fill="none"/>
    </svg>
  </div>`
}

function drawing(state: Face, paths: Point[][]) {
  const { patch: p, change } = state
  const n = p.edit!,
    points = paths[n - 1]!,
    color = colors[n - 1]!
  const empty = !points.length,
    full = points.length >= capacity
  const index = selected(points, p.point!)
  const busy = empty || paths.every(path => path.length)
  const muted = !!p['mute' + n],
    solo = p.solo === n
  return html`<div style="${block};--accent:${color}">
    <div style=${grid(4)} role="group" aria-label="Drawing layers">
      ${trails.map(i => {
        const name = trailName(p, i),
          populated = paths[i - 1]!.length > 0
        const label = 'Path ' + i + ' · ' + (populated ? name : 'empty')
        return html`<button type="button" style=${key(i === n, colors[i - 1])} aria-label=${label} title=${label}
          aria-pressed=${i === n} @click=${() => change({ edit: i, point: 0 })}>
          <span style="display:block;font:700 12px monospace;color:${i === n ? ink : colors[i - 1]}">
            ${i} ${p.solo === i ? 'S' : p['mute' + i] ? 'M' : populated ? '●' : '○'}</span>
          <span style="display:block;text-overflow:ellipsis;white-space:nowrap;overflow:hidden;padding:0 1px">
            ${populated ? name : 'Empty'}</span>
        </button>`
      })}
    </div>
    <label style="display:flex;align-items:center;gap:7px"><span style=${legend}>Path ${n}</span>
      <input type="text" style="${select};padding:4px 7px;flex:1" aria-label="Path ${n} name" maxlength="12"
        .value=${trailName(p, n)} @change=${(e: Event) => {
          const field = e.currentTarget as HTMLInputElement
          const edits = rename(n, field.value)
          field.value = trailName(edits, n)
          change(edits)
        }}/>
    </label>
    <div style=${grid(4)}>
      <button type="button" style=${key(muted, '#ffa17c')} aria-pressed=${muted}
        @click=${() => change({ ['mute' + n]: Number(!muted) })}>${muted ? 'Unmute' : 'Mute'}</button>
      <button type="button" style=${key(solo, color, empty && !solo)} aria-pressed=${solo} ?disabled=${empty && !solo}
        title=${empty ? 'Draw a path to solo it' : 'Isolate this path'}
        @click=${() => change({ solo: solo ? 0 : n })}>${solo ? 'Unsolo' : 'Solo'}</button>
      <button type="button" style=${key(false, color, busy)} ?disabled=${busy} aria-label="Duplicate path"
        title=${busy ? 'Needs a drawing and an empty slot' : 'Duplicate into the next empty slot'}
        @click=${() => change(duplicate(p, n))}>Copy</button>
      <button type="button" style=${key(false, color, empty)} ?disabled=${empty} title="Remove this drawing"
        @click=${() => save(state, [], 0)}>Clear</button>
    </div>
    ${display(state, paths)}
    <div style=${grid(3)} role="group" aria-label="Drawing tool">
      ${['Redraw', 'Move', 'Append'].map(
        (label, tool) => html`<button type="button"
        style=${key(p.tool === tool, color, tool === 2 && full)} aria-pressed=${p.tool === tool}
        ?disabled=${tool === 2 && full} title=${['Draw a new path', 'Drag the nearest point', 'Add a point at the end · 72 max'][tool]}
        @click=${() => change({ tool })}>${label}</button>`,
      )}
    </div>
    <div style="${grid(3)};grid-template-columns:minmax(0,1.25fr) repeat(2,minmax(0,1fr))">
      <select style=${select} title="Select point for arrow keys" aria-label="Selected point" ?disabled=${empty}
        @change=${(e: Event) => change({ point: Number((e.currentTarget as HTMLSelectElement).value) })}>
        ${
          empty
            ? html`<option>Empty</option>`
            : points.map(
                (_, i) => html`<option value=${i}
          .selected=${i === index}>Pt ${i + 1}/${points.length}</option>`,
              )
        }
      </select>
      <button type="button" style=${key(false, color, full)} ?disabled=${full} title="Insert after point · 72 max"
        @click=${() => addPoint(state, points, index)}>+ Point</button>
      <button type="button" style=${key(false, color, empty)} ?disabled=${empty} title="Remove selected point"
        @click=${() =>
          save(
            state,
            points.filter((_, i) => i !== index),
            index,
          )}>− Point</button>
    </div>
    <div style=${grid(4)} role="group" aria-label="Replace with a shape">
      ${templates.map(
        (name, i) => html`<button type="button" style=${key()}
        title="Replace with ${name}" aria-label="Replace with ${name}" @click=${() => save(state, shape(i), 0)}>
        <svg viewBox="0 0 ${width} ${height}" width="100%" height="16" aria-hidden="true" style="display:block">
          <polyline points=${line(shape(i))} fill="none" stroke=${color} stroke-width="21" stroke-linecap="round"/>
        </svg>${name}
      </button>`,
      )}
    </div>
  </div>`
}

function settings({ patch: p, change }: Face) {
  const n = p.edit!,
    tint = colors[n - 1]!
  const label = (text: string) => 'Path ' + n + ' ' + text
  const set = (field: string, value: number) => change({ [field + n]: value })
  const input = (field: string) => (event: Event) =>
    set(field, Number((event.currentTarget as HTMLInputElement | HTMLSelectElement).value))
  function menu(field: string, text: string, items: string[]) {
    return html`<label style="display:grid;gap:3px;min-width:0">${text}
      <select style=${select} aria-label=${label(text)} @change=${input(field)}>
        ${items.map((s, i) => html`<option value=${i} .selected=${i === p[field + n]}>${s}</option>`)}
      </select>
    </label>`
  }
  function trim(field: string, text: string, min: number, max: number, unit = '%') {
    const value = p[field + n]!
    const shown =
      field === 'center'
        ? Math.round(frequency(value / 100)) + ' Hz'
        : field === 'key'
          ? note(value) + ' · ' + value
          : (min < 0 ? signed(value) : value) + unit
    return html`<label style="display:grid;min-width:0;align-content:end">
      <span style="display:flex;gap:1px 5px;align-items:baseline;justify-content:space-between;flex-wrap:wrap">
        ${text}<output style="font:700 12px monospace;color:${tint}">${shown}</output>
      </span>
      <input style="height:32px;width:100%;margin:0" type="range" aria-label=${label(text)} aria-valuetext=${shown}
        min=${min} max=${max} step="1" .value=${String(value)} @input=${input(field)}/>
    </label>`
  }
  const body = grid(2) + ';gap:5px 12px;align-items:end'
  const trigger = p['key' + n]!,
    enabled = audible(p, n)
  const axis = p['axis' + n]!,
    mode = p['mode' + n]!
  return html`<section style="${block};--accent:${tint}">
    <div style=${legend}>Clock · Path ${n}</div>
    <div style=${body}>
      ${menu('every', 'Trigger', ['Key only', ...range(16).map(i => 'Every ' + (i + 1) + '/16')])}
      ${menu('direction', 'Direction', ['Forward', 'Reverse', 'Alternate', 'Random'])}
      ${trim('duration', 'Travel', 1, 24, '/16')}
      ${trim('limit', 'Voices', 1, 12, '')}
      ${trim('offset', 'Start', 0, 99)}
      ${trim('scatter', 'Start drift', 0, 100)}
      ${trim('jitter', 'Time drift', 0, 95)}
      ${trim('volume', 'Gain', 0, 100)}
      ${trim('key', 'Key', 0, 127)}
      <button type="button" ?disabled=${!enabled} style=${key(enabled, tint, !enabled)}
        title=${enabled ? 'Launch paths assigned to this key while running' : 'Select an audible path to launch'}
        @click=${() => change(strikeKey(p, trigger))}>Strike ${note(trigger)}</button>
    </div>
  </section>
  <section style="${block};--accent:${tint}">
    <div style=${legend}>Optics · Path ${n}</div>
    <div style=${body}>
      ${menu('mode', 'Reader', ['3 grains', 'Phase vocoder'])}
      ${menu('axis', 'Height', ['Filter', 'Pan'])}
      ${trim('pitch', 'Pitch', -24, 24, ' st')}
      ${trim('fine', 'Fine', -100, 100, ' ct')}
      ${trim('width', 'Passband', 4, 96, ' st')}
      ${trim('resonance', 'Resonance', 0, 100)}
      ${axis ? trim('center', 'Center', 0, 100) : trim('pan', 'Pan', -100, 100)}
      ${
        mode
          ? html`<span style="font:600 11px monospace;align-self:center;color:${tint}">512 FFT<br/>128 hop</span>`
          : trim('grain', 'Grain', 9, 180, ' ms')
      }
    </div>
  </section>`
}

export const face: Draw = state => {
  const { patch: p } = state
  const paths = trails.map(n => readTrail(p, n))
  const n = p.edit!,
    active = paths[n - 1]!
  const pointer = markers(state, n, active)[0] ?? active[selected(active, p.point!)]
  return html`<section aria-label="Trail Glass path editor"
    style="background:linear-gradient(108deg,#b46c3f,#f4bb70 40%,#aa6337 90%,#ffe4a4);
      box-shadow:inset 0 1px #ffffcc88,0 3px #452619;border:1px solid #ffda91;border-radius:10px;
      padding:5px;display:grid;grid-template-columns:minmax(0,1fr);gap:5px;color:${cream};
      font:600 clamp(11px,2.8cqi,13px)/1.3 system-ui;font-variant-numeric:tabular-nums">
    ${compass(pointer?.x ?? 0.5)}
    ${drawing(state, paths)}
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,250px),1fr));gap:5px">
      ${settings(state)}
    </div>
  </section>`
}
