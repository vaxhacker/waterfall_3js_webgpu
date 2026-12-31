import { keyButton, rowMenu } from '@waterfallmusic/sdk/choice'
import type { TimedScore } from '@waterfallmusic/sdk/devices/bank'
import type { Control, Device, Dial, Face, Hit, Patch, Score } from '@waterfallmusic/sdk/devices/types'
import { controlLimit, noteLimit, patternBars, patternRun } from '@waterfallmusic/sdk/devices/types'

const series = (n: number) => Array.from({ length: n }, (_, i) => i)
const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x))
const mod = (x: number, n: number) => ((x % n) + n) % n
const turn = Math.PI * 2
const roundTime = (t: number) => Math.round(t * 1e9) / 1e9
const names = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B']
// One turn in sixteenths, and after those in bars of the song. The host can hold
// at most 16 bars.
const beatCycles = [4, 6, 8, 12, 16, 24, 32]
const barCycles = [4, 8, 16]
/** The sixteenths of one turn, for a choice in the Period menu. */
const period = (choice: number, bar: number) =>
  beatCycles[choice] ?? barCycles[choice - beatCycles.length]! * bar
const barOf = (s: Pick<Score, 'length' | 'bars'>) => s.length / (s.bars ?? 1)
const barAt = (s: Score, at: number) => Math.min((s.bars ?? 1) - 1, Math.floor(at / barOf(s)))
const ratios = [1 / 4, 1 / 3, 1 / 2, 2 / 3, 3 / 4, 1, 5 / 4, 4 / 3, 3 / 2, 2]
// The step a crossing waits for, in sixteenths, in the order of the Quant menu.
const grids = [0.25, 1 / 3, 0.5, 2 / 3, 1, 4 / 3, 1.5, 2, 3, 4, 6, 8, 8 / 3, 16 / 3, 32 / 3, 16, 64 / 3]
// The place in the Scale menu of the scale that is drawn on the panel.
const custom = 13
/** Semitones above the root, in the order of the Scale menu. */
const scales = [
  series(12),
  [0, 2, 4, 5, 7, 9, 11],
  [0, 2, 3, 5, 7, 8, 10],
  [0, 2, 3, 5, 7, 9, 10],
  [0, 1, 3, 5, 7, 8, 10],
  [0, 2, 4, 6, 7, 9, 11],
  [0, 2, 4, 5, 7, 9, 10],
  [0, 2, 3, 5, 7, 8, 11],
  [0, 2, 4, 7, 9],
  [0, 3, 5, 7, 10],
  [0, 2, 4, 6, 8, 10],
  [0, 1, 4, 5, 7, 8, 11],
  [0, 1, 3, 4, 6, 7, 9, 10],
  // Custom takes its degrees from the mask.
  [],
  [0, 1, 3, 5, 6, 8, 10],
  [0, 3, 5, 6, 7, 10],
  [0, 2, 4, 6, 9, 10],
  [0, 1, 4, 6, 8, 10, 11],
  [0, 1, 4, 5, 8, 9],
  [0, 3, 6, 9],
  [0, 4, 8],
]
/** Paths with a direction, phase, ratio, pitch and velocity of their own. */
const tuned = 12
const voicings = [[0], [0, 4], [0, 2, 4], [0, 2, 4, 6], [0, 3, 6], [0, 4, 8], [0, 2, 7, 9]]
const chromatic = [[0], [0, 7], [0, 4, 7], [0, 4, 7, 10], [0, 5, 10], [0, 7, 14], [0, 4, 12, 16]]
const ccs = [0, 1, 2, 4, 12, 13, 16, 17, 18, 19, 71, 72, 73, 74, 75, 76, 77, 78, 91, 93]
const dials: Dial[] = []
function knob(
  key: string,
  label: string,
  min: number,
  max: number,
  value: number,
  unit = '',
  advanced = true,
) {
  dials.push({ key, label, min, max, value, step: 1, unit, advanced })
}
function menu(key: string, label: string, choices: string[], value = 0) {
  dials.push({ key, label, min: 0, max: choices.length - 1, value, step: 1, advanced: true, choices })
}
knob('objects', 'Objects', 1, 128, 7)
// Four bars before the paths line up again.
dials.push({ ...patternRun, value: 2, advanced: true })
menu(
  'cycle',
  'Period',
  [
    ...['1 beat', '1½ beats', '2 beats', '3 beats', '4 beats', '6 beats', '8 beats'],
    ...['4 bars', '8 bars', '16 bars'],
  ],
  2,
)
knob('speed', 'Speed', 25, 200, 100, '%')
menu(
  'grid',
  'Quant',
  [
    ...['1/64', '1/32T', '1/32', '1/16T', '1/16', '1/8T', '1/16D', '1/8', '1/8D', '1/4', '1/4D', '1/2'],
    ...['1/4T', '1/2T', '1/1T', '1/1', '2/1T'],
  ],
  4,
)
knob('depth', 'Depth', 0, 100, 77, '%')
menu('curve', 'Pull curve', ['Linear', 'Late', 'Early', 'Snap'])
knob('length', 'Gate', 5, 300, 67, '%')
knob('fan', 'Spacing', -180, 180, -47, '°')
knob('launch', 'Launch', 0, 359, 0, '°')
knob('spiral', 'Rate spread', 0, 75, 38, '%')
knob('tilt', 'Rate step', -150, 150, 23, '%')
knob('wrap', 'Rate shift', -75, 75, -10, '%')
knob('pitch', 'Pitch', 1, 127, 61)
knob('span', 'Pitch spread', 0, 63, 14, 'st')
knob('step', 'Pitch step', -24, 24, 5, 'st')
knob('shift', 'Pitch shift', -24, 24, -7, 'st')
knob('velocity', 'Velocity', 1, 127, 86)
knob('range', 'Velocity spread', 0, 63, 25)
knob('rise', 'Velocity step', -96, 96, -13)
knob('bias', 'Velocity shift', -63, 63, 17)
// How speed, pitch and velocity are dealt out. By a step from each path to the
// next, or as one slope over the whole set that new paths fill in between.
menu('ladder', 'Ladder', ['Per path', 'Across all'], 1)
// Tenths of a percent, or paths drift apart from their setting over many bars.
const slope = (key: string, label: string, value: number, min = -100) =>
  dials.push({ key, label, min, max: 100, value, step: 0.1, unit: '%', advanced: true })
