import { choiceMenu } from '@waterfallmusic/sdk/choice'
import type { Dial, Face, Generator, Hit, Patch } from '@waterfallmusic/sdk/generators/types'

const indices = (count: number) => Array.from({ length: count }, (_, i) => i)
const four = indices(4)
const lanes = indices(8)
const steps = indices(16)
const stations = ['A', 'B', 'C', 'D']
const rowNames = ['T1', 'T2', 'T3', 'T4', 'V1', 'V2', 'V3', 'V4']
const relays = [...lanes.map(i => `M${i + 1}`), ...four.map(i => `L${i + 1}`)]
const jacks = ['None', ...rowNames, ...relays]
const actions = ['Restart', 'Reverse', 'Hold', 'Shuffle']
const gates = ['Pass', 'Invert', 'Toggle']
const rules = ['AND', 'OR', 'XOR', 'A minus B', 'A > B', 'A < B', 'A = B', 'Switch']
const rateNames = ['1/32', '1/16T', '1/16', '1/8T', '1/8', '1/8.', '1/4', '1/2']
const intervals = [3, 4, 6, 8, 12, 18, 24, 48] // six integer ticks per sixteenth
const pitchNames = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B']
const scales = ['Open', 'Major', 'Minor', 'Dorian', 'Major five', 'Minor five', 'Custom', 'Follow']
const scaleNotes = [
  indices(12),
  [0, 2, 4, 5, 7, 9, 11],
  [0, 2, 3, 5, 7, 8, 10],
  [0, 2, 3, 5, 7, 9, 10],
  [0, 2, 4, 7, 9],
  [0, 3, 5, 7, 10],
]
const clip = (x: number, low: number, high: number) => Math.min(high, Math.max(low, x))
const setBit = (n: number, i: number) => (n & (1 << i)) !== 0

/** Learn absolute pitch classes from a host's note list. An empty take has no classes. */
export function learnScale(notes: Iterable<number>): number {
  let mask = 0
  for (const n of notes) if (Number.isInteger(n) && n >= 0 && n < 128) mask |= 1 << (n % 12)
  return mask
}

const properties = [
  { key: 'note', label: 'Pitch', min: 0, max: 127 },
  { key: 'velocity', label: 'Velocity', min: 1, max: 127 },
  { key: 'octave', label: 'Octave', min: -5, max: 5 },
  { key: 'duration', label: 'Hold %', min: 5, max: 800 },
]
const initialBars = [
  [0, 32, 77, 98, 42, 29, 86, 100, 19, 0, 56, 92, 38, 80, 46, 68],
  [100, 32, 62, 85, 27, 75, 41, 64, 81, 54, 46, 92, 74, 49, 34, 52],
  [12, 45, 87, 33, 34, 45, 57, 82, 46, 15, 48, 32, 65, 61, 48, 69],
  [52, 67, 8, 28, 95, 27, 81, 59, 0, 22, 53, 43, 87, 39, 60, 26],
]

function controls(): Dial[] {
  const list: Dial[] = []
  const dial = (key: string, label: string, value: number, min: number, max: number, hidden = true) =>
    list.push({ key, label, value, min, max, step: 1, hidden })
  dial('transpose', 'Transpose', 0, -24, 24, false)
  dial('seed', 'Random seed', 47, 0, 9999, false)
  dial('tab', 'Editor', 0, 0, 3)
  dial('row', 'Row', 0, 0, 7)
  dial('output', 'Station', 0, 0, 3)
  dial('unit', 'Relay', 0, 0, 11)
  dial('cable', 'Cable in hand', 0, 0, 20)
  dial('chord', 'Edit chord', 0, 0, 3)
  dial('spacing', 'Sixteenths per chord', 4, 1, 16)
  for (const i of lanes) {
    const name = rowNames[i]!
    dial(`rate${i}`, `${name} division`, [2, 2, 2, 4, 2, 2, 4, 2][i]!, 0, intervals.length - 1)
    dial(`span${i}`, `${name} steps`, 16, 1, 16)
    dial(`offset${i}`, `${name} offset`, 0, 0, 15)
    dial(`reverse${i}`, `${name} reverse`, 0, 0, 1)
    dial(`freeze${i}`, `${name} hold`, 0, 0, 1)
    dial(`action${i}`, `${name} action`, 0, 0, actions.length - 1)
    dial(`from${i}`, `${name} action source`, 0, 0, 20)
    if (i < 4) dial(`bits${i}`, `${name} pattern`, [0x2529, 0x842, 0x1111, 0x808][i]!, 0, 65535)
    else {
      dial(`threshold${i}`, `${name} threshold`, 72, 0, 100)
      for (const s of steps) dial(`value${i}_${s}`, `${name} step ${s + 1}`, initialBars[i - 4]![s]!, 0, 100)
    }
    const mod = `M${i + 1}`
    dial(`feed${i}`, `${mod} input`, i + 1, 0, 8 + i)
    dial(`gate${i}`, `${mod} mode`, 0, 0, gates.length - 1)
    dial(`every${i}`, `${mod} count`, 1, 1, 16)
    dial(`chance${i}`, `${mod} chance`, 100, 0, 100)
  }
  for (const i of four) {
    const name = `L${i + 1}`
    dial(`left${i}`, `${name} A`, i + 1, 0, 16 + i)
    dial(`right${i}`, `${name} B`, i + 5, 0, 16 + i)
    dial(`rule${i}`, `${name} rule`, i, 0, rules.length - 1)
    dial(`switch${i}`, `${name} select B`, i + 9, 0, 16 + i)
    const out = `Station ${stations[i]}`
    dial(`on${i}`, `${out} enabled`, 1, 0, 1)
    dial(`jack${i}`, `${out} trigger`, i + 1, 0, 20)
    dial(`scale${i}`, `${out} scale`, 4, 0, scales.length - 1)
    dial(`previous${i}`, `${out} scale before Follow`, 4, 0, 6)
    dial(`root${i}`, `${out} root`, 0, 0, 11)
    dial(`mask${i}`, `${out} learned notes`, learnScale([0, 4, 7, 9]), 1, 4095)
    const chords = [
      [0, 4, 7],
      [2, 5, 9],
      [0, 5, 9],
      [2, 7, 11],
    ]
    dial(`chordMask${i}`, `Chord ${i + 1} notes`, learnScale(chords[i]!), 1, 4095)
    const routing = [
      [1, 2, 0, 4],
      [4, 3, 0, 2],
      [3, 2, 0, 0],
      [2, 1, 3, 1],
    ]
    const low = [
      [60, 70, 0, 46],
      [67, 49, 0, 24],
      [36, 61, 0, 190],
      [72, 43, 0, 65],
    ]
    const high = [
      [74, 110, 1, 130],
      [79, 82, 1, 79],
      [45, 98, 1, 250],
      [84, 74, 1, 128],
    ]
    for (const [j, { key, label, min, max }] of properties.entries()) {
      dial(`${key}Lane${i}`, `${out} ${label} source`, routing[i]![j]!, 0, 4)
      dial(`${key}Low${i}`, `${out} ${label} start`, low[i]![j]!, min, max)
      dial(`${key}High${i}`, `${out} ${label} end`, high[i]![j]!, min, max)
    }
  }
  return list
}

