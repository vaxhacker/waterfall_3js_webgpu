import type { Dial, Face, Generator, Hit, Patch } from '@waterfallmusic/sdk/generators/types'

// No local clock. Each cursor is a pure function of the host's straight pattern position.
const scales = [
  { name: 'Minor pent.', steps: [0, 3, 5, 7, 10] },
  { name: 'Major pent.', steps: [0, 2, 4, 7, 9] },
  { name: 'Major', steps: [0, 2, 4, 5, 7, 9, 11] },
  { name: 'Minor', steps: [0, 2, 3, 5, 7, 8, 10] },
  { name: 'Dorian', steps: [0, 2, 3, 5, 7, 9, 10] },
  { name: 'Phrygian', steps: [0, 1, 3, 5, 7, 8, 10] },
  { name: 'Lydian', steps: [0, 2, 4, 6, 7, 9, 11] },
  { name: 'Mixolydian', steps: [0, 2, 4, 5, 7, 9, 10] },
  { name: 'Blues', steps: [0, 3, 5, 6, 7, 10] },
  { name: 'Whole tone', steps: [0, 2, 4, 6, 8, 10] },
  { name: 'Chromatic', steps: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] },
]
const names = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B']
const divisions = [2, 1, 0.5]
const tracks = ['note', 'gate', 'tie', 'velocity', 'octave', 'a', 'b', 'c', 'd', 'e'] as const
type Lane = (typeof tracks)[number]
const routes = ['a', 'b', 'c', 'd', 'e'] as const
type Route = (typeof routes)[number]
const labels = ['Notes', 'Gate', 'Tie', 'Velocity', 'Octave', 'A', 'B', 'C', 'D', 'E']
const targets = ['Off', 'Scale shift', 'Octave', 'Gate trim', 'Accent', 'Repeats', 'Delay', 'Chance']
const cells = Array.from({ length: 16 }, (_, i) => i + 1)
const mod = (n: number, m: number) => ((n % m) + m) % m
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(n, max))
const scale = (p: Patch) => scales[p.scale!]!
const isRoute = (lane: Lane): lane is Route => tracks.indexOf(lane) >= 5
const label = (lane: Lane) => labels[tracks.indexOf(lane)]!
const low = (lane: Lane) => (lane === 'velocity' ? 1 : 0)
const high = (lane: Lane) => {
  switch (lane) {
    case 'note':
      return 11
    case 'octave':
      return 3
    case 'velocity':
      return 127
    case 'tie':
      return 1
    default:
      return 100
  }
}

function pattern(key: Lane, values: number[], target = 0): Patch {
  const p: Patch = { [key + 'From']: 1, [key + 'To']: values.length }
  for (const i of cells) p[key + i] = values[(i - 1) % values.length]!
  if (isRoute(key)) {
    p[key + 'Map'] = target
    p[key + 'Min'] = 0
    p[key + 'Max'] = 100
    p[key + 'Bend'] = 0
    p[key + 'Jitter'] = 0
    p[key + 'Smooth'] = 0
  }
  return p
}

const coho: Patch = {
  root: 2,
  scale: 0,
  bottom: 3,
  octaves: 2,
  division: 1,
  edit: 1,
  page: 0,
  draw: 322,
  ...pattern('note', [0, 1, 3, 2, 4, 3, 1, 0, 2, 3, 1]),
  ...pattern('gate', [90, 48, 76, 0, 100, 42, 64]),
  ...pattern('tie', [0, 0, 0, 0, 0, 1, 0, 0]),
  ...pattern('velocity', [114, 74, 87, 100, 67]),
  ...pattern('octave', [0, 0, 0, 0, 0, 0, 1, 0]),
  ...pattern('a', [50, 50, 50, 50, 50, 50, 50, 57], 1),
  ...pattern('b', [50, 62, 48, 68], 3),
  ...pattern('c', [64, 50, 38, 54, 46], 4),
  ...pattern('d', [0, 0, 0, 0, 0, 0, 33, 0], 5),
  ...pattern('e', [0, 10, 0, 4], 6),
}

