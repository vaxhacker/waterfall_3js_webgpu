import type { Dial, Face, Generator, Hit, Patch } from '@waterfallmusic/sdk/generators/types'

const indices = (n: number) => Array.from({ length: n }, (_, i) => i)
const steps = indices(16)
const names = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B']
const spans = [25, 50, 75, 100, 150, 200, 400]
const slots = ['A', 'B', 'C', 'D']
const lanes = ['Pitch', 'Velocity', 'Chance', 'Span']
const directions = ['Forward', 'Reverse', 'Palindrome']
const denominators = [1, 2, 4, 8, 16, 32]
const colors = ['#ff6678', '#ffae3a', '#b5e64a', '#4bd9cf', '#c598ff', '#ff88cf']

function dial(key: string, label: string, min: number, max: number, value: number, unit = ''): Dial {
  return { key, label, min, max, step: 1, value, unit }
}

function field(key: string, label: string, min: number, max: number, value = min): Dial {
  return { ...dial(key, label, min, max, value), hidden: true }
}

const division: Dial[] = [
  dial('numerator', 'Numerator', 1, 16, 1),
  { ...dial('denominator', 'Denominator', 0, 5, 3), choices: denominators.map(String) },
  { ...dial('kind', 'Division', 0, 2, 0), choices: ['Straight', 'Triplet', 'Dotted'] },
]
const voice: Dial[] = [
  { ...dial('direction', 'Direction', 0, 2, 0), choices: directions },
  dial('shift', 'Delay', 0, 100, 0, '%'),
  dial('bend', 'Bend', -100, 100, 0, '%'),
  dial('scale', 'Phrase length', 25, 400, 100, '%'),
  dial('seed', 'Chance seed', 1, 65535, 83),
  field('root', 'Root', 0, 11, 2),
  field('register', 'Root octave', 1, 5, 3),
  field('count', 'Active steps', 1, 16, 8),
  field('hold', 'Hold skipped notes', 0, 1, 1),
  field('lock', 'Lock duration rolls', 0, 1, 1),
  field('draw', 'Roll seed', 1, 65535, 22),
  ...names.map((_, i) => field('weight' + i, 'Interval +' + i, 0, 4)),
  ...steps.flatMap(i => [
    field('pitch' + i, 'Pitch ' + (i + 1), 0, 11),
    field('octave' + i, 'Octave ' + (i + 1), -2, 2, 0),
    field('velocity' + i, 'Velocity ' + (i + 1), 1, 127, 92),
    field('chance' + i, 'Chance ' + (i + 1), 0, 100, 100),
    field('span' + i, 'Duration ' + (i + 1), 0, 6, 3),
  ]),
]
const editor = [
  field('selected', 'Selected drop', 0, 15),
  field('lane', 'Edit lane', 0, 3),
  field('store', 'Store a snapshot', 0, 1),
  field('quantize', 'Quantize selector', 0, 1, 1),
  field('loaded', 'Last snapshot', 0, 4, 1),
  field('cue', 'Pending snapshot', 0, 4),
  ...['armed', 'boundary', 'origin'].map(key => ({ ...field(key, key, 0, 24), step: 0.000001 })),
]

const sum = (a: number[]) => a.reduce((s, x) => s + x, 0)
const weights = (p: Patch) => names.map((_, i) => p['weight' + i]!)
const nextSeed = (n: number) => (n % 65535) + 1

// Each decision has its own address. A pitch edit cannot perturb the skip pattern.
function draw(seed: number, index: number) {
  let x = seed + Math.imul(index + 1, 0x9e3779b9)
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d)
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b)
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296
}

function weighted(w: number[], unit: number) {
  let r = sum(w) * unit
  for (const [i, weight] of w.entries()) {
    r -= weight
    if (r < 0) return i
  }
  return 0
}

function order(p: Patch) {
  const a = indices(p.count!)
  if (p.direction === 1) return a.reverse()
  return p.direction === 2 ? a.concat(a.slice(1, -1).reverse()) : a
}

function pitch(p: Patch, i: number) {
  return 12 * (p.register! + 1 + p['octave' + i]!) + p.root! + p['pitch' + i]!
}