slope('allSpiral', 'Rate spread of all', 35, 0)
// Cubed when read, so the middle is fine and the ends pass the range many
// times. A step of 20 runs through the range once from the first to the last.
slope('allTilt', 'Rate step of all', 20)
slope('allWrap', 'Rate shift of all', 0)
slope('allStep', 'Pitch step of all', 26)
slope('allShift', 'Pitch shift of all', 0)
slope('allRise', 'Velocity step of all', -22)
slope('allBias', 'Velocity shift of all', 0)
menu('tonic', 'Root', names, 2)
menu(
  'scale',
  'Scale',
  [
    'Chromatic',
    'Major',
    'Minor',
    'Dorian',
    'Phrygian',
    'Lydian',
    'Mixolydian',
    'Harmonic minor',
    'Pentatonic',
    'Minor pent.',
    'Whole tone',
    'Double harmonic',
    'Diminished',
    'Custom',
    'Locrian',
    'Blues',
    'Prometheus',
    'Enigmatic',
    'Six tone',
    'Three semitones',
    'Four semitones',
  ],
  3,
)
// Where a pitch goes that is not in the scale.
menu('fit', 'Fit', ['Nearest', 'Up'], 1)
menu('unison', 'Unisons', ['Separate', 'One per key'])
knob('mask', 'Custom degrees', 0, 4095, 661)
menu('follow', 'Harmony input', ['Internal', 'Held root', 'Held chord'])
menu('chord', 'Voicing', ['Single', 'Fifths', 'Triad', 'Seventh', 'Fourths', 'Open ninth', 'Wide'])
menu('order', 'Play', ['Stack', 'Up', 'Down', 'Bounce', 'Rotate'])
knob('invert', 'Inversion', -3, 3, 0)
knob('strum', 'Strum', -80, 80, 0, '%')
knob('stride', 'Orbit stride', -11, 11, 0)
knob('drift', 'Turn transpose', -12, 12, 0, 'st', false)
knob('accent', 'Downbeat', 0, 35, 0, '', false)
knob('fade', 'Chord falloff', 0, 30, 8, '', false)
knob('skip', 'Rest every', 0, 16, 0, 'turns', false)
for (const i of series(tuned)) {
  const label = 'Path ' + (i + 1) + ' '
  menu('spin' + i, label + 'direction', ['Direct', 'Reverse', 'Mute'])
  knob('phase' + i, label + 'phase', -180, 179, 0, '°')
  menu('gear' + i, label + 'ratio', ['1/4', '1/3', '1/2', '2/3', '3/4', '1', '5/4', '4/3', '3/2', '2'], 5)
  knob('note' + i, label + 'pitch', -24, 24, 0, 'st')
  knob('force' + i, label + 'velocity', -63, 63, 0)
}
for (const i of [0, 1]) {
  const label = (i ? 'B' : 'A') + ' · '
  menu(
    'target' + i,
    label + 'destination',
    ccs.map(cc => (cc ? 'CC ' + cc : 'Off')),
  )
  menu(
    'source' + i,
    label + 'source',
    ['Velocity', 'Pitch', 'Speed', 'Delay', 'Index', 'Orbit X', 'Orbit Y', 'Distance'],
    i ? 5 : 0,
  )
  knob('low' + i, label + 'low', 0, 127, i ? 16 : 30)
  knob('high' + i, label + 'high', 0, 127, i ? 100 : 110)
  knob('track' + i, label + 'path', 1, 12, i ? 2 : 1)
}
for (const d of dials) {
  const path = /^(spin|phase|gear|note|force)(\d+)$/.exec(d.key)
  const port = /^(source|track|low|high)(\d)$/.exec(d.key)
  if (path) d.shown = p => Number(path[2]) < p.objects! && (path[1] === 'spin' || p['spin' + path[2]] !== 2)
  if (port)
    d.shown = p => {
      const i = port[2]!
      if (!p['target' + i]) return false
      const source = p['source' + i]!
      if (port[1] === 'source') return true
      if (source < 5) return port[1] !== 'track'
      const live = series(p.objects!).filter(n => p['spin' + n] !== 2)
      if (live.length < (source === 7 ? 2 : 1)) return false
      return port[1] === 'track' || live.includes(p['track' + i]! - 1)
    }
  // A slope has no effect on an interval of width zero.
  const all = d.key.startsWith('all')
  const parameter = all ? d.key.slice(3).toLowerCase() : d.key
  if (['spiral', 'tilt', 'wrap', 'step', 'shift', 'rise', 'bias'].includes(parameter)) {
    const rate = all ? 'allSpiral' : 'spiral'
    const widths: Record<string, string> = {
      tilt: rate,
      wrap: rate,
      step: 'span',
      shift: 'span',
      rise: 'range',
      bias: 'range',
    }
    const width = widths[parameter]
    d.shown = p => !!p.ladder === all && (!width || !!p[width])
  }
  if (d.key === 'mask') d.shown = p => p.scale === custom
  if (['invert', 'order'].includes(d.key)) d.shown = p => !!p.chord
  if (['strum', 'fade'].includes(d.key)) d.shown = p => !!p.chord && (p.order === 0 || p.order === 4)
  if (d.key === 'unison' || d.key === 'stride') d.shown = p => p.objects! > 1
}
const fields = new Map(dials.map(d => [d.key, d]))

// Reflect at both limits. A large increment can pass either wall several
// times, without introducing a discontinuity when the span changes.
function fold(offset: number, span: number) {
  return span === 0 ? 0 : span - Math.abs(mod(offset + span, 4 * span) - 2 * span)
}
/** A place from 0 to 1 for one path of the whole set, bouncing at both ends.
 * The slope turns around the middle path, and a shift to the right goes down.
 * 127 is the most steps between the original's 128 objects. */
function across(p: Patch, i: number, step: number, shift: number) {
  const place = p.objects! > 1 ? i / (p.objects! - 1) : 0
  const x = 0.5 + 127 * (step / 100) ** 3 * (place - 0.5) - (shift / 100) ** 3
  const lap = mod(x, 2)
  return lap > 1 ? 2 - lap : lap
}
// At centre the interval is 63.5 ± its half-width, bounded by MIDI 1..127.
// Slide *both* ends towards the chosen limit before taking the folded
// position. Signed step and shift have an exact zero in tenths of a percent.
function distribute(centre: number, spread: number, position: number) {
  const width = (63.5 * spread) / 63
  const middle = Math.max(1, 63.5 - width)
  const value = middle + position * (63.5 + width - middle)
  const limit = centre < 64 ? 1 : 127
  return value + (Math.abs(centre - 64) / 63) * (limit - value)
}
function orbit(p: Patch, i: number, s: Pick<Score, 'length' | 'bars'>) {
  let force = fold(p.bias! + i * p.rise!, p.range!)
  let interval = fold(p.shift! + i * p.step!, p.span!)
  let speed = 1 + fold(p.wrap! + i * p.tilt!, p.spiral!) / 100
  if (p.ladder) {
    force = distribute(p.velocity!, p.range!, across(p, i, p.allRise!, p.allBias!)) - p.velocity!
    interval = distribute(p.pitch!, p.span!, across(p, i, p.allStep!, p.allShift!)) - p.pitch!
    // The fastest path runs 1, 2 or 4 times the clock at a spread of 0, 50 or
    // 100%, and the slowest as many times slower.
    const spread = p.allSpiral! / 100
    const most = spread <= 0.5 ? 1 + 2 * spread : 4 * spread
    speed = 1 / most + across(p, i, p.allTilt!, p.allWrap!) * (most - 1 / most)
  }
  const velocity = clamp(Math.round(p.velocity! + force + (p['force' + i] ?? 0)), 1, 127)
  const note = Math.round(p.pitch! + interval + (p['note' + i] ?? 0))
  const speedPerStep = (p.speed! * 0.01 * ratios[p['gear' + i] ?? 5]! * speed) / period(p.cycle!, barOf(s))
  // A slow ratio or the bottom of a spread must still be able to
  // finish a turn before the run resets. The panel uses this same rate.
  const rate = Math.max(1 / s.length, speedPerStep)
  const start = mod(p.launch! + i * p.fan! + (p['phase' + i] ?? 0), 360)
  const state = p['spin' + i] ?? 0
  const sign = state === 1 ? -1 : 1
  const wait = mod(-start * sign, 360) / 360 / rate
  return {
    i,
    note,
    velocity,
    rate,
    start,
    sign,
    mute: state === 2,
    // A set that starts together at the top is heard after its first full turn.
    first: wait === 0 ? 1 / rate : wait,
  }
}
type Path = ReturnType<typeof orbit>
function angle(path: Path, tick: number) {
  return mod(path.start / 360 + (path.mute ? 0 : path.sign * path.rate * tick), 1) * turn
}
function degrees(p: Patch) {
  if (p.scale === custom) return series(12).filter(pc => p.mask! & (1 << pc))
  return scales[p.scale!]!
}
type Harmony = { tonic: number; steps: number[] }
function harmony(p: Patch, s: Score, at: number): Harmony {
  const held = p.follow!
    ? [...(s.held ?? []), ...s.notes]
        .filter(n => n.at <= at && n.at + n.length > at)
        .map(n => n.note)
        .sort((a, b) => a - b)
    : []
  const tonic = held.length ? held[0]! % 12 : p.tonic!
  const steps =
    p.follow === 2 && held.length
      ? [...new Set(held.map(note => mod(note - tonic, 12)))].sort((a, b) => a - b)
      : degrees(p)
  return { tonic, steps }
}
function pitches(p: Patch, { tonic, steps }: Harmony, base: number, lap: number) {
  const n = steps.length
  if (!n) return []
  const stepNote = (step: number) => tonic + 12 * Math.floor(step / n) + steps[mod(step, n)]!
  const start = n * Math.floor((base - tonic) / 12)
  let nearest = start - 1
  for (let j = start; j <= start + n; j++)
    if (Math.abs(base - stepNote(j)) < Math.abs(base - stepNote(nearest))) nearest = j
  if (p.fit) while (stepNote(nearest) < base) nearest++
  const form = (n === 12 ? chromatic : voicings)[p.chord!]!
  const inversion = form.length === 1 ? 0 : p.invert! + (p.order === 4 ? lap % form.length : 0)
  const notes = form
    .map((degree, index) => {
      const oct = Math.floor((index - inversion) / form.length)
      let note = stepNote(nearest + degree) - 12 * oct
      while (note > 127) note -= 12
      while (note < 0) note += 12
      return note
    })
    .sort((a, b) => a - b)
  if (form.length > 1 && p.order! >= 1 && p.order! <= 3) {
    const k = lap % form.length
    const pos =
      p.order === 1
        ? k
        : p.order === 2
          ? form.length - 1 - k
          : Math.abs(mod(lap + form.length - 1, 2 * form.length - 2) - form.length + 1)
    return [notes[pos]!]
  }
  return p.strum! < 0 ? notes.reverse() : notes
}
/** Reads the chord of one crossing after another, in the order of time. The held
 * keys change only where one goes down or up, and in between a chord depends on
 * little, so thousands of crossings share a few. */