const programs = [
  { name: 'Coho leap', patch: coho },
  {
    name: 'Switchback',
    patch: {
      ...coho,
      root: 4,
      scale: 4,
      bottom: 2,
      division: 2,
      ...pattern('note', [0, 0, 2, 5, 3, 4, 6, 4, 2, 1, 0, 3, 2, 0]),
      ...pattern('gate', [97, 0, 58, 32, 95, 0, 83, 0]),
      ...pattern('tie', [0, 1, 0, 0, 0, 0, 0]),
      ...pattern('velocity', [108, 55, 78]),
      ...pattern('octave', [0, 0, 1, 0, 0, 1]),
      ...pattern('a', [50, 50, 50, 36, 50, 50, 64], 1),
      ...pattern('b', [50, 24, 58], 3),
      ...pattern('c', [70, 52, 44, 38], 4),
      ...pattern('d', [100, 80, 100, 65], 7),
      ...pattern('e', [0, 10, 22, 4], 6),
    },
  },
  {
    name: 'Sunlit ford',
    patch: {
      ...coho,
      root: 9,
      scale: 1,
      bottom: 3,
      division: 0,
      octaves: 3,
      ...pattern('note', [4, 0, 1, 3, 4, 2, 1, 3, 2, 0, 1, 4]),
      noteFrom: 2,
      ...pattern('gate', [96, 45, 65, 100, 86]),
      ...pattern('tie', [0, 0, 0, 1, 0, 0]),
      ...pattern('velocity', [88, 71, 93, 63, 71]),
      ...pattern('octave', [0, 0, 0, 0, 1, 1, 1, 0]),
      ...pattern('a', [50, 50, 75, 50, 50], 2),
      ...pattern('b', [64, 29, 73], 3),
      ...pattern('c', [94, 30, 12, 15, 38], 4),
      cMin: 20,
      cMax: 70,
      cBend: -22,
      cSmooth: 45,
      ...pattern('d', [0, 33, 0, 0, 0, 65, 0], 5),
      ...pattern('e', [0, 12, 0], 6),
    },
  },
]

function dial(key: string, title: string, min: number, max: number, choices?: string[]): Dial {
  const d = { key, label: title, min, max, step: 1, value: coho[key]! }
  return choices ? { ...d, choices } : { ...d, hidden: true }
}

const dials: Dial[] = [
  dial('root', 'Root', 0, 11, names),
  dial(
    'scale',
    'Scale',
    0,
    scales.length - 1,
    scales.map(s => s.name),
  ),
  dial('bottom', 'Base octave', 0, 5, ['0', '1', '2', '3', '4', '5']),
  dial('octaves', 'Octave rows', 1, 4, ['1', '2', '3', '4']),
  dial('division', 'Step length', 0, 2, ['1/8', '1/16', '1/32']),
  dial('page', 'Visible steps', 0, 2),
  dial('edit', 'Lower lane', 1, tracks.length - 1),
  dial('draw', 'Random draw', 0, 65535),
  ...tracks.flatMap(lane => [
    dial(lane + 'From', label(lane) + ' loop start', 1, 16),
    dial(lane + 'To', label(lane) + ' loop end', 1, 16),
    ...cells.map(i => dial(lane + i, label(lane) + ' ' + i, low(lane), high(lane))),
  ]),
  ...routes.flatMap(r => [
    dial(r + 'Map', label(r) + ' destination', 0, targets.length - 1),
    ...['Min', 'Max', 'Bend', 'Jitter', 'Smooth'].map(key =>
      dial(r + key, label(r) + ' ' + key, key === 'Bend' ? -100 : 0, 100),
    ),
  ]),
]

function span(p: Patch, lane: Lane) {
  return mod(p[lane + 'To']! - p[lane + 'From']!, 16) + 1
}

export function loopCell(p: Patch, lane: Lane, step: number) {
  return mod(p[lane + 'From']! - 1 + mod(Math.floor(step), span(p, lane)), 16) + 1
}

// A scale change folds the visible degrees. The original drawing survives switching back.
function ceiling(p: Patch, lane: Lane) {
  if (lane === 'note') return scale(p).steps.length - 1
  if (lane === 'octave') return p.octaves! - 1
  return high(lane)
}