const noteName = (n: number) => names[n % 12]! + (Math.floor(n / 12) - 1)

/** Position and duration of each visit, in straight host sixteenths. */
export function phrase(p: Patch) {
  const division = (16 * p.numerator! * [1, 2 / 3, 1.5][p.kind!]!) / denominators[p.denominator!]!
  const visits = order(p)
  const sizes = visits.map(i => spans[p['span' + i]!]!)
  const total = sum(sizes)
  const raw = (division * total) / 100
  const duration = (raw * p.scale!) / 100
  const bend = p.bend! * 0.03
  const warp = (x: number) =>
    bend === 0
      ? x
      : bend > 0
        ? Math.expm1(bend * x) / Math.expm1(bend)
        : Math.log1p(Math.expm1(-bend) * x) / -bend
  let cursor = 0
  const cells = visits.map((i, j) => {
    const at = duration * warp(cursor / total)
    cursor += sizes[j]!
    return { i, at, end: duration * warp(cursor / total) }
  })
  return { cells, raw, duration, delay: (division * p.shift!) / 100 }
}

// Quarter-division arithmetic lets a locked roll find an exact solution, even
// when the interior of a palindrome contributes twice to the length.
function rollSpans(p: Patch, random: (i: number) => number) {
  const count = p.count!
  const visits = order(p)
  const cost = indices(count).map(i => spans.map(s => (visits.filter(x => x === i).length * s) / 25))
  const possible = indices(count + 1).map(() => new Set<number>())
  possible[count]!.add(0)
  for (let i = count - 1; i >= 0; i--)
    for (const size of cost[i]!) for (const tail of possible[i + 1]!) possible[i]!.add(tail + size)
  let left = sum(cost.map((a, i) => a[p['span' + i]!]!))
  let changed = false
  return cost.map((sizes, i) => {
    let choices = indices(sizes.length).filter(j => possible[i + 1]!.has(left - sizes[j]!))
    if (!changed && choices.length > 1) choices = choices.filter(j => j !== p['span' + i])
    const pick = choices[Math.floor(random(i) * choices.length)]!
    left -= sizes[pick]!
    if (pick !== p['span' + i]) changed = true
    return pick
  })
}

/** Return only the edits. Randomization and shuffling operate on active steps. */
export function vary(p: Patch, action: 'roll' | 'reset' | 'shuffle'): Patch {
  const lane = p.lane!
  const seed = nextSeed(p.draw!)
  const random = (i: number) => draw(seed, lane * 16 + i)
  const edits: Patch = action === 'reset' ? {} : { draw: seed }
  const w = weights(p)
  const locked = lane === 3 && p.lock
  const values = action === 'roll' && locked ? rollSpans(p, random) : undefined
  const keys = lane === 0 ? ['pitch', 'octave'] : [lanes[lane]!.toLowerCase()]
  const source = indices(p.count!)
  if (action === 'shuffle') {
    const visits = order(p)
    for (let i = source.length - 1; i > 0; i--) {
      const options = indices(i + 1).filter(
        j => !locked || visits.filter(x => x === j).length === visits.filter(x => x === i).length,
      )
      const j = options[Math.floor(random(i) * options.length)]!
      const a = source[j]!
      source[j] = source[i]!
      source[i] = a
    }
  }
  for (const [i, from] of source.entries()) {
    if (action === 'shuffle') {
      for (const key of keys) edits[key + i] = p[key + from]!
    } else if (action === 'reset') {
      for (const key of keys) edits[key + i] = [0, p.velocity0!, 100, 3][lane]!
    } else if (lane === 0) edits['pitch' + i] = weighted(w, random(i))
    else if (lane === 1) edits['velocity' + i] = 32 + Math.floor(random(i) * 96)
    else if (lane === 2) edits['chance' + i] = Math.floor(random(i) * 101)
    else edits['span' + i] = values ? values[i]! : Math.floor(random(i) * spans.length)
  }
  return edits
}