function chordReader(p: Patch, s: Score) {
  const keys = p.follow ? [...(s.held ?? []), ...s.notes] : []
  const edges = [...new Set(keys.flatMap(n => [n.at, n.at + n.length]))].sort((a, b) => a - b)
  // Turns until every Play mode is back at its first tone, for chords of up to four.
  const cycle = 12
  let next = 0
  let held = harmony(p, s, -Infinity)
  let known = new Map<number, number[]>()
  return (at: number, base: number, lap: number) => {
    if (edges[next]! <= at) {
      while (edges[next]! <= at) next++
      held = harmony(p, s, at)
      known = new Map()
    }
    const key = base * cycle + (lap % cycle)
    const chord = known.get(key) ?? pitches(p, held, base, lap % cycle)
    known.set(key, chord)
    return chord
  }
}

/** Where a time lies in its pass, and how many passes later that is. */
function landing(time: number, length: number) {
  const due = roundTime(time)
  const age = Math.floor(due / length)
  return { at: age ? roundTime(due - age * length) : due, age }
}
/** `raw` is the crossing itself, `due` the grid line or the place before it that
 * it was pulled to, and `at` the same place inside the pass. */
type Crossing = {
  i: number
  lap: number
  raw: number
  due: number
  at: number
  velocity: number
  /** The pitch before it is fitted to the scale. */
  base: number
  chord: readonly number[]
}
const noTones: readonly number[] = []
/** Every time an active path passes the top mark. A note that falls on the end of
 * the pass opens the next one, and one that waits longer comes in a later pass. */
function crossings(p: Patch, s: Score, active: Path[]) {
  const grid = grids[p.grid!]!
  const amount = p.depth! * 0.01
  const pull = [amount, amount ** 2, 1 - (1 - amount) ** 2][p.curve!] ?? 0
  const list: Crossing[] = []
  for (const [position, path] of active.entries()) {
    // A turn that ends with the pass belongs to its start, unless the path
    // stands there already.
    const end = path.first ? s.length + 1e-9 : s.length - 1e-9
    for (let lap = 0; lap < noteLimit(s); lap++) {
      const raw = path.first + lap / path.rate
      if (raw >= end) break
      if (p.skip! && (lap + 1) % p.skip! === 0) continue
      const ceiling = Math.ceil(raw / grid - 1e-9) * grid
      let wait = (ceiling - raw) * pull
      if (p.curve === 3) {
        // Snap waits in proportion to the time since the last line. Early in a
        // step it hardly moves, and from there on it reaches the next line.
        const late = amount ** 2
        const left = Math.max(0, ceiling - raw)
        wait = late < 1 ? Math.min(left, (late * (grid - left)) / (1 - late)) : left
      }
      const due = roundTime(raw + wait)
      const { at } = landing(due, s.length)
      const carrier = active[mod(position + lap * p.stride!, active.length)]!
      const base = carrier.note + fold(p.drift! * lap, 12)
      const velocity = clamp(carrier.velocity + (Math.abs(at % 4) < 1e-8 ? p.accent! : 0), 1, 127)
      list.push({ i: path.i, lap, raw, due, at, velocity, base, chord: noTones })
    }
  }
  list.sort((a, b) => a.at - b.at || a.raw - b.raw || a.i - b.i)
  const chordOf = chordReader(p, s)
  for (const c of list) c.chord = chordOf(c.at, c.base, c.lap)
  return list.filter(c => c.chord.length)
}
/** When one tone of a chord is due. Strum spreads them over a part of a grid step. */
const toneAt = (p: Patch, c: Crossing, part: number) =>
  c.due + (Math.abs(p.strum!) * grids[p.grid!]! * part) / 100 / Math.max(1, c.chord.length - 1)
/** So many of a list, taken evenly from its start to its end. */
const spread = <T>(list: T[], room: number) =>
  list.length <= room ? list : series(room).map(i => list[Math.floor((i * list.length) / room)]!)
type Tone = Hit & { lane: number }
/** The notes of these crossings, with the crossings that they come from. `late`
 * has the ages of the notes that this pass is too early for. A pass has room for
 * as many notes as the host takes. When there are more, each bar gets the same
 * room, and what stays is spread over the bar. */
function scoreNotes(p: Patch, s: Score, list: Crossing[], late: readonly number[]) {
  const all = voiced(p, s, list, late, Infinity)
  if (all) return all
  const room = noteLimit({})
  const bars = series(s.bars ?? 1).map((): Crossing[] => [])
  for (const c of list) bars[barAt(s, c.at)]!.push(c)
  // Objects can share a key. Four for each place are enough to choose from, where
  // the densest patches have twelve and take several times as long.
  const some = bars.flatMap(crossed => spread(crossed, 4 * room))
  return voiced(p, s, some, late, room)!
}
function voiced(p: Patch, s: Score, list: Crossing[], late: readonly number[], room: number) {
  const duration = grids[p.grid!]! * p.length! * 0.01
  const most = noteLimit(s)
  const left = series(s.bars ?? 1).map(() => room)
  // Each object owns its own note-offs. The MIDI scheduler gives even
  // simultaneous voices distinct handles. A DIN port sees one pair per
  // voice on the same channel and pitch, without those internal handles.
  const keyOf = (h: Tone) => (p.unison ? h.note : h.lane * 128 + h.note)
  // Both by the key and the number of the moment at which it goes down.
  const moments = new Map<number, number>()
  const sounding = new Map<number, Tone>()
  let crossed = list
  // Give each crossing one attack before allocating extra harmony voices.
  for (let part = 0; part < 4; part++) {
    const fresh = left.map((): { id: number; tone: Tone }[] => [])
    const heads = new Map<Crossing, Tone>()
    for (const c of crossed) {
      if (part >= c.chord.length) continue
      const { at, age } = landing(toneAt(p, c, part), s.length)
      if (late.includes(age)) continue
      const tone: Tone = {
        at,
        note: c.chord[part]!,
        velocity: clamp(c.velocity - part * p.fade!, 1, 127),
        length: Math.min(duration, (s.until || s.length) - at),
        lane: c.i,
      }
      if (!moments.has(at)) moments.set(at, moments.size)
      // There are 128 objects and 128 notes.
      const id = moments.get(at)! * 128 * 128 + keyOf(tone)
      const old = sounding.get(id)
      if (!part) heads.set(c, old ?? tone)
      if (old) {
        // The loudest one plays, and of equals the first object.
        if (tone.velocity > old.velocity || (tone.velocity === old.velocity && tone.lane < old.lane)) {
          old.velocity = tone.velocity
          old.lane = tone.lane
        }
        continue
      }
      sounding.set(id, tone)
      if (sounding.size > most && room === Infinity) return undefined
      fresh[barAt(s, at)]!.push({ id, tone })
    }
    if (room === Infinity) continue
    for (const [i, all] of fresh.entries()) {
      const kept = new Set(
        spread(
          all.sort((a, b) => a.tone.at - b.tone.at),
          left[i]!,
        ),
      )
      left[i]! -= kept.size
      for (const one of all) if (!kept.has(one)) sounding.delete(one.id)
    }
    // An object that has lost its first tone gets no others either.
    if (!part) {
      const stay = new Set(sounding.values())
      crossed = list.filter(c => stay.has(heads.get(c)!))
    }
  }
  const notes = [...sounding.values()]
  notes.sort((a, b) => a.at - b.at || a.lane - b.lane)
  const last = new Map<number, Hit>()
  for (const h of notes) {
    const old = last.get(keyOf(h))
    if (old && old.at + old.length > h.at) old.length = h.at - old.at
    last.set(keyOf(h), h)
  }
  return { notes, list: crossed }
}
function controls(p: Patch, s: Score, { paths, active, list, leads }: ReturnType<typeof schedule>) {
  // Incoming values own their ticks. A then B can each fill any unclaimed CC tick.
  const most = controlLimit(s)
  const out: Control[] = s.controls.slice(0, most)
  const seen = new Set(out.map(c => c.at + '/' + c.cc))
  for (const i of [0, 1]) {
    const cc = ccs[p['target' + i]!]!
    if (!cc) continue
    const source = p['source' + i]!
    const low = p['low' + i]!,
      high = p['high' + i]!
    function emit(at: number, amount: number) {
      const key = at + '/' + cc
      if (out.length === most || seen.has(key)) return
      seen.add(key)
      out.push({ at, cc, value: Math.round(low + clamp(amount, 0, 1) * (high - low)) })
    }
    if (source < 2) {
      for (const hit of leads) emit(hit.at, (source === 0 ? hit.velocity : hit.note) / 127)
    } else if (source < 5) {
      // Speed, delay and path index describe the pickup, before voicing and strum.
      for (const c of list) {
        const value =
          source === 2
            ? paths[c.i]!.rate / 1.75
            : source === 3
              ? (c.due - c.raw) / grids[p.grid!]!
              : c.i / Math.max(1, paths.length - 1)
        emit(c.at, value)
      }
    } else {
      const path = paths[p['track' + i]! - 1]
      if (!path || path.mute || (source === 7 && active.length < 2)) continue
      const next = active[(active.indexOf(path) + 1) % active.length]!
      for (let j = 0; j < s.length * 4 && j < most; j++) {
        const t = j / 4
        const a = angle(path, t)
        const wave = source === 5 ? Math.sin(a) : source === 6 ? Math.cos(a) : -Math.cos(a - angle(next, t))
        emit(t, (1 + wave) * 0.5)
      }
    }
  }
  return out.sort((a, b) => a.at - b.at)
}
/** The panel asks on every frame, and four bars of many paths take a while.
 * Keep the last few answers, by all that a crossing depends on. */