function valueAt(p: Patch, lane: Lane, i: number) {
  return p[lane + i]! % (ceiling(p, lane) + 1)
}

function read(p: Patch, lane: Lane, step: number) {
  return valueAt(p, lane, loopCell(p, lane, step))
}

function noise(index: number) {
  let n = Math.imul(index + 7919, 0x45d9f3b)
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}

export function reroll(p: Patch, selected?: Lane): Patch {
  const draw = (p.draw! + 1) % 65536
  const next: Patch = { draw }
  for (const lane of selected ? [selected] : tracks) {
    for (let i = 0; i < span(p, lane); i++) {
      const r = noise(draw * 256 + tracks.indexOf(lane) * 16 + i)
      const key = lane + loopCell(p, lane, i)
      if (lane === 'gate') next[key] = i && r < 0.2 ? 0 : 32 + Math.floor(r * 69)
      else if (lane === 'tie') next[key] = Number(r < 0.18)
      else if (lane === 'velocity') next[key] = 48 + Math.floor(r * 80)
      else next[key] = Math.floor(r * (ceiling(p, lane) + 1))
    }
  }
  return next
}

// Automation runs locally. Values are normalized, with an invertible range and one-step smoothing.
export function mappedValue(p: Patch, r: Route, step: number) {
  const smooth = p[r + 'Smooth']! / 200
  const x = ((1 - smooth) * read(p, r, step) + smooth * read(p, r, step - 1)) / 100
  const shaped = x ** (2 ** (p[r + 'Bend']! / 50))
  const jitter = p[r + 'Jitter']! * (noise(64 * routes.indexOf(r) + step) - 0.5)
  return clamp(p[r + 'Min']! + (p[r + 'Max']! - p[r + 'Min']!) * shaped + jitter, 0, 100)
}

export function ladderStep(p: Patch, step: number) {
  const row = scale(p).steps
  let degree = read(p, 'note', step)
  let octave = p.bottom! + read(p, 'octave', step)
  let gate = read(p, 'gate', step)
  let velocity = read(p, 'velocity', step)
  let repeats = 1,
    delay = 0,
    chance = 100
  for (const r of routes) {
    const target = p[r + 'Map']!
    if (!target) continue
    const v = mappedValue(p, r, step)
    switch (target) {
      case 1:
        degree += Math.round((v - 50) * 0.14)
        break
      case 2:
        octave += Math.round((v - 50) / 25)
        break
      case 3:
        if (gate) gate = clamp(gate + v - 50, 1, 100)
        break
      case 4:
        velocity += (v - 50) * 0.8
        break
      case 5:
        repeats = Math.round(1 + v * 0.03)
        break
      case 6:
        delay = v / 200
        break
      case 7:
        chance = v
        break
    }
  }
  octave += Math.floor(degree / row.length)
  let note = (octave + 1) * 12 + p.root! + row[mod(degree, row.length)]!
  // Fold by octaves at the edges of MIDI, retaining the pitch class.
  while (note > 127) note -= 12
  while (note < 0) note += 12
  return {
    note,
    velocity: clamp(Math.round(velocity), 1, 127),
    repeats,
    delay,
    gate: 100 * noise(step + 1024) < chance ? gate / 100 : 0,
    tie: !!read(p, 'tie', step),
  }
}

export function generate(p: Patch, length: number): Hit[] {
  const hits: Hit[] = []
  const width = divisions[p.division!]!
  let hold: Hit | undefined
  for (let step = 0; step * width < length; step++) {
    const at = step * width
    const s = ladderStep(p, step)
    // An incoming tie sustains the last strike through this whole step, even over a rest.
    if (s.tie && hold) {
      hold.length = Math.min(at + width, length) - hold.at
      continue
    }
    hold = undefined
    if (!s.gate) continue
    const slice = (width * (1 - s.delay)) / s.repeats
    for (let i = 0; i < s.repeats; i++) {
      const start = at + width * s.delay + slice * i
      if (start >= length) break
      hold = {
        at: start,
        length: Math.min(slice * s.gate, length - start),
        note: s.note,
        velocity: s.velocity,
      }
      hits.push(hold)
    }
  }
  return hits
}

