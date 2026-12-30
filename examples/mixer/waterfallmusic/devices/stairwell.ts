import type { Device, Dial, Face, Hit, Patch, Score } from '@waterfallmusic/sdk/devices/types'
import { noteLimit } from '@waterfallmusic/sdk/devices/types'

const styles = [
  'Rise',
  'Fall',
  'Arch',
  'Valley',
  'Double arch',
  'Double dip',
  'Edges in',
  'Center out',
  'Low anchor',
  'High anchor',
  'Odd first',
  'Even first',
  'Pairs',
  'Echo',
  'Input',
  'Block',
  'Shuffle',
  'Scatter',
]
const scales = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
  [0, 2, 4, 5, 7, 9, 11],
  [0, 2, 3, 5, 7, 8, 10],
  [0, 2, 3, 5, 7, 9, 10],
  [0, 2, 4, 7, 9],
  [0, 3, 5, 7, 10],
]
const intervals = [0.125, 0.25, 1 / 3, 0.5, 2 / 3, 0.75, 1, 4 / 3, 1.5, 2, 3, 4]
function menu(key: string, label: string, choices: string[], value: number): Dial {
  return { key, label, choices, value, min: 0, max: choices.length - 1, step: 1 }
}
const dials: Dial[] = [
  menu('style', 'Path', styles, 0),
  menu(
    'rate',
    'Interval',
    [
      '1/128',
      '1/64',
      '1/32 triplet',
      '1/32',
      '1/16 triplet',
      'Dotted 1/32',
      '1/16',
      '1/8 triplet',
      'Dotted 1/16',
      '1/8',
      'Dotted 1/8',
      '1/4',
    ],
    3,
  ),
  { key: 'gate', label: 'Gate', min: 5, max: 200, step: 1, value: 83, unit: '%' },
  { key: 'steps', label: 'Extra flights', min: 0, max: 8, step: 1, value: 1 },
  { key: 'distance', label: 'Stride', min: -24, max: 24, step: 1, value: 7 },
  menu(
    'scale',
    'Stride unit',
    ['Semitones', 'Major degrees', 'Minor degrees', 'Dorian degrees', 'Major pentatonic', 'Minor pentatonic'],
    0,
  ),
  menu('tonic', 'Scale tonic', ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'], 0),
  { key: 'seed', label: 'Shuffle seed', min: 1, max: 999, step: 1, value: 37 },
]

// Count the next scale member from the played note in the chosen direction.
// An off-scale original stays intact on the first flight.
function shift(note: number, distance: number, p: Patch) {
  if (!distance || !p.scale) return note + distance
  const steps = scales[p.scale!]!
  const direction = Math.sign(distance)
  const count = Math.abs(distance)
  let pitch = note + direction * 12 * Math.floor((count - 1) / steps.length)
  let remaining = 1 + ((count - 1) % steps.length)
  for (let k = 0; k < 12 && remaining; k++) {
    pitch += direction
    if (steps.includes((((pitch - p.tonic!) % 12) + 12) % 12)) remaining--
  }
  return pitch
}

function path(style: number, size: number, seed: number) {
  const up = Array.from({ length: size }, (_, i) => i)
  const down = [...up].reverse()
  if (size < 2) return up
  const inward = up.map(i => (i % 2 ? size - 1 - (i >> 1) : i >> 1))
  switch (style) {
    case 1:
      return down
    case 2:
      return up.concat(down.slice(1, -1))
    case 3:
      return down.concat(up.slice(1, -1))
    case 4:
      return up.concat(down)
    case 5:
      return down.concat(up)
    case 6:
      return inward
    case 7:
      return inward.reverse()
    case 8:
      return up.slice(1).flatMap(i => [0, i])
    case 9:
      return down.slice(1).flatMap(i => [size - 1, i])
    case 10:
      return up.sort((i, j) => (i % 2) - (j % 2))
    case 11:
      return up.sort((i, j) => (j % 2) - (i % 2))
    case 12:
      return up.map(i => ((i ^ 1) < size ? i ^ 1 : i))
    case 13:
      return up.flatMap(i => [i, i])
    case 16:
    case 17: {
      let state = Math.imul(seed, 0x9e3779b1) >>> 0
      const pick = (n: number) => {
        state = (Math.imul(state, 1664525) + 1013904223) >>> 0
        return Math.floor((state / 4294967296) * n)
      }
      if (style === 17) return up.map(() => pick(size))
      for (let i = size - 1; i > 0; i--) {
        const j = pick(i + 1)
        const old = up[i]!
        up[i] = up[j]!
        up[j] = old
      }
      return up
    }
    default:
      return up
  }
}

function process(p: Patch, s: Score) {
  const notes: Hit[] = []
  let period = intervals[p.rate!]!
  const input = s.notes
    .slice(0, noteLimit(s))
    .filter(
      h =>
        h.at >= 0 &&
        h.length > 0 &&
        h.at < s.length &&
        Number.isInteger(h.note) &&
        h.note >= 0 &&
        h.note <= 127 &&
        Number.isInteger(h.velocity) &&
        h.velocity > 0 &&
        h.velocity <= 127,
    )
  // Each disjoint group of held notes owns a finite flight. Gaps stay silent.
  const events = input
    .flatMap((h, i) => [
      { at: h.at, i, start: true },
      { at: Math.min(s.length, h.at + h.length), i, start: false },
    ])
    .sort((a, b) => a.at - b.at || Number(a.start) - Number(b.start))
  // Block needs a note per held key on each pulse. Slow down rather than fall silent before the end.
  if (p.style === 15) {
    const held = input.reduce((sum, h) => sum + Math.min(h.length, s.length - h.at), 0)
    while (held / period > noteLimit(s) && period < 4) period *= 2
  }
  const held = new Set<number>()
  for (let j = 0; j < events.length && notes.length < noteLimit(s); ) {
    const start = events[j]!.at
    while (j < events.length && events[j]!.at === start) {
      const e = events[j++]!
      if (e.start) held.add(e.i)
      else held.delete(e.i)
    }
    if (!held.size) continue
    const stop = events[j]?.at ?? s.length
    const group = Array.from(held, i => input[i]!)
    if (p.style !== 14) group.sort((a, b) => a.note - b.note)
    const block = p.style === 15
    let walk = path(p.style!, group.length, p.seed!)
    const cycle = block ? 1 : walk.length
    const pulses = Math.min(noteLimit(s), Math.ceil((stop - start) / period - 1e-10))
    for (let k = 0; k < pulses && notes.length < noteLimit(s); k++) {
      const flight = Math.floor(k / cycle)
      if (k && k % cycle === 0 && p.style! >= 16) walk = path(p.style!, group.length, p.seed! + flight)
      const distance = (flight % (1 + p.steps!)) * p.distance!
      const at = start + k * period
      const length = Math.min(period * p.gate! * 0.01, stop - at)
      if (!(length > 0)) continue
      for (let m = 0; m < (block ? group.length : 1) && notes.length < noteLimit(s); m++) {
        const h = group[block ? m : walk[k % cycle]!]!
        const pitch = shift(h.note, distance, p)
        notes.push({ ...h, at, length, note: Math.min(127, Math.max(0, pitch)) })
      }
    }
  }
  return { notes }
}

function face(s: Face) {
  const { html, svg, change, patch: p } = s
  const { notes } = process(p, s)
  const low = Math.min(...notes.map(h => h.note))
  const high = Math.max(...notes.map(h => h.note))
  const x = (at: number) => 8 + (384 * at) / s.length
  const y = (pitch: number) => (high === low ? 53 : 91 - (76 * (pitch - low)) / (high - low))
  const offset =
    p.steps === 0
      ? 'One flight'
      : (p.distance! > 0 ? '+' : '') + p.distance! + (p.scale ? ' deg' : ' st') + ' × ' + p.steps!
  return html`
 <style>
 .stairwell-deck{padding:10px;background:linear-gradient(122deg,#261f45,#17172b);border:1px solid #635780;border-radius:8px;color:#f2ecff;font:600 13px/1.25 system-ui,sans-serif}
 .stairwell-deck .stairwell-count{display:flex;flex-wrap:wrap;justify-content:space-between;gap:6px;font-family:ui-monospace,monospace;color:#e0c4ff}
 .stairwell-deck .stairwell-chart{display:block;width:100%;background:#101124;border-radius:6px;margin:7px 0;max-height:134px}
 .stairwell-deck .stairwell-paths{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(70px,100%),1fr));gap:4px}
 .stairwell-deck .stairwell-paths button{border-radius:4px;border:1px solid #504772;background:#211f38;color:#e4dbfd;min-width:0;min-height:48px;display:grid;justify-items:center;align-content:center;padding:3px;gap:2px;white-space:normal;font:600 12px/1.1 system-ui,sans-serif;cursor:pointer}
 .stairwell-deck .stairwell-paths button:hover{border-color:#e6dcff}
 .stairwell-deck .stairwell-paths button[aria-pressed=true]{background:#dbb8ff;color:#291449;box-shadow:inset 0 -3px #ffda70}
 .stairwell-deck .stairwell-paths button:focus-visible{outline:2px solid #ffdb81;outline-offset:1px}
 .stairwell-deck .stairwell-paths svg{width:58px;max-width:100%;height:18px}
 </style>
 <div class="stairwell-deck">
   <div class="stairwell-count"><strong>${styles[p.style!]}</strong><span>${offset}</span><span>${notes.length} notes</span></div>
   <svg class="stairwell-chart" viewBox="0 0 400 106" role="img" aria-label="Pitch and duration of output notes">
   ${[15, 34, 53, 72, 91].map(h => svg`<path d=${'M8 ' + h + 'h384'} stroke="#514765" stroke-dasharray="2 4"/>`)}
   ${Array.from({ length: s.length }, (_, i) => svg`<line x1=${x(i)} x2=${x(i)} y1="8" y2="98" stroke="#3c3454"/>`)}
   ${notes.map(h => svg`<rect x=${x(h.at)} y=${y(h.note) - 3.5} width=${Math.max(1, x(h.length) - 8)} height="7" rx="1.8" opacity=${0.4 + h.velocity / 215} fill=${h.at <= s.tick && h.at + h.length > s.tick ? '#ffdf84' : '#c9a6ff'}/>`)}
   ${!notes.length ? svg`<text x="200" y="59" fill="#decfee" text-anchor="middle" font-size="17">No input notes</text>` : null}
   ${s.tick >= 0 && s.tick < s.length ? svg`<line x1=${x(s.tick)} x2=${x(s.tick)} y1="4" y2="102" stroke="#ffd476" stroke-width="1.7"/>` : null}
   </svg>
   <div class="stairwell-paths">${styles.map((label, i) => {
     const order = i === 14 ? [2, 0, 3, 1] : path(i, 4, p.seed!)
     return html`<button type="button" @click=${() => change({ style: i })} aria-pressed=${String(p.style === i)}>
    <svg viewBox="0 0 60 18" aria-hidden="true">${order.map((v, j) => svg`<rect x=${i === 15 ? 7 : (60 * j) / order.length} y=${15 - 5 * v} width=${i === 15 ? 46 : 58 / order.length - 1} height="3" rx="1" fill="currentColor"/>`)}</svg>${label}
    </button>`
   })}</div>
 </div>`
}

export const device: Device = {
  id: 'stairwell',
  title: 'Stairwell',
  kind: 'transform',
  accent: '#d7b8ff',
  surface: '#1c192e',
  help: 'Walk the held notes in the chosen order. Each extra flight shifts by one stride. A change of held notes restarts the path.',
  dials,
  process,
  face,
  presets: [
    { name: 'Gallery', patch: { style: 0, steps: 1, distance: 7 } },
    { name: 'Marble turn', patch: { style: 6, steps: 2, distance: -2, scale: 2, gate: 120, rate: 4 } },
    {
      name: 'Broken elevator',
      patch: { style: 16, steps: 3, distance: 1, scale: 4, gate: 42, rate: 2, seed: 646 },
    },
    { name: 'Balcony', patch: { style: 15, steps: 1, distance: 12, gate: 65, rate: 6 } },
  ],
}