const turned = new Map<string, ReturnType<typeof turns>>()
const drawn = new Map<string, ReturnType<typeof schedule>>()
function remembered<T>(answers: Map<string, T>, key: string, make: () => T) {
  const found = answers.get(key) ?? make()
  answers.delete(key)
  answers.set(key, found)
  if (answers.size > 4) answers.delete(answers.keys().next().value!)
  return found
}
function view(p: Patch, s: TimedScore) {
  const held = p.follow ? [...(s.held ?? []), ...s.notes].map(n => [n.at, n.length, n.note]) : []
  const key = [s.length, s.bars, s.until, ...dials.map(d => p[d.key]), ...held.flat()].join()
  const all = remembered(turned, key, () => turns(p, s))
  // Without a count of the passes, a score is the first one or any later one.
  const strikes = s.strikes ?? [{ includes: (age: number) => !age || !s.first }]
  const late = all.ages.filter(age => !strikes.some(({ includes }) => includes(age)))
  return remembered(drawn, key + '/' + late, () => schedule(p, s, all, late))
}
function turns(p: Patch, s: Score) {
  const paths = series(p.objects!).map(i => orbit(p, i, s))
  const active = paths.filter(path => !path.mute)
  const all = crossings(p, s, active)
  const ages = new Set<number>()
  for (const c of all) {
    // When even the last tone is in time, so are the others.
    if (toneAt(p, c, c.chord.length - 1) < s.length - 1) ages.add(0)
    else for (const part of c.chord.keys()) ages.add(landing(toneAt(p, c, part), s.length).age)
  }
  return { paths, active, all, ages: [...ages] }
}
function schedule(p: Patch, s: Score, { paths, active, all }: ReturnType<typeof turns>, late: number[]) {
  const due = late.length ? all.filter(c => !late.includes(landing(c.due, s.length).age)) : all
  const { notes, list } = scoreNotes(p, s, due, late)
  // A CC can carry only one value per onset. Follow the strongest retained
  // note for both sends and the display, keeping attack order on equal velocity.
  const leads: Hit[] = []
  for (const hit of notes) {
    const last = leads.at(-1)
    if (!last || last.at !== hit.at) leads.push(hit)
    else if (hit.velocity > last.velocity) leads[leads.length - 1] = hit
  }
  return { paths, active, list, notes, leads }
}

function setRow(field: string, ...values: number[]): Patch {
  return Object.fromEntries(values.map((value, i) => [field + i, value]))
}
const neutral = { spiral: 0, span: 12, shift: 0, pitch: 60, scale: 0, depth: 0, tonic: 0, bias: 0 }
const tides = { target0: 13, source0: 6, track0: 1, target1: 1, source1: 7, track1: 3 }
/** What a program has unless it says otherwise: speed, pitch and velocity step from
 * each path to the next, and paths that meet on a pitch share one MIDI key. */
