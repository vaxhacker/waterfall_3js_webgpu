import { kitDials, kitPrograms } from '@waterfallsim/sdk/parameters'
import type { Dial, Face, Generator, Hit, Patch } from '@waterfallmusic/sdk/generators/types'

// Clock audit: rates subdivide the host loop. The patch has no tempo, tuning or swing.
// Roles follow the two 16-pad sampler maps, then a separate General MIDI percussion map.
const dust = [
  'Kick',
  'Snare',
  'Clap',
  'Rim',
  'Closed hat',
  'Open hat',
  'Shaker',
  'Cymbal',
  'Low tom',
  'High tom',
  'Hand drum',
  'Cowbell',
  'Alt kick',
  'Alt snare',
  'Pop',
  'Sweep',
]
const neon = [
  'Kick',
  'Snare',
  'Clap',
  'Rim',
  'Closed hat',
  'Open hat',
  'Tambourine',
  'Crash',
  'Low tom',
  'High tom',
  'Hand drum',
  'Clave',
  'Alt kick',
  'Alt snare',
  'Ping',
  'Laser',
]
const gm = [
  'Kick',
  'Snare',
  'Clap',
  'Rim',
  'Closed hat',
  'Open hat',
  'Shaker',
  'Crash',
  'Low tom',
  'High tom',
  'Conga',
  'Cowbell',
  'Alt kick',
  'Alt snare',
  'Claves',
  'Ride',
]
const names = [dust, neon, gm]
const maps = ['Dust Circuit', 'Neon Punch', 'GM drums']
const gmKeys = [36, 38, 39, 37, 42, 46, 82, 49, 45, 50, 64, 56, 35, 40, 75, 51]
const order = [0, 1, 4, 5, 2, 3, 6, 11, 8, 9, 10, 7, 12, 13, 14, 15]
const range = (n: number) => Array.from({ length: n }, (_, i) => i)
const rows = range(16)
const rates = [4, 8, 16, 32, 64]
const strikes = [1, 2, 3, 4, 6, 8]
const clamp = (n: number, low: number, high: number) => Math.max(low, Math.min(high, n))
const unit = (p: Patch, r: number) => 16 / rates[p[`rate${r}`]!]!
const slot = (p: Patch, r: number) => p[`slot${r}`]!
const role = (p: Patch, r: number) => names[p.map!]![slot(p, r)]!
const pitch = (p: Patch, s: number) => (p.map === 2 ? gmKeys[s]! : 36 + s)

// Three independent (first velocity, last velocity, strike count) triples per integer.
// 98304³ < 2^50, so JSON round trips and place-value updates are lossless.
const radix = 128 * 128 * strikes.length
const maxWord = radix ** 3 - 1
const words = range(32) // 24 sixteenths × 4 subdivisions
const key = (r: number, w: number) => `pad${r}_${w}`
type Cell = { first: number; last: number; count: number }
const single = (velocity: number): Cell => ({ first: velocity, last: velocity, count: 1 })

export function readCell(p: Patch, r: number, index: number): Cell {
  const word = p[key(r, Math.floor(index / 3))]!
  const value = Math.floor(word / radix ** (index % 3)) % radix
  const first = value % 128
  const count = strikes[Math.floor(value / 16384)]!
  return { first, count, last: count === 1 ? first : Math.max(1, Math.floor(value / 128) % 128) }
}

function write(p: Patch, edits: Patch, r: number, index: number, cell: Cell) {
  const k = key(r, Math.floor(index / 3))
  const scale = radix ** (index % 3)
  const word = edits[k] ?? p[k]!
  const { first, last, count } = cell
  const digit = first ? first + (count === 1 ? first : last) * 128 + strikes.indexOf(count) * 16384 : 0
  edits[k] = word + scale * (digit - (Math.floor(word / scale) % radix))
}

function blank(r: number): Patch {
  return Object.fromEntries(words.map(i => [key(r, i), 0]))
}

// Re-quantize anchors across the whole memory so shortening a loop is reversible.
// Refuse a coarser grid if two hits would have to share the same cell.
export function changeRate(p: Patch, r: number, rate: number): Patch | null {
  const old = unit(p, r)
  const next = 16 / rates[rate]!
  const edits = { ...blank(r), [`rate${r}`]: rate }
  let previous = -1
  for (let i = 0; i * old < 24; i++) {
    const cell = readCell(p, r, i)
    if (!cell.first) continue
    const dest = Math.floor((i * old) / next)
    if (dest === previous) return null
    write(p, edits, r, dest, cell)
    previous = dest
  }
  return edits
}

