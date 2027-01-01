import type { Device, Dial, Face, Hit, Patch, Score } from '@waterfallmusic/sdk/devices/types'
import { inputNotes, noteLimit } from '@waterfallmusic/sdk/devices/types'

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
  { ...menu('style', 'Path', styles, 0), advanced: true },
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
  const most = noteLimit(s)
  const input = inputNotes(s).filter(
    h =>
      h.at >= 0 &&
      h.at + h.length > h.at &&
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
  // Each press or release restarts the path, even halfway through a
  // pulse. Count those short flights too, before spending the note budget.
  const block = p.style === 15
  const pulses = (span: number) => Math.max(1, Math.min(most, Math.ceil(span / period - 1e-10)))
  const flights: { start: number; stop: number; offset: number; voices: number; attacks: number }[] = []
  let size = 0
  let reserved = 0
  for (let j = 0; j < events.length; ) {
    const start = events[j]!.at
    let added = 0
    // A stored start plus duration can miss the next attack by one
    // floating point unit. They form a single boundary, not a new strike.
    while (j < events.length && events[j]!.at - start <= 4 * Number.EPSILON * Math.max(1, start)) {
      if (events[j++]!.start) {
        size++
        added++
      } else size--
    }
    const voices = block ? size : Math.min(1, size)
    const attacks = block ? added : Math.min(1, added)
    reserved += attacks
    flights.push({ start, stop: events[j]?.at ?? s.length, offset: j, voices, attacks })
  }
  const demand = () => flights.reduce((n, f) => n + pulses(f.stop - f.start) * f.voices, 0)
  if (block) while (period < 4 && demand() > most) period *= 2
  // Even the slowest Block can overflow. Reserve every new strike and
  // spread complete repeats over the phrase without cutting chords in half.
  const extras = demand() - reserved
  const room = most - reserved
  let credit = 0
  const held = new Set<number>()
  const byPitch = (a: Hit, b: Hit) => a.note - b.note
  let j = 0
  for (const { start, stop, offset, voices, attacks } of flights) {
    const added: Hit[] = []
    while (j < offset) {
      const e = events[j++]!
      if (e.start) {
        held.add(e.i)
        added.push(input[e.i]!)
      } else held.delete(e.i)
    }
    if (!voices) continue
    // A dense Block may play only the fresh keys in this flight. Sort
    // the full chord only when there is room for it.
    let group: Hit[] | undefined
    const all = () => {
      if (!group) {
        group = Array.from(held, i => input[i]!)
        if (p.style !== 14) group.sort(byPitch)
      }
      return group
    }
    let walk = block ? [] : path(p.style!, held.size, p.seed!)
    const cycle = block ? 1 : walk.length
    const count = pulses(stop - start)
    for (let k = 0; k < count; k++) {
      const flight = Math.floor(k / cycle)
      if (k && k % cycle === 0 && p.style! >= 16) walk = path(p.style!, held.size, p.seed! + flight)
      let full = true
      if (extras > room) {
        const required = k === 0 ? attacks : 0
        const extra = voices - required
        credit += extra * room
        full = credit >= extra * extras
        if (full) credit -= extra * extras
        else if (!required) continue
      }
      const chord = full ? all() : added.sort(byPitch)
      const distance = (flight % (1 + p.steps!)) * p.distance!
      const at = start + k * period
      const length = Math.min(period * p.gate! * 0.01, stop - at)
      if (!(length > 0)) continue
      for (let m = 0; m < (block ? chord.length : 1); m++) {
        const h = chord[block ? m : walk[k % cycle]!]!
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
  const pitchName = (n: number) =>
    ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'][n % 12]! + (Math.floor(n / 12) - 1)
  const live = (h: Hit) => h.at <= s.tick && h.at + h.length > s.tick
  const keys = Array.from({ length: 12 }, (_, i) => notes.some(h => live(h) && h.note % 12 === i))
  return html`
 <style>
 .stairwell-deck{
   container-type:inline-size;padding:clamp(9px,1.45cqi,15px);min-width:0;isolation:isolate;
   background:linear-gradient(164deg,#ffffff16 33%,transparent 33.2%),
   linear-gradient(104deg,#46425e,#29243c 36%,#393555 78%,#211d31);
   border:1px solid #110e1d;border-radius:6px 18px 6px 6px;color:#eee9ff;
   font:bold 12px/1.18 Arial,sans-serif;
   box-shadow:inset 0 2px 1px #c3c2e166,inset 0 -4px 2px #0d0b16,0 3px 3px #070612
 }
 .stairwell-deck .stairwell-count{display:flex;align-items:center;justify-content:space-between;gap:6px;
   padding:0 3px 7px;font:700 12px/1.15 monospace;flex-wrap:wrap;color:#ddd3f4}
 .stairwell-deck .stairwell-count strong{display:flex;align-items:center;gap:6px;
   font:italic 900 clamp(16px,3cqi,22px)/1.15 Arial,sans-serif;letter-spacing:-.04em;color:#ffdf8b;text-shadow:0 1px #000}
 .stairwell-deck .stairwell-count strong:before{content:"";display:block;width:20px;height:18px;
   background:linear-gradient(#fff4a9,#e49541);
   clip-path:polygon(0 100%,0 75%,25% 75%,25% 50%,50% 50%,50% 25%,75% 25%,75% 0,100% 0,100% 100%)}
 .stairwell-deck .stairwell-count span:last-child{color:#ffeaae}
 .stairwell-deck .stairwell-monitor{
   display:grid;gap:3px;grid-template-columns:auto minmax(0,1fr);position:relative;
   border-radius:5px 12px 5px 5px;overflow:hidden;border:3px solid #0c0c1b;
   box-shadow:0 -1px 3px #000,0 2px 1px #b7b2d859,inset 0 2px 7px #000a;
   background:linear-gradient(115deg,#130e33ed 4%,#160f3297 55%,#31205d9c),
    var(--cascade) center 48%/cover no-repeat,#16162c
 }
 .stairwell-deck .stairwell-monitor:after{content:"";position:absolute;inset:0;pointer-events:none;
   background:repeating-linear-gradient(transparent 0 3px,#07091e29 3px 4px),
    linear-gradient(170deg,#e7efff13 32%,transparent 32.5%)}
 .stairwell-deck .stairwell-scale{display:flex;flex-direction:column;justify-content:space-between;align-items:center;
   background:#121222b8;color:#ebdcff;font:700 12px/1 monospace;padding:9px 4px;min-width:36px}
 .stairwell-deck .stairwell-scale i{display:block;flex:1;margin:6px 0;width:100%;
   background:repeating-linear-gradient(0deg,#a89dc5 0 1px,transparent 1px 8px) right center/8px 100% no-repeat,
   repeating-linear-gradient(0deg,#a89dc5 0 1px,transparent 1px 32px) right center/20px 100% no-repeat}
 .stairwell-deck .stairwell-chart{display:block;width:100%;height:clamp(126px,21cqi,182px)}
 .stairwell-deck .stairwell-empty{position:absolute;inset:0;display:grid;place-items:center;
   font:700 13px monospace;text-shadow:0 1px 2px #000,0 0 5px #160e30;pointer-events:none}
 .stairwell-deck .stairwell-rail{display:flex;align-items:center;justify-content:space-between;gap:10px;
   font:700 11px/1.2 monospace;color:#ebe6fc;padding:8px 1px}
 .stairwell-deck .stairwell-rail span{display:flex;align-items:center;gap:3px;flex-wrap:wrap}
 .stairwell-deck .stairwell-rail b:last-child{font-size:12px;color:#d8c7ff;white-space:nowrap}
 .stairwell-deck .stairwell-keys{flex:1;max-width:280px;display:flex;gap:2px;align-items:start;height:17px}
 .stairwell-deck .stairwell-keys i{display:block;height:100%;flex:1;min-width:0;
   border-radius:0 0 2px 2px;background:linear-gradient(#a7a3bd,#faf4ff);box-shadow:0 2px #131326}
 .stairwell-deck .stairwell-keys i[data-black=true]{height:64%;background:linear-gradient(#433e54,#110f1c);box-shadow:inset 0 1px 1px #fff5,0 1px #8f899e}
 .stairwell-deck .stairwell-keys i[data-sound=true]{background:#ffd06b;box-shadow:0 0 7px #ffbe49}
 .stairwell-deck .stairwell-paths{display:grid;grid-template-columns:repeat(9,minmax(0,1fr));
   padding:6px;border-radius:6px;gap:6px 5px;background:#161326;
   box-shadow:inset 0 2px 3px #070511,0 1px 1px #bcb6d14f}
 .stairwell-deck .stairwell-paths button{position:relative;display:grid;grid-template-rows:25px 1fr;
   place-items:center;padding:6px 2px 7px;gap:5px;min-width:0;min-height:59px;
   color:#211936;border:1px solid #090819;border-radius:5px;
   background:linear-gradient(#ebe9f3,#c1bdd5 46%,#aca8bf 47%,#d9d5e4);
   box-shadow:inset 0 2px 1px #ffffffe0,inset 0 -4px #777589,0 2px 2px #0d0b1c;
   font:bold 12px/1.15 Arial,sans-serif;cursor:pointer;touch-action:manipulation;white-space:normal}
 .stairwell-deck .stairwell-paths button:hover{filter:brightness(1.15)}
 .stairwell-deck .stairwell-paths button[aria-pressed=true]{background:linear-gradient(#ffc352,#ffe89c 45%,#ffc055 46%,#ffcc78);
   color:#371c05;box-shadow:inset 0 2px 3px #954622,inset 0 -2px #cd8738,0 0 7px #ffc96b75}
 .stairwell-deck .stairwell-paths button:focus-visible{outline:3px solid #fff;outline-offset:1px}
 .stairwell-deck .stairwell-paths svg{width:88%;max-width:94px;height:25px;color:#d1beff;
   border-radius:3px;background:linear-gradient(#17162e,#322d47);
   box-shadow:inset 0 1px 3px #000b,0 1px #ffffffc2}
 .stairwell-deck .stairwell-paths button[aria-pressed=true] svg{color:#ffe48e}
 @container (width < 750px){.stairwell-deck .stairwell-paths{grid-template-columns:repeat(6,minmax(0,1fr))}}
 @container (width < 492px){
   .stairwell-deck .stairwell-paths{grid-template-columns:repeat(3,minmax(0,1fr));gap:5px 4px}
   .stairwell-deck .stairwell-paths button{grid-template-rows:19px 1fr;min-height:49px;
     font-size:11px;gap:3px;padding:4px 2px 6px}
   .stairwell-deck .stairwell-paths svg{height:19px}
   .stairwell-deck .stairwell-rail{gap:6px}
 }
 </style>
 <div class="stairwell-deck">
   <div class="stairwell-count"><strong>${styles[p.style!]}</strong><span>${offset}</span><span>${notes.length} notes</span></div>
   <div class="stairwell-monitor">
   <div class="stairwell-scale" aria-hidden="true"><span>${notes.length ? pitchName(high) : '—'}</span><i></i><span>${notes.length ? pitchName(low) : '—'}</span></div>
   <svg class="stairwell-chart" viewBox="0 0 400 106" preserveAspectRatio="none" role="img" aria-label="Pitch and duration of output notes">
   ${[15, 34, 53, 72, 91].map(h => svg`<path d=${'M8 ' + h + 'h384'} stroke="#bba2ee" stroke-opacity=".57" stroke-dasharray="3 4" vector-effect="non-scaling-stroke"/>`)}
   ${Array.from({ length: s.length + 1 }, (_, i) => svg`<line x1=${x(i)} x2=${x(i)} y1="8" y2="98" stroke="#d6c8ff" stroke-opacity=${i % 4 === 0 ? 0.43 : 0.19} vector-effect="non-scaling-stroke"/>`)}
   ${notes.map(h => {
     const left = x(h.at),
       top = y(h.note) - 3.5,
       width = Math.max(1, x(h.length) - 8)
     return svg`<g opacity=${live(h) ? 1 : 0.5 + h.velocity / 255}>
       <rect x=${left} y=${top + 2} width=${width} height="7" rx="1" fill="#0a061b"/>
       <rect x=${left} y=${top} width=${width} height="7" rx="1" fill=${live(h) ? '#ffce5b' : '#c2a1ff'}/>
       <path d=${`M${left} ${top + 1}h${width}`} stroke="#fff9ff" stroke-opacity=".92" stroke-width="1.2" vector-effect="non-scaling-stroke"/>
     </g>`
   })}
   ${
     s.tick >= 0 && s.tick < s.length
       ? svg`<path d=${'M' + x(s.tick) + ' 3v100'} stroke="#ffdc80" stroke-width="1.7" vector-effect="non-scaling-stroke"/>
     <path d=${'M' + x(s.tick) + ' 11l-5 -8h10z'} fill="#ffdf85"/>`
       : null
   }
   </svg>
   ${!notes.length ? html`<div class="stairwell-empty">No input notes</div>` : null}
   </div>
   <div class="stairwell-rail">
     <b>PATH ${String(p.style! + 1).padStart(2, '0')}</b>
     <div class="stairwell-keys" aria-label="Sounding pitch classes">
       ${keys.map((on, i) => html`<i data-black=${String([1, 3, 6, 8, 10].includes(i))} data-sound=${String(on)}></i>`)}
     </div>
     <b>${dials[1]!.choices![p.rate!]}</b>
   </div>
   <div class="stairwell-paths">${styles.map((label, i) => {
     const order = i === 14 ? [2, 0, 3, 1] : path(i, 4, p.seed!)
     return html`<button type="button" @click=${() => change({ style: i })} aria-pressed=${String(p.style === i)}>
       <svg viewBox="0 0 64 23" aria-hidden="true">
          ${order.map(
            (v, j) => svg`<rect x=${i === 15 ? 8 : 3 + (58 * j) / order.length} y=${17.5 - 5 * v}
            width=${i === 15 ? 48 : 58 / order.length - 1.2} height="3.4" rx=".75" fill="currentColor"/>`,
          )}
       </svg>${label}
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