const paper = '#ffe6af'
const coral = '#ff8e66'
const foam = '#86e5cc'
const ink = '#0c3038'

function poster({ html, svg, patch: p, tick, notes, length }: Face) {
  const sounding = notes.find(n => n.at <= tick && tick < n.at + n.length)
  const tone = sounding ? names[sounding.note % 12]! + (Math.floor(sounding.note / 12) - 1) : '–'
  const count = Math.ceil(length / divisions[p.division!]!)
  const step = mod(Math.floor(tick / divisions[p.division!]!), count)
  const a = span(p, 'note'),
    b = span(p, 'gate')
  let cycle = a
  while (cycle % b) cycle += a
  return html`<div style="background:#ffdf9f;color:${ink};border-radius:5px;overflow:hidden;display:flex;align-items:center">
    <div style="flex:1 0 auto;position:relative;padding:6px 0 6px 8px">
      <div style="font:bold 11px monospace;color:#8a361f" title=${'Track length · ' + length + ' sixteenths'}>
        Track ${String(step + 1).padStart(2, '0')}/${String(count).padStart(2, '0')} · ${tone}
      </div>
      <div style="font:italic 900 clamp(14px,4.6cqw,24px)/1.3 Georgia,serif;white-space:nowrap">
        ${names[p.root!]} ${scale(p).name}
      </div>
      <div style="font-weight:650;font-size:clamp(11px,2.9cqw,12px)" title=${'Notes · ' + a + ' steps, gate · ' + b + ' steps'}>
        Cycle ${cycle} ${cycle === 1 ? 'step' : 'steps'}
      </div>
    </div>
    <svg aria-hidden="true" viewBox="0 0 294 92" preserveAspectRatio="xMidYMid slice"
      style="flex:1 1 58%;min-width:0;height:clamp(59px,15cqw,91px);display:block;align-self:stretch">
      <circle cx="175" cy="45" r="40" fill="#ffab54"/>
      <path d="M0 64 56 14 84 36 110 25 157 65 248 12 294 42V92H0Z" fill="#d5956c"/>
      <path d="m33 35 23-21 18 15-14-5-3 9-4-8zM205 37l43-25 21 14-19-4-8 11-3-9z" fill="#fff4cf"/>
      <path d="M0 75 33 46 55 54 106 22 177 71 201 58 245 37 294 59V92H0Z" fill="#417a76"/>
      <path d="M73 43l33-21 21 15-18-4-11 11 3-13z" fill="#ffebbd"/>
      <path d="M0 89Q42 42 102 65T240 55L294 35V92H0Z" fill="#104553"/>
      ${[20, 32, 45, 58, 229, 244, 261, 271, 284, 293].map(
        (x, i) => svg`
        <path transform=${'translate(' + x + ' ' + (x < 90 ? 72 : 59) + ') scale(' + (0.5 + (i % 3) * 0.32) + ')'}
          d="M-10 0-4-12H-8L-3-23H-6L0-41 6-23H3L8-12H4L10 0Z" fill="#103a41"/>`,
      )}
      <path d="M0 90Q40 57 100 71T183 64Q213 55 247 58H294V92H0Z" fill="#31a29c"/>
      <path d="M0 90Q40 57 100 71T183 64Q213 55 247 58H294M149 92Q172 68 201 67T259 63M24 86Q73 70 108 86" stroke="#ffefce" stroke-width="4" fill="none"/>
      <path d="M41 92Q73 79 112 92M169 92Q200 65 241 73T294 60V92" fill="#124657"/>
      <path d="M113 81Q90 69 83 51Q101 55 110 67L108 46Q117 57 119 70L132 57Q132 69 113 81Z" fill="#fff5d0"/>
      <g transform=${'translate(0 ' + (sounding ? -sounding.velocity / 28 : 1) + ')'}>
        <path d="M116 61Q132 36 149 33L149 17Q156 12 178 24Q201 16 220 36L213 40Q208 49 194 48Q177 47 159 50L148 62L145 54L122 65L115 79L108 65L95 53Z" fill="#18373b"/>
        <path d="M118 62Q158 8 216 35L205 39L211 40Q204 48 181 44Q143 45 120 64L113 74L110 63L101 57Z" fill="#ed5839"/>
        <path d="M126 59Q158 36 194 40L208 43Q201 47 182 44Q156 43 126 59" fill="#ffe6ac"/>
        <path d="M191 27Q180 37 188 43M157 29Q168 24 184 25" fill="none" stroke="#893625" stroke-width="2"/>
        <path d="M180 39 166 51 166 41Z" fill="#af3827"/>
        <circle cx="201" cy="34" r="4" fill="#fff1c2"/><circle cx="202" cy="34" r="2.3" fill="#122f36"/>
        ${[147, 154, 161, 168, 175, 182].map((x, i) => svg`<circle cx=${x} cy=${34 - i + (i % 2) * 3} r="1.6" fill="#253638"/>`)}
      </g>
      <path d="M64 11q7-1 10 4 1-6 9-7M84 15q4 0 6 3 1-4 6-5" stroke="#1a5351" stroke-width="2" fill="none"/>
      <g fill="#fffae1"><circle cx="84" cy="44" r="3"/><circle cx="99" cy="37" r="2"/><circle cx="119" cy="44" r="2.8"/><circle cx="128" cy="35" r="1.8"/></g>
    </svg>
  </div>`
}