export function fillRow(p: Patch, r: number, length: number, stride: 0 | 2 | 4 | 8): Patch {
  const edits: Patch = {}
  for (let i = 0; i * unit(p, r) < length; i += stride || 1) {
    if (!stride || !readCell(p, r, i).first) write(p, edits, r, i, single(stride ? p.brush! : 0))
  }
  return edits
}

// One cyclic permutation of the unlocked slots. Even two unlocked pads can trade sounds.
export function rerollSounds(p: Patch): Patch {
  const free = rows.filter(r => !p[`lock${r}`])
  if (free.length < 2) return {}
  const seed = (p.draw! + 1) % 65536
  const edits: Patch = { draw: seed }
  let state = seed
  for (let i = free.length - 1; i > 0; i--) {
    state = (state * 1664525 + 1013904223) >>> 0
    const j = Math.floor(((i + 1) * state) / 4294967296)
    const before = free[i]!
    free[i] = free[j]!
    free[j] = before
  }
  free.forEach((r, i) => {
    edits[`slot${r}`] = slot(p, free[(i + 1) % free.length]!)
  })
  return edits
}

const velocity = ({ first, last, count }: Cell, j: number) =>
  Math.round(first + ((last - first) * j) / Math.max(1, count - 1))

function part(p: Patch, r: number, length: number): Hit[] {
  const notes: Hit[] = []
  const width = unit(p, r)
  const note = pitch(p, slot(p, r))
  for (let i = 0; i * width < length; i++) {
    const cell = readCell(p, r, i)
    if (!cell.first) continue
    const gap = width / cell.count
    for (let j = 0; j < cell.count; j++) {
      const at = i * width + j * gap
      if (at >= length) break
      notes.push({
        note,
        at,
        length: Math.min(length - at, (gap * p.gate!) / 100),
        velocity: velocity(cell, j),
      })
    }
  }
  return notes
}

const included = (p: Patch, r: number) => (p.stem! > 0 ? p.stem === r + 1 : p.stem !== -r - 1)

export function generate(p: Patch, length: number): Hit[] {
  const parts = rows
    .filter(r => included(p, r))
    .map(r => part(p, r, length))
    .filter(a => a.length)
  const total = parts.reduce((n, a) => n + a.length, 0)
  // Preserve every active voice, then share the remaining slots in proportion
  // to its extra hits. Thinning the merged list can silence entire drum rows.
  let extra = 0
  const budget = (n: number) => Math.round((n * (512 - parts.length)) / (total - parts.length))
  const notes = parts.flatMap(a => {
    if (total <= 512) return a
    const before = budget(extra)
    extra += a.length - 1
    const keep = 1 + budget(extra) - before
    return range(keep).map(i => a[Math.floor((i * a.length) / keep)]!)
  })
  return notes.sort((a, b) => a.at - b.at || a.note - b.note)
}

// A host with multi-track access can install each numeric patch independently.
export function splitPads(p: Patch, length: number) {
  return rows
    .map(r => ({
      name: role(p, r),
      patch: { ...p, row: r, stem: r + 1 },
      notes: generate({ ...p, stem: r + 1 }, length),
    }))
    .filter(track => track.notes.length)
}

// The single-track face transfers one named part using a selectable text field.
// Include its gate and mapping, never unrelated rows or any host clock values.
export function partCode(p: Patch, r: number) {
  const fields = [p.map!, slot(p, r), p[`rate${r}`]!, p.gate!, ...words.map(w => p[key(r, w)]!)]
  while (fields.length > 5 && !fields.at(-1)) fields.pop()
  return 'POP1.' + fields.map(v => v.toString(36)).join('.')
}

export function takePart(p: Patch, code: string): Patch | null {
  const fields = code.trim().split('.')
  if (fields.shift() !== 'POP1' || fields.length < 5 || fields.length > 36) return null
  if (fields.some(field => !/^[a-z0-9]{1,10}$/.test(field))) return null
  const values = fields.map(v => parseInt(v, 36))
  const map = values[0]!,
    sound = values[1]!,
    rate = values[2]!,
    gate = values[3]!
  const data = values.slice(4)
  const r = rows.find(i => slot(p, i) === sound)
  if (map !== p.map || r === undefined || !rates[rate] || gate < 5 || gate > 100) return null
  if (data.length > rates[rate]! / 2 || data.some(v => v > maxWord) || data.every(v => !v)) return null
  for (const word of data) {
    for (let n = word; n > 0; n = Math.floor(n / radix)) {
      const digit = n % radix
      if (digit && (!(digit % 128) || !(Math.floor(digit / 128) % 128))) return null
    }
  }
  const edits: Patch = { ...blank(r), row: r, stem: r + 1, [`rate${r}`]: rate, gate, cursor: 0 }
  data.forEach((v, w) => {
    edits[key(r, w)] = v
  })
  return edits
}

