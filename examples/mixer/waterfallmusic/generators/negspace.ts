import type { Dial, Face, Generator, Hit, Patch } from '@waterfallmusic/sdk/generators/types'

const names = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B']
const pitchName = (n: number) => names[n % 12]! + (Math.floor(n / 12) - 1)
const poolMask = (...degrees: number[]) => degrees.reduce((mask, n) => mask | (1 << n), 0)
const divisions = [
  { key: 'sixteenth', label: '1/16 weight', size: 1, value: 100 },
  { key: 'eighth', label: '1/8 weight', size: 2, value: 50 },
  { key: 'quarter', label: '1/4 weight', size: 4, value: 25 },
  { key: 'dotted', label: 'Dotted 1/4 weight', size: 6, value: 12 },
]

const dials: Dial[] = [
  { key: 'density', label: 'Density', min: 0, max: 100, step: 1, value: 72, unit: '%' },
  { key: 'sidechain', label: 'Sidechain', min: 0, max: 100, step: 1, value: 65, unit: '%' },
  { key: 'octave', label: 'Base octave', min: 0, max: 5, step: 1, value: 2 },
  { key: 'span', label: 'Octave count', min: 1, max: 4, step: 1, value: 2 },
  { key: 'shift', label: 'Pool degrees', min: -7, max: 7, step: 1, value: 0 },
  { key: 'soft', label: 'Velocity min', min: 1, max: 127, step: 1, value: 69 },
  { key: 'hard', label: 'Velocity max', min: 1, max: 127, step: 1, value: 118 },
  { key: 'short', label: 'Gate min', min: 0, max: 200, step: 1, value: 36, unit: '%' },
  { key: 'long', label: 'Gate max', min: 0, max: 200, step: 1, value: 88, unit: '%' },
  ...divisions.map(({ key, label, value }) => ({ key, label, min: 0, max: 100, step: 1, value })),
  {
    key: 'pool',
    label: 'Pitch pool',
    min: 0,
    max: 4095,
    step: 1,
    value: poolMask(0, 3, 5, 7, 10),
    hidden: true,
  },
  { key: 'mask', label: 'Kick mask', min: 0, max: 15, step: 1, value: 3, hidden: true },
  { key: 'seed', label: 'Draw', min: 0, max: 65535, step: 1, value: 135, hidden: true },
  { key: 'auto', label: 'Auto on draw', min: 0, max: 1, step: 1, value: 0, hidden: true },
  { key: 'open', label: 'Enabled gates', min: 0, max: 0xffffff, step: 1, value: 0, hidden: true },
  { key: 'closed', label: 'Rest gates', min: 0, max: 0xffffff, step: 1, value: 0, hidden: true },
]

const defaults: Patch = Object.fromEntries(dials.map(d => [d.key, d.value]))
const programs: Generator['presets'] = [
  { name: 'Velvet rope', patch: { ...defaults } },
  {
    name: 'Last elevator',
    patch: {
      ...defaults,
      seed: 807,
      pool: poolMask(2, 5, 9, 11),
      octave: 2,
      span: 1,
      density: 86,
      sidechain: 82,
      shift: 1,
      soft: 87,
      hard: 125,
      short: 25,
      long: 53,
      quarter: 0,
      dotted: 0,
    },
  },
  {
    name: 'Rooftop swim',
    patch: {
      ...defaults,
      seed: 540,
      pool: poolMask(0, 2, 4, 7, 9),
      octave: 3,
      span: 3,
      shift: -2,
      density: 46,
      mask: 1,
      sidechain: 42,
      soft: 46,
      hard: 94,
      short: 78,
      long: 154,
      sixteenth: 12,
      eighth: 50,
      quarter: 77,
      dotted: 45,
    },
  },
]

// Each slot owns six independent draws. Neither resting nor changing a range
// consumes another slot's randomness. Values are reproducible from the patch.
function draw(seed: number, slot: number, lane: number) {
  let x = Math.imul(seed + 1, 0x9e3779b9) ^ Math.imul(6 * slot + lane + 1, 0x27d4eb2d)
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b)
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35)
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296
}

function between(a: number, b: number, fraction: number) {
  return Math.min(a, b) + Math.floor(fraction * (1 + Math.abs(a - b)))
}

export function pitchPool(mask: number) {
  return names.flatMap((_, n) => (mask & (1 << n) ? [n] : []))
}