function laneTitle(p: Patch, lane: Lane) {
  return label(lane) + (isRoute(lane) ? ' · ' + targets[p[lane + 'Map']!] : '')
}

function header({ html, patch: p, change, sockets }: Face, lane: Lane, color: string) {
  const endpoint = (end: 'From' | 'To') => {
    const key = lane + end
    const tip = label(lane) + ' loop ' + (end === 'From' ? 'start' : 'end')
    return html`<select style="padding:2px;font:600 13px monospace;background:#173539;color:${color};border-color:#427070"
      title=${tip} aria-label=${tip} @change=${(e: Event) => change({ [key]: Number((e.currentTarget as HTMLSelectElement).value) })}>
      ${cells.map(i => html`<option ?selected=${p[key] === i} value=${i}>${i}</option>`)}
    </select>`
  }
  return html`<div style="display:grid;grid-template-columns:minmax(0,1fr) 44px 10px 44px auto;align-items:center;gap:3px;color:${color};padding:6px 0 3px">
    ${
      lane === 'note'
        ? html`<strong style="padding-left:4px;font:800 13px system-ui">Notes</strong>`
        : html`<select aria-label="Lower lane" style="background:#173539;border-color:#427070;color:${color};font-weight:700;padding:3px"
        @change=${(e: Event) => change({ edit: Number((e.currentTarget as HTMLSelectElement).value) })}>
        ${tracks.slice(1).map((l, i) => html`<option value=${i + 1} ?selected=${l === lane}>${laneTitle(p, l)}</option>`)}
      </select>`
    }
    ${endpoint('From')}<span aria-hidden="true" style="text-align:center">–</span>${endpoint('To')}
    <button style="padding:2px 6px;background:${color};color:${ink};font-size:12px;font-weight:800"
      aria-label=${'Reroll ' + label(lane) + ' loop'} @click=${() => change(reroll(p, lane))}>Reroll</button>
    <div style="grid-column:1/-1;display:flex;align-items:center;justify-content:flex-end;gap:6px;padding:3px 0">
      <span style="font:600 11px monospace;color:${color}">Loop end</span>
      <div style="flex:0 1 171px;min-width:0">${sockets?.(dials.find(d => d.key === lane + 'To')!)}</div>
    </div>
  </div>`
}

function pitchName(p: Patch, row: number) {
  return names[(p.root! + scale(p).steps[row]!) % 12]!
}

function readout(p: Patch, lane: Lane, value: number) {
  switch (lane) {
    case 'note':
      return pitchName(p, value)
    case 'octave':
      return String(p.bottom! + value)
    case 'tie':
      return value ? 'Hold' : 'Free'
    case 'gate':
      return value ? value + '%' : 'Rest'
    case 'velocity':
      return String(value)
    default:
      return value + '%'
  }
}