// Read-only timing probe for hosts that provide a displaced note list. Compare by
// pitch and occurrence, ignoring unmatched parts and roll interiors between ticks.
export function offbeatOffset(reference: readonly Hit[], observed: readonly Hit[]): number | null {
  const offsets: number[] = []
  const pitches = new Set(reference.map(n => n.note))
  for (const note of pitches) {
    const expected = reference.filter(n => n.note === note)
    const actual = observed.filter(n => n.note === note)
    if (actual.length !== expected.length) continue
    expected.forEach(({ at }, i) => {
      const delta = actual[i]!.at - at
      if (at % 2 === 1 && Math.abs(delta) <= 0.5) offsets.push(delta)
    })
  }
  return offsets.length ? offsets.sort((a, b) => a - b)[Math.floor(offsets.length / 2)]! : null
}

function dial(key: string, label: string, min: number, max: number, value: number, hidden = true): Dial {
  return { key, label, min, max, value, step: 1, hidden }
}

const controls: Dial[] = [
  { ...dial('map', 'Kit map', 0, 2, 0, false), choices: maps },
  { ...dial('brush', 'Brush velocity', 1, 127, 99, false), actionOnly: true },
  { ...dial('gate', 'Gate', 5, 100, 62, false), unit: '%' },
  dial('mode', 'Editor', 0, 3, 0),
  dial('row', 'Selected row', 0, 15, 0),
  dial('cursor', 'Selected 64th', 0, 95, 0),
  dial('draw', 'Shuffle seed', 0, 65535, 32),
  dial('stem', 'Isolate or omit row', -16, 16, 0),
  ...rows.flatMap(r => [
    dial(`rate${r}`, `Row ${r + 1} rate`, 0, 4, 2),
    dial(`slot${r}`, `Row ${r + 1} pad`, 0, 15, order[r]!),
    dial(`lock${r}`, `Row ${r + 1} lock`, 0, 1, 0),
    ...words.map(i => dial(key(r, i), `Row ${r + 1} cells ${3 * i + 1}–${3 * i + 3}`, 0, maxWord, 0)),
  ]),
]
const empty: Patch = Object.fromEntries(controls.map(d => [d.key, d.value]))

type Line = [
  row: number,
  denominator: number,
  pulses: [index: number, first: number, hits?: number, end?: number][],
]

function program(settings: Patch, ...lines: Line[]): Patch {
  const p = { ...empty, ...settings }
  for (const [row, denominator, pulses] of lines) {
    p[`rate${row}`] = rates.indexOf(denominator)
    for (const [index, first, count = 1, last = first] of pulses) {
      write(p, p, row, index, { first, last, count })
    }
  }
  return p
}

const cherry = program(
  {},
  [
    0,
    16,
    [
      [0, 119],
      [3, 69],
      [6, 98],
      [8, 113],
      [10, 85],
      [15, 54],
      [16, 116],
      [22, 90],
    ],
  ],
  [
    1,
    8,
    [
      [2, 110],
      [6, 115],
      [7, 36, 3, 78],
      [10, 109],
    ],
  ],
  [2, 16, range(12).map(i => [i * 2, i % 2 ? 91 : 52])],
  [
    3,
    16,
    [
      [7, 62, 2, 87],
      [13, 78],
      [19, 74],
    ],
  ],
  [
    4,
    16,
    [
      [4, 66],
      [12, 74],
      [20, 64],
    ],
  ],
  [
    7,
    16,
    [
      [5, 54],
      [11, 62],
    ],
  ],
)
const presets = [
  { name: 'Cherry Pop', patch: cherry },
  {
    name: 'Mint Chip',
    patch: program(
      { map: 1, gate: 38, brush: 83 },
      [0, 4, range(6).map(i => [i, i % 2 ? 98 : 118])],
      [
        1,
        16,
        [
          [4, 101],
          [9, 40, 2, 71],
          [12, 99],
          [15, 85, 6, 20],
          [20, 104],
        ],
      ],
      [2, 32, range(12).map(i => [i * 4 + 1, 48 + (i % 3) * 19])],
      [3, 8, range(6).map(i => [i * 2 + 1, 75])],
      [
        6,
        16,
        [
          [1, 41],
          [5, 58],
          [11, 36],
          [14, 72],
          [17, 44],
        ],
      ],
    ),
  },
  {
    name: 'Lemon Twist',
    patch: program(
      { map: 2, gate: 82, brush: 108 },
      [
        0,
        16,
        [
          [0, 123],
          [5, 95],
          [7, 82],
          [11, 119],
          [14, 92],
          [17, 117],
          [21, 90],
        ],
      ],
      [
        1,
        16,
        [
          [2, 51],
          [4, 104],
          [9, 35],
          [12, 117],
          [14, 49, 4, 87],
          [20, 113],
        ],
      ],
      [2, 8, range(12).map(i => [i, 93 - (i % 3) * 15, 3, 45])],
      [
        3,
        16,
        [
          [3, 82],
          [10, 74],
          [15, 67],
          [19, 81],
        ],
      ],
      [
        8,
        16,
        [
          [6, 62],
          [13, 75],
          [22, 87],
        ],
      ],
    ),
  },
]