const dials = controls()
const defaults: Patch = Object.fromEntries(dials.map(d => [d.key, d.value]))
const presets: Generator['presets'] = [
  { name: 'Creek local', patch: { ...defaults } },
  {
    name: 'Night freight',
    patch: {
      ...defaults,
      bits0: 0x4949,
      bits1: 0x1111,
      span4: 7,
      rate4: 3,
      reverse4: 1,
      jack1: 8,
      threshold7: 76,
      jack2: 10,
      every1: 2,
      chance1: 90,
      jack3: 17,
      rule0: 0,
      scale0: 5,
      scale1: 5,
      scale2: 5,
      scale3: 5,
      transpose: -5,
      noteLane2: 0,
      durationLow2: 360,
      from4: 4,
      action4: 1,
      row: 7,
    },
  },
  {
    name: 'Trestle waltz',
    patch: {
      ...defaults,
      bits0: 0x1555,
      span0: 12,
      bits1: 0x2492,
      bits2: 0x41,
      span2: 12,
      bits3: 0x4444,
      span5: 9,
      rate4: 4,
      rate7: 1,
      rate3: 3,
      reverse7: 1,
      transpose: 2,
      scale0: 7,
      scale1: 7,
      scale2: 7,
      scale3: 7,
      spacing: 6,
      durationLow2: 540,
      jack1: 18,
      rule1: 7,
      switch1: 11,
      gate2: 2,
      from5: 3,
      action5: 0,
      jack3: 12,
      chance3: 65,
    },
  },
  {
    name: 'Switchyard',
    patch: {
      ...defaults,
      bits0: 0x9999,
      bits1: 0x4224,
      jack1: 13,
      gate4: 1,
      every4: 2,
      span6: 5,
      rate6: 2,
      span4: 11,
      rate4: 0,
      jack2: 17,
      left0: 5,
      right0: 6,
      rule0: 4,
      jack3: 20,
      rule3: 2,
      every3: 2,
      left3: 12,
      chance3: 75,
      noteLane2: 1,
      durationLow2: 62,
      from4: 2,
      action4: 3,
      scale0: 3,
      scale1: 3,
      scale2: 3,
      scale3: 3,
      seed: 239,
    },
  },
]

function random(seed: number, row: number, time: number) {
  let n = Math.imul(1 + seed, 2654435761) ^ Math.imul(row + 1, 2246822519) ^ time
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d)
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}

/** Only the selected row changes. Rerolling the same saved pattern is repeatable. */
export function randomizeRow(p: Patch, i: number): Patch {
  const edit: Patch = {}
  if (i < 4) {
    let bits = 0
    for (const s of steps) if (random(p.seed! + p[`bits${i}`]!, i, s) < 0.4) bits |= 1 << s
    edit[`bits${i}`] = bits || 1
  } else {
    for (const s of steps) {
      const key = `value${i}_${s}`
      edit[key] = Math.floor(random(p.seed! + p[key]!, i, s) * 101)
    }
  }
  return edit
}