function chart(state: Face, lane: Lane) {
  const { html, svg, patch: p, change, tick } = state
  const color = lane === 'note' ? coral : isRoute(lane) ? '#fed078' : foam
  const columns = p.page ? cells.slice(p.page === 1 ? 0 : 8, p.page === 1 ? 8 : 16) : cells
  const from = p[lane + 'From']!,
    to = p[lane + 'To']!
  const inLoop = (i: number) => mod(i - from, 16) < span(p, lane)
  const current = loopCell(p, lane, tick / divisions[p.division!]!)
  const discrete = lane === 'note' || lane === 'octave'
  const min = low(lane),
    max = ceiling(p, lane)
  const rows = discrete ? max + 1 : 1
  const height = discrete ? Math.max(rows * 18, lane === 'note' ? 115 : 82) : lane === 'tie' ? 54 : 78
  const rowHeight = 100 / rows
  const grid = 'display:grid;grid-template-columns:repeat(' + columns.length + ',minmax(0,1fr));'
  const level = (v: number) => (rows - v - 0.5) * rowHeight
  const keydown = (e: KeyboardEvent, i: number) => {
    const el = e.currentTarget as HTMLElement
    const v = valueAt(p, lane, i)
    const increment = !discrete && e.shiftKey ? 10 : 1
    let next = v
    switch (e.key) {
      case 'ArrowUp':
        next += increment
        break
      case 'ArrowDown':
        next -= increment
        break
      case 'Home':
        next = min
        break
      case 'End':
        next = max
        break
      case 'ArrowLeft':
      case 'ArrowRight': {
        const dir = e.key === 'ArrowLeft' ? -1 : 1
        const index = mod(columns.indexOf(i) + dir, columns.length)
        const target = el.parentElement!.children.item(index) as HTMLElement
        target.focus()
        break
      }
      case ' ':
      case 'Enter':
        next = lane === 'gate' ? (v ? 0 : 100) : v < max ? v + 1 : min
        break
      default:
        return
    }
    e.preventDefault()
    e.stopPropagation()
    if (v !== next) change({ [lane + i]: clamp(next, min, max) })
  }

  function paint(e: PointerEvent) {
    const strip = e.currentTarget as HTMLElement
    if (max === 0 || !e.isPrimary) return
    const start = e.type === 'pointerdown'
    if (start ? e.button !== 0 : !strip.hasPointerCapture(e.pointerId)) return
    const box = strip.getBoundingClientRect()
    const x = clamp((e.clientX - box.left) / box.width, 0, 0.99999)
    const y = clamp((box.bottom - e.clientY) / box.height, 0, 1)
    const index = Math.floor(x * columns.length)
    const i = columns[index]!
    const v = valueAt(p, lane, i)
    if (start) {
      strip.setPointerCapture(e.pointerId)
      ;(strip.children.item(index) as HTMLElement).focus({ preventScroll: true })
      strip.dataset.tie = String(1 - v)
      strip.dataset.last = String(index)
    }
    const next = discrete
      ? Math.min(max, Math.floor(y * rows))
      : lane === 'tie'
        ? Number(strip.dataset.tie)
        : lane === 'gate'
          ? clamp(Math.round((y - 0.12) / 0.0088), 0, 100)
          : clamp(Math.round(y * max), min, max)
    const last = Number(strip.dataset.last)
    strip.dataset.last = String(index)
    if (last === index && next === v) return
    const edits: Patch = { [lane + i]: next }
    for (let j = Math.min(last, index) + 1; j < Math.max(last, index); j++) {
      edits[lane + columns[j]!] = next
    }
    change(edits)
  }

  return html`${header(state, lane, color)}
    <div style="display:grid;grid-template-columns:26px 1fr;grid-template-rows:22px ${height}px;background:#0f252c;border:1px solid #28444b;border-radius:4px;padding:3px 3px 4px 0">
      <div style="font:700 10px/21px monospace;color:${color};text-align:center">${span(p, lane)}×</div>
      <div aria-hidden="true" style=${grid}>
        ${columns.map(
          i => html`<div style="position:relative;text-align:center;color:${i === current ? paper : inLoop(i) ? color : '#91a6ac'};font:600 clamp(9px,3.5cqw,11px)/26px monospace">
          ${inLoop(i) ? html`<div style="position:absolute;inset:0 0 auto 0;height:6px;color:${color};border-top:2px solid;border-left:${i === from ? 2 : 0}px solid;border-right:${i === to ? 2 : 0}px solid"></div>` : null}
          ${i}
        </div>`,
        )}
      </div>
      <div aria-hidden="true" style="display:flex;flex-direction:column;justify-content:${discrete ? 'space-around' : 'space-between'};text-align:center;font:700 11px monospace;color:#d7edf0">
        ${
          discrete
            ? Array.from({ length: rows }, (_, j) => html`<span>${readout(p, lane, max - j)}</span>`)
            : lane === 'tie'
              ? html`<span>On</span><span>Off</span>`
              : html`<span>${max}</span><span>${lane === 'gate' ? '–' : min}</span>`
        }
      </div>
      <div style="position:relative">
        <svg aria-hidden="true" viewBox="0 0 ${columns.length * 20} 100" preserveAspectRatio="none"
          style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none">
          ${Array.from(
            { length: discrete ? rows : 4 },
            (_, j) => svg`
            <rect y=${(j * 100) / (discrete ? rows : 4)} width="100%" height=${100 / (discrete ? rows : 4)}
              fill=${j % 2 ? '#14373f' : '#1a444a'} stroke="#0c2a31" stroke-width=".6"/>`,
          )}
          ${
            discrete
              ? svg`<polyline fill="none" stroke=${color} stroke-width="1.5" opacity=".53"
            vector-effect="non-scaling-stroke"
            points=${columns.map((i, j) => 20 * j + 10 + ',' + level(valueAt(p, lane, i))).join(' ')}/>`
              : null
          }
        </svg>
        <div role="group" aria-label=${label(lane) + ' steps'} aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown"
          style="${grid}height:100%;isolation:isolate;touch-action:none;user-select:none;cursor:${max ? 'crosshair' : 'default'}"
          @pointerdown=${paint} @pointermove=${paint}>
          ${columns.map((i, j) => {
            const v = valueAt(p, lane, i)
            const text = readout(p, lane, v)
            const name = label(lane) + ' step ' + i + (inLoop(i) ? '' : ' outside loop')
            const live = i === current
            const fill = live ? paper : color
            const bar = lane === 'gate' && v ? 12 + 0.88 * v : max ? (v / max) * 100 : 0
            return html`<div role="slider" tabindex=${j || !max ? -1 : 0} aria-label=${name} aria-orientation="vertical"
              aria-valuemin=${min} aria-valuemax=${max} aria-valuenow=${v} aria-valuetext=${text} aria-disabled=${!max}
              title=${name + ' · ' + text} @keydown=${(e: KeyboardEvent) => keydown(e, i)}
              style="position:relative;outline-offset:-1px;border-left:1px solid ${i % 4 === 1 ? '#ffffff4a' : '#102c36'};background:${live ? '#ffe9a823' : inLoop(i) ? 'transparent' : '#071417aa'};box-shadow:${live ? 'inset 0 -3px #ffe6af' : 'none'}">
              <div style="position:absolute;inset:0;pointer-events:none;opacity:${inLoop(i) ? 1 : 0.45}">
                ${
                  discrete
                    ? html`<div style="position:absolute;top:${level(v)}%;left:7%;right:7%;height:${0.7 * rowHeight}%;max-height:19px;transform:translateY(-50%);background:${fill};border-radius:3px 9px 9px 3px;box-shadow:inset 0 2px #ffffff56,inset 0 -2px #6817134d,0 2px #0004">
                  <span style="position:absolute;right:18%;top:35%;width:3px;height:3px;border-radius:50%;background:#402e27"></span>
                </div>`
                    : lane === 'tie'
                      ? html`<div style="position:absolute;inset:${v ? '12% 0 56%' : '73% 20% 13%'};border-radius:10px;border:3px solid ${v ? fill : '#76969c'}"></div>`
                      : html`<div style="position:absolute;bottom:0;left:9%;right:9%;height:${bar}%;min-height:${v ? 3 : 0}px;border-radius:3px 3px 0 0;background:linear-gradient(${fill},${color}94);box-shadow:inset 0 3px ${fill},0 1px #0005"></div>
                    ${v ? null : html`<div style="position:absolute;bottom:4px;left:15%;right:15%;height:3px;background:#ff8d69"></div>`}`
                }
              </div>
            </div>`
          })}
        </div>
      </div>
    </div>`
}