const defaults = (list: Dial[]): Patch => Object.fromEntries(list.map(d => [d.key, d.value]))
function recipe(params: Patch, mix: string, density: number) {
  const p = { ...defaults(voice), ...params }
  const w = Array.from(mix, Number)
  for (const [j, weight] of w.entries()) p['weight' + j] = weight
  for (const i of steps) {
    const rand = (lane: number) => draw(p.draw!, lane * 16 + i)
    p['pitch' + i] = i % 4 === 0 ? 0 : weighted(w, rand(0))
    p['octave' + i] = i % 4 !== 0 && rand(1) > 0.72 ? 1 : 0
    p['velocity' + i] = Math.round(40 + 53 * rand(2) + (i % 4 ? 0 : 33))
    p['chance' + i] = i % 2 ? Math.round(rand(3) * density) : 100
  }
  return p
}
const recipes = [
  recipe({ span0: 4, span1: 1, span2: 2, span3: 2, span5: 4 }, '401301030020', 94),
  recipe(
    { root: 7, register: 2, count: 12, direction: 1, draw: 314, bend: -38, hold: 0, scale: 50 },
    '402030030200',
    100,
  ),
  recipe({ root: 4, count: 5, direction: 2, draw: 615, bend: 31, seed: 688 }, '410201031010', 62),
  recipe({ root: 9, count: 16, draw: 812, hold: 0, shift: 18, scale: 50, seed: 8 }, '402021030102', 85),
]
const dials = [
  ...division,
  ...editor,
  ...voice.map(d => ({ ...d, value: recipes[0]![d.key]! })),
  ...slots.flatMap((s, i) =>
    voice.map(d => field(s + d.key, s + ' ' + d.label, d.min, d.max, recipes[i]![d.key]!)),
  ),
]
const base = defaults(dials)

const clearCue = { cue: 0, armed: 0, boundary: 0 }
export function storeSnapshot(p: Patch, slot: number): Patch {
  const key = slots[slot - 1]!
  const edits: Patch = { ...clearCue, store: 0, loaded: slot }
  for (const d of voice) edits[key + d.key] = p[d.key]!
  return edits
}

// The division belongs to the performance and stays outside snapshot memory.
function recall(p: Patch, slot: number, origin = 0): Patch {
  const key = slots[slot - 1]!
  const edits: Patch = { ...clearCue, store: 0, loaded: slot, origin }
  for (const d of voice) edits[d.key] = p[key + d.key]!
  edits.selected = Math.min(p.selected!, edits.count! - 1)
  return edits
}

export function chooseSnapshot(p: Patch, slot: number, tick: number, length: number, direct = false): Patch {
  if (!slot) return { ...clearCue }
  if (direct || !p.quantize || tick <= 0) return recall(p, slot)
  const { duration, delay } = phrase(p)
  const offset = p.origin! + delay
  const waiting = tick >= p.origin! && tick < offset
  const next = offset + (waiting ? 1 : Math.floor((tick - offset) / duration) + 1) * duration
  return { cue: slot, armed: tick, boundary: Math.min(length, next), store: 0 }
}

/** Hosts with a transport callback can also apply this delta outside the panel. */
export function advanceSnapshot(p: Patch, tick: number): Patch | undefined {
  if (!p.cue || tick < 0) return
  if (tick < p.armed!) return recall(p, p.cue)
  if (tick >= p.boundary!) return recall(p, p.cue, p.boundary!)
}

function renderRange(p: Patch, start: number, stop: number, notes: Hit[]) {
  // A queued recall starts a fresh delayed phrase. Earlier repetitions must
  // end at the cut, even when a single division exceeds a whole phrase.
  if (start < p.origin! && p.origin! < stop) {
    renderRange(p, start, p.origin!, notes)
    renderRange(p, p.origin!, stop, notes)
    return
  }
  const { cells, duration, delay } = phrase(p)
  const offset = p.origin! + delay
  const first = start < p.origin! ? Math.floor((start - offset) / duration) : 0
  let previous: Hit | undefined
  for (let lap = first; offset + lap * duration < stop; lap++) {
    const base = offset + lap * duration
    for (const [j, cell] of cells.entries()) {
      const { i, at: local, end } = cell
      const at = base + local
      if (at >= stop - 1e-10) return
      if (at < start || draw(p.seed!, lap * cells.length + j) * 100 >= p['chance' + i]!) continue
      const length = (p.hold ? stop : Math.min(stop, base + end)) - at
      if (length <= 0) continue
      if (previous) previous.length = Math.min(previous.length, at - previous.at)
      const hit = { at, length, note: pitch(p, i), velocity: p['velocity' + i]! }
      notes.push(hit)
      previous = hit
    }
  }
}