function scaleMask(p: Patch, i: number, at: number): number {
  const mode = p[`scale${i}`]!
  if (mode === 7) return p[`chordMask${Math.floor(at / p.spacing!) % 4}`]!
  if (mode === 6) return p[`mask${i}`]!
  return learnScale(scaleNotes[mode]!.map(n => n + p[`root${i}`]!))
}

export function nearestPitch(pitch: number, mask: number): number {
  const midi = clip(Math.round(pitch), 0, 127)
  for (let d = 0; d < 12; d++) {
    if (midi >= d && setBit(mask, (midi - d) % 12)) return midi - d
    if (midi + d <= 127 && setBit(mask, (midi + d) % 12)) return midi + d
  }
  return midi
}

type Signal = { due: boolean; on: boolean; value: number }
const pulse = (signal: Signal) => signal.due && signal.on

function logic(mode: number, a: Signal, b: Signal, select: Signal): Signal {
  if (mode === 7) return select.on ? b : a
  const due = a.due || b.due
  const on = [
    a.on && b.on,
    a.on || b.on,
    a.on !== b.on,
    a.on && !b.on,
    a.value > b.value,
    a.value < b.value,
    a.value === b.value,
  ][mode]!
  return { due, on, value: on ? 100 : 0 }
}

function stationNote(p: Patch, i: number, signals: Signal[], at: number, length: number): Hit {
  const read = (key: string) => {
    const source = p[`${key}Lane${i}`]!
    const low = p[`${key}Low${i}`]!
    if (!source) return low
    const high = p[`${key}High${i}`]!
    return Math.round(low + ((high - low) * signals[4 + source]!.value) / 100)
  }
  const raw = read('note') + 12 * read('octave') + p.transpose!
  return {
    note: nearestPitch(raw, scaleMask(p, i, at)),
    velocity: read('velocity'),
    at,
    length: Math.min(length - at, read('duration') / 100),
  }
}

interface Lane {
  first: boolean
  step: number
  sampled: number
  backwards: boolean
  frozen: boolean
  order: number[]
}

function advance(p: Patch, row: Lane, i: number) {
  const span = p[`span${i}`]!
  if (row.first) {
    const offset = p[`offset${i}`]! % span
    row.step = row.backwards ? span - 1 - offset : offset
    row.first = false
  } else if (!row.frozen) {
    row.step = (row.step + span + (row.backwards ? -1 : 1)) % span
  }
  const s = row.order[row.step]!
  row.sampled = s
  if (i < 4) {
    const on = setBit(p[`bits${i}`]!, s)
    return { due: true, value: on ? 100 : 0, on }
  }
  const value = p[`value${i}_${s}`]!
  return { due: true, value, on: value >= p[`threshold${i}`]! }
}

function act(p: Patch, row: Lane, i: number, time: number) {
  switch (p[`action${i}`]) {
    case 0:
      row.first = true
      break
    case 1:
      row.backwards = !row.backwards
      break
    case 2:
      row.frozen = !row.frozen
      break
    case 3:
      for (let s = row.order.length - 1; s > 0; s--) {
        const j = Math.floor(random(p.seed!, 8 + i, time * 16 + s) * (s + 1))
        const value = row.order[s]!
        row.order[s] = row.order[j]!
        row.order[j] = value
      }
  }
}

/**
 * Every coincident edge updates all eight rows, then the relays, then the
 * station samplers. Row actions take effect on that row's next edge, including
 * self patches. A relay may use any earlier relay, keeping this pass acyclic.
 */
export function runJunction(p: Patch, length: number, through = length) {
  const rows: Lane[] = lanes.map(i => ({
    first: true,
    step: 0,
    sampled: 0,
    backwards: !!p[`reverse${i}`],
    frozen: !!p[`freeze${i}`],
    order: indices(p[`span${i}`]!),
  }))
  const periods = lanes.map(i => intervals[p[`rate${i}`]!]!)
  const signals: Signal[] = jacks.map(() => ({ due: false, on: false, value: 0 }))
  const counters = lanes.map(() => 0)
  const latches = lanes.map(() => false)
  const hits: Hit[] = []
  const parts: Hit[][] = four.map(() => [])
  for (let t = 0; t < length * 6 && t <= through * 6; t++) {
    if (!periods.some(n => t % n === 0)) continue
    for (const i of lanes) {
      signals[i + 1] = t % periods[i]! === 0 ? advance(p, rows[i]!, i) : { ...signals[i + 1]!, due: false }
    }
    for (const i of lanes) {
      const source = signals[p[`feed${i}`]!]!
      const mode = p[`gate${i}`]!
      let on = signals[i + 9]!.on
      if (source.due) {
        const input = mode === 1 ? !source.on : source.on
        const pass =
          input && counters[i]! % p[`every${i}`]! === 0 && random(p.seed!, i, t) * 100 < p[`chance${i}`]!
        if (input) counters[i] = counters[i]! + 1
        if (mode === 2 && pass) latches[i] = !latches[i]
        on = mode === 2 ? latches[i]! : pass
      }
      signals[i + 9] = { due: source.due, on, value: on ? 100 : 0 }
    }
    for (const i of four) {
      signals[i + 17] = logic(
        p[`rule${i}`]!,
        signals[p[`left${i}`]!]!,
        signals[p[`right${i}`]!]!,
        signals[p[`switch${i}`]!]!,
      )
    }
    for (const i of four) {
      if (p[`on${i}`] && pulse(signals[p[`jack${i}`]!]!)) {
        const hit = stationNote(p, i, signals, t / 6, length)
        hits.push(hit)
        parts[i]!.push(hit)
      }
    }
    for (const i of lanes) if (pulse(signals[p[`from${i}`]!]!)) act(p, rows[i]!, i, t)
  }
  return { hits, parts, signals, steps: rows.map(row => row.sampled) }
}