// Carry a degree across the octave seam. At the MIDI limits move by whole
// octaves to keep even single-note scales in key.
export function transpose(pool: readonly number[], degree: number, octave: number) {
  if (!pool.length) return undefined
  const carry = Math.floor(degree / pool.length)
  const pitch = pool[degree - carry * pool.length]!
  const register = Math.max(0, Math.min(Math.floor((127 - pitch) / 12), octave + 1 + carry))
  return pitch + 12 * register
}

export interface Candidate extends Hit {
  active: boolean
  selected: boolean
  originalVelocity: number
}

export function candidates(p: Patch, length: number): Candidate[] {
  const pool = pitchPool(p.pool!)
  if (!pool.length) return []
  const total = divisions.reduce((sum, d) => sum + p[d.key]!, 0)
  return Array.from({ length }, (_, at) => {
    const random = (lane: number) => draw(p.seed!, at, lane)
    const degree = Math.floor(random(0) * pool.length) + p.shift!
    const octave = p.octave! + Math.floor(random(1) * p.span!)
    const note = transpose(pool, degree, octave)!
    const originalVelocity = between(p.soft!, p.hard!, random(2))
    const cut = p.mask! & (1 << (at % 4)) ? p.sidechain! : 0
    const velocity = Math.max(1, Math.round((originalVelocity * (100 - cut)) / 100))
    let weight = random(3) * total
    const base =
      divisions.find(d => {
        weight -= p[d.key]!
        return weight < 0
      })?.size ?? 1
    const gate = between(p.short!, p.long!, random(4))
    const duration = Math.min(length - at, Math.max(1 / 120, (base * gate) / 100))
    const selected = random(5) * 100 < p.density!
    const bit = 1 << at
    const active = !(p.closed! & bit) && (selected || !!(p.open! & bit))
    return { at, length: duration, note, velocity, active, selected, originalVelocity }
  })
}

export function generate(p: Patch, length: number): Hit[] {
  const hits: Hit[] = []
  // A held pitch must end before it repeats, or its release cuts the new note.
  const held = new Map<number, Hit>()
  for (const { active, at, length: duration, note, velocity } of candidates(p, length)) {
    if (!active) continue
    const last = held.get(note)
    if (last) last.length = Math.min(last.length, at - last.at)
    const hit = { at, length: duration, note, velocity }
    hits.push(hit)
    held.set(note, hit)
  }
  return hits
}

export function toggleGate(p: Patch, n: Candidate): Patch {
  const bit = 1 << n.at
  return {
    open: (p.open! & ~bit) | (!n.active && !n.selected ? bit : 0),
    closed: (p.closed! & ~bit) | (n.active && n.selected ? bit : 0),
  }
}

export function shuffle(p: Patch): Patch {
  return { seed: (p.seed! + 1) & 65535 }
}

export function editPool(p: Patch, pool: number): Patch {
  return p.auto! && p.pool !== pool ? { pool, ...shuffle(p) } : { pool }
}

const rose = '#ff7ba8'
const violet = '#ceacff'
const mint = '#76ffda'
const text = '#ece5ff'
const section = 'display:flex;align-items:center;justify-content:space-between;gap:5px;flex-wrap:wrap'
const caption = 'font:700 11px/1.3 ui-monospace,monospace;letter-spacing:1px;text-transform:uppercase'
const keycap = 'font-weight:700;padding:4px 7px;border-radius:6px;font-size:12px;touch-action:manipulation'