export function generate(p: Patch, length: number): Hit[] {
  const notes: Hit[] = []
  const cut = p.cue ? Math.min(p.boundary!, length) : length
  renderRange(p, 0, cut, notes)
  // Schedule an in-loop switch ahead of time, even if the next paint is late.
  if (p.cue && cut < length) renderRange({ ...p, ...recall(p, p.cue, cut) }, cut, length, notes)
  if (notes.length <= 512) return notes
  // The host plays 512 notes. Thin a denser phrase evenly so it still fills the loop.
  return Array.from({ length: 512 }, (_, i) => notes[Math.floor((i * notes.length) / 512)]!)
}

const ink = '#152937'
const cream = '#fff1c6'
const gold = '#ffd454'
const keycap = (down = false) =>
  `min-width:0;width:100%;padding:3px 1px;font-weight:750;color:${ink};background:${down ? gold : cream};
   border:1px solid #38293a;border-radius:7px;box-shadow:inset 0 2px #fff9,inset 0 -3px #6f271538,0 2px #401f32;
   outline-offset:-3px;color-scheme:light`
const row = 'display:grid;gap:4px;align-items:end;min-width:0'
const rack =
  'background:#112636;padding:5px;border:1px solid #661d29;border-radius:10px;box-shadow:0 2px #ffe8b7a0,inset 0 3px 5px #050d19;color:#fff1c6'

function marquee({ html, svg, tick }: Face) {
  return html`<svg viewBox="0 0 560 70" aria-hidden="true" style="display:block;width:100%">
    <rect x="3" y="7" width="554" height="53" rx="25" fill="#bb3543" stroke="#ffe2ad" stroke-width="2"/>
    ${indices(28).map(i => svg`<path d="M${15 + i * 19} 17l-8 26" stroke="#ffb78c" stroke-width="8" opacity=".24"/>`)}
    <path d="M128 14 Q280 -10 432 14 L460 36 L432 57 Q280 77 128 57 L100 36Z" fill="#861938"/>
    <path d="M128 11 Q280 -8 432 11 L457 33 L432 54 Q280 74 128 54 L103 33Z" fill=${cream}/>
    <text x="277" y="46" font-family="Georgia,serif" font-size="42" font-weight="900"
      text-anchor="middle" font-style="italic" fill="#bd243d" stroke="#bd243d" stroke-width="1.2">One Drop Shop</text>
    <g transform="translate(62 34)">
      <path d="M12 0Q20 -33 46 -16 Q32 6 12 0Z" fill="#aee044" stroke=${ink} stroke-width="2"/>
      <circle r="29" fill="#ffc344" stroke=${ink} stroke-width="2"/><circle r="24" fill="#fff6cd"/>
      ${indices(8).map(i => svg`<path d="M-6 -20 Q0 -23 6 -20 L0 -3Z" transform="rotate(${i * 45})" fill="#ff8937"/>`)}
    </g>
    <g stroke=${ink} stroke-width="3" stroke-linecap="round">
      <path d="M479 43 Q503 36 510 8 Q525 21 515 45" fill="none"/>
      <path d="M510 10 Q490 -1 476 18 Q498 23 510 10Z" fill="#99dd56"/>
      ${[482, 517].map(
        x => svg`<circle cx=${x} cy="45" r="18" fill="#ff3454"/>
        <path d="M${x - 11} 44q1 -7 8 -9" stroke-width="4" stroke="#fff5c6" fill="none"/>`,
      )}
    </g>
    ${[19, 113, 447, 543].map(
      (x, i) => svg`<path d="M0 -10L3 -3L9 0L3 3L0 10L-3 3L-9 0L-3 -3Z"
      fill=${i === 0 || i === 3 ? gold : '#db3750'}
      transform="translate(${x} 33) scale(${0.75 + 0.2 * Math.cos(tick * Math.PI + i)})"/>`,
    )}
  </svg>`
}