export function generate(p: Patch, length: number): Hit[] {
  // One MIDI output. Join identical attacks and release a held pitch before it repeats.
  const result: Hit[] = []
  const held = new Map<number, Hit>()
  for (const hit of runJunction(p, length).hits) {
    const last = held.get(hit.note)
    if (last?.at === hit.at) {
      last.velocity = Math.max(last.velocity, hit.velocity)
      last.length = Math.max(last.length, hit.length)
      continue
    }
    if (last) last.length = Math.min(last.length, hit.at - last.at)
    result.push(hit)
    held.set(hit.note, hit)
  }
  return result
}

const navy = '#173346'
const ivory = '#fff1c9'
const honey = '#ffc65c'
const paint = ['#ff7858', '#ffd04d', '#7cd6bb', '#87bcf5']
const rowColor = (i: number) => paint[i % 4]!
const jackX = (i: number) => i * 70 + 35
const depotX = (i: number) => i * 140 + 70
type Reading = ReturnType<typeof runJunction>

// Native buttons cover the painted sockets and stations.
function railway({ html, svg, patch: p, change, tick, length }: Face, now: Reading) {
  const armed = p.cable!
  const overlay =
    'position:absolute;min-height:0;border:0;padding:0;background:transparent;box-shadow:none;outline-offset:-3px;'
  const plug = (x: number, y: number, color: string, live: boolean) => svg`
    <g transform="translate(${x} ${y})">
      <circle cy="2" r="14" fill="#0005"/>
      <circle r="13" fill="#d6873c" stroke="#422e27" stroke-width="2"/>
      <path d="M-12 0a12 12 0 0 1 24 0" fill="none" stroke="#ffe4a4" stroke-width="3"/>
      <circle r="9" fill=${color} stroke=${navy} stroke-width="2"/>
      <circle r="4.5" fill=${live ? '#fffddd' : '#172533'}/>
    </g>`
  const trainX = 56 + 448 * clip(tick / length, 0, 1)
  return html`<div style="position:relative;border-radius:7px;overflow:hidden;border:2px solid #815237">
    <svg aria-hidden="true" viewBox="0 0 560 266" style="width:100%;display:block;font:bold 25px system-ui">
      <rect width="560" height="266" fill="#8ed8e0"/>
      <circle cx="410" cy="111" r="34" fill="#ffdf78"/>
      <path fill="#fffae1" d="M30 117a15 15 0 0 1 17 -13a23 23 0 0 1 43 5a12 12 0 0 1 17 8Z
        M299 103a16 16 0 0 1 24 -12a17 17 0 0 1 31 7a10 10 0 0 1 13 5Z"/>
      <path d="M0 156L99 92L157 149L236 81L318 152L381 121L410 145L493 89L560 144V230H0Z" fill="#5c95a2"/>
      <path d="M184 126L236 81L278 117L256 110L247 124L224 104L208 124L206 116Z
        M450 118L493 89L524 114L505 108L496 117L484 106L476 113L472 108Z" fill="#fff2d4"/>
      <path d="M0 157Q105 119 206 158Q278 177 371 139Q440 119 560 156V223H0Z" fill="#589777"/>
      <path d="M0 156Q126 196 200 166Q281 135 384 168Q500 194 560 156V242H0Z" fill="#a8c66f"/>
      <path d="M300 155Q267 164 287 175Q330 198 274 218Q244 232 306 266H221Q195 231 263 209Q301 197 272 179Q258 164 300 155" fill="#50b7c8" stroke="#d5f6dc" stroke-width="3"/>
      ${[8, 133, 148, 268, 393, 420, 438, 551].map(
        (x, i) => svg`
        <g transform="translate(${x} ${193 - (i % 3) * 13})">
          <path d="M0 0v-19" stroke="#6f4732" stroke-width="6"/>
          <path d="M-16 -9L-6 -24H-13L0 -53L13 -24H6L16 -9Z" fill="#246657"/>
          <path d="M0 -53L13 -24H6L16 -9H0Z" fill="#17494a"/>
        </g>`,
      )}
      <rect width="560" height="67" fill=${navy}/>
      <path d="M0 67H560" stroke="#ae5934" stroke-width="6"/>
      <path d="M0 65H560" stroke="#ffd074" stroke-width="3"/>
      ${lanes.map(i => {
        const active = armed === i + 1
        const selected = p.tab === 0 && p.row === i
        const color = rowColor(i)
        const ink = active || selected ? navy : color
        return svg`<g transform="translate(${jackX(i)} 0)">
          <rect x="-31" y="4" width="62" height="54" rx="8" fill=${active ? ivory : selected ? color : '#0f283a'}
            stroke=${active ? honey : '#496478'} stroke-width="2"/>
          <text y="29" text-anchor="middle" fill=${ink}>${rowNames[i]}</text>
          ${steps.map(s => {
            const h = i < 4 ? (setBit(p[`bits${i}`]!, s) ? 14 : 2) : 2 + p[`value${i}_${s}`]! * 0.13
            return svg`<rect x=${s * 3.3 - 26} y=${49 - h} width="2.5" height=${h}
              fill=${s === now.steps[i] ? (active || selected ? '#d43129' : 'white') : ink}
              opacity=${s < p[`span${i}`]! ? 1 : 0.25}/>`
          })}
        </g>`
      })}
      ${four.map(i => {
        const jack = p[`jack${i}`]!
        if (!jack) return null
        const x = jack <= 8 ? jackX(jack - 1) : jack <= 16 ? 0 : 560
        const y = jack <= 8 ? 66 : 96 + i * 9
        const path = `M${x} ${y}C${x} ${y + 76} ${depotX(i)} 71 ${depotX(i)} 159`
        return svg`<g fill="none" stroke-linecap="round" opacity=${p[`on${i}`] ? 1 : 0.45}>
          <path d=${path} stroke="#13283466" stroke-width="13" transform="translate(2 3)"/>
          <path d=${path} stroke="#382e2c" stroke-width="11"/>
          <path d=${path} stroke=${paint[i]} stroke-width="7"/>
          <path d=${path} stroke="#fff6ce" stroke-width="1.8" transform="translate(-1.5 -1.5)" opacity=".85"/>
        </g>`
      })}
      ${lanes.map(i => plug(jackX(i), 66, armed === i + 1 ? ivory : rowColor(i), now.signals[i + 1]!.on))}
      ${four.map(i => {
        const jack = p[`jack${i}`]!
        const on = p[`on${i}`]!
        const color = on ? paint[i]! : '#b5b7ad'
        const lit = now.parts[i]!.some(hit => hit.at <= tick && hit.at + hit.length > tick)
        return svg`<g transform="translate(${depotX(i)} 158)">
          <path d="M-51 5H51V58H-51Z" fill=${color} stroke="#523e33" stroke-width="3"/>
          <path d="M-57 49H57V58H-57Z" fill="#754433" stroke="#513127" stroke-width="2"/>
          <path d="M-50 47H50M-50 11H50" stroke="#ffedbe" stroke-width="3"/>
          <path d="M-60 7L-47 -9H47L60 7Z" fill="#a8372b" stroke="#552931" stroke-width="3"/>
          <path d="M-47 -8H47" stroke="#fe995e" stroke-width="3"/>
          ${indices(8).map(n => svg`<path d="M${(n - 3.5) * 12} -8l${(n - 3.5) * 1.7} 14" stroke="#e76743" stroke-width="4"/>`)}
          <rect x="-46" y="13" width="92" height="32" rx="4" fill=${navy} stroke=${lit ? '#fff4a8' : '#714b37'} stroke-width="3"/>
          <text text-anchor="middle" fill=${lit ? '#fff' : ivory} y="37" font-size="23">${stations[i]}·${on ? (jack ? jacks[jack] : '—') : 'off'}</text>
          ${plug(0, -3, jack ? color : navy, lit)}
          ${
            armed || (p.tab === 1 && p.output === i)
              ? svg`<rect x="-64" y="-21" width="128" height="83" rx="7" fill="none" stroke="white" stroke-width="3" stroke-dasharray=${armed ? '7 4' : 'none'}/>`
              : null
          }
        </g>`
      })}
      <path d="M0 254H560" stroke="#764a31" stroke-width="22"/>
      <path d="M0 254H560" stroke="#c89157" stroke-width="22" stroke-dasharray="9 8"/>
      <path d="M0 246H560M0 259H560" stroke=${navy} stroke-width="4"/>
      <path d="M0 244H560M0 257H560" stroke="#ead89f" stroke-width="2"/>
      <g transform="translate(${trainX} 247)" stroke="#452d27" stroke-width="2">
        <path d="M-38 -10V-41H-11V-31H25Q40 -31 40 -14L48 -6H-40Z" fill="#e84e34"/>
        <path d="M-43 -42H-6M-39 -12H42" stroke=${navy} stroke-width="6"/>
        <rect x="-32" y="-37" width="14" height="15" rx="2" fill="#ffdd76"/>
        <path d="M13 -31V-38L8 -46H31L26 -38V-31Z" fill=${navy}/>
        <path d="M-5 -27H32" stroke=${honey} stroke-width="5"/>
        <circle cx="39" cy="-22" r="5" fill="#fff5a4"/>
        ${[-27, -3, 24].map(
          cx => svg`<g transform="translate(${cx} -5) rotate(${trainX * 7})">
          <circle r="9" fill=${navy}/><circle r="5" fill="none" stroke="#f6d893"/>
          <path d="M0 -6V6M-6 0H6" stroke="#f6d893"/>
        </g>`,
        )}
      </g>
    </svg>
    ${lanes.map(
      i => html`<button type="button" aria-pressed=${armed === i + 1}
      aria-label="${armed === i + 1 ? 'Cancel cable from' : 'Select cable source'} ${rowNames[i]}"
      title="${rowNames[i]} · ${armed === i + 1 ? 'cancel cable' : 'cable source'}" @click=${() => change({ row: i, tab: 0, cable: armed === i + 1 ? 0 : i + 1 })}
      style="${overlay}left:${12.5 * i}%;top:0;width:12.5%;height:31%"></button>`,
    )}
    ${four.map(i => {
      const disconnect = p[`jack${i}`] === armed
      const action = armed
        ? `${disconnect ? 'Unplug' : 'Connect'} ${jacks[armed]} ${disconnect ? 'from' : 'to'}`
        : 'Edit'
      const title = `${action} station ${stations[i]}`
      return html`<button type="button" title=${title} aria-label=${title}
        style="${overlay}left:${25 * i}%;top:50%;width:25%;height:35%"
        @click=${() => change({ output: i, tab: 1, cable: 0, ...(armed ? { [`jack${i}`]: disconnect ? 0 : armed } : {}) })}></button>`
    })}
  </div>`
}