// The grid shows at most eight pads across. Every row shares the same time window.
const tints = ['#ff8198', '#ffc85d', '#64e0c1', '#b9a2ff']
const cream = '#fff3d6'
const plum = '#311c39'
const chip = (active: boolean, tint = cream) =>
  `padding:3px 6px;font:700 12px/1.1 system-ui;border-radius:10px;min-height:32px;
  border:1px solid ${plum};box-shadow:inset 0 2px #ffffff35,0 2px #211228;
  color:${active ? plum : cream};background:${active ? tint : '#513855'}`

function levelShift(cell: Cell, brush: number, delta: number): Cell {
  const first = clamp((cell.first || brush) + delta, 1, 127)
  const last = cell.count > 1 ? clamp(cell.last + first - cell.first, 1, 127) : first
  return { ...cell, first, last }
}

function stroke(
  state: Face,
  event: PointerEvent,
  row: number,
  index: number,
  pageStart: number,
  pageEnd: number,
) {
  if (event.button || !event.isPrimary) return
  const { patch: p, change } = state
  const button = event.currentTarget as HTMLButtonElement
  const grid = button.parentElement!.getBoundingClientRect()
  const width = unit(p, row)
  const initial = readCell(p, row, index)
  const previous: Patch = {}
  const focus = (i: number) => ({ row, cursor: Math.max(pageStart, i * width) * 4 })
  let motion = ''
  let last = index
  let oldVelocity = -1
  const put = (i: number, cell: Cell) => {
    write(p, previous, row, i, cell)
    change({ ...previous, ...focus(i) })
  }
  const move = (e: PointerEvent) => {
    if (event.pointerId !== e.pointerId) return
    const dx = e.clientX - event.clientX,
      dy = event.clientY - e.clientY
    if (!motion && Math.max(Math.abs(dx), Math.abs(dy)) < 5) return
    if (!motion) motion = Math.abs(dx) > Math.abs(dy) ? 'paint' : 'level'
    if (motion === 'level') {
      const level = levelShift(initial, p.brush!, Math.round(dy * 1.5))
      if (oldVelocity === level.first) return
      oldVelocity = level.first
      put(index, level)
      return
    }
    const time = pageStart + ((e.clientX - grid.left) / grid.width) * (pageEnd - pageStart)
    const next = clamp(
      Math.floor(time / width),
      Math.floor(pageStart / width),
      Math.ceil(pageEnd / width) - 1,
    )
    if (next === last) return
    const ink = single(initial.first ? 0 : p.brush!)
    for (let j = Math.min(last, next); j <= Math.max(last, next); j++) {
      if (!ink.first || !readCell(p, row, j).first) write(p, previous, row, j, ink)
    }
    last = next
    change({ ...previous, ...focus(next) })
  }
  const stop = (e: PointerEvent) => {
    if (event.pointerId !== e.pointerId) return
    button.removeEventListener('pointermove', move)
    button.removeEventListener('lostpointercapture', stop)
    button.removeEventListener('pointerup', stop)
    button.removeEventListener('pointercancel', stop)
    if (e.type !== 'pointerup') return
    if (!motion || (motion === 'paint' && !Object.keys(previous).length)) {
      put(index, single(initial.first ? 0 : p.brush!))
    }
  }
  button.setPointerCapture(event.pointerId)
  button.addEventListener('pointermove', move)
  button.addEventListener('lostpointercapture', stop)
  button.addEventListener('pointerup', stop)
  button.addEventListener('pointercancel', stop)
}

const field = `background:${cream};color:${plum};font:bold 12px system-ui;border:1px solid ${plum};
  border-radius:8px;padding:4px;box-shadow:inset 0 -2px #8b526733;min-height:32px;min-width:0;max-width:100%;color-scheme:light`
const flex = 'display:flex;align-items:center;gap:5px;flex-wrap:wrap'
// Wrap the row selector above the pads when eight cells would be narrower than 30px.
const rack = 'display:flex;flex-wrap:wrap;align-items:center;gap:3px 4px'
const rackLabel = 'flex:1 0 clamp(60px,16cqi,102px)'
const rackSteps = 'flex:100 1 240px;min-width:0'