function drop({ html, svg, change, patch: p }: Face, i: number, head: number, playing: number) {
  if (i >= p.count!)
    return html`<div aria-hidden="true"
    style="border:1px dashed #547182;border-radius:6px;align-self:stretch;background:repeating-linear-gradient(135deg,#ffffff05 0 5px,transparent 5px 10px)"></div>`
  const selected = i === Math.min(p.selected!, p.count! - 1)
  const color = colors[p['pitch' + i]! % colors.length]!
  const velocity = p['velocity' + i]!
  const chance = p['chance' + i]!
  const span = spans[p['span' + i]!]!
  const name = noteName(pitch(p, i))
  const text = `Step ${i + 1} · ${name} · velocity ${velocity} · chance ${chance}% · span ${span}%`
  const h = 23 + velocity * 0.47
  const top = 99 - h
  const path = `M28 ${top} C24 ${top + h * 0.24} 7 ${top + h * 0.39} 7 83
    C7 105 49 105 49 83 C49 ${top + h * 0.39} 32 ${top + h * 0.24} 28 ${top}Z`
  const key = lanes[p.lane!]!.toLowerCase() + i
  const bounds = [
    [0, 11],
    [1, 127],
    [0, 100],
    [0, 6],
  ][p.lane!]!
  const adjust = (x: number) => {
    const value = Math.min(bounds[1]!, Math.max(bounds[0]!, Math.round(x)))
    if (p[key] !== value) change({ selected: i, [key]: value })
  }
  const move = (event: PointerEvent) => {
    const button = event.currentTarget as HTMLButtonElement
    if (!button.hasPointerCapture(event.pointerId)) return
    const delta = Number(button.dataset.y) - event.clientY
    const movement = Math.abs(delta) <= 3 ? 0 : delta
    adjust(Number(button.dataset.start) + (movement * (bounds[1]! - bounds[0]!)) / 85)
  }
  return html`<button type="button" title=${text} aria-keyshortcuts="ArrowUp ArrowDown"
    aria-pressed=${selected} aria-label=${text + ' · ' + lanes[p.lane!] + ' lane'}
    style="padding:3px 0;touch-action:none;cursor:ns-resize;font:700 clamp(10px,2.5cqw,13px) monospace;
      color:${selected ? gold : cream};border:1px solid ${selected ? gold : '#3e5967'};
      background:linear-gradient(105deg,#ffffff14,transparent 35%),${head === i ? '#216263' : '#0a1b2c'};
      border-radius:7px;outline-offset:-3px;min-width:0"
    @click=${() => change({ selected: i })}
    @pointerdown=${(e: PointerEvent) => {
      if (e.button !== 0 || !e.isPrimary) return
      const button = e.currentTarget as HTMLButtonElement
      button.dataset.y = String(e.clientY)
      button.dataset.start = String(p[key])
      button.setPointerCapture(e.pointerId)
    }}
    @pointermove=${move}
    @keydown=${(e: KeyboardEvent) => {
      if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return
      e.preventDefault()
      adjust(p[key]! + (e.key === 'ArrowUp' ? 1 : -1))
    }}>
    ${String(i + 1).padStart(2, '0')}
    <svg aria-hidden="true" viewBox="0 0 56 114" preserveAspectRatio="none"
      style="display:block;width:100%;height:clamp(65px,19cqw,112px)">
      <path d="M6 4H50M6 108H50" stroke="#59798b" stroke-width="4" stroke-linecap="round"/>
      <path d="M20 1H36V8L32 13H24L20 8Z" fill="#83a1af"/>
      <path d="M23 3H33" stroke="#fff" stroke-width="3"/>
      <ellipse cx="28" cy="103" rx="17" ry="3" fill=${playing === i ? gold : '#051221'}/>
      <path d=${path} stroke=${color} fill="none" stroke-width="1.5" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
      <g opacity=${chance / 100}>
        <path d=${path} fill=${color}/>
        <path d="M12 87Q28 101 44 87Q28 110 12 87" fill="#280e34" opacity=".28"/>
        <path d="M15 80Q15 74 21 ${Math.min(71, top + h * 0.48)}" stroke="#fff" stroke-width="5"
          fill="none" stroke-linecap="round" opacity=".85"/>
        <circle cx="38" cy="84" r="3" fill="#fff" opacity=".66"/>
        ${i === playing ? svg`<path d="M39 50l2 6 6 2-6 2-2 6-2-6-6-2 6-2Z" fill="#fff"/>` : null}
      </g>
      <path d="M5 108H${5 + 5 + 41 * Math.sqrt(span / 400)}" stroke=${head === i ? gold : color} stroke-width="4"/>
    </svg>${name}
  </button>`
}