const strip = 'display:flex;flex-wrap:wrap;gap:5px;align-items:end;'
const grid = 'display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;'
const brass =
  'font:700 clamp(10px,4cqi,12px) system-ui;padding:4px 3px;min-width:0;border:1px solid #69462d;border-radius:6px;box-shadow:inset 0 2px #fff5,0 2px #754229;'
const field =
  'box-sizing:border-box;font:600 13px system-ui;padding:3px 2px;min-height:33px;width:100%;min-width:0;background:#102b3a;color:#fff5d7;border:1px solid #305669;border-radius:4px;'
const legend = 'display:grid;gap:2px;font:600 11px system-ui;min-width:0;flex:1 1 62px;'
const eight = 'display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:3px;flex:1 1 215px;'

// Each eight-step bank can drop to a separate line on a narrow panel.
function editSteps({ html, patch: p, change, readPatch = () => p }: Face, now: Reading) {
  const i = p.row!
  const tint = rowColor(i)
  return html`<div style="${strip}background:${navy};border-radius:6px;padding:5px">
    ${[0, 8].map(
      start => html`<div style=${eight}>
      ${steps.slice(start, start + 8).map(s => {
        const label = `${rowNames[i]} step ${s + 1}`
        const current = s === now.steps[i]
        const frame = `opacity:${s < p[`span${i}`]! ? 1 : 0.45};border:1px solid ${current ? '#fff' : '#0a1b29'};border-radius:5px;box-shadow:${current ? '0 0 0 1px white' : '0 2px #071b24'};`
        if (i < 4) {
          const key = `bits${i}`
          const on = setBit(p[key]!, s)
          return html`<button type="button" style="${frame}display:grid;justify-items:center;padding:2px 0;font:bold 12px monospace;background:${on ? tint : '#315367'};color:${on ? navy : ivory}"
            aria-label=${label} aria-pressed=${on} @click=${() => change({ [key]: readPatch()[key]! ^ (1 << s) })}>
            <svg aria-hidden="true" width="24" height="25" viewBox="0 0 24 25">
              <rect x="9" y="2" width="6" height="21" rx="3" fill="#102433"/>
              <g transform="translate(12 ${on ? 8 : 17})">
                <rect x="-9" y="-5" width="18" height="12" rx="3" fill="#593c35"/>
                <rect x="-9" y="-5" width="18" height="9" rx="2" fill=${on ? ivory : '#9aafae'}/>
                <path d="M-7 4L-2 -5H3L-2 4ZM3 4L8 -5V4Z" fill=${on ? '#c73a2f' : '#527080'}/>
              </g>
            </svg>${s + 1}
          </button>`
        }
        const key = `value${i}_${s}`
        const v = p[key]!
        const threshold = p[`threshold${i}`]!
        return html`<label style="${frame}position:relative;display:grid;text-align:center;background:#0b2533;font:11px/15px monospace;color:${ivory}">
          <span>${v}</span>
          <svg aria-hidden="true" viewBox="0 0 24 70" preserveAspectRatio="none" style="width:100%;height:70px">
            <rect x="3" width="18" y=${65 - 0.6 * v} height=${3 + 0.6 * v} fill=${tint} opacity=${v >= threshold ? 1 : 0.45}/>
            <path d=${`M0 ${65 - 0.6 * threshold}h24`} stroke="#fff" stroke-width="1.5" stroke-dasharray="3 2"/>
            <rect x="1" y=${63 - 0.6 * v} height="5" width="22" fill=${ivory} rx="1"/>
          </svg>
          <span>${s + 1}</span>
          <input aria-label=${label} type="range" min="0" max="100" step="1" .value=${String(v)}
            style="position:absolute;top:15px;left:0;width:100%;height:70px;writing-mode:vertical-lr;direction:rtl;opacity:0.01;margin:0;cursor:ns-resize;touch-action:none"
            @focus=${(e: FocusEvent) => {
              const parent = (e.currentTarget as HTMLElement).parentElement!
              parent.style.outline = `2px solid ${honey}`
            }}
            @blur=${(e: FocusEvent) => {
              const parent = (e.currentTarget as HTMLElement).parentElement!
              parent.style.outline = ''
            }}
            @input=${(e: Event) => change({ [key]: (e.currentTarget as HTMLInputElement).valueAsNumber })}/>
        </label>`
      })}
    </div>`,
    )}
  </div>`
}

