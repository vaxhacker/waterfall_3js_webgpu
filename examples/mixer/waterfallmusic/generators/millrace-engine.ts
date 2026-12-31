import type { Dial, Hit, Patch } from '@waterfallmusic/sdk/generators/types'

export const roles = ['Chords', 'Bass', 'Melody', 'Arpeggio']
export const keys = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B']
export const modes = ['Major', 'Minor', 'Dorian', 'Mixolydian', 'Lydian', 'Phrygian']
const major = [0, 2, 4, 5, 7, 9, 11]
const rotations = [0, 5, 1, 4, 3, 2]
export const voicings = ['Close', 'Root', 'Open']
const fields = (key: string, label: string, value: number, max = 100, min = 0): Dial => ({
  key,
  label,
  min,
  max,
  value,
  step: 1,
  hidden: true,
})

export const performance = [
  fields('density', 'Density', 32),
  fields('offbeat', 'Offbeat', 44),
  fields('gate', 'Gate', 86, 100, 10),
  fields('level', 'Velocity', 93, 127, 1),
  fields('accent', 'Accent', 38),
  fields('strum', 'Strum', 9),
  fields('tones', 'Chord %', 78),
  fields('reverse', 'Reverse %', 20),
]
export const guides = [0, 1, 2, 3]
const live = [
  fields('role', 'Part', 0, roles.length - 1),
  fields('key', 'Key', 2, 11),
  fields('mode', 'Scale', 2, modes.length - 1),
  fields('octave', 'Octave', 3, 5, 1),
  fields('voicing', 'Voicing', 0, voicings.length - 1),
  ...performance,
  ...guides.flatMap(i => [
    fields('main' + i, 'Degree', [0, 3, 5, 4][i]!, 6),
    fields('sub' + i, 'Alternate', [2, 1, 3, 6][i]!, 6),
    fields('alt' + i, 'Use alternate', 0, 1),
    fields('hold' + i, 'Hold', 0, 1),
    fields('seed' + i, 'Variation', 0, 9999),
    // Each span occupies at most six steps in a 24-step loop.
    fields('add' + i, 'Manual attacks', 0, 63),
    fields('rest' + i, 'Manual rests', 0, 63),
    ...performance.map(d => ({ ...d, key: d.key + i })),
  ]),
]
export const dials = [
  ...live,
  ...['undo.', 'other.'].flatMap(prefix => live.map(d => ({ ...d, key: prefix + d.key }))),
  fields('canUndo', 'Undo available', 0, 1),
  fields('hasCopy', 'Second take', 0, 1),
  fields('side', 'Current take', 0, 1),
]
/** The take that plays, without the last edit and the other take. */
export const sound = live.map(({ key }) => key)
const copy = (p: Patch, from = '', to = ''): Patch =>
  Object.fromEntries(live.map(({ key }) => [to + key, p[from + key]!]))
// History and the other take never contain snapshots of each other.
export function edit(p: Patch, delta: Patch): Patch {
  const keys = Object.keys(delta)
  const dial = keys[0]
  // Keep the pre-drag snapshot while only this performance dial has changed.
  if (
    p.canUndo &&
    keys.length === 1 &&
    performance.some(d => d.key === dial) &&
    live.every(({ key }) => key === dial || p[key] === p['undo.' + key])
  )
    return delta
  return { ...copy(p, '', 'undo.'), canUndo: 1, ...delta }
}
export const undo = (p: Patch): Patch => (p.canUndo ? { ...copy(p, 'undo.'), canUndo: 0 } : {})
export const storeTake = (p: Patch): Patch => ({ ...copy(p, '', 'other.'), hasCopy: 1 })
export const swap = (p: Patch): Patch =>
  p.hasCopy ? { ...copy(p, 'other.'), ...copy(p, '', 'other.'), side: 1 - p.side!, canUndo: 0 } : {}
export const loadProgram = (p: Patch, program: Patch) => edit(p, copy(program))

export function spans(length: number) {
  const n = Math.min(4, length)
  return guides.slice(0, n).map(i => ({
    i,
    start: Math.floor((i * length) / n),
    end: Math.floor(((i + 1) * length) / n),
  }))
}
export function hold(p: Patch, i: number): Patch {
  const keep = !p['hold' + i]
  const delta: Patch = { ['hold' + i]: Number(keep) }
  if (keep) for (const { key } of performance) delta[key + i] = p[key]!
  return delta
}
// A single throw can reproduce a short rhythm. Prefer a different attack or
// pitch, while leaving fully specified rhythms and voicings alone.
export function vary(p: Patch, length: number): Patch {
  const delta: Patch = {}
  for (const { i, start, end } of spans(length)) {
    if (p['hold' + i]) continue
    const key = 'seed' + i
    const signature = (q: Patch) =>
      generate(q, length)
        .filter(h => h.at >= start && h.at < end)
        .map(h => [h.at, h.note])
        .join('|')
    const previous = signature(p)
    delta[key] = (p[key]! + 1) % 10000
    for (let n = 1; n <= 12; n++) {
      const seed = (p[key]! + n) % 10000
      if (previous !== signature({ ...p, [key]: seed })) {
        delta[key] = seed
        break
      }
    }
  }
  return delta
}
export function newEnding(p: Patch, i: number): Patch {
  if (p['hold' + i]) return {}
  const active = degreeKey(p, i)
  const other = (p['alt' + i] ? 'main' : 'sub') + i
  const seed = (p['seed' + i]! + 1) % 10000
  const options = major.map((_, j) => j).filter(j => j !== p[active] && j !== p[other])
  return { ['seed' + i]: seed, [active]: options[Math.floor(draw(seed, i, 5) * options.length)]! }
}
export function step(p: Patch, i: number, local: number, on: boolean): Patch {
  if (p['hold' + i]) return {}
  const mask = 1 << local
  return {
    ['add' + i]: (p['add' + i]! & ~mask) | (on ? mask : 0),
    ['rest' + i]: (p['rest' + i]! & ~mask) | (on ? 0 : mask),
  }
}
export function automatic(p: Patch): Patch {
  const delta: Patch = {}
  for (const i of guides) if (!p['hold' + i]) delta['add' + i] = delta['rest' + i] = 0
  return delta
}