function meter({ svg, tick, patch: p }: Face, event: Candidate | undefined) {
  const depth = p.mask! & (1 << (Math.floor(tick) % 4)) ? p.sidechain! : 0
  const angle = -60 + 1.2 * depth
  const readout = event ? (event.active ? pitchName(event.note) + ' · ' + event.velocity : 'REST') : 'EMPTY'
  return svg`<svg viewBox="0 0 248 100" width="100%" height="106" role="img"
    aria-label=${'Kick meter · ' + depth + '% velocity cut · ' + readout}
    style="display:block;font-family:ui-monospace,monospace">
    <rect x="1" y="1" width="246" height="98" rx="10" fill="#100c19" stroke="#573555"/>
    <path d="M6 38V12Q6 6 12 6H165" fill="none" stroke="#fff" opacity=".12"/>
    <g fill="none">
      <path d="M12 48A64 64 0 0 1 124 48" stroke="#462639" stroke-width="3"/>
      <path d="M24 54A51 51 0 0 1 112 54" stroke="#80314e"/>
      ${Array.from({ length: 21 }, (_, i) => {
        const lit = i * 5 <= depth
        const color = i <= 10 ? mint : i < 16 ? '#ffe080' : rose
        return svg`<path d=${i % 5 ? 'M68 18v6' : 'M68 16v10'} stroke=${color} stroke-width="3.5"
          opacity=${lit ? 1 : 0.27} transform=${'rotate(' + (-60 + 6 * i) + ' 68 79)'} />`
      })}
      <g transform=${'rotate(' + angle + ' 68 79)'}>
        <path d="M68 79V28" stroke=${rose} opacity=".24" stroke-width="6"/>
        <path d="M68 79V28" stroke="#ffb6ce" stroke-width="2"/>
      </g>
      <circle cx="68" cy="79" r="11" stroke="#63394d" fill="#25101c"/>
      <circle cx="68" cy="79" r="6" stroke=${rose} fill="#fa649b"/>
      <path d="M65 76l4 2" stroke="#ffdeeb" stroke-width="2"/>
    </g>
    <g font-size="10" fill="#e4bfd1" text-anchor="middle">
      <text x="17" y="63">0</text><text x="119" y="63">100</text>
      <text x="23" y="85">KICK</text><text x="112" y="85">CUT</text>
    </g>
    <g transform="translate(143 12)">
      <path d="M0 3h52l6 5h26M0 66h23l5 5h52" stroke="#78435e" fill="none"/>
      <path d="M86 0l2.4 7L95 9l-6.6 2L86 18l-2.3-7L77 9l6.7-2z" fill=${rose}/>
      <text y="36" fill=${rose} font-weight="bold" font-size="27">${depth ? '−' + depth : '0'}%</text>
      <text y="56" fill=${event?.active ? mint : text} font-size="14" font-weight="bold">${readout}</text>
    </g>
  </svg>`
}

function kick(state: Face, current: Candidate | undefined) {
  const { html, svg, patch: p, tick, change, readPatch = () => p } = state
  const phase = Math.floor(tick) % 4
  return html`<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(198px,100%),1fr));gap:7px 13px;align-items:center">
    <div style="border-radius:9px;background:radial-gradient(ellipse,#4c1f3a,#0b0810 84%);box-shadow:0 1px #755470,inset 0 2px 3px #000">
      ${meter(state, current)}
    </div>
    <div>
      <div style=${section + ';color:' + rose}>
        <strong style=${caption}>Kick mask</strong>
        <span style="font-size:11px;color:#e5c9dc">Duck ${p.sidechain}% per beat</span>
      </div>
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:5px;margin-top:6px">
        ${['1', 'e', '&', 'a'].map((label, i) => {
          const on = !!(p.mask! & (1 << i))
          const cut = on ? p.sidechain! : 0
          const action = `${on ? 'Release' : 'Duck'} sixteenth ${i + 1} of each beat`
          const live = phase === i
          return html`<button type="button" aria-pressed=${on} aria-label=${action} title=${action}
            @click=${() => change({ mask: readPatch().mask! ^ (1 << i) })}
            style=${`${keycap};padding:5px 1px 4px;background:${on ? '#40132c' : '#161421'};border-color:${live ? '#ffeef6' : on ? '#b74a7c' : '#534361'};color:${on ? '#ffb5d2' : '#c1ffea'};box-shadow:inset 0 -3px #08050d6b,inset 0 2px #ffffff20,0 2px 2px #08030e`}>
            <svg viewBox="0 0 42 39" width="100%" height="39" aria-hidden="true" style="display:block">
              ${Array.from(
                { length: 8 },
                (_, k) => svg`<rect x="5" y=${2 + k * 4} width="32" height="2.6" rx="1"
                opacity=${(k + 0.5) * 12.5 <= cut ? 0.17 : 1} fill=${on ? rose : mint}/>`,
              )}
              <rect x="13" y="35" width="16" height="2.7" rx="1" fill=${live ? '#fff' : '#47354e'}/>
            </svg>
            ${label}
          </button>`
        })}
      </div>
    </div>
  </div>`
}