function ingredients({ html, patch: p, change }: Face) {
  return html`<div style="display:flex;flex-wrap:wrap;gap:4px">
    ${[0, 6].map(
      start => html`<div style="${row};flex:1 1 214px;grid-template-columns:repeat(6,minmax(0,1fr))">
      ${indices(6).map(j => {
        const i = start + j
        const key = 'weight' + i
        const value = p[key]!
        const name = names[(i + p.root!) % 12]!
        const label = `${name}, interval +${i}, weight ${value} of 4`
        const edit = (delta: number) => change({ [key]: (value + delta + 5) % 5 })
        return html`<button type="button" title=${label} aria-label=${label} aria-keyshortcuts="ArrowUp ArrowDown"
          style="min-width:0;padding:2px 0;background:${value ? '#263e51' : '#0e202d'};color:${value ? cream : '#adbdc2'};
            border-color:#486170;font-weight:700;outline-offset:-3px"
          @click=${() => edit(1)}
          @keydown=${(e: KeyboardEvent) => {
            if (!['ArrowUp', 'ArrowDown'].includes(e.key)) return
            e.preventDefault()
            edit(e.key === 'ArrowUp' ? 1 : -1)
          }}>
          ${name}
          <span style="display:flex;gap:2px;padding:3px">
            ${indices(4).map(k => html`<span style="height:5px;flex:1;border-radius:2px;background:${value > k ? colors[i % colors.length] : '#486170'}"></span>`)}
          </span>
        </button>`
      })}
    </div>`,
    )}
  </div>`
}

function snapshots({ html, patch: p, change, tick, length }: Face) {
  const select = (e: Event) => {
    const target = e.currentTarget as HTMLSelectElement
    const edits = chooseSnapshot(p, Number(target.value), tick, length)
    target.value = String(edits.cue)
    change(edits)
  }
  const name = slots[p.loaded! - 1] ?? ''
  const edited = name && voice.some(d => p[d.key] !== p[name + d.key])
  return html`<div style="${rack};display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding:7px">
    <div style="${row};grid-template-columns:1.8fr repeat(4,1fr);flex:1 1 210px">
      <button type="button" style=${keycap(!!p.store)} aria-pressed=${!!p.store}
        @click=${() => change({ store: p.store ? 0 : 1 })}>${p.store ? 'Cancel' : 'Store'}</button>
      ${slots.map(
        (s, i) => html`<button type="button" style=${keycap(p.loaded === i + 1)}
        aria-label=${(p.store ? 'Store in snapshot ' : 'Recall now, snapshot ') + s}
        title=${(p.store ? 'Store ' : 'Recall ') + s}
        @click=${(e: MouseEvent) =>
          change(
            e.shiftKey || p.store ? storeSnapshot(p, i + 1) : chooseSnapshot(p, i + 1, tick, length, true),
          )}>${s}${p.loaded === i + 1 && edited ? '*' : ''}</button>`,
      )}
    </div>
    <div style="${row};grid-template-columns:1fr 1fr;flex:1 1 176px">
      <button type="button" style=${keycap(!!p.quantize)} aria-pressed=${!!p.quantize}
        title="Recall at phrase end"
        @click=${() => change({ quantize: p.quantize ? 0 : 1, ...(p.cue ? recall(p, p.cue) : {}) })}>Quantize</button>
      <select style=${keycap()} aria-label="Snapshot selector" @change=${select}>
        <option value="0" .selected=${!p.cue}>${p.cue ? 'Cancel' : p.quantize ? 'Queue…' : 'Recall…'}</option>
        ${slots.map((s, i) => html`<option value=${i + 1} .selected=${p.cue === i + 1}>${s}</option>`)}
      </select>
    </div>
    <div style="width:100%;text-align:center" role="status">${
      p.store
        ? 'Store mode'
        : p.cue
          ? 'Next phrase · ' + slots[p.cue - 1]
          : name
            ? 'Snapshot ' + name + (edited ? ' · Edited' : '')
            : 'Live'
    }</div>
  </div>`
}