function pitch(p: Patch, degree: number) {
  const offset = rotations[p.mode!]!
  const d = degree + offset
  return (p.octave! + 1) * 12 + p.key! + major[d % 7]! + 12 * Math.floor(d / 7) - major[offset]!
}
export function chord(p: Patch, degree: number) {
  const root = pitch(p, degree)
  const third = pitch(p, degree + 2)
  const fifth = pitch(p, degree + 4)
  const minor = third - root === 3
  const dim = fifth - root === 6
  const roman = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'][degree]!
  const name = keys[root % 12]! + (dim ? '°' : minor ? 'm' : '')
  const notes = [root, third, fifth]
  if (p.voicing === 0) {
    // Fold into a fixed register so changing one degree never moves its neighbours.
    const ceiling = pitch(p, 0) + 14
    for (let k = 0; k < 3; k++) if (notes[k]! > ceiling) notes[k] = notes[k]! - 12
  } else if (p.voicing === 2) notes[1] = third + 12
  return {
    name,
    roman: (minor ? roman.toLowerCase() : roman) + (dim ? '°' : ''),
    notes: notes.sort((a, b) => a - b),
  }
}
export function degreeKey(p: Patch, i: number) {
  return (p['alt' + i] ? 'sub' : 'main') + i
}

// Draw by address, independent of iteration order, density and note count.
function draw(seed: number, local: number, lane: number) {
  let x = Math.imul(1 + seed, 0x9e3779b1) ^ Math.imul(local + 1, 0x85ebca77) ^ lane
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d)
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b)
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296
}

export function generate(p: Patch, length: number): Hit[] {
  const hits: Hit[] = []
  for (const { i, start, end } of spans(length)) {
    const degree = p[degreeKey(p, i)]!
    const triad = chord(p, degree).notes
    const seed = p['seed' + i]! * 4 + i
    const get = (key: string) => p[p['hold' + i] ? key + i : key]!
    const width = end - start
    // Chord starts keep priority. All other notes follow the loop's eighth-note grid.
    const offbeat = (k: number) => (start + k) % 2 === 1
    const order = Array.from({ length: width }, (_, k) => ({
      k,
      priority: k === 0 ? 2 : draw(seed, k, 0) + (offbeat(k) ? get('offbeat') / 50 - 1 : 0),
    })).sort((a, b) => b.priority - a.priority)
    const attacks = new Set(
      order.slice(0, 1 + Math.round(((width - 1) * get('density')) / 100)).map(x => x.k),
    )
    const rhythm = order
      .map(x => x.k)
      .filter(k => !(p['rest' + i]! & (1 << k)) && (attacks.has(k) || p['add' + i]! & (1 << k)))
      .sort((a, b) => a - b)
    const descending = draw(seed, 0, 1) * 100 < get('reverse')
    for (const [j, k] of rhythm.entries()) {
      const gap = (rhythm[j + 1] ?? width) - k
      const gate = (gap * get('gate')) / 100
      const accent = (k === 0 ? 1 : offbeat(k) ? -0.65 : 0.15) + draw(seed, k, 2) - 0.5
      const velocity = Math.max(1, Math.min(127, Math.round(get('level') + accent * get('accent') * 0.24)))
      let notes = triad
      if (p.role === 3) {
        const index = j % 3
        notes = [triad[descending ? 2 - index : index]!]
      } else if (p.role === 1 || p.role === 2) {
        const bass = p.role === 1
        const inChord = k === 0 || draw(seed, k, 3) * 100 < get('tones')
        const offset =
          bass && k === 0
            ? 0
            : inChord
              ? 2 * Math.floor(draw(seed, k, 4) * 3)
              : 1 + 2 * Math.floor(draw(seed, k, 4) * 3)
        notes = [pitch(p, degree + offset) + (bass ? -12 : 12)]
      }
      for (const [voice, note] of notes.entries()) {
        const delay = voice * get('strum') * 0.002
        hits.push({ at: start + k + delay, length: Math.min(gate, gap - delay), note, velocity })
      }
    }
  }
  return hits
}