const stepping: Patch = { ladder: 0, fit: 0, unison: 1, velocity: 91 }
/** One slope over a set that starts together, on the original's rules. */
const procession = { ladder: 1, fit: 1, fan: 0, launch: 0, curve: 3, length: 95, fade: 0, stride: 0 }
const programs: Device['presets'] = [
  { name: 'Sun Dial', patch: {} },
  { name: 'Meridian', patch: { ...neutral, objects: 4, fan: -90, step: 4 } },
  {
    name: 'Bright Relay',
    patch: {
      ...neutral,
      objects: 8,
      fan: -45,
      step: 2,
      stride: 3,
      scale: 5,
      tonic: 7,
      cycle: 1,
      length: 54,
      velocity: 85,
    },
  },
  {
    name: 'Barycentre',
    patch: {
      objects: 3,
      launch: 0,
      fan: 0,
      spin1: 1,
      gear1: 8,
      gear2: 6,
      spiral: 0,
      span: 12,
      shift: -7,
      step: 7,
      pitch: 55,
      range: 16,
      chord: 1,
      scale: 8,
      depth: 100,
      grid: 5,
    },
  },
  {
    name: 'Opal Transit',
    patch: {
      ...tides,
      objects: 5,
      spin2: 1,
      spin4: 1,
      scale: 6,
      tonic: 9,
      chord: 2,
      order: 4,
      strum: -28,
      cycle: 3,
      depth: 26,
      grid: 6,
    },
  },
  {
    name: 'Anvil Waltz',
    patch: {
      ...neutral,
      objects: 6,
      fan: -60,
      cycle: 1,
      depth: 100,
      accent: 21,
      range: 32,
      bias: 12,
      rise: 23,
      step: 7,
      shift: -6,
      scale: 7,
      tonic: 5,
      gear2: 4,
      gear4: 8,
      grid: 4,
    },
  },
  {
    name: 'Cloud Atlas',
    patch: {
      ...tides,
      objects: 4,
      spiral: 63,
      tilt: 43,
      wrap: 11,
      spin1: 1,
      launch: 0,
      cycle: 4,
      scale: 5,
      tonic: 6,
      chord: 3,
      order: 4,
      strum: 36,
      length: 186,
      depth: 0,
      grid: 7,
      velocity: 68,
      range: 15,
      pitch: 52,
    },
  },
  {
    name: 'Rain Dial',
    patch: {
      objects: 12,
      cycle: 2,
      grid: 1,
      depth: 61,
      spiral: 69,
      tilt: 37,
      wrap: -8,
      pitch: 73,
      span: 20,
      shift: -13,
      step: 9,
      scale: 9,
      tonic: 4,
      velocity: 75,
      range: 32,
      bias: 23,
      rise: -17,
      stride: 3,
      skip: 4,
    },
  },
  {
    name: 'Resonant Pair',
    patch: {
      ...neutral,
      ...tides,
      objects: 2,
      spin1: 1,
      gear1: 7,
      phase1: 41,
      fan: 0,
      step: 7,
      chord: 5,
      cycle: 0,
      grid: 4,
      drift: 2,
      length: 129,
      target1: 3,
      track1: 1,
    },
  },
  {
    name: 'Clockglass',
    patch: {
      ...neutral,
      objects: 9,
      step: 5,
      span: 15,
      fan: -40,
      gear2: 6,
      gear5: 6,
      gear8: 6,
      grid: 2,
      depth: 100,
      length: 81,
      chord: 1,
      order: 1,
      scale: 2,
      tonic: 4,
      stride: -2,
      cycle: 2,
    },
  },
  {
    name: 'Horizon Choir',
    patch: {
      objects: 3,
      cycle: 4,
      grid: 9,
      fan: -120,
      scale: 1,
      follow: 2,
      depth: 100,
      chord: 2,
      order: 4,
      strum: 7,
      velocity: 73,
      range: 20,
      length: 152,
      spiral: 15,
      tilt: 10,
      wrap: 0,
    },
  },
  {
    name: 'Solar Steps',
    patch: {
      ...neutral,
      objects: 7,
      fan: -53,
      cycle: 0,
      scale: 3,
      follow: 1,
      stride: 3,
      step: 3,
      chord: 3,
      order: 3,
      accent: 23,
      grid: 3,
      depth: 100,
      length: 66,
      range: 36,
      target0: 1,
      source0: 0,
      high0: 68,
    },
  },
  {
    name: 'Eccentric Moons',
    patch: {
      ...setRow('gear', 2, 4, 5, 6, 7, 8),
      ...setRow('spin', 0, 1, 0, 1, 0, 1),
      objects: 6,
      fan: -70,
      spiral: 12,
      tilt: -9,
      wrap: 2,
      scale: 12,
      pitch: 59,
      shift: -11,
      step: 8,
      cycle: 2,
      depth: 0,
      drift: -2,
      range: 22,
      chord: 4,
      order: 2,
    },
  },
  {
    name: 'Small Hours',
    patch: {
      objects: 4,
      tonic: 8,
      scale: 13,
      mask: 1189,
      cycle: 2,
      length: 218,
      grid: 5,
      depth: 44,
      curve: 1,
      pitch: 51,
      span: 10,
      step: 4,
      shift: -3,
      chord: 6,
      strum: -46,
      fade: 14,
      velocity: 69,
    },
  },
  {
    name: 'Tidal Lock',
    patch: {
      ...tides,
      ...neutral,
      objects: 5,
      fan: 0,
      cycle: 0,
      scale: 8,
      step: 5,
      shift: -10,
      spin1: 1,
      gear1: 4,
      gear3: 7,
      depth: 100,
      grid: 7,
      skip: 3,
      length: 145,
      drift: 1,
    },
  },
  {
    name: 'Asterism',
    patch: {
      objects: 11,
      grid: 0,
      cycle: 1,
      fan: -33,
      spiral: 59,
      tilt: 72,
      wrap: 23,
      depth: 61,
      curve: 2,
      pitch: 67,
      scale: 11,
      tonic: 5,
      step: 7,
      shift: -10,
      span: 18,
      stride: 4,
      velocity: 100,
      rise: -17,
      range: 22,
      accent: 18,
    },
  },
  {
    name: 'Cinder Rings',
    patch: {
      objects: 6,
      cycle: 1,
      fan: -60,
      scale: 2,
      tonic: 3,
      pitch: 40,
      span: 8,
      step: 5,
      shift: -3,
      note2: 12,
      note4: 12,
      depth: 100,
      grid: 4,
      velocity: 98,
      range: 20,
      force4: -12,
      accent: 8,
      chord: 1,
      order: 1,
    },
  },
  {
    name: 'Copper Tide',
    patch: {
      ...tides,
      objects: 8,
      cycle: 2,
      fan: -132,
      spiral: 41,
      tilt: -35,
      wrap: 29,
      depth: 45,
      grid: 5,
      curve: 2,
      pitch: 58,
      span: 18,
      step: 11,
      scale: 10,
      shift: -6,
      spin3: 1,
      spin5: 1,
      invert: 1,
      chord: 2,
      order: 3,
      drift: 2,
      stride: -3,
    },
  },
]

programs.push(
  {
    name: 'Small Procession',
    patch: {
      ...procession,
      objects: 9,
      cycle: 2,
      depth: 100,
      unison: 0,
      allStep: 24,
      allSpiral: 40,
      scale: 14,
      tonic: 4,
      pitch: 55,
      span: 14,
      velocity: 80,
      range: 34,
    },
  },
  {
    name: 'Herring Shoal',
    patch: {
      ...procession,
      repeats: 3,
      objects: 40,
      cycle: 6,
      grid: 7,
      depth: 100,
      allSpiral: 62,
      allStep: 24,
      scale: 9,
      pitch: 64,
      span: 22,
      velocity: 62,
      range: 34,
    },
  },
  {
    name: 'Long Exposure',
    patch: {
      ...procession,
      repeats: 4,
      objects: 48,
      cycle: 6,
      depth: 88,
      allSpiral: 80,
      allStep: 34,
      allRise: -30,
      scale: 15,
      tonic: 0,
      pitch: 60,
      span: 28,
      velocity: 64,
      range: 40,
    },
  },
)
const presets = programs.map(({ name, patch }) => ({
  name,
  patch: { ...stepping, ...patch },
}))