// Pointer capture keeps a stroke on the panel while crossing the gaps between
// keys. Each stroke uses one brush and, in automatic mode, one new seed.
function drawKeys(e: PointerEvent, { change, patch, readPatch }: Face) {
  if (!e.isPrimary || e.button !== 0) return
  const row = e.currentTarget as HTMLElement
  const keys = Array.from(row.querySelectorAll('button'))
  const first = keys.findIndex(key => key.contains(e.target as Node))
  if (first < 0) return
  row.setPointerCapture(e.pointerId)
  const start = readPatch?.() ?? patch
  const erase = !!(start.pool! & (1 << first))
  let pool = start.pool!
  let last = first
  function paint(index: number) {
    const a = keys[index]!.offsetTop === keys[last]!.offsetTop ? last : index
    const low = Math.min(a, index)
    const brush = ((1 << (1 + Math.abs(index - a))) - 1) << low
    pool = readPatch?.().pool ?? pool
    const next = erase ? pool & ~brush : pool | brush
    last = index
    if (next === pool) return
    pool = next
    change(editPool(start, pool))
  }
  const move = (pos: PointerEvent) => {
    if (pos.pointerId !== e.pointerId) return
    const index = keys.findIndex(key => {
      const r = key.getBoundingClientRect()
      return pos.clientX >= r.left && pos.clientX < r.right && pos.clientY >= r.top && pos.clientY < r.bottom
    })
    if (index >= 0 && index !== last) paint(index)
  }
  row.addEventListener('pointermove', move)
  row.addEventListener('lostpointercapture', () => row.removeEventListener('pointermove', move), {
    once: true,
  })
  paint(first)
}