export function face(state: Face) {
  const { html, patch: p, change, tick, length, notes, readPatch = () => p } = state
  const now = runJunction(p, length, Math.max(0, tick))
  const button = (label: string, edits: Patch, selected: boolean, color = honey) => html`
    <button type="button" aria-pressed=${selected} @click=${() => change(edits)}
      style="${brass}background:${selected ? color : navy};color:${selected ? navy : ivory}">${label}</button>`
  const input = (key: string, label: string, options?: string[], title = label) => {
    const { min, max } = dials.find(d => d.key === key)!
    const write = (next: number) => {
      const edits: Patch = { [key]: next }
      if (key === 'row' || key === 'unit') edits.cable = 0
      if (key === `scale${p.output}` && next === 7 && p[key] !== 7) edits[`previous${p.output}`] = p[key]!
      change(edits)
    }
    const update = (e: Event) => {
      const el = e.currentTarget as HTMLInputElement
      const next = el.value ? clip(Math.round(Number(el.value)), min, max) : p[key]!
      el.value = String(next)
      write(next)
    }
    return html`<label style=${legend}>${label}
      ${
        options
          ? choiceMenu(html, { label: title, style: field, choices: options }, p[key]!, write)
          : html`<input type="number" step="1" min=${min} max=${max} aria-label=${title} style="${field}appearance:textfield"
          .value=${String(p[key])} @change=${update}/>`
      }
    </label>`
  }
  const keys = (key: string, owner: string) => html`<div style=${strip}>
    ${[0, 6].map(
      start => html`<div style="display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:2px;flex:1 1 198px">
      ${pitchNames.slice(start, start + 6).map((name, j) => {
        const i = j + start
        const mask = p[key]!
        const on = setBit(mask, i)
        const black = name.length > 1
        const last = mask === 1 << i
        return html`<button type="button" aria-label="${owner} ${name}" aria-pressed=${on} ?disabled=${last}
          title=${last ? 'One pitch required' : `${on ? 'Remove' : 'Add'} ${name}`}
          style="${brass}color:${on || !black ? navy : ivory};background:${on ? honey : black ? navy : '#faf8e9'};border-bottom:4px solid ${on ? '#cc442e' : black ? '#0a1a28' : '#ad966a'};height:${black ? 36 : 44}px"
          @click=${() => {
            const next = readPatch()[key]! ^ (1 << i)
            if (next) change({ [key]: next })
          }}>${name}</button>`
      })}
    </div>`,
    )}
  </div>`
  const rowEditor = () => {
    const i = p.row!
    const reverse = `reverse${i}`
    const freeze = `freeze${i}`
    return html`
      <div style=${strip}>
        ${input('row', 'Edit row', rowNames)}
        ${input(`rate${i}`, 'Division', rateNames)}
        ${input(`span${i}`, 'Steps')}
        ${input(`offset${i}`, 'Offset')}
        ${i >= 4 ? input(`threshold${i}`, 'Threshold') : null}
      </div>
      ${editSteps(state, now)}
      <div style=${strip}>
        ${button('Reverse', { [reverse]: 1 - p[reverse]! }, !!p[reverse])}
        ${button('Hold', { [freeze]: 1 - p[freeze]! }, !!p[freeze])}
        <button type="button" style="${brass}background:${rowColor(i)};color:${navy}" @click=${() => change(randomizeRow(p, i))}>Roll ${rowNames[i]}</button>
        ${input(`from${i}`, 'On trigger', jacks)}
        ${input(`action${i}`, 'Next step', actions)}
      </div>`
  }
  const stationEditor = () => {
    const i = p.output!
    const mode = p[`scale${i}`]!
    const on = `on${i}`
    const learned = learnScale((p.stepSource ? (state.input ?? []) : notes).map(n => n.note))
    return html`
      <div style=${strip}>
        ${input('output', 'Station', stations)}
        ${button(`${p[on] ? 'Mute' : 'Unmute'} ${stations[i]}`, { [on]: 1 - p[on]! }, !p[on], paint[i])}
        ${input(`jack${i}`, 'Trigger', jacks)}
        ${input(`scale${i}`, 'Scale', scales)}
        ${mode > 0 && mode < 6 ? input(`root${i}`, 'Root', pitchNames) : null}
      </div>
      <div style="display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1.4fr) repeat(2,minmax(0,1fr));gap:3px;align-items:center">
        <b>Route</b><b>Source</b><b>Start</b><b>End</b>
        ${properties.map(
          ({ key, label }) => html`
          <b>${label}</b>
          ${input(`${key}Lane${i}`, '', ['Fixed', 'V1', 'V2', 'V3', 'V4'], `${label} source`)}
          ${input(`${key}Low${i}`, '', undefined, `${label} start or fixed value`)}
          ${p[`${key}Lane${i}`] ? input(`${key}High${i}`, '', undefined, `${label} end`) : html`<span>—</span>`}
        `,
        )}
      </div>
      ${mode === 6 ? keys(`mask${i}`, `Station ${stations[i]}`) : null}
      ${mode === 7 ? html`<div>Progression · Chord ${(Math.floor(Math.max(0, tick) / p.spacing!) % 4) + 1}</div>` : null}
      <div style=${strip}>
        <button type="button" style="${brass}background:${honey};color:${navy}" ?disabled=${!learned}
          @click=${() => change({ [`scale${i}`]: 6, [`mask${i}`]: learned })}>
          ${learned ? `Teach ${stations[i]} from ${p.stepSource ? 'keys' : 'loop'}` : p.stepSource ? 'No input keys' : 'Loop is silent'}
        </button>
        <span>${pitchNames.filter((_, j) => setBit(scaleMask(p, i, Math.max(0, tick)), j)).join(' · ')}</span>
      </div>`
  }
  const relayEditor = () => {
    const unit = p.unit!
    const id = unit + 9
    const mod = unit < 8
    const i = mod ? unit : unit - 8
    const available = jacks.slice(0, id)
    return html`
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(34px,1fr));gap:4px">
        ${relays.map((label, j) => button(label, { unit: j, cable: 0 }, j === unit, now.signals[j + 9]!.on ? paint[2] : honey))}
      </div>
      <div style=${strip}>
        ${
          mod
            ? html`
          ${input(`feed${i}`, 'Input', available)}
          ${input(`gate${i}`, 'Mode', gates)}
          ${input(`every${i}`, 'Every N')}
          ${input(`chance${i}`, 'Chance %')}`
            : html`${input(`left${i}`, 'Input A', available)}
          ${input(`rule${i}`, 'Logic', rules)}
          ${input(`right${i}`, 'Input B', available)}
          ${p[`rule${i}`] === 7 ? input(`switch${i}`, 'Select B', available) : null}`
        }
      </div>
      <div style=${strip}>
        ${button(p.cable === id ? 'Drop cable' : `Connect ${jacks[id]}`, { cable: p.cable === id ? 0 : id }, p.cable === id)}
        <b>${jacks[id]} · ${now.signals[id]!.on ? 'High' : 'Low'}</b>
      </div>`
  }
  const chordEditor = () => {
    const chord = p.chord!
    const playing = Math.floor(Math.max(0, tick) / p.spacing!) % 4
    return html`
      <div style=${strip}>
        ${input('spacing', 'Sixteenths per chord')}
        <b>Now · ${playing + 1}</b>
      </div>
      <div style=${grid}>
        ${four.map(i => button(`Edit ${i + 1}`, { chord: i }, chord === i, paint[i]))}
      </div>
      ${keys(`chordMask${chord}`, `Chord ${chord + 1}`)}
      <div style=${grid}>
        ${four.map(i => {
          const key = `scale${i}`
          const previous = `previous${i}`
          const edits = p[key] === 7 ? { [key]: p[previous]! } : { [key]: 7, [previous]: p[key]! }
          return button(`${stations[i]} follows`, edits, p[key] === 7, paint[i])
        })}
      </div>`
  }
  return html`<section style="min-width:0;background:repeating-linear-gradient(0deg,#a65b33 0 3px,#a96034 3px 7px,#bc723f 7px 9px);padding:5px;border-radius:10px;border:1px solid #f2b376;box-shadow:inset 0 1px #ffdf98">
    ${railway(state, now)}
    <div style="margin-top:5px;background:${ivory};color:${navy};display:grid;gap:8px;padding:7px;border-radius:5px;font:12px/1.35 system-ui">
      <div style="display:flex;flex-wrap:wrap;gap:5px;align-items:center;justify-content:space-between">
        ${
          p.cable
            ? html`<b>Cable · ${jacks[p.cable]}</b>
          <button type="button" style="${brass}background:${navy};color:${ivory}" @click=${() => change({ cable: 0 })}>Cancel</button>`
            : four.map(i => html`<b>${stations[i]} · ${jacks[p['jack' + i]!]}</b>`)
        }
      </div>
      <div style=${grid}>
        ${['Rows', 'Stations', 'Relays', 'Chords'].map((label, i) => button(label, { tab: i, cable: 0 }, p.tab === i))}
      </div>
      ${[rowEditor, stationEditor, relayEditor, chordEditor][p.tab!]!()}
    </div>
  </section>`
}

export const generator: Generator = {
  id: 'patchcreek',
  title: 'Patch Creek Junction',
  help: 'T rows send triggers. V rows shape notes and fire at the threshold. Tap a station to change its voice.',
  accent: honey,
  dials,
  presets,
  generate,
  keys: (p, length, keys) => {
    const mask = learnScale(keys)
    const patch = { ...p }
    for (const i of four) {
      patch[`scale${i}`] = 6
      patch[`mask${i}`] = mask
    }
    return generate(patch, length)
  },
  face,
}