function laneControls({ html, patch: p, change, tick, sockets }: Face, lane: Lane) {
  if (!isRoute(lane)) {
    const i = loopCell(p, lane, tick / divisions[p.division!]!)
    return html`<output>${label(lane)} · ${i} · ${readout(p, lane, valueAt(p, lane, i))}
      ${lane === 'octave' && p.octaves === 1 ? ' · Single octave' : ''}</output>`
  }
  const key = lane + 'Map'
  const step = Math.floor(tick / divisions[p.division!]!)
  return html`<div style="display:flex;align-items:center;flex-wrap:wrap;gap:6px;font-weight:700;color:${paper}">
    ${label(lane)} · Destination
    <select aria-label=${label(lane) + ' destination'} style="flex:1 1 100px;min-width:0"
      @change=${(e: Event) => change({ [key]: Number((e.currentTarget as HTMLSelectElement).value) })}>
      ${targets.map((t, i) => html`<option value=${i} ?selected=${p[key] === i}>${t}</option>`)}
    </select>
    <span style="font:700 12px monospace">${Math.round(mappedValue(p, lane, step))}%</span>
  </div>
  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(152px,100%),1fr));gap:4px 8px;margin:5px 0">
    ${['Min', 'Max', 'Bend', 'Jitter', 'Smooth'].map(title => {
      const control = lane + title
      return html`<div style="min-width:0"><label style="display:grid;min-width:0">
        <span style="display:flex;justify-content:space-between">${title}<output>${p[control]}%</output></span>
        <input type="range" aria-label=${label(lane) + ' ' + title} min=${title === 'Bend' ? -100 : 0} max="100"
          style="width:100%;height:24px;margin:0" .value=${String(p[control])}
          @input=${(e: Event) => change({ [control]: (e.currentTarget as HTMLInputElement).valueAsNumber })}>
      </label>${sockets?.(dials.find(d => d.key === control)!)}</div>`
    })}
  </div>`
}