function lane(state: Face, r: number, start: number, stop: number, cursor: number) {
  const { html, svg, patch: p, change, tick } = state
  const tint = tints[r % 4]!
  const width = unit(p, r)
  const first = Math.floor(start / width)
  const size = Math.ceil(stop / width) - first
  // The last beat can be partial. Keep its width aligned with the ruler above.
  const columns = range(size)
    .map(j => {
      const at = (first + j) * width
      const visible = Math.min(stop, at + width) - Math.max(start, at)
      return `minmax(0,${visible * 4}fr)`
    })
    .join(' ')
  const active = p.row === r
  const label = role(p, r)
  return html`<div style="${rack};opacity:${included(p, r) ? 1 : 0.64}">
    <button type="button" aria-label=${`Edit row ${r + 1} ${label} at 1/${rates[p[`rate${r}`]!]}`}
      aria-pressed=${active} @click=${() => change({ row: r })}
      style="${chip(active, tint)};${rackLabel};display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:2px 8px;padding:4px 1px;min-height:34px;line-height:1.1;font-size:clamp(11px,2.8cqi,12px)">
      <span style="display:block;overflow-wrap:anywhere;color:${active ? plum : tint}">${label}</span>
      <span style="font:600 10px monospace">${p[`lock${r}`] ? '◆ ' : ''}1/${rates[p[`rate${r}`]!]}</span>
    </button>
    <div style="${rackSteps};display:grid;grid-template-columns:${columns}">
      ${range(size).map(j => {
        const i = first + j
        const cell = readCell(p, r, i)
        const on = !!cell.first
        const lit = tick >= i * width && tick < (i + 1) * width && tick >= start && tick < stop
        const chosen = active && Math.floor(cursor / width) === i
        const bead = on ? tint : (i * width) % 4 === 0 ? '#836981' : '#544157'
        const title =
          `${label} · step ${i + 1} · ${on ? `velocity ${cell.first}` : 'rest'}` +
          (cell.count > 1 ? ` · ${cell.count} strikes to ${cell.last}` : '')
        const action = () => {
          const edits: Patch = { row: r, cursor: Math.max(i * width, start) * 4 }
          if (!p.mode) write(p, edits, r, i, single(on ? 0 : p.brush!))
          change(edits)
        }
        return html`<button type="button" title=${title} aria-label=${title}
          aria-pressed=${p.mode ? chosen : on}
          @keydown=${(e: KeyboardEvent) => {
            if (p.mode || !['ArrowUp', 'ArrowDown', 'Delete'].includes(e.key)) return
            e.preventDefault()
            e.stopPropagation()
            const edits: Patch = { row: r, cursor: Math.max(i * width, start) * 4 }
            const delta = (e.key === 'ArrowUp' ? 1 : -1) * (e.shiftKey ? 8 : 1)
            write(p, edits, r, i, e.key === 'Delete' ? single(0) : levelShift(cell, p.brush!, delta))
            change(edits)
          }}
          @pointerdown=${(e: PointerEvent) => {
            if (!p.mode) stroke(state, e, r, i, start, stop)
          }}
          @click=${(e: MouseEvent) => {
            if (p.mode || !e.detail) action()
          }}
          style="background:transparent;border:0;box-shadow:none;padding:2px 1px;touch-action:${p.mode ? 'manipulation' : 'none'};user-select:none;border-radius:10px">
          <span style="display:grid;grid-template-columns:minmax(0,1fr);place-items:center;position:relative;height:39px;border-radius:12px;
            background:radial-gradient(ellipse at 38% 9%,#fff9,transparent 19%),
              linear-gradient(165deg,#fff3,transparent 38%,#36132b1a 75%,#34173348),${bead};
            box-shadow:inset 0 2px #fff5,inset 0 -4px #240f3366,0 2px #170c20,${lit ? `0 0 14px ${tint}` : '0 0 transparent'};
            border:2px solid ${lit ? 'white' : chosen ? cream : '#29192f'};
            transform:translateY(${lit ? 2 : 0}px);transition:transform 65ms;pointer-events:none">
            ${
              on
                ? svg`<svg width="32" height="22" viewBox="0 0 32 22" preserveAspectRatio="none" aria-hidden="true">
              ${range(cell.count).map(k => {
                const h = 3 + (14 * velocity(cell, k)) / 127
                const w = Math.min(8, 26 / cell.count - 1)
                const x = 3 + ((k + 0.5) * 26) / cell.count - w / 2
                return svg`<rect x=${x} width=${w} y=${20 - h} height=${h} rx=${w / 2} fill=${plum} />`
              })}
            </svg>`
                : svg`<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
              <circle cx="6" cy="7" r="2.8" fill="#ffffff42"/><circle cx="6" cy="6" r="2.8" fill="#291831"/>
            </svg>`
            }
          </span>
        </button>`
      })}
    </div>
  </div>`
}

function paint(state: Face, r: number) {
  const { html, patch: p, change, length } = state
  const grids = rates.map((_, i) => changeRate(p, r, i))
  const rate = p[`rate${r}`]!
  return html`<div style=${flex}>
    <label style="${flex};margin-right:auto">Rate
      <select aria-label="Row subdivision" style=${field}
        @change=${(e: Event) => {
          const edits = grids[Number((e.currentTarget as HTMLSelectElement).value)]
          if (edits) change(edits)
        }}>
        ${rates.map(
          (n, i) => html`<option value=${i} .selected=${i === rate} ?disabled=${!grids[i]}>
          1/${n}${grids[i] ? '' : ' · clash'}
        </option>`,
        )}
      </select>
    </label>
    <span style=${flex}>Fill
      ${([2, 4, 8] as const).map(
        n => html`<button type="button" style="${chip(false)};min-width:30px"
        aria-label=${`Fill every ${n} steps on ${role(p, r)}`}
        @click=${() => change(fillRow(p, r, length, n))}>${n}</button>`,
      )}
    </span>
    <button type="button" style=${chip(false)} title="Clear this row in the current loop"
      @click=${() => change(fillRow(p, r, length, 0))}>Clear row</button>
  </div>`
}

function roll(state: Face, r: number, index: number) {
  const { html, patch: p, change } = state
  const current = readCell(p, r, index)
  const cell = current.first ? current : single(p.brush!)
  const edit = (next: Cell) => {
    const edits: Patch = {}
    write(p, edits, r, index, next)
    change(edits)
  }
  const level = (label: string, key: 'first' | 'last') => html`
    <label style="${flex};flex:1 1 160px">
      ${label} <strong style="min-width:3ch">${cell[key]}</strong>
      <input type="range" min="1" max="127" step="1" aria-label=${label} .value=${String(cell[key])}
        style="height:25px;flex:1;margin:0" @input=${(e: Event) =>
          edit({ ...cell, [key]: Number((e.currentTarget as HTMLInputElement).value) })} />
    </label>`
  return html`<div style=${flex}>
    <button type="button" style=${chip(false)}
      @click=${() => edit(single(current.first ? 0 : p.brush!))}>${current.first ? 'Erase' : 'Add hit'}</button>
    <span style=${flex}>Strikes
      ${strikes.map(
        n => html`<button type="button" aria-pressed=${!!current.first && current.count === n}
        style="${chip(!!current.first && current.count === n, tints[r % 4])};min-width:27px"
        @click=${() => edit({ ...cell, count: n })}>${n}</button>`,
      )}
    </span>
  </div>
  <div style=${flex}>${level('Velocity', 'first')}${cell.count > 1 ? level('End velocity', 'last') : null}</div>`
}

function sounds(state: Face, r: number) {
  const { html, patch: p, change } = state
  const locked = !!p[`lock${r}`]
  const free = rows.filter(i => !p[`lock${i}`]).length
  return html`<div style=${flex}>
    <select style=${field} aria-label="Swap pad sound" ?disabled=${locked} @change=${(e: Event) => {
      const other = Number((e.currentTarget as HTMLSelectElement).value)
      change({ [`slot${r}`]: slot(p, other), [`slot${other}`]: slot(p, r) })
    }}>
      ${[...rows]
        .sort((a, b) => slot(p, a) - slot(p, b))
        .map(
          i =>
            html`<option value=${i} .selected=${r === i} ?disabled=${i !== r && !!p[`lock${i}`]}>
          ${pitch(p, slot(p, i))} · ${role(p, i)}
        </option>`,
        )}
    </select>
    <button type="button" aria-pressed=${locked} style=${chip(locked, tints[r % 4])}
      @click=${() => change({ [`lock${r}`]: Number(!locked) })}>${locked ? 'Unlock' : 'Lock'}</button>
    <button type="button" style=${chip(false)} ?disabled=${free < 2} title=${free < 2 ? 'Two unlocked pads required' : 'Shuffle unlocked pads'}
      @click=${() => change(rerollSounds(p))}>Reroll ${free} unlocked</button>
  </div>
  <div>${maps[p.map!]} · ${free} / ${rows.length} unlocked</div>`
}

function split(state: Face, r: number) {
  const { html, patch: p, change, length } = state
  const hasPart = part(p, r, length).length > 0
  const submit = (event: SubmitEvent) => {
    event.preventDefault()
    const input = (event.currentTarget as HTMLFormElement).querySelector('input')!
    const edits = takePart(p, input.value)
    if (!edits) {
      input.setCustomValidity('Empty row, invalid code or different kit map.')
      input.reportValidity()
      return
    }
    input.value = ''
    change(edits)
  }
  return html`<div style=${flex}>
    ${[0, r + 1, -r - 1].map(
      (stem, i) => html`<button type="button" style=${chip(p.stem === stem, tints[r % 4])}
      aria-pressed=${p.stem === stem} @click=${() => change({ stem })}>
      ${['Full kit', 'Only row', 'Omit row'][i]}</button>`,
    )}
    ${
      hasPart
        ? html`<label style="${flex};min-width:0;flex:1 1 175px">Row code<input style="${field};flex:1 1 100px" readonly aria-label="Current row code"
      .value=${partCode(p, r)} @click=${(e: Event) => (e.currentTarget as HTMLInputElement).select()}
      @focus=${(e: Event) => (e.currentTarget as HTMLInputElement).select()}/></label>`
        : 'Empty row'
    }
  </div>
  <form style=${flex} @submit=${submit}>
    <input type="text" required maxlength="400" placeholder="New row code" aria-label="New row code"
      style="${field};flex:1 1 100px" @input=${(e: Event) => (e.currentTarget as HTMLInputElement).setCustomValidity('')}/>
    <button style=${chip(false)} type="submit">Replace &amp; isolate</button>
  </form>`
}

function sweet(state: Face) {
  const { svg, tick } = state
  const turn = Math.max(0, tick) * 45
  return svg`<svg viewBox="0 0 72 40" width="62" height="35" aria-hidden="true">
    <g transform="rotate(-9 36 20)" stroke="#44213c" stroke-linejoin="round" stroke-width="1.8">
      <path d="M27 21 5 8 7 17 3 22 8 26 6 33Z M45 21 67 8 65 17 69 22 64 26 66 33Z" fill="#ffb950"/>
      <path d="m10 18 11 3-9 4m50-7-11 3 9 4" fill="none"/>
      <circle cx="36" cy="21" r="17" fill="#ff6f90"/>
      <g transform=${`rotate(${turn} 36 21)`}>
        ${range(6).map(
          k => svg`<path fill="#fff6db" stroke="none" transform=${`rotate(${k * 60} 36 21)`}
          d="M36 21Q31 12 36 5A16 16 0 0 1 44 7Q34 11 36 21"/>`,
        )}
      </g>
      <ellipse cx="31" cy="11" rx="6" ry="2" transform="rotate(-25 31 11)" fill="white" stroke="none"/>
    </g>
  </svg>`
}

function face(state: Face) {
  const { patch: p, html, svg, tick, notes, length, change } = state
  const r = p.row!
  const bank = Math.floor(r / 4)
  const lanes = range(4).map(i => bank * 4 + i)
  const span = 8 * Math.min(1, ...lanes.map(i => unit(p, i)))
  const cursor = Math.min(p.cursor! / 4, length - 0.25)
  const page = Math.floor(cursor / span)
  const start = page * span
  const stop = Math.min(start + span, length)
  const pages = Math.ceil(length / span)
  const i = Math.floor(cursor / unit(p, r))
  const current = readCell(p, r, i)
  const selected = role(p, r)
  const keyNumber = pitch(p, slot(p, r))
  const offset = offbeatOffset(part(p, r, length), notes)
  const stem = p.stem!
  return html`<section aria-label="Pebble Pop drum rows"
    style="color:${cream};background:linear-gradient(140deg,#62324e,#3a223f 55%,#512647);
      border:2px solid #ff98a9;padding:6px;border-radius:16px;box-shadow:inset 0 0 0 2px #301632;
      display:grid;gap:7px;font:500 12px/1.35 system-ui">
    <div style="display:grid;align-items:center;gap:4px;grid-template-columns:clamp(26px,9cqi,60px) minmax(0,1fr) minmax(0,1.1fr);
      background:repeating-linear-gradient(-49deg,#ff829b 0 12px,#ffb4b3 12px 24px);padding:3px 5px;border-radius:10px">
      ${sweet(state)}
      <select style="${field};font-size:clamp(10px,3cqi,12px)" aria-label="Pad rows"
        @change=${(e: Event) => change({ row: Number((e.currentTarget as HTMLSelectElement).value) * 4 })}>
        ${range(4).map(b => html`<option value=${b} .selected=${b === bank}>Rows ${b * 4 + 1}–${b * 4 + 4}</option>`)}
      </select>
      <select style="${field};font-size:clamp(10px,3cqi,12px)" aria-label="Loop window" ?disabled=${pages === 1}
        @change=${(e: Event) => change({ cursor: span * Number((e.currentTarget as HTMLSelectElement).value) * 4 })}>
        ${range(pages).map(
          j => html`<option value=${j} .selected=${j === page}>
          Steps ${j * span + 1}–${Math.min(length, (j + 1) * span)}
        </option>`,
        )}
      </select>
    </div>
    <div style="display:grid;gap:2px;background:#22132b;border-radius:11px;padding:5px;box-shadow:inset 0 2px 4px #140b1d">
      <div style="${rack};font:700 10px monospace;text-align:center;letter-spacing:0.06em;color:#ffe3bd">
        <span style=${rackLabel}>PAD</span>
        <div style="${rackSteps};display:grid;grid-template-columns:repeat(${stop - start},1fr)">
          ${range(stop - start).map(j => html`<span style="color:${Math.floor(tick) === start + j ? 'white' : '#d7b6c8'}">${j + start + 1}</span>`)}
        </div>
      </div>
      ${lanes.map(row => lane(state, row, start, stop, cursor))}
      <div style="${rack};margin-top:4px">
        <span style="${rackLabel};font:700 10px monospace;text-align:center">LOOP</span>
        <svg style=${rackSteps} viewBox="0 0 480 28" height="22" width="100%" preserveAspectRatio="none" role="img"
          aria-label=${`Loop overview, sixteenths ${start + 1} through ${stop} selected`}>
          <rect x="0" width="480" height="28" fill="#110b1a" rx="5"/>
          <rect x=${(480 * start) / length} y="1" height="26" rx="4" fill="#59405a"
            width=${(480 * (stop - start)) / length} stroke="#fdcc9a" stroke-width="1"/>
          ${lanes.map((row, j) =>
            notes
              .filter(n => n.note === pitch(p, slot(p, row)))
              .map(
                n =>
                  svg`<rect x=${(480 * n.at) / length} y=${3 + j * 6} height="4" rx="1.5" fill=${tints[j]}
              width=${Math.max(2, (480 * n.length) / length)} opacity=${0.35 + n.velocity / 198}/>`,
              ),
          )}
          ${tick >= 0 ? svg`<path d=${`M${(480 * tick) / length} 0v28`} stroke="#fff" stroke-width="3"/>` : null}
        </svg>
      </div>
    </div>
    <div style="display:grid;gap:4px;grid-template-columns:1fr 1fr 1.2fr 1fr">
      ${['Paint', 'Roll', 'Sounds', 'Split'].map(
        (mode, n) => html`
        <button type="button" style="${chip(n === p.mode, tints[n])};padding:3px" aria-pressed=${p.mode === n}
          @click=${() => change({ mode: n })}>${mode}</button>`,
      )}
    </div>
    <div style="display:grid;gap:7px;padding:5px 3px">
      <div style="${flex};font:700 11px/1.25 monospace">
        <strong style="color:${tints[r % 4]}">${selected} · MIDI ${keyNumber}</strong>
        <span>Step ${i + 1} · ${current.first ? 'Vel ' + current.first + (current.count > 1 ? ' ×' + current.count : '') : 'Rest'}</span>
        ${offset === null ? null : html`<span style="margin-left:auto" title="Selected row relative to straight sixteenths, before host swing">Offbeat ${offset ? (offset * 100).toFixed(1) + '%' : 'on grid'}</span>`}
      </div>
      ${
        stem
          ? html`<div style=${flex}>
        ${stem > 0 ? 'Only' : 'Omit'} ${role(p, Math.abs(stem) - 1)}
        ${p.mode !== 3 ? html`<button type="button" style=${chip(false)} @click=${() => change({ stem: 0 })}>Restore kit</button>` : null}
      </div>`
          : null
      }
      ${[() => paint(state, r), () => roll(state, r, i), () => sounds(state, r), () => split(state, r)][p.mode!]!()}
      ${notes.length === 512 ? html`<div>512-hit limit · Dense rolls may be thinned</div>` : null}
    </div>
  </section>`
}

export const generator: Generator = {
  id: 'pebblegrid',
  title: 'Pebble Pop',
  accent: '#ff94ae',
  help: 'Paint a beat on 16 named rows. Tap a row to set its rate, or choose Roll to shape a hit. Kit names follow the selected MIDI map.',
  linearPads: p => p.map !== 2,
  dials: [...kitDials('Track MIDI'), ...controls.map(d => ({ ...d, value: cherry[d.key]! }))],
  presets: kitPrograms(presets),
  generate,
  face,
}