function face(state: Face) {
  const { html, svg, patch, tick, notes, change } = state
  const p = patch
  const current = { ...state, patch: p }
  const { cells, delay, duration, raw } = phrase(p)
  const phase = (t: number) => (((t - p.origin! - delay) % duration) + duration) % duration
  const playhead = (t: number) => {
    const pos = phase(t + 1e-9)
    return cells.find(c => c.at <= pos && pos < c.end)?.i ?? -1
  }
  const head = tick >= p.origin! && tick < p.origin! + delay ? -1 : playhead(tick)
  const sounding = notes.find(n => n.at <= tick && n.at + n.length > tick)
  const playing = sounding ? playhead(sounding.at) : -1
  const step = Math.min(p.selected!, p.count! - 1)
  const lane = p.lane!
  const select = (label: string, key: string, options: string[], min = 0) => html`
    <label style="display:grid;gap:2px;min-width:0">${label}
      <select aria-label=${label} style=${keycap()} @change=${(e: Event) => {
        const value = Number((e.currentTarget as HTMLSelectElement).value)
        change(key === 'count' ? { count: value, selected: Math.min(step, value - 1) } : { [key]: value })
      }}>
        ${options.map((name, i) => html`<option value=${min + i} .selected=${p[key] === min + i}>${name}</option>`)}
      </select>
    </label>`
  const slider = (label: string, key: string, min: number, max: number) => html`
    <label style="display:grid;min-width:0">
      <span>${label} <b style="float:right;color:${gold}">${p[key]}${min === 0 ? '%' : ''}</b></span>
      <input type="range" aria-label=${label} min=${min} max=${max} .value=${String(p[key])}
        style="width:100%;margin:0;height:26px;accent-color:${gold}"
        @input=${(e: Event) => change({ [key]: (e.currentTarget as HTMLInputElement).valueAsNumber })}/>
    </label>`
  const width = 500 / duration
  const empty = delay >= state.length ? 'Delay exceeds loop' : 'No notes'
  return html`<section aria-label="One Drop Shop" style="display:grid;grid-template-columns:minmax(0,1fr);
    gap:7px;padding:5px clamp(5px,1.6cqw,11px) 10px;background:linear-gradient(155deg,#ff805c,#ee4a49 32%,#c22042);
    border-radius:13px;box-shadow:inset 0 2px #ffcea6,inset 0 -4px #861434;
    color:${ink};font:650 clamp(11px,2.35cqw,13px)/1.3 system-ui,sans-serif">
    ${marquee(current)}
    <div style="${row};grid-template-columns:1fr 1fr 1fr 1.2fr;background:#ffd799;border-radius:9px;padding:5px 6px 7px">
      ${select('Root', 'root', names)}
      ${select('Octave', 'register', ['1', '2', '3', '4', '5'], 1)}
      ${select(
        'Steps',
        'count',
        steps.map(i => String(i + 1)),
        1,
      )}
      <button type="button" style=${keycap(!!p.hold)} aria-pressed=${!!p.hold}
        title="Sustain through skipped triggers" @click=${() => change({ hold: p.hold ? 0 : 1 })}>Hold ${p.hold ? 'on' : 'off'}</button>
    </div>
    <div style="${rack};display:grid;gap:5px;grid-template-columns:minmax(0,1fr)">
      <div style="${row};gap:2px;grid-template-columns:repeat(8,minmax(0,1fr))">
        ${steps.slice(0, p.count! > 8 ? 16 : 8).map(i => drop(current, i, head, playing))}
      </div>
      <svg viewBox="0 0 500 16" preserveAspectRatio="none" role="img" width="100%" height="17"
        aria-label="Step durations after bending, in playback order">
        ${cells.map(
          c => svg`<rect x=${width * c.at} width=${width * (c.end - c.at)} y="3" height="10"
          rx="2" stroke=${ink} fill=${colors[p['pitch' + c.i]! % colors.length]}
          opacity=${step === c.i ? 1 : 0.6}/>`,
        )}
        ${head < 0 ? null : svg`<path d="M${phase(tick) * width} 0v16" stroke="white" stroke-width="3"/>`}
      </svg>
      <div style="display:flex;justify-content:space-between;gap:3px;flex-wrap:wrap">
        <span>${directions[p.direction!]}</span>
        <span>Base ${Number(raw.toFixed(2))} · Scaled ${Number(duration.toFixed(2))} × 1/16</span>
        <span style="color:${gold}">${sounding ? noteName(sounding.note) : 'Rest'}</span>
      </div>
      ${notes.length ? null : html`<div role="status">${empty}</div>`}
      <div style="display:flex;gap:4px;flex-wrap:wrap">
        <div style="${row};flex:1 1 135px;grid-template-columns:.8fr 1.3fr">
          <div style="color:${gold};text-align:center;align-self:center">Drop<br/><b style="font-size:18px">${step + 1}</b></div>
          ${select(
            'Pitch',
            'pitch' + step,
            names.map((_, i) => names[(i + p.root!) % 12]! + ' +' + i),
          )}
        </div>
        <div style="${row};flex:1 1 135px;grid-template-columns:1fr 1.2fr">
          ${select('Oct ±', 'octave' + step, ['−2', '−1', '0', '+1', '+2'], -2)}
          ${select(
            'Span',
            'span' + step,
            spans.map(n => n + '%'),
          )}
        </div>
      </div>
      <div style="${row};grid-template-columns:1fr 1fr;gap:12px;margin:4px 3px 0">
        ${slider('Velocity', 'velocity' + step, 1, 127)}${slider('Chance', 'chance' + step, 0, 100)}
      </div>
    </div>
    <div style="${rack};display:grid;gap:7px;padding:7px;grid-template-columns:minmax(0,1fr)">
      <div style="display:flex;flex-wrap:wrap;gap:4px;align-items:end">
        <div style="min-width:0;flex:1 1 90px">${select('Lane', 'lane', lanes)}</div>
        <div style="${row};flex:2 1 204px;grid-template-columns:1fr 1.2fr 1.5fr">
          ${(['roll', 'shuffle', 'reset'] as const).map(action => {
            const label = action === 'reset' ? 'Reset lane' : action[0]!.toUpperCase() + action.slice(1)
            return html`<button type="button" style=${keycap(action === 'roll')}
              aria-label="${label} · ${lanes[lane]}" @click=${() => change(vary(p, action))}>${label}</button>`
          })}
        </div>
      </div>
      ${!lane && !sum(weights(p)) ? html`<div role="status">No pitch weights · Root only</div>` : null}
      ${
        lane === 0
          ? ingredients(current)
          : lane === 3
            ? html`
        <button type="button" style=${keycap(!!p.lock)} aria-pressed=${!!p.lock}
          @click=${() => change({ lock: p.lock ? 0 : 1 })}>Lock length · ${p.lock ? 'on' : 'off'}</button>`
            : null
      }
    </div>
    ${snapshots(current)}
  </section>`
}

export const generator: Generator = {
  id: 'onedrop',
  advance: advanceSnapshot,
  title: 'One Drop Shop',
  accent: '#ff9f73',
  help: 'Tap a drop to edit it. Height shows velocity and opacity shows chance. Drag up or down to change the selected lane. Hold sustains across skips.',
  dials,
  presets: ['Cherry pop', 'Lime twist', 'Berry bounce', 'Peach fizz'].map((name, i) => ({
    name,
    patch: { ...base, ...recipes[i]!, loaded: i + 1 },
  })),
  generate,
  face,
}