function face(state: Face) {
  const { html, patch: p, change } = state
  const lane = tracks[p.edit!]!
  return html`<div style="color:#d8ecec;background:#10272d;border-radius:6px;padding:4px;box-shadow:inset 0 1px #fff3">
    ${poster(state)}
    <div role="group" aria-label="Visible steps" style="display:flex;align-items:center;gap:4px;margin-top:6px;font:700 12px system-ui">
      ${['All 16', '1–8', '9–16'].map(
        (page, i) => html`<button aria-pressed=${p.page === i}
        aria-label=${'Show steps ' + page} style="padding:3px 6px;flex:1 0 auto"
        @click=${() => change({ page: i })}>${page}</button>`,
      )}
    </div>
    ${chart(state, 'note')}
    ${chart(state, lane)}
    <div style="display:flex;align-items:center;flex-wrap:wrap;gap:6px;margin-top:6px;font-size:12px">
      <div style="flex:1 1 ${isRoute(lane) ? 300 : 130}px;min-width:0;padding-inline:2px">${laneControls(state, lane)}</div>
      <button style="margin-left:auto;padding:3px 8px;color:${paper}" aria-label="Reroll all loops"
        @click=${() => change(reroll(p))}>Reroll all</button>
    </div>
  </div>`
}

export const generator: Generator = {
  id: 'fishladder',
  routable: [
    ...tracks.map(lane => lane + 'To'),
    ...routes.flatMap(lane => ['Min', 'Max', 'Bend', 'Jitter', 'Smooth'].map(key => lane + key)),
  ],
  title: 'Fish Ladder Express',
  help: 'Notes and gates loop independently. Cycle is the time until both lanes repeat together. Track shows the current step and track length. Reroll redraws one loop.',
  accent: coral,
  dials,
  presets: programs,
  generate,
  face,
}
