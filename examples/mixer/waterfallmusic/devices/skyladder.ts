import { keyButton } from '@waterfallmusic/sdk/choice'
import { inputNotes, noteLimit } from '@waterfallmusic/sdk/devices/types'
import type { Device, Dial, Face, Hit, Patch, Score } from '@waterfallmusic/sdk/devices/types'

const patterns = [
  'Climb',
  'Descend',
  'Rise and fall',
  'Fall and rise',
  'Crest twice',
  'Dip twice',
  'Outside in',
  'Inside out',
  'Fold and unfold',
  'High rail up',
  'High rail down',
  'Low rail up',
  'Low rail down',
  'Arrival',
  'Together',
  'Any rung',
  'New deal',
  'Fixed deal',
]
const steps = [0.25, 0.5, 2 / 3, 1, 4 / 3, 2, 3, 4]
// In sixteenths. The choice after these is a bar of the song.
const beatLengths = [1, 2, 4, 8]
const scales = [
  { name: 'Semitones', degrees: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] },
  { name: 'Major', degrees: [0, 2, 4, 5, 7, 9, 11] },
  { name: 'Minor', degrees: [0, 2, 3, 5, 7, 8, 10] },
  { name: 'Dorian', degrees: [0, 2, 3, 5, 7, 9, 10] },
  { name: 'Major pentatonic', degrees: [0, 2, 4, 7, 9] },
  { name: 'Minor pentatonic', degrees: [0, 3, 5, 7, 10] },
  { name: 'Whole tone', degrees: [0, 2, 4, 6, 8, 10] },
]
const keys = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B']
const dial = (key: string, label: string, min: number, max: number, value: number, unit = ''): Dial => ({
  key,
  label,
  min,
  max,
  value,
  unit,
  step: 1,
})
const menu = (key: string, label: string, choices: string[], value = 0): Dial => ({
  ...dial(key, label, 0, choices.length - 1, value),
  choices,
})
const dials: Dial[] = [
  menu('style', 'Order', patterns),
  menu('clock', 'Spacing', ['Pulse', 'Milliseconds']),
  menu('division', 'Pulse', ['1/64', '1/32', '1/16 triplet', '1/16', '1/8 triplet', '1/8', '3/16', '1/4'], 3),
  dial('time', 'Interval', 20, 1000, 121, 'ms'),
  dial('gate', 'Gate', 5, 200, 75, '%'),
  menu('hold', 'Latch', ['Release', 'Toggle']),
  dial('offset', 'First rung', 0, 31, 0),
  dial('distance', 'Distance', -24, 24, 12),
  dial('climbs', 'Extensions', 0, 6, 0),
  menu(
    'mode',
    'Distance units',
    scales.map(s => s.name),
  ),
  menu('key', 'Key', [...keys, 'First note']),
  menu('restart', 'Restart', ['Phrase', 'Note', 'Beat']),
  menu('beats', 'Beat interval', ['1/16', '1/8', '1/4', '1/2', 'Bar'], 2),
  dial('repeats', 'Passes', 0, 16, 0),
  dial('seed', 'Seed', 1, 999, 43),
  menu('ramp', 'Dynamics', ['Input', 'Glide', 'Reset glide']),
  dial('target', 'Target', 1, 127, 54),
  dial('decay', 'Glide time', 1, 4000, 640, 'ms'),
]
function read(values: Patch) {
  const p: Patch = {}
  for (const d of dials) {
    const n = values[d.key]
    p[d.key] =
      n !== undefined && Number.isFinite(n) ? Math.min(d.max, Math.max(d.min, Math.round(n))) : d.value
  }
  return p
}
function random(seed: number, ordinal: number) {
  let x = Math.imul(seed + 1, 0x9e3779b1) ^ Math.imul(ordinal + 13, 0x2c1b3c6d)
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d)
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b)
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296
}
function deal(notes: Hit[], seed: number) {
  const deck = notes.slice()
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(random(seed, i) * (i + 1))
    const old = deck[i]!
    deck[i] = deck[j]!
    deck[j] = old
  }
  return deck
}
function pattern(held: Hit[], style: number) {
  if (held.length < 2 || style === 13 || style === 14) return held
  const up = [...held].sort((a, b) => a.note - b.note)
  const down = [...up].reverse()
  const outside = up.map((_, i) => (i % 2 === 0 ? up[i / 2]! : down[(i - 1) / 2]!))
  const inside = [...outside].reverse()
  const rail = (single: Hit, others: Hit[]) => others.flatMap(h => [single, h])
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
      return outside
    case 7:
      return inside
    case 8:
      return outside.concat(inside.slice(1, -1))
    case 9:
      return rail(down[0]!, up.slice(0, -1))
    case 10:
      return rail(down[0]!, down.slice(1))
    case 11:
      return rail(up[0]!, up.slice(1))
    case 12:
      return rail(up[0]!, down.slice(0, -1))
    default:
      return up
  }
}
// Walk the requested number of scale members from the played key. An
// out-of-scale starting pitch is preserved until the first actual shift.
function transpose(note: number, offset: number, key: number, mode: number) {
  if (!mode) return note + offset
  const degrees = scales[mode]!.degrees
  const dir = Math.sign(offset)
  let n = note,
    remaining = Math.abs(offset)
  for (let j = 0; j < 128 && remaining && n >= 0 && n <= 127; j++) {
    n += dir
    if (degrees.includes((n - key + 120) % 12)) remaining--
  }
  return n
}
interface Edge {
  at: number
  id: number
  input: Hit
  down: boolean
}
function run(p: Patch, score: Score) {
  const step = p.clock ? (p.time! * score.tempo) / 15000 : steps[p.division!]!
  const beat = beatLengths[p.beats!] ?? score.length / (score.bars ?? 1)
  const limit = score.length
  const edges: Edge[] = []
  for (const [id, input] of inputNotes(score).entries()) {
    if (
      !(
        input.at >= 0 &&
        input.at < limit &&
        input.length > 0 &&
        Number.isInteger(input.note) &&
        input.note >= 0 &&
        input.note <= 127 &&
        Number.isFinite(input.velocity)
      )
    )
      continue
    edges.push({ at: input.at, id, input, down: true })
    if (!p.hold) edges.push({ at: input.at + input.length, id, input, down: false })
  }
  // Release before attack at the same time. Identity, not pitch, pairs
  // overlapping voices. Latch intentionally toggles by played key instead.
  edges.sort((a, b) => a.at - b.at || Number(a.down) - Number(b.down) || a.id - b.id)
  const held = new Map<number, Hit>()
  const notes: Hit[] = []
  const starts: number[] = []
  const eps = 1e-9
  let path: Hit[] = [],
    deck: Hit[] = []
  let edge = 0,
    pulse = Infinity,
    beatAt = p.restart === 2 ? beat : Infinity
  let origin = 0,
    phase = 0,
    glide = 0,
    fingerprint = 0,
    lastDeal = -1
  let key = p.key!
  if (key === 12) key = (edges[0]?.input.note ?? 0) % 12
  // At most 1024 input edges, 24 beat boundaries and 600 pulses on the
  // longest host loop at the shortest supported free interval.
  for (let count = 0; count < 2048 * (score.bars ?? 1) && notes.length < noteLimit(score); count++) {
    const at = Math.min(pulse, edges[edge]?.at ?? Infinity, beatAt)
    if (at >= limit - eps) break
    const empty = held.size === 0
    let attack = false,
      changed = false
    while (edge < edges.length && edges[edge]!.at <= at + eps) {
      const e = edges[edge++]!
      const id = p.hold ? e.input.note : e.id
      if (!e.down || (p.hold && held.has(id))) held.delete(id)
      else {
        held.set(id, e.input)
        attack = true
      }
      changed = true
    }
    const beatReset = beatAt <= at + eps
    if (beatReset) beatAt += beat
    if (!held.size) {
      pulse = Infinity
      continue
    }
    if (changed) {
      path = pattern(Array.from(held.values()), p.style!)
      fingerprint = path.reduce((seed, h) => (Math.imul(seed, 31) + h.note) | 0, p.seed!)
      lastDeal = -1
    }
    if (empty || beatReset || (p.restart === 1 && attack)) {
      origin = at
      pulse = at
      phase = 0
      lastDeal = -1
      starts.push(at)
      if (empty || p.ramp === 2) glide = at
    }
    if (pulse > at + eps) continue
    const width = p.style === 14 ? 1 : path.length
    const pass = Math.floor(phase / width)
    if (p.repeats! > 0 && pass >= p.repeats! * (p.climbs! + 1)) {
      pulse = Infinity
      continue
    }
    const index = (phase + p.offset!) % width
    const shift = (pass % (p.climbs! + 1)) * p.distance!
    const emit = (input: Hit) => {
      if (notes.length >= noteLimit(score)) return
      const note = transpose(input.note, shift, key, p.mode!)
      if (note < 0 || note > 127) return
      const t = p.ramp ? Math.min(1, (Math.max(0, at - glide) * 15000) / (score.tempo * p.decay!)) : 0
      const velocity = Math.max(
        1,
        Math.min(127, Math.round(input.velocity + (p.target! - input.velocity) * t)),
      )
      notes.push({ ...input, at, length: Math.min(limit - at, (step * p.gate!) / 100), note, velocity })
    }
    if (p.style === 14) {
      for (const input of path) emit(input)
    } else if (p.style === 15) {
      emit(path[Math.floor(random(fingerprint, phase + p.offset!) * width)]!)
    } else if (p.style! >= 16) {
      const turn = p.style === 17 ? 0 : pass
      if (lastDeal !== turn) {
        deck = deal(path, fingerprint + turn)
        lastDeal = turn
      }
      emit(deck[index]!)
    } else emit(path[index]!)
    phase++
    pulse = origin + phase * step
  }
  return { notes, starts }
}
function face(state: Face) {
  const { html, svg, change, tick, length } = state
  const p = read(state.patch)
  const { notes, starts } = run(p, state)
  const cycle = (delta: number) => change({ style: (p.style! + delta + patterns.length) % patterns.length })
  const pitches = notes.map(n => n.note)
  const floor = pitches.length ? Math.min(...pitches) : 0
  const ceiling = pitches.length ? Math.max(...pitches) : 0
  const y = (n: number) => 48 - ((n - (floor + ceiling) / 2) * 66) / Math.max(8, ceiling - floor)
  const x = (at: number) => 8 + (304 * at) / length
  const last = starts.filter(at => at <= tick).at(-1)
  const active = notes.filter(h => h.at <= tick && tick < h.at + h.length)
  const pitchName = (n: number) => keys[n % 12]! + (Math.floor(n / 12) - 1)
  const noteNames = Array.from(new Set(active.map(h => pitchName(h.note))))
  const pulse = p.clock ? p.time + ' ms' : dials.find(d => d.key === 'division')!.choices![p.division!]
  const route = notes.map(n => x(n.at) + ',' + y(n.note)).join(' ')
  return html`<section class="skyladder" aria-label="Arpeggio editor">
 <style>
 .skyladder{container-type:inline-size;position:relative;isolation:isolate;border-radius:23px 23px 15px 15px;
   padding:clamp(9px,1.65cqi,18px);border:1px solid #121c37;color:#e0f2ff;
   background:repeating-linear-gradient(0deg,#fff2 0 1px,transparent 1px 3px),
   linear-gradient(115deg,#8b93ad 1%,#f3f9ff 6%,#a8b5cf 19%,#e5ebfc 36%,#899aba 64%,#c8d9f1 94%,#637295);
   box-shadow:inset 0 3px 3px #fff9,inset 0 -4px #374568,inset -3px 0 6px #141a3280,0 3px 8px #06132bbf;
   font:650 12px/1.3 system-ui,sans-serif}
 .skyladder *{box-sizing:border-box;min-width:0}
 .skyladder :is(button, music-key){min-width:44px;min-height:44px;padding:5px 8px;cursor:pointer;touch-action:manipulation;
   background:linear-gradient(#657a9b,#334d73 48%,#213962 52%,#354975);
   color:#eaf8ff;border:1px solid #1c2f53;border-radius:9px;font:700 13px/1.25 system-ui,sans-serif;white-space:normal;
   box-shadow:inset 0 2px #fff5,inset 0 -3px #0f203e,0 2px 3px #1e295585,0 3px #fff6}
 .skyladder :is(button, music-key):hover{filter:brightness(1.15)}
 .skyladder :is(button:focus-visible, music-key[data-ring]){outline:2px solid #ffdf88;outline-offset:1px;box-shadow:0 0 0 4px #162848}
 .skyladder .sl-nav{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:8px;align-items:center;margin-bottom:10px}
 .skyladder .sl-nav :is(button, music-key){height:48px;width:48px;font:800 24px/1 system-ui,sans-serif;border-radius:50%;
   background:radial-gradient(ellipse at 38% 15%,#768ebb,#32496e 50%,#192646 72%);border:2px solid #354d71;
   box-shadow:inset 0 2px #ffffff56,0 2px #effaff,0 0 0 2px #566585}
 .skyladder .sl-index{padding:6px 14px 7px;border-radius:25px;border:2px solid;
   border-color:#313d65 #627392 #ebf4ff #687997;background:linear-gradient(#14294d,#273c68 45%,#142952 53%,#1e3861);
   box-shadow:inset 0 2px 6px #0c1833;display:grid;grid-template-columns:86px 1fr 86px;align-items:center;gap:8px}
 .skyladder .sl-index b{color:#b5eeff;text-align:center;font:700 13px/1.1 monospace}
 .skyladder .sl-index span{color:#ffe698;text-align:center;font:600 12px/1.2 monospace}
 .skyladder h4{font:italic 700 clamp(16px,3.25cqi,24px)/1.1 Georgia,serif;text-align:center;overflow-wrap:anywhere;
   letter-spacing:.02em;margin:0;color:#e4f9ff;text-shadow:0 0 8px #61bcec}
 .skyladder .sl-scale{display:grid;grid-template-columns:repeat(18,1fr);gap:3px;grid-column:1/-1;align-items:center}
 .skyladder .sl-scale i{height:4px;border-radius:2px;background:#55749c;box-shadow:inset 0 1px #101e35}
 .skyladder .sl-scale i[aria-current=true]{background:white;box-shadow:0 0 6px 2px #63daff}
 .skyladder .sl-scope{background:linear-gradient(110deg,#223552,#0a1836 64%,#223961);border:3px solid;
   border-color:#1b2948 #6985a5 #effaff #566480;border-radius:12px;overflow:hidden;box-shadow:0 1px #0005}
 .skyladder .sl-horizon{position:relative;isolation:isolate;height:clamp(164px,25cqi,240px);overflow:hidden;
   background:linear-gradient(90deg,#101833f2,#1c3455b8 41%,#45428152 78%,#161e3dbd),
   linear-gradient(180deg,#0d1736b3 0%,#321c7455 48%,#26558294 78%,#142a53 100%),var(--cascade) center 50%/cover;
   box-shadow:inset 0 0 16px 4px #021532bd}
 .skyladder .sl-sky{display:block;width:100%;height:100%}
 .skyladder .sl-note{filter:drop-shadow(0 0 2px #72eaff)}
 .skyladder .sl-light{filter:drop-shadow(0 0 3px #ffc258)}
 .skyladder .sl-empty{position:absolute;inset:0;display:flex;justify-content:center;align-items:center;text-align:center;
   color:#dbedff;padding:12px}
 .skyladder .sl-empty span{background:#0c1a3bda;box-shadow:0 0 12px #0c1a3bd4;border:1px solid #b2dbff66;
   padding:8px 13px;border-radius:20px;font-size:13px}
 .skyladder .sl-info{display:flex;align-items:center;flex-wrap:wrap;justify-content:space-between;gap:6px;
   color:#c1dcee;font:700 12px/1.3 ui-monospace,monospace;padding:8px 10px;
   border-top:1px solid #6b9ec8aa;background:linear-gradient(90deg,#22375f,#152b4b,#20365c)}
 .skyladder .sl-info strong{font-size:14px;color:#ffe29b;text-shadow:0 0 7px #fa99579c;overflow-wrap:anywhere}
 .skyladder .sl-range{display:flex;gap:4px;align-items:center}
 .skyladder .sl-range i{width:36px;height:6px;border-radius:2px;background:linear-gradient(90deg,#7cbff2,#f5d27d)}
 .skyladder .sl-actions{display:grid;grid-template-columns:1fr 1.3fr 1fr;gap:8px;margin-top:10px}
 .skyladder .sl-actions :is(button, music-key){display:flex;justify-content:center;align-items:center;gap:8px}
 .skyladder .sl-actions :is(button, music-key)[aria-pressed=true]{background:linear-gradient(#fff2c3,#ffe19a 46%,#ffbf60 54%,#eaa54c);color:#27334c;box-shadow:inset 0 2px #fff9,inset 0 -3px #856344,0 2px 4px #1e2a53b3}
 .skyladder .sl-switch{display:block;width:27px;height:14px;flex:none;border-radius:14px;background:#14264b;
   box-shadow:inset 0 2px 3px #121929,0 1px #fff5;padding:2px}
 .skyladder .sl-switch::after{content:'';display:block;border-radius:50%;width:10px;height:10px;background:linear-gradient(#fff,#8794ac)}
 .skyladder :is(button, music-key)[aria-pressed=true] .sl-switch::after{margin-left:13px;background:#ffe885;box-shadow:0 0 5px #ffc451}
 .skyladder .sl-restart{display:flex;gap:2px}
 .skyladder .sl-restart i{width:5px;height:10px;background:#14264b;border-radius:2px}
 .skyladder .sl-restart i[aria-current=true]{background:#ffdd82;box-shadow:0 0 4px #f2bd6c}
 .skyladder .sl-offset{height:24px;flex:0 0 24px;border-radius:50%;
  background:conic-gradient(#ffe589 var(--sl-offset),#101c36 var(--sl-offset));box-shadow:0 1px #fff5;position:relative}
 .skyladder .sl-offset::after{content:'';position:absolute;inset:4px;border-radius:50%;background:radial-gradient(circle at 35% 25%,#f0f6ff,#97a6c4 45%,#455780 73%)}
 @container (width<530px){
   .skyladder .sl-index{grid-template-columns:1fr 1fr;gap:4px;padding-inline:10px;border-radius:13px}
   .skyladder .sl-index h4{grid-column:1/-1;grid-row:1}
   .skyladder .sl-index b,.skyladder .sl-index span{font-size:11px}
   .skyladder .sl-range{display:none}
   .skyladder .sl-actions :is(button, music-key){flex-direction:column;gap:5px;padding:7px 4px 10px;font-size:12px}
   .skyladder .sl-actions{gap:5px}
   .skyladder .sl-offset{width:19px;flex-basis:19px}
   .skyladder .sl-info{font-size:11px;padding:7px}}
 @container (width<340px){
   .skyladder .sl-nav{gap:6px}
   .skyladder .sl-nav :is(button, music-key){height:44px;width:44px}
   .skyladder .sl-index{padding-inline:6px}
   .skyladder .sl-scale{gap:2px}
   .skyladder .sl-index span{font-size:10px}}
 </style>
 <div class="sl-nav">
 ${keyButton(html, { label: 'Previous traversal' }, '−', () => cycle(-1))}
 <div class="sl-index"><b>${String(p.style! + 1).padStart(2, '0')} / 18</b>
 <h4>${patterns[p.style!]}</h4><span>${pulse}</span>
 <div class="sl-scale" aria-hidden="true">${patterns.map((_, i) => html`<i aria-current=${String(p.style === i)}></i>`)}</div>
 </div>
 ${keyButton(html, { label: 'Next traversal' }, '+', () => cycle(1))}
 </div>
 <div class="sl-scope">
 <div class="sl-horizon">
 <svg role="img" aria-label="Arpeggio pitches, lengths and restart markers" class="sl-sky" viewBox="0 0 320 116" preserveAspectRatio="none">
 ${Array.from({ length: 64 }, (_, i) => svg`<circle cx=${random(7, i) * 320} cy=${random(21, i) * 92} r=${0.24 + random(23, i) * 0.5} fill="#e1efff" opacity=${0.16 + random(13, i) * 0.48}></circle>`)}
 <g fill="none" stroke="#a3d4fa" stroke-opacity=".31">
 ${Array.from({ length: 12 }, (_, i) => svg`<path d=${'M0 ' + (72 + i * 3) + ' C60 ' + (126 + i * 2) + ' 104 ' + (50 + i * 3) + ' 149 ' + (75 + i * 3) + ' S243 ' + (25 + 3 * i) + ' 262 ' + (64 + 3 * i) + ' Q267 ' + (99 + i * 2) + ' 320 ' + (85 + 3 * i)} stroke-width=".65" vector-effect="non-scaling-stroke"></path>`)}
 </g>
 <rect y="93" width="320" height="23" fill="#07132ab8"></rect>
 ${Array.from({ length: 7 }, (_, i) => svg`<path d=${'M8 ' + (10 + 13 * i) + 'H312'} stroke="#b6d2f6" opacity=".27" stroke-dasharray="2 4" vector-effect="non-scaling-stroke"></path>`)}
 ${starts.map(at => svg`<path d=${'M' + x(at) + ' 9V114'} stroke=${last === at ? '#ffe697' : '#e8b05d'} stroke-dasharray="3 3" vector-effect="non-scaling-stroke"></path><path d=${'M' + (x(at) - 3) + ' 3h6l-3 6Z'} fill="#ffd483"></path>`)}
 ${
   p.style !== 14 && notes.length
     ? svg`<polyline points=${route} fill="none" stroke="#152945" opacity=".8" stroke-width="4" vector-effect="non-scaling-stroke"></polyline>
  <polyline points=${route} fill="none" stroke="#99e2ff" opacity=".9" stroke-width="1.5" vector-effect="non-scaling-stroke"></polyline>`
     : null
 }
 ${notes.map(n => {
   const lit = n.at <= tick && n.at + n.length > tick
   const width = Math.max(0.8, x(n.at + n.length) - x(n.at))
   const bar = (n.velocity / 127) * 17
   return svg`<g transform=${'translate(' + x(n.at) + ' 0)'}>
    <rect x="0" y=${113 - bar} width=${Math.min(width, 7)} height=${bar} rx=".9" fill=${lit ? '#ffda83' : '#8eadf0'}></rect>
    <g transform=${'translate(0 ' + y(n.note) + ')'} class=${lit ? 'sl-light' : notes.length < 65 ? 'sl-note' : ''}>
     <rect x="0" y="-2.4" width=${width} height="4.8" rx="1.8" fill=${lit ? '#ffe38c' : '#85dbfc'} opacity=${0.52 + n.velocity / 265}></rect>
     <path d="M-2.8 0L0 -3.6 2.8 0 0 3.6Z" stroke="#172747" fill=${lit ? '#ffea8b' : '#f0ffff'} vector-effect="non-scaling-stroke"></path>
    </g>
   </g>`
 })}
 ${tick >= 0 && notes.length ? svg`<path d=${'M' + x(tick) + ' 0V116'} stroke="#fff" stroke-width="1.4" vector-effect="non-scaling-stroke"></path>` : null}
 </svg>
 ${notes.length ? null : html`<div class="sl-empty"><span>${state.notes.length ? 'No pitches in range' : 'Waiting for held notes'}</span></div>`}
 </div>
 <div class="sl-info"><span>${notes.length} notes</span>
 ${notes.length ? html`<span class="sl-range" title="Lowest to highest output">${pitchName(floor)}<i></i>${pitchName(ceiling)}</span>` : null}
 <strong>${noteNames.length ? noteNames.slice(0, 5).join(' ') + (noteNames.length > 5 ? ' +' + (noteNames.length - 5) : '') : '—'}</strong>
 <span>${starts.length} ${starts.length === 1 ? 'start' : 'starts'}</span></div>
 </div>
 <div class="sl-actions">
 ${keyButton(
   html,
   { label: 'Latch ' + (p.hold ? 'on' : 'off'), pressed: !!p.hold },
   html`<i class="sl-switch" aria-hidden="true"></i>Latch ${p.hold ? 'on' : 'off'}`,
   () => change({ hold: p.hold ? 0 : 1 }),
 )}
 ${keyButton(
   html,
   { label: 'Cycle restart mode' },
   html`<span class="sl-restart" aria-hidden="true">${[0, 1, 2].map(i => html`<i aria-current=${String(i === p.restart)}></i>`)}</span>
 Restart · ${['Phrase', 'Note', 'Beat'][p.restart!]}`,
   () => change({ restart: (p.restart! + 1) % 3 }),
 )}
 ${keyButton(
   html,
   { label: 'Advance starting rung' },
   html`<i class="sl-offset" aria-hidden="true" style=${'--sl-offset:' + (p.offset! * 360) / 32 + 'deg'}></i>Offset +${p.offset}`,
   () => change({ offset: (p.offset! + 1) % 32 }),
 )}
 </div>
 </section>`
}
export const device: Device = {
  id: 'skyladder',
  title: 'Sky Ladder',
  kind: 'transform',
  surface: '#142744',
  accent: '#85dbfc',
  help: 'Play held notes in the chosen order. Latch toggles a key each time it arrives. Distance moves each extension by semitones or scale degrees. Zero passes keeps climbing until release. Gold markers show restarts.',
  dials,
  // The order goes on over a bar line while a key is held.
  whole: () => true,
  face,
  process: (values, score) => ({ notes: run(read(values), score).notes }),
  presets: [
    { name: 'Daybreak', patch: {} },
    {
      name: 'Crosswind',
      patch: {
        style: 6,
        division: 1,
        gate: 43,
        distance: 2,
        climbs: 2,
        mode: 3,
        key: 12,
        ramp: 1,
        target: 31,
        decay: 910,
        offset: 1,
      },
    },
    {
      name: 'Static stars',
      patch: {
        style: 17,
        seed: 216,
        clock: 1,
        time: 137,
        gate: 144,
        hold: 1,
        restart: 2,
        beats: 2,
        ramp: 2,
        target: 112,
        decay: 350,
      },
    },
    {
      name: 'Searchlight',
      patch: { style: 14, division: 4, gate: 26, climbs: 1, distance: -12, restart: 1, repeats: 2 },
    },
  ],
}