function keyboard(state: Face) {
  const { html, patch: p, change, notes, tick, readPatch = () => p } = state
  const auto = !!p.auto
  const count = pitchPool(p.pool!).length
  return html`<div style="display:grid;gap:7px">
    <div style=${section}>
      <strong style=${caption + ';color:' + violet}>Pitch pool · ${count}</strong>
      <div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center">
        <span style="font:11px monospace;color:#d9b6f6">#${p.seed}</span>
        <button type="button" aria-pressed=${auto} title="Shuffle once per pitch stroke"
          @click=${() => change({ auto: Number(!readPatch().auto) })}
          style=${`${keycap};background:${auto ? '#ccadff' : '#2d233d'};color:${auto ? '#21132e' : text};border-color:#725888`}>
          Auto on draw</button>
        <button type="button" title="Shuffle notes · Gates preserved"
          @click=${() => change(shuffle(readPatch()))}
          style=${keycap + ';color:#271737;background:linear-gradient(#f2d8ff,#cf9aff);border-color:#f3cbff;box-shadow:inset 0 -3px #8247af4d,0 1px 3px #0b0516'}>
          <svg width="15" height="12" viewBox="0 0 15 12" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true" style="vertical-align:-1px">
            <path d="M1 10h2C7 10 7 3 11 3h3M11 1l3 2-3 2M1 3h2q1 0 2 1M8 9q1 1 3 1h3m-3-2 3 2-3 2"/>
          </svg>
          Shuffle</button>
      </div>
    </div>
    <div role="group" aria-label="Pitch pool" @pointerdown=${(e: PointerEvent) => drawKeys(e, state)}
      style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,193px),1fr));gap:6px;touch-action:none;user-select:none">
      ${[0, 6].map(
        start => html`<div style="display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:5px">
        ${names.slice(start, start + 6).map((name, index) => {
          const n = start + index
          const selected = !!(p.pool! & (1 << n))
          const live = notes.some(
            note => note.note % 12 === n && tick >= note.at && tick < note.at + note.length,
          )
          const action = selected ? `Remove ${name} from pitch pool` : `Add ${name} to pitch pool`
          const color = selected ? '#221034' : '#e1d1f7'
          const top = selected ? '#e6c4ff' : '#382952'
          const base = selected ? '#b674fe' : '#241d32'
          const lamp = live ? mint : selected ? '#6d2ba3' : '#625070'
          return html`<button type="button" title=${action} aria-label=${action} aria-pressed=${selected}
            @click=${(e: MouseEvent) => {
              if (e.detail) return
              const current = readPatch()
              change(editPool(current, current.pool! ^ (1 << n)))
            }}
            style=${`display:grid;justify-items:center;gap:4px;align-content:center;touch-action:none;height:46px;padding:2px 0 6px;color:${color};background:linear-gradient(160deg,${top},${base});border:1px solid ${live ? mint : selected ? '#e9bcff' : '#554365'};font:bold 14px/1 system-ui;border-radius:7px;box-shadow:inset 0 -4px #16052455,inset 0 2px #ffffff21,0 1px 3px #000,0 0 9px ${selected ? '#b255ef50' : 'transparent'}`}>
            <span aria-hidden="true" style=${`border-radius:3px;height:4px;width:14px;background:${lamp};box-shadow:${live ? '0 0 5px #72ffdb,0 0 0 1px #321c44' : '0 1px #fff2'}`}></span>
            ${name}
          </button>`
        })}
      </div>`,
      )}
    </div>
  </div>`
}

function gate({ html, svg, tick, patch: p, change, readPatch = () => p, length }: Face, n: Candidate) {
  const pinned = !!((p.open! | p.closed!) & (1 << n.at))
  const head = Math.floor(tick) === n.at
  const color = n.active ? mint : '#aca0bc'
  const note = pitchName(n.note)
  const label = `${n.active ? 'Mute' : 'Play'} step ${n.at + 1}, ${note}, velocity ${n.velocity}, ${+n.length.toFixed(2)} sixteenths`
  const top = 29 - (n.velocity / 127) * 27
  return html`<button type="button" aria-label=${label} title=${label} aria-pressed=${n.active}
    @click=${() => {
      const current = readPatch()
      const slot = candidates(current, length)[n.at]
      if (slot) change(toggleGate(current, slot))
    }}
    style=${`display:grid;gap:3px;justify-items:center;padding:4px 0;min-height:69px;border-radius:5px;line-height:1;touch-action:manipulation;font:700 10px/1.1 ui-monospace,monospace;color:${color};background:${n.active ? 'linear-gradient(#192734,#14212c)' : '#171321'};border:1px solid ${head ? '#fff' : n.active ? '#296059' : '#443250'};box-shadow:inset 0 -3px ${head ? rose : '#0c0911'}`}>
    <span style=${`color:${pinned ? rose : head ? '#fff' : '#c6bcd3'}`}>${pinned ? '•' : ''}${n.at + 1}</span>
    <svg width="100%" height="30" viewBox="0 0 20 30" aria-hidden="true" style="display:block">
      <path d="M2 4H18M2 12H18M2 20H18M2 28H18" stroke="#dcb8ff" opacity=".18" stroke-dasharray="2 2"/>
      <rect x="3" y=${top} width="14" height=${29 - top} rx="1.8"
        fill=${n.active ? color : 'none'} stroke=${color} stroke-dasharray=${n.active ? 'none' : '2 2'}/>
      ${
        n.originalVelocity !== n.velocity
          ? svg`<path d=${`M2 ${29 - (n.originalVelocity / 127) * 27}h16`}
        stroke=${rose} stroke-width="2"/>`
          : ''
      }
    </svg>
    <span>${note}</span>
  </button>`
}

function gates(state: Face, slots: Candidate[]) {
  const { html, change, patch: p, notes } = state
  const edited = !!(p.open! | p.closed!)
  const beats = Math.ceil(slots.length / 4)
  return html`<div style="display:grid;gap:6px">
    <div style=${section}>
      <strong style=${caption + ';color:' + mint}>Gates · ${notes.length}/${slots.length}</strong>
      ${
        edited
          ? html`<button type="button" style=${keycap}
        @click=${() => change({ open: 0, closed: 0 })}>Clear gate edits</button>`
          : slots.length
            ? null
            : html`<span style="color:#c9bbd9;font-size:11px">Pitch pool empty</span>`
      }
    </div>
    <div role="group" aria-label="Rest gates"
      style=${`display:grid;gap:7px;grid-template-columns:repeat(auto-fit,minmax(min(100%,max(101px,${beats > 4 ? 30 : 22}%)),1fr))`}>
      ${Array.from(
        { length: beats },
        (_, beat) => html`<div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:2px">
        ${slots.slice(4 * beat, 4 * beat + 4).map(n => gate(state, n))}
      </div>`,
      )}
    </div>
  </div>`
}

export function face(state: Face) {
  const { html, patch, length, tick } = state
  const slots = candidates(patch, length)
  return html`<div style="display:grid;gap:13px;padding:10px;border:1px solid #533956;border-radius:10px;background:radial-gradient(ellipse at 30% 40%,#382150,transparent 70%),linear-gradient(150deg,#221832,#150f20 76%);box-shadow:inset 0 2px #ffffff0e;color:#f5eaff;font-variant-numeric:tabular-nums">
    ${kick(state, slots[Math.floor(tick)])}
    ${keyboard(state)}
    ${gates(state, slots)}
  </div>`
}

export const generator: Generator = {
  id: 'negspace',
  title: 'No Vacancy',
  help: 'Drag across violet keys to draw or erase the scale. Shuffle scatters notes. The pink mask softens sixteenths under the kick. Tap a hollow gate to bring its note back.',
  accent: violet,
  dials,
  presets: programs,
  generate,
  face,
}