const dust = series(137).map(i => ({
  x: mod(Math.sin(i * 739) * 3034, 400),
  y: mod(Math.cos(i * 1081) * 7886, 400),
  r: 0.4 + mod(i * 37, 13) * 0.08,
}))
const radius = (i: number, count: number) => 54 + (107 * (i + 0.5)) / count
function point(r: number, a: number) {
  return { x: 200 + Math.sin(a) * r, y: 200 - Math.cos(a) * r }
}
function noteName(n: number) {
  return names[mod(n, 12)]! + String(Math.floor(n / 12) - 1)
}
function face(f: Face) {
  const { patch: p, html, svg, change } = f
  const { paths, active, list, notes, leads } = view(p, f)
  const now = clamp(f.tick, 0, f.length)
  const step = grids[p.grid!]!
  // The strip shows the bar that plays.
  const bar = barOf(f)
  const from = Math.min((f.bars ?? 1) - 1, Math.floor(now / bar + 1e-9)) * bar
  const across = (at: number) => (480 * (at - from)) / bar
  const hot = new Set(list.filter(c => c.at <= now && c.at + 0.33 > now).map(c => c.i))
  function put(key: string, value: number) {
    change({ [key]: value })
  }
  function unavailable(key: string, value: number) {
    // The longest run has 16 bars.
    if (key === 'cycle') return period(value, bar) > (16 * bar * p.speed!) / 100
    if (key.startsWith('track')) return !paths[value - 1] || paths[value - 1]!.mute
    if (key.startsWith('source')) return (value === 7 && active.length < 2) || (value >= 5 && !active.length)
    return false
  }
  function select(key: string, label = '') {
    const field = fields.get(key)!
    const off = field.shown?.(p) === false
    const distance = key.startsWith('source') && p[key] === 7 && active.length < 2
    const rows = series(field.max - field.min + 1).map(i => ({
      id: String(i + field.min),
      label: field.choices?.[i] ?? String(i + field.min),
      blocked: unavailable(key, i + field.min),
    }))
    const hint = distance ? field.label + '. Distance needs two active paths' : undefined
    return html`<label class="ol-choice">${label ? html`<span>${label}</span>` : null}${rowMenu(
      html,
      { label: field.label, hint, disabled: off },
      rows,
      String(p[key]),
      id => put(key, Number(id)),
    )}</label>`
  }
  function dial(key: string, label: string) {
    const field = fields.get(key)!,
      v = p[key]!
    const unit = field.unit === '°' ? '°' : field.unit === '%' ? '%' : ''
    return html`<label class="ol-dial" title=${field.label + ' · ' + v + (field.unit ?? '')}>
      <span>${label}</span>
      <i style=${'--ol-angle:' + (-142 + ((v - field.min) * 284) / (field.max - field.min)) + 'deg'}></i>
      <b>${v > 0 && field.min < 0 ? '+' : ''}${v}${unit}</b>
      <input ?disabled=${field.shown?.(p) === false} aria-label=${field.label} type="range" min=${field.min} max=${field.max} step=${field.step} .value=${String(v)}
        @input=${(event: Event) => put(key, (event.target as HTMLInputElement).valueAsNumber)}>
    </label>`
  }
  // Each ladder has dials of its own. Show those of the one in use.
  const rung = (key: string, label: string) =>
    dial(p.ladder ? 'all' + key[0]!.toUpperCase() + key.slice(1) : key, label)
  function trim(key: string, value: string) {
    const field = fields.get(key)!
    const off = field.shown?.(p) === false
    return html`<label class="ol-trim" title=${field.label + ' · ' + p[key]}>
      <b>${value}</b>
      <input type="range" ?disabled=${off} aria-label=${field.label} min=${field.min} max=${field.max} step="1" .value=${String(p[key])}
        @input=${(event: Event) => put(key, (event.target as HTMLInputElement).valueAsNumber)}>
    </label>`
  }
  function paint(event: PointerEvent) {
    const target = event.currentTarget as SVGSVGElement
    const down = event.type === 'pointerdown'
    if (!event.isPrimary || (!down && !target.hasPointerCapture(event.pointerId))) return
    const rect = target.getBoundingClientRect()
    const x = (400 * (event.clientX - rect.left)) / rect.width - 200
    const y = (400 * (event.clientY - rect.top)) / rect.height - 200
    if (down) {
      const r = Math.hypot(x, y)
      if (r < 48 || r > 170) return
      const lane = clamp(Math.floor(((r - 54) * paths.length) / 107), 0, paths.length - 1)
      target.dataset.orbit = String(lane)
      target.setPointerCapture(event.pointerId)
    }
    const path = paths[Number(target.dataset.orbit)]
    if (!path || path.i >= tuned) return
    const tick = Math.max(0, f.now?.() ?? now)
    const value = Math.round(
      360 * (Math.atan2(x, -y) / turn - (path.mute ? 0 : path.sign * path.rate * tick)),
    )
    put('phase' + path.i, mod(value - p.launch! - path.i * p.fan! + 180, 360) - 180)
  }
  function ring(path: Path) {
    const r = radius(path.i, paths.length)
    const a = angle(path, now)
    const position = point(r, a)
    const label = point(r, a + (0.18 * path.sign * 108) / r)
    const fired = hot.has(path.i)
    const color = path.sign > 0 ? '#ffd997' : '#8beddd'
    // Rings of a large set touch each other. Draw the planets alone.
    if (paths.length > tuned)
      return svg`<circle cx=${position.x} cy=${position.y} r=${(fired ? 3.4 : 1.8) + path.velocity / 96} fill=${fired ? '#fff6dd' : color} opacity=${path.mute ? 0.3 : fired ? 1 : 0.72}/>`
    const size = 4.3 + path.velocity / 48
    const trail = series(22)
      .map(j => {
        const spot = point(r, a - j * 0.035 * path.sign)
        return (j ? 'L' : 'M') + spot.x + ' ' + spot.y
      })
      .join(' ')
    return svg`<g opacity=${path.mute ? 0.32 : 1}>
      <circle cx="200" cy="200" r=${r} stroke=${fired ? color : '#a3956c'} stroke-opacity=${fired ? 0.86 : 0.5} stroke-width="1" fill="none"/>
      <path d=${trail} fill="none" stroke=${color} opacity=".34" stroke-width="2" stroke-linecap="round"/>
      <text x=${label.x} y=${label.y + 3.5} font-family="monospace" font-size="11" font-weight="bold" text-anchor="middle" stroke="#0d201f" stroke-width="3" paint-order="stroke" fill=${color}>${path.i + 1}</text>
      <g transform=${'translate(' + position.x + ' ' + position.y + ')'}>
        <circle r=${size * 2.5} fill=${color} opacity=${fired ? 0.26 : 0.06}/>
        <circle r=${size + 1} fill="#130f0b" cy="2"/>
        <circle r=${size} fill=${path.sign > 0 ? '#a06125' : '#217974'} stroke=${color} stroke-width="1.5"/>
        <circle r=${size * 0.73} fill=${color} cx="-1.2" cy="-1.5"/>
        <circle r=${size * 0.25} fill="#fff" cx="-2" cy="-2.4"/>
        ${path.i % 3 === 2 ? svg`<ellipse rx=${size * 1.8} ry=${size * 0.52} fill="none" stroke=${color} stroke-width="1.3" transform="rotate(-22)"/>` : null}
      </g>
    </g>`
  }
  const selected = degrees(p)
  const clock = series(Math.ceil(bar / step) + 1)
    .map(i => across((Math.floor(from / step + 1e-9) + i) * step))
    .filter(x => x > -1e-6 && x < 480)
  const pressed = (i: number) => !!selected.includes(mod(i - p.tonic!, 12))
  const mask = selected.reduce((m, k) => m | (1 << k), 0)
  const last = leads.findLast(hit => hit.at <= now)
  const lastNote = last ? noteName(last.note) : '—'
  const adjust = (i: number) => change({ scale: custom, mask: mask ^ (1 << mod(i - p.tonic!, 12)) })
  function control(i: number) {
    const pathSource = p['source' + i]! >= 5
    return html`<div class="ol-port"><b>${i ? 'B' : 'A'}</b>
      ${select('target' + i)}${select('source' + i)}
      <div class="ol-limits">
        ${pathSource ? select('track' + i, 'Path') : null}
        ${trim('low' + i, 'Lo ' + p['low' + i]!)}${trim('high' + i, 'Hi ' + p['high' + i]!)}
      </div>
    </div>`
  }
  return html`<style>
    .ol-machine{--gold:#ffd692;--aqua:#8ef6e4;--plate:repeating-linear-gradient(0deg,#b7946911 0 1px,transparent 1px 3px),linear-gradient(135deg,#cc9b5f24,transparent 42%),linear-gradient(#423729,#2e271f 45%,#251f19);
      container-type:inline-size;position:relative;display:grid;gap:6px;grid-template-columns:minmax(0,1fr);color:#fff0d8;
      padding:7px;background:linear-gradient(115deg,#684e31,#1a160e 20%,#382f21 66%,#6d5338);border:1px solid #b38e58;box-shadow:inset 0 0 0 2px #26190e,inset 0 0 0 3px #856944,0 4px 9px #0009;border-radius:8px;font:600 11px/1.22 Arial,sans-serif}
    .ol-machine *{min-width:0;box-sizing:border-box}
    .ol-machine .ol-panel{background:var(--plate);border-radius:4px;box-shadow:inset 0 1px #b59972,0 1px 2px #080906,inset 0 0 0 1px #584734;padding:8px}
    .ol-machine .ol-head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;padding-block:3px 5px;color:#f3dcb8;text-transform:uppercase;font-size:10px;letter-spacing:.12em}
    .ol-machine .ol-head strong{font:700 14px/1.1 Georgia,serif;letter-spacing:.09em;color:var(--gold);text-shadow:0 1px 2px #140c08}
    .ol-machine .ol-gem{flex:none;width:12px;height:12px;background:linear-gradient(140deg,transparent 40%,#422810 42% 54%,#f0d494 55% 58%,transparent 59%),radial-gradient(circle at 40% 30%,#efdcad,#aa7542 50%,#594022);border-radius:50%;box-shadow:0 -1px 2px #090501,0 1px 1px #c8ac7c}
    .ol-machine :is(button, music-key),.ol-machine :is(select, music-dropdown){font:bold 12px/1.2 monospace;text-align:center;color:var(--gold);background:#151711;border:1px solid #100d09;box-shadow:0 1px #946f45,inset 0 2px 3px #080905;border-radius:3px;min-height:30px;padding:2px 4px;max-width:100%}
    .ol-machine :is(select, music-dropdown){width:100%}
    .ol-machine :is(button, music-key):hover,.ol-machine :is(select, music-dropdown):hover{border-color:var(--aqua)}
    .ol-machine label:has(:is(select, music-dropdown):disabled){opacity:.45}
    .ol-machine .ol-choice,.ol-machine .ol-dial,.ol-machine .ol-trim{display:grid;align-items:center;text-align:center;gap:4px}
    .ol-machine .ol-choice span,.ol-machine .ol-dial span{color:#f7e7cf;text-shadow:0 1px #000}
    .ol-machine .ol-dial{position:relative;justify-items:center;padding-block:3px;cursor:ew-resize}
    .ol-machine .ol-dial i{display:block;position:relative;width:31px;height:31px;margin:3px;border-radius:50%;
      background:radial-gradient(circle at 47% 44%,#6b502f 0,#352619 46%,#231a0e 52%,transparent 54%),conic-gradient(#ecd197,#855c30,#e5be7e,#a9773f,#ffe8b7,#986537,#edd096);
      box-shadow:0 0 0 1px #181109,0 3px 4px 1px #0e0a04}
    .ol-machine .ol-dial i:before{content:'';position:absolute;inset:-5px;border-radius:50%;background:repeating-conic-gradient(from -140deg,#ddc39b 0 2deg,transparent 2deg 20deg);mask:radial-gradient(transparent 59%,black 62%)}
    .ol-machine .ol-dial i:after{content:'';position:absolute;bottom:50%;left:calc(50% - 1px);width:2px;height:14px;transform-origin:50% 100%;transform:rotate(var(--ol-angle));background:#ffe8bf;box-shadow:0 0 3px #eda655}
    .ol-machine .ol-dial input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:ew-resize;touch-action:pan-y}
    .ol-machine .ol-dial:hover i{box-shadow:0 0 6px var(--gold)}
    .ol-machine .ol-dial:focus-within{outline:2px solid var(--aqua);border-radius:3px}
    .ol-machine .ol-dial b,.ol-machine .ol-trim b{font:700 12px/1 monospace;color:var(--gold)}
    .ol-machine .ol-trim{gap:0}
    .ol-machine .ol-trim input{width:100%;height:20px;margin:0;accent-color:#edbd75;cursor:ew-resize}
    .ol-machine .ol-crown{display:grid;align-items:center;gap:6px;grid-template-columns:repeat(4,minmax(0,1fr)) repeat(5,minmax(0,.75fr))}
    .ol-machine .ol-deck{display:grid;grid-template-columns:minmax(0,1.08fr) minmax(0,1fr);align-items:start;gap:6px}
    .ol-machine .ol-column{display:grid;gap:6px;grid-template-columns:minmax(0,1fr)}
    .ol-machine .ol-sky{position:relative;display:grid;justify-items:center;isolation:isolate;overflow:hidden;background:radial-gradient(ellipse at 50% 50%,#19171122,#191a15c9 68%),var(--cascade) center 55%/cover;border:1px solid #231e14;box-shadow:inset 0 0 24px #100c07;border-radius:5px;padding:5px}
    .ol-machine .ol-globe{width:min(100%,455px);aspect-ratio:1;border-radius:50%;position:relative;overflow:hidden;
      background:radial-gradient(circle,#10191442 0 10%,#153033e8 23%,#081415f0 58%,#183132 63%,#10160f 65%,transparent 66%),conic-gradient(#ecca91,#7f5022,#eec47c,#f9e7bd,#946537,#dbb87e,#6b4525,#ecca91);box-shadow:0 5px 12px #0b0806,0 0 0 1px #18130b,inset 0 0 2px 2px #ffdd96}
    .ol-machine .ol-globe svg{position:absolute;inset:0;width:100%;height:100%;touch-action:none;cursor:crosshair}
    .ol-machine .ol-globe:after{content:'';pointer-events:none;position:absolute;inset:5%;border-radius:50%;background:linear-gradient(146deg,#fff3cb26,transparent 36% 63%,#04130f3d);box-shadow:inset 0 0 13px #070b06}
    .ol-machine .ol-screen{display:flex;gap:9px;align-items:center;justify-content:space-around;padding:6px;background:linear-gradient(#0b150f,#15221d);color:#b9d2c4;font:700 11px/1.3 monospace;border:1px solid #0a0905;border-radius:3px;box-shadow:inset 0 1px 4px #0008,0 1px #896c44}
    .ol-machine .ol-screen b{color:var(--aqua);font-size:14px;text-shadow:0 0 5px #75e2c066}
    .ol-machine .ol-tracks{display:grid;grid-template-columns:22px 42px 1fr .9fr 1fr 1fr;align-items:center;gap:4px;padding:3px 0;border-top:1px solid #15110b;box-shadow:inset 0 1px #ffe4ae22;text-align:center}
    .ol-machine .ol-tracks small{font-size:10px;color:#e3c59a}
    .ol-machine .ol-tracks :is(button, music-key){font-size:11px;color:var(--gold);background:linear-gradient(#51432c,#35281b);box-shadow:inset 0 1px #947554,0 1px #1a150d}
    .ol-machine .ol-tracks :is(button, music-key)[data-spin="1"]{color:var(--aqua)}
    .ol-machine .ol-tracks :is(button, music-key)[data-spin="2"]{background:#211d16;color:#dbc6ab}
    .ol-machine .ol-tracks :is(select, music-dropdown){padding:1px;font-size:11px}
    .ol-machine .ol-tracks .ol-active{border-radius:50%;color:#302012;background:var(--gold);box-shadow:0 0 8px #ffc361b0}
    .ol-machine .ol-tracks code{display:inline-grid;place-items:center;aspect-ratio:1;font:bold 11px monospace}
    .ol-machine .ol-matrix{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;align-items:center}
    .ol-machine .ol-axis{display:grid;grid-template-columns:56px repeat(4,minmax(0,1fr));gap:3px;border-bottom:1px solid #17120c;align-items:center}
    .ol-machine .ol-axis>strong{font:700 12px Georgia,serif;color:#e3bf84}
    .ol-machine .ol-harmony{display:grid;grid-template-columns:.75fr 1.4fr 1.35fr 1fr;gap:6px}
    .ol-machine .ol-head .ol-choice{letter-spacing:0;text-transform:none}
    .ol-machine .ol-keyboard{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:2px;padding-block:8px}
    .ol-machine .ol-keyboard :is(button, music-key){font-size:11px;min-height:33px;color:#352b17;background:linear-gradient(#b99d73,#f1dcac);box-shadow:inset 0 -3px #8a6b3b;padding:0}
    .ol-machine .ol-keyboard :is(button, music-key)[data-dark="true"]{color:#f7ebd6;background:linear-gradient(#373328,#130f0a);box-shadow:inset 0 -3px #0e0a07}
    .ol-machine .ol-keyboard :is(button, music-key)[aria-pressed=true]{color:#0b2a27;background:linear-gradient(#bcf9e9,#6ed9c2);box-shadow:inset 0 -3px #3d917e,0 0 5px #b8fdd969}
    .ol-machine .ol-port{display:grid;align-items:center;gap:6px;grid-template-columns:18px minmax(66px,1fr) minmax(80px,1.4fr) minmax(147px,3fr);padding:4px 0}
    .ol-machine .ol-limits{display:grid;align-items:center;gap:6px;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr)}
    .ol-machine .ol-port>b{font:bold 15px Georgia,serif;color:var(--gold)}
    .ol-machine .ol-strip{display:block;width:100%;height:84px;border:1px solid #080a05;border-radius:4px;background:#0b1715;box-shadow:0 1px #968365}
    @container(max-width:725px){
      .ol-machine .ol-deck{grid-template-columns:minmax(0,1fr)}
      .ol-machine .ol-crown{grid-template-columns:repeat(4,minmax(0,1fr))}
    }
    @container(max-width:440px){
      .ol-machine .ol-port{grid-template-columns:18px 1fr 1.25fr;padding:7px 0}
      .ol-machine .ol-port + .ol-port{border-top:1px solid #856944}
      .ol-machine .ol-limits{grid-column:1/-1}
      .ol-machine .ol-limits input{height:30px}
    }
    @container(max-width:380px){
      .ol-machine .ol-crown .ol-choice{grid-column:span 2}
      .ol-machine .ol-harmony{grid-template-columns:1fr 1.65fr}
      .ol-machine .ol-matrix .ol-choice{grid-column:span 2}
      .ol-machine .ol-matrix .ol-dial{grid-column:span 2}
      .ol-machine .ol-panel{padding:5px}
      .ol-machine .ol-keyboard{grid-template-columns:repeat(6,minmax(0,1fr))}
      .ol-machine .ol-choice :is(select, music-dropdown){font-size:11px;padding-inline:0}
      .ol-machine .ol-tracks{grid-template-columns:17px 34px 1fr 44px 1fr 1fr;gap:2px}
      .ol-machine .ol-axis{grid-template-columns:38px repeat(4,minmax(0,1fr))}
      .ol-machine .ol-dial i{width:26px;height:26px}
      .ol-machine .ol-dial i:after{height:12px}
      .ol-machine .ol-trim b{font-size:10px}
    }
    @media(forced-colors:active){
      .ol-machine .ol-dial input{position:static;opacity:1}
      .ol-machine .ol-dial i{display:none}
      .ol-machine :is(button, music-key)[aria-pressed=true]{outline:2px solid Highlight;outline-offset:-3px}
    }
  </style>
    <div class="ol-machine">
      <div class="ol-panel">
        <div class="ol-head"><i class="ol-gem"></i><strong>Orbital clock</strong><span>${f.tempo} BPM</span><i class="ol-gem"></i></div>
        <div class="ol-crown">
         ${select(patternRun.key, patternRun.label)}${select('cycle', 'Period')}${select('grid', 'Quant')}${select('curve', 'Curve')}
         ${dial('objects', 'Objects')}${dial('depth', 'Depth')}${dial('length', 'Gate')}${dial('fan', 'Spacing')}${dial('launch', 'Launch')}
        </div>
      </div>
      <div class="ol-deck">
        <div class="ol-column">
          <div class="ol-sky">
            <div class="ol-globe">
             <svg viewBox="0 0 400 400" role="img" aria-label="Orbital clock. Drag a ring to position its marker. Phase sliders below."
              @pointerdown=${paint} @pointermove=${paint}>
               <circle cx="200" cy="200" r="195" stroke="#54320d" stroke-width="1.8" fill="none"/>
               <circle cx="200" cy="200" r="178" stroke="#e7c081" stroke-width="3" fill="none"/>
               <circle cx="200" cy="200" r="174" stroke="#3d2912" stroke-width="2" fill="none"/>
               ${dust.map(star => (Math.hypot(star.x - 200, star.y - 200) < 168 ? svg`<circle cx=${star.x} cy=${star.y} r=${star.r} fill="#ffeac6" opacity=".8"/>` : null))}
               ${series(120).map(i => svg`<path d=${i % 10 === 0 ? 'M200 6v14' : i % 5 === 0 ? 'M200 7v9' : 'M200 7v5'} transform=${'rotate(' + i * 3 + ' 200 200)'} stroke="#4a2b0d" stroke-width=${i % 10 === 0 ? 2 : 1}/>`)}
               ${series(12).map(i => {
                 const a = (i * turn) / 12,
                   mark = point(166, a),
                   inset = point(54, a)
                 return svg`<path d=${'M' + mark.x + ' ' + mark.y + ' L' + inset.x + ' ' + inset.y} stroke="#bdb899" stroke-width=".6" stroke-opacity=".39" stroke-dasharray="2 4"/>
                  <circle cx=${mark.x} cy=${mark.y} r=${i % 3 === 0 ? 3.5 : 1.6} fill="#f6d59d"/>`
               })}
               <path d="M200 18V149" stroke="#ffce75" stroke-width="2"/>
               <path d="M190 16h20l-10 21z" fill="#ffc167" stroke="#50310e" stroke-width="2"/>
               <circle cx="200" cy="200" r="48" fill="#0c342e" fill-opacity=".62" stroke="#dfb472" stroke-width="3"/>
               <circle cx="200" cy="200" r="44" stroke="#ffe3ac" stroke-width="1" fill="none"/>
               <g fill="none" stroke-linecap="round" stroke="#e6c791">
                ${series(7).map(i => svg`<path d=${'M' + (175 + i * 4) + ' ' + (178 - i) + 'q 14 0 14 ' + (12 + i) + 'v14q 0 11 ' + (i * 0.7 + 5) + ' 11'} stroke-width="1.7"/>`)}
                <path d="M174 215q4-5 9 0t9 0t9 0t9 0t9 0t9 0M179 222q4-5 9 0t9 0t9 0t9 0t9 0" stroke-width="1.5"/>
               </g>
               ${paths.map(ring)}
             </svg>
            </div>
          </div>
          <div class="ol-screen"><span>NOTE <b>${lastNote}</b></span><span>VEL <b>${last?.velocity ?? 0}</b></span><span>OUT <b>${notes.length}</b></span></div>
          <div class="ol-panel">
            <div class="ol-head"><strong>Pickup</strong>${select('unison', 'Unisons')}</div>
            <svg class="ol-strip" viewBox="0 0 480 90" preserveAspectRatio="none" role="img" aria-label="Crossings and grid delay by path">
              ${clock.map(x => svg`<path d=${'M' + x + ' 0v90'} stroke="#31554d" stroke-width="1"/>`)}
              ${list.map(c => {
                if (c.at < from || c.at >= from + bar) return null
                const start = across(c.raw + c.at - c.due),
                  stop = across(c.at),
                  y = 5 + (80 * (c.i + 0.5)) / paths.length
                return svg`<path d=${'M' + start + ' ' + y + 'H' + stop} stroke="#d5a363" stroke-width="1.5"/>
                  <circle cx=${start} cy=${y} r="2" fill="#f6d097"/>
                  <rect x=${stop - 1} y=${y - 3.4} width="3" height="6.8" fill="#92f7df"/>`
              })}
              <path d=${'M' + across(now) + ' 0v90'} stroke="#fff9dc" stroke-width="1.8"/>
            </svg>
          </div>
          <div class="ol-panel">
            <div class="ol-head"><strong>Harmony</strong><span>${names[p.tonic!]}</span></div>
            <div class="ol-harmony">${select('tonic', 'Root')}${select('scale', 'Scale')}${select('follow', 'Input')}${select('fit', 'Fit')}</div>
            <div class="ol-keyboard">${names.map((name, i) =>
              keyButton(
                html,
                {
                  label: 'Scale key ' + name,
                  pressed: pressed(i),
                  data: { dark: String(name.length > 1) },
                },
                name,
                () => adjust(i),
              ),
            )}</div>
            <div class="ol-matrix">${select('chord', 'Voicing')}${select('order', 'Play')}${dial('invert', 'Invert')}${dial('strum', 'Strum')}</div>
          </div>
        </div>
        <div class="ol-column">
          <div class="ol-panel">
            <div class="ol-head"><strong>Distribution</strong>${select('ladder', 'Ladder')}</div>
            <div class="ol-axis"><strong>Rate</strong>${dial('speed', 'Speed')}${rung('spiral', 'Spread')}${rung('tilt', 'Step')}${rung('wrap', 'Shift')}</div>
            <div class="ol-axis"><strong>Pitch</strong>${dial('pitch', 'Center')}${dial('span', 'Spread')}${rung('step', 'Step')}${rung('shift', 'Shift')}</div>
            <div class="ol-axis"><strong>Vel.</strong>${dial('velocity', 'Center')}${dial('range', 'Spread')}${rung('rise', 'Step')}${rung('bias', 'Shift')}</div>
          </div>
          <div class="ol-panel">
            <div class="ol-head"><strong>Orbit paths</strong>${select('stride', 'Stride')}</div>
            <div class="ol-tracks"><small>#</small><small>Spin</small><small>Phase</small><small>Ratio</small><small>Pitch</small><small>Vel.</small></div>
            ${paths.slice(0, tuned).map(path => {
              const i = path.i
              const spin = p['spin' + i]!
              const shown = pitches(p, harmony(p, f, now), path.note, 0)[0]
              const name = 'Path ' + (i + 1) + ' · ' + ['Direct', 'Reverse', 'Mute'][spin]
              return html`<div class="ol-tracks">
                <code class=${hot.has(i) ? 'ol-active' : ''}>${i + 1}</code>
                ${keyButton(
                  html,
                  { label: name, hint: name, data: { spin } },
                  ['CW', 'CCW', 'Off'][spin],
                  () => put('spin' + i, (spin + 1) % 3),
                )}
                ${trim('phase' + i, path.start + '°')}${select('gear' + i)}
                ${trim('note' + i, shown === undefined ? '—' : noteName(shown))}${trim('force' + i, String(path.velocity))}
              </div>`
            })}
          </div>
          <div class="ol-panel">
            <div class="ol-head" aria-description=${p.target0 && p.target0 === p.target1 ? 'Shared CC · A wins ties' : ''}><strong>Controller orbits</strong><span>MIDI</span></div>
            ${control(0)}${control(1)}
          </div>
        </div>
      </div>
    </div>`
}

export const device: Device = {
  id: 'orbitloom',
  title: 'Orbit Loom',
  kind: 'generator',
  accent: '#f2c278',
  surface: '#2a251c',
  help: 'Each planet sends MIDI as it crosses the top mark. Depth delays the note toward the next grid line. Drag a ring to set its starting phase. Stride swaps pitch and velocity assignments each turn.',
  dials,
  presets,
  wraps: () => true,
  cycle: patternBars,
  process(p, s) {
    const events = view(p, s)
    return { notes: events.notes.map(h => ({ ...h })), controls: controls(p, s, events) }
  },
  face,
}
