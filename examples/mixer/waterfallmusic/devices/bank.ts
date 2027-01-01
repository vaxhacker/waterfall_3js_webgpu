import { device as abyssal } from '@waterfallmusic/sdk/devices/abyssal'
import { oneWave } from '@waterfallmusic/sdk/devices/one-wave'
import { pads } from '@waterfallmusic/sdk/devices/legowelt-pads'
import { guitarDevices } from '@waterfallmusic/sdk/guitar/devices'
import { device as pulseforge } from '@waterfallmusic/sdk/devices/pulseforge'
import { device as etchbox } from '@waterfallmusic/sdk/devices/etchbox'
import { device as rushcut } from '@waterfallmusic/sdk/devices/rushcut'
import { device as spectraveil } from '@waterfallmusic/sdk/devices/spectraveil'
import { device as breakdeck } from '@waterfallmusic/sdk/devices/breakdeck'
import { device as ionbath } from '@waterfallmusic/sdk/devices/ionbath'
import { device as shardpad } from '@waterfallmusic/sdk/devices/shardpad'
import { device as cellarium } from '@waterfallmusic/sdk/devices/cellarium'
import { device as stillroom } from '@waterfallmusic/sdk/devices/stillroom'
import { device as driftbank } from '@waterfallmusic/sdk/devices/driftbank'
import { device as phasewell } from '@waterfallmusic/sdk/devices/phasewell'
import { device as orbitloom } from '@waterfallmusic/sdk/devices/orbitloom'
import { device as octaslice } from '@waterfallmusic/sdk/devices/octaslice'
import { device as bufferbend } from '@waterfallmusic/sdk/devices/bufferbend'
import { device as strataforge } from '@waterfallmusic/sdk/devices/strataforge'
import { device as vitreous } from '@waterfallmusic/sdk/devices/vitreous'
import { device as cracklebank } from '@waterfallmusic/sdk/devices/cracklebank'
import { device as sluicebeat } from '@waterfallmusic/sdk/devices/sluicebeat'
import { device as rivetroll } from '@waterfallmusic/sdk/devices/rivetroll'
import { device as slipgate } from '@waterfallmusic/sdk/devices/slipgate'
import { device as stonejar } from '@waterfallmusic/sdk/devices/stonejar'
import { device as chalkline } from '@waterfallmusic/sdk/devices/chalkline'
import { device as cirrusbay } from '@waterfallmusic/sdk/devices/cirrusbay'
import { device as brackish } from '@waterfallmusic/sdk/devices/brackish'
import { device as orbitrain } from '@waterfallmusic/sdk/devices/orbitrain'
import { device as turnstile } from '@waterfallmusic/sdk/devices/turnstile'
import { device as talus } from '@waterfallmusic/sdk/devices/talus'
import { device as inkreef } from '@waterfallmusic/sdk/devices/inkreef'
import { device as crossferry } from '@waterfallmusic/sdk/devices/crossferry'
import { device as stitchpool } from '@waterfallmusic/sdk/devices/stitchpool'
import { device as driftwood } from '@waterfallmusic/sdk/devices/driftwood'
import { device as baylight } from '@waterfallmusic/sdk/devices/baylight'
import { device as irisdrop } from '@waterfallmusic/sdk/devices/irisdrop'
import { device as plumbline } from '@waterfallmusic/sdk/devices/plumbline'
import { device as rucksack } from '@waterfallmusic/sdk/devices/rucksack'
import { device as tidegate } from '@waterfallmusic/sdk/devices/tidegate'
import { device as fingerpier } from '@waterfallmusic/sdk/devices/fingerpier'
import { device as sandclock } from '@waterfallmusic/sdk/devices/sandclock'
import { device as airbrush } from '@waterfallmusic/sdk/devices/airbrush'
import { device as springbox } from '@waterfallmusic/sdk/devices/springbox'
import { device as contourbay } from '@waterfallmusic/sdk/devices/contourbay'
import { device as pillarchord } from '@waterfallmusic/sdk/devices/pillarchord'
import { device as millwheel } from '@waterfallmusic/sdk/devices/millwheel'
import { device as skyladder } from '@waterfallmusic/sdk/devices/skyladder'
import { device as conduit } from '@waterfallmusic/sdk/devices/conduit'
import { device as reedgate } from '@waterfallmusic/sdk/devices/reedgate'
import { device as cliffshift } from '@waterfallmusic/sdk/devices/cliffshift'
import { device as dicefall } from '@waterfallmusic/sdk/devices/dicefall'
import { device as basinmap } from '@waterfallmusic/sdk/devices/basinmap'
import { device as hammerfelt } from '@waterfallmusic/sdk/devices/hammerfelt'
import { device as windsock } from '@waterfallmusic/sdk/devices/windsock'
import { device as ribbonbend } from '@waterfallmusic/sdk/devices/ribbonbend'
import { device as foamcurve } from '@waterfallmusic/sdk/devices/foamcurve'
import { device as overtonemill } from '@waterfallmusic/sdk/devices/overtonemill'
import { device as glassfin } from '@waterfallmusic/sdk/devices/glassfin'
import { device as rainweir } from '@waterfallmusic/sdk/devices/rainweir'
import { device as mossgrid } from '@waterfallmusic/sdk/devices/mossgrid'
import { device as soundings } from '@waterfallmusic/sdk/devices/soundings'
import { device as frostmill } from '@waterfallmusic/sdk/devices/frostmill'
import { device as riffle } from '@waterfallmusic/sdk/devices/riffle'
import { device as stairwell } from '@waterfallmusic/sdk/devices/stairwell'
import { device as cleave } from '@waterfallmusic/sdk/devices/cleave'
import { device as jetsteps } from '@waterfallmusic/sdk/devices/jetsteps'
import { device as canyonchoir } from '@waterfallmusic/sdk/devices/canyonchoir'
import { device as rockecho } from '@waterfallmusic/sdk/devices/rockecho'
import { device as tideglass } from '@waterfallmusic/sdk/devices/tideglass'
import { device as lightlog } from '@waterfallmusic/sdk/devices/lightlog'
import type { Device, Patch, Score, Hit, Control } from '@waterfallmusic/sdk/devices/types'
import { controlLimit, inputNotes, noteLimit, songEnd } from '@waterfallmusic/sdk/devices/types'

// Each device owns an independent numeric patch per MIDI channel.
const patterns: Device[] = [
  pulseforge,
  etchbox,
  rushcut,
  spectraveil,
  breakdeck,
  ionbath,
  shardpad,
  cellarium,
  stillroom,
  driftbank,
  phasewell,
  orbitloom,
  octaslice,
  bufferbend,
  strataforge,
  vitreous,
  cracklebank,
  sluicebeat,
  rivetroll,
  slipgate,
  stonejar,
  chalkline,
  cirrusbay,
  brackish,
  orbitrain,
  turnstile,
  talus,
  inkreef,
  crossferry,
  stitchpool,
  driftwood,
  baylight,
  irisdrop,
  plumbline,
  rucksack,
  tidegate,
  fingerpier,
  sandclock,
  airbrush,
  springbox,
  contourbay,
  pillarchord,
  millwheel,
  skyladder,
  conduit,
  reedgate,
  cliffshift,
  dicefall,
  basinmap,
  hammerfelt,
  windsock,
  ribbonbend,
  foamcurve,
  overtonemill,
]
// These processors were authored against a single pattern (1–24 steps).
// Preserve their event budgets and clocks independently in each PX bar.
const byBar = new Set(patterns.filter(d => d.process))
// These generators can also hand through the keys they receive. Their
// patterns restart each bar, but those keys belong to the whole song.
const passesKeys = new Set<Device>([ionbath, strataforge, springbox, contourbay])
const installed: Device[] = [
  ...patterns,
  ...guitarDevices,
  glassfin,
  rainweir,
  mossgrid,
  soundings,
  frostmill,
  riffle,
  stairwell,
  cleave,
  jetsteps,
  canyonchoir,
  rockecho,
  tideglass,
  lightlog,
  oneWave,
  abyssal,
  pads,
]
export const deviceBank: ReadonlyMap<string, Device> = new Map(installed.map(d => [d.id, d]))
if (deviceBank.size !== installed.length) throw Error('Duplicate device identifier')

// A model keeps the original address for the first slot. Other slots in
// that chain carry a song-local suffix independent of their position.
export function chainModel(id: string) {
  return id.replace(/~[1-9][0-9]{0,14}$/, '')
}
/** Only the other slots need a name to tell them from the first, see Slot. */
export function copyOf(id: string) {
  return chainModel(id) === id ? undefined : id
}
export function chainDevice(id: string) {
  return deviceBank.get(chainModel(id))
}

export function defaultsFor(d: Device): Patch {
  return Object.fromEntries(d.dials.map(field => [field.key, field.value]))
}
// Cache dial definitions for large patches with hundreds of gesture points.
const lookups = new WeakMap<Device, Map<string, Device['dials'][number]>>()
export function patchFor(d: Device, values: Patch): Patch {
  return applyFields(d, defaultsFor(d), values)
}
/** A live gesture changes just a few fields of an already validated patch.
 * Keep the same range checks and handling of reserved choices as on load. */
export function editPatch(d: Device, previous: Patch, values: Patch): Patch {
  return applyFields(d, { ...previous }, values)
}
function applyFields(d: Device, full: Patch, values: Patch): Patch {
  if (!values || typeof values !== 'object' || Array.isArray(values))
    throw TypeError('Expected a device patch')
  let fields = lookups.get(d)
  if (!fields) {
    fields = new Map(d.dials.map(field => [field.key, field]))
    lookups.set(d, fields)
  }
  for (const [key, value] of Object.entries(values)) {
    const field = fields.get(key)
    if (
      !field ||
      !Number.isFinite(value) ||
      ((field.choices || field.step === 1) && !Number.isInteger(value)) ||
      value < field.min ||
      value > field.max
    )
      throw RangeError(d.title + ' · ' + key)
    full[key] = field.reserved?.includes(value) ? field.min : value
  }
  return full
}
/** Cut `count` bars out of a longer score, from bar `index` on. */
function barScore(score: Score, index: number, count = 1): Score {
  const bar = score.length / (score.bars ?? 1)
  const length = bar * count
  const start = index * bar
  const within = <T extends { at: number }>(events: readonly T[]) =>
    events.filter(e => e.at >= start && e.at < start + length).map(e => ({ ...e, at: e.at - start }))
  const { first, held: before = [], expression, ...rest } = score
  const held = [...before, ...score.notes].filter(e => e.at < start && e.at + e.length > start + 1e-9)
  return {
    ...rest,
    // The strip's initial CC11 is setup for the whole performance. At a
    // repeat boundary the last timed value is still in force.
    ...(!index && expression !== undefined ? { expression } : {}),
    // Only the first bars of all have nothing before them.
    ...(first && !index ? { first } : {}),
    ...(held.length ? { held: held.map(e => ({ ...e, at: e.at - start })) } : {}),
    length,
    bars: count,
    notes: within(score.notes),
    controls: within(score.controls),
  }
}

/** Show the same pattern the processor is reading, including the active bar's inputs. */
export function deviceView(
  d: Device,
  score: Score,
  tick: number,
  now: () => number,
  patch: Patch = defaultsFor(d),
) {
  const bars = score.bars ?? 1
  const span = barsAtOnce(d, patch, bars)
  if (span === bars) return { ...score, tick, now }
  const length = score.length / bars
  const bar = Math.floor(Math.max(0, tick) / length) % bars
  const first = bar - (bar % span)
  // The song's cycle can end before the last run of the device does.
  const count = Math.min(span, bars - first)
  const from = first * length
  const local = (position: number) => (position < 0 ? position : (position % score.length) - from)
  return {
    ...barScore(score, first, count),
    until: durationLimit(d, patch, score, from, count * length),
    tick: local(tick),
    now: () => {
      const position = now()
      return position < 0 ? position : (position % score.length) % (span * length)
    },
  }
}
/** The bars that a device plays before it repeats, from 1 to 16. */
export const cycleOf = (d: Device, patch: Patch, steps = 16) =>
  Math.max(1, Math.min(16, Math.round(d.cycle?.(patch, steps) ?? 1) || 1))
/** A pattern reads as many bars at once as it plays before repeating. What comes
 * before a generator's run is that same run. A transform that wraps has the
 * notes of other bars before it, so it reads them all. */
function barsAtOnce(d: Device, patch: Patch, bars: number) {
  const sliced = d.process && (d.cycle || byBar.has(d))
  const whole = d.whole?.(patch) || (d.kind === 'transform' && d.wraps?.(patch))
  return sliced && !whole ? Math.min(bars, cycleOf(d, patch)) : bars
}

/** Each set of input notes played for one or more laps. A tap due N laps
 * later belongs here only if these were the notes playing N laps ago. */
interface Strikes {
  notes: readonly Hit[]
  includes(age: number): boolean
}
export interface TimedScore extends Score {
  strikes?: readonly Strikes[]
}
/** Pass the reader through the chain's score copies, but never into a
 * panel, a rendered note or the saved song. */
export const readStrikes = Symbol('input laps')
export interface LapScore extends Score {
  [readStrikes]?: (id: string, notes: readonly Hit[]) => Strikes[]
}
// Other wrapping patterns need only the distinction between first and
// later passes. These can hold a strike back for several.
const delayed = new Set([rockecho, tideglass, orbitloom])
export function needsStrikes(id: string, patch?: Patch) {
  const d = chainDevice(id)
  return d && delayed.has(d) && d.wraps?.(patch ?? defaultsFor(d))
}

export function processDevice(d: Device, patch: Patch, score: Score, address = d.id): Score {
  const { part, bars = 1 } = score
  if (!part || !d.process) return processSpan(d, patch, score, score.length, address)
  // What wraps goes round in the chosen bars, so for that they are the whole song.
  const alone = d.kind === 'transform' && d.wraps?.(patch)
  const run = alone ? 1 : barsAtOnce(d, patch, part.cycle)
  if (run > 1) return processPart(d, patch, score, part, run, address)
  if (d.kind === 'generator' && !passesKeys.has(d)) return processSpan(d, patch, score, score.length, address)
  // A key that goes on after the file keeps its whole length for the devices to come.
  const until = songEnd(score, score.length - score.length / bars)
  const { notes, controls } = processSpan(d, patch, { ...score, until, cut: score.length }, until, address)
  return { ...score, notes, controls }
}

/** Chosen bars repeat on their own, but a device that plays several bars
 * before it repeats is still where it is in the song. Play each run in full,
 * with only the chosen bars before it, and keep what lies in those. A transform
 * hears the other bars of the run as well, as they are in the song: a key that is
 * held into the chosen ones, or an attack after them that ends one. */
function processPart(
  d: Device,
  patch: Patch,
  score: LapScore,
  part: NonNullable<Score['part']>,
  run: number,
  address: string,
): Score {
  const { first, held = [], [readStrikes]: read, ...rest } = score
  const bars = score.bars ?? 1
  const bar = score.length / bars
  // The bars of the first run that lie before the file.
  const lead = (part.first % part.cycle) % run
  const notes: Hit[] = []
  const controls: Control[] = []
  for (let i = 0; i < bars; ) {
    const place = (part.first + i) % part.cycle
    const before = place % run
    // The song can end before the last run of the device does.
    const count = Math.min(run, part.cycle - place + before)
    const next = Math.min(bars, i + count - before)
    // Where the run begins and the song ends, in sixteenths of the file.
    const start = (i - before) * bar
    const until = (i + part.cycle - place) * bar - start
    // Steps of a triplet do not add up to the bar line exactly.
    const inside = ({ at }: { at: number }) => at >= i * bar - 1e-9 && at < next * bar - 1e-9
    const moved = <T extends { at: number }>(events: readonly T[]) =>
      events.map(e => ({ ...e, at: e.at - start }))
    // The device counts an age in runs, and the reader in passes of the file. A late
    // note is due once the file has had that many runs, with the one that it begins in.
    const passed = i - before + lead
    const strikes: LapScore[typeof readStrikes] =
      read &&
      ((id, notes) =>
        read(id + '/' + i, notes).map(({ notes, includes }) => ({
          notes,
          includes: age => includes(Math.max(0, Math.ceil((age * count - passed) / bars))),
        })))
    const from = (place - before) * bar
    // A key released in the file may still be held by a pedal pressed
    // before it. Restore both histories as this device received them.
    const inRun = <T extends { at: number }>(events: readonly T[], song?: readonly T[]) => {
      const own = moved(events.filter(inside))
      if (d.kind !== 'transform' || !song?.length) return own
      const others = song
        .map(e => ({ ...e, at: e.at - from }))
        .filter(({ at }) => at > -1e-9 && at < count * bar - 1e-9 && !inside({ at: start + at }))
      return [...others, ...own].sort((a, b) => a.at - b.at)
    }
    const played = processSpan(
      d,
      patch,
      {
        ...rest,
        ...(first && !i ? { first } : {}),
        ...(strikes ? { [readStrikes]: strikes } : {}),
        length: count * bar,
        bars: count,
        until,
        notes: inRun(score.notes, part.song?.[address]),
        controls: inRun(score.controls, part.controls?.[address]),
        held:
          d.kind === 'transform'
            ? []
            : moved(
                [...held, ...score.notes].filter(e => e.at < i * bar && e.at + e.length > i * bar + 1e-9),
              ),
      },
      until,
      address,
    )
    const back = <T extends { at: number }>(events: readonly T[]) =>
      events
        .map(e => ({ ...e, at: start + e.at }))
        .filter(inside)
        .map(e => ({ ...e, at: Math.max(0, e.at) }))
    notes.push(...back(played.notes))
    controls.push(...back(played.controls))
    i = next
  }
  return joined(d, patch, score, notes, controls)
}

// Respect each generator's voice rules also where two runs meet. Notes here
// are fresh copies, already in onset order. Separate lanes may share a pitch.
function joined(d: Device, patch: Patch, score: Score, notes: Hit[], controls: Control[]) {
  if (d.retriggerKey) {
    const sounding = new Map<number, Hit>()
    for (const hit of notes) {
      const key = d.retriggerKey(patch, hit)
      const previous = sounding.get(key)
      if (previous && previous.at + previous.length > hit.at) previous.length = hit.at - previous.at
      sounding.set(key, hit)
    }
  }
  return { ...score, notes, controls }
}

function durationLimit(d: Device, patch: Patch, score: Score, start: number, length: number) {
  const over = d.kind === 'transform' || passesKeys.has(d) || cycleOf(d, patch) > 1
  return over ? songEnd(score, start) - start : length
}

// A MIDI transform reads a bar at a time, but its input notes may sustain
// into the next bar. Keep the pattern clock separate from the release limit.
// `taken` collects the controllers that the device takes over on the way.
function processSpan(
  d: Device,
  patch: Patch,
  score: LapScore,
  end: number,
  address: string,
  taken = new Set<number>(),
): Score {
  if (!d.process) return score
  const bars = score.bars ?? 1
  const span = barsAtOnce(d, patch, bars)
  const read = score[readStrikes]
  if (span < bars) {
    const notes: Hit[] = []
    const controls: Control[] = []
    const runs = Math.ceil(bars / span)
    for (let i = 0; i < bars; i += span) {
      const slice = barScore(score, i, Math.min(span, bars - i))
      const start = (i * score.length) / bars
      const until = durationLimit(d, patch, score, start, slice.length)
      const own: LapScore = { ...slice, until, ...(score.cut !== undefined && { cut: score.cut - start }) }
      // A device that starts again within the lap counts the ages in its own runs.
      const run = i / span
      if (read)
        own[readStrikes] = (id, notes) =>
          read(id + '/' + run, notes).map(({ notes, includes }) => ({
            notes,
            includes: age => includes(Math.max(0, Math.ceil((age - run) / runs))),
          }))
      const bar = processSpan(d, patch, own, until, address, taken)
      for (const hit of bar.notes) notes.push({ ...hit, at: start + hit.at })
      for (const c of bar.controls) controls.push({ ...c, at: start + c.at })
    }
    return joined(d, patch, score, notes, controls)
  }
  // What a generator plays does not come from the notes, so only the age counts.
  const timed: TimedScore =
    read && needsStrikes(d.id, patch)
      ? { ...score, strikes: read(address, d.kind === 'generator' ? [] : inputNotes(score)) }
      : score
  const events = d.process(patch, taken.size ? { ...timed, taken } : timed)
  for (const cc of events.taken ?? []) taken.add(cc)
  const notes: Hit[] = []
  const controls: Control[] = []
  const mostNotes = noteLimit(score)
  const mostControls = controlLimit(score)
  for (const hit of events.notes) {
    if (notes.length >= mostNotes) break
    if (
      !Number.isFinite(hit.at) ||
      !Number.isFinite(hit.length) ||
      hit.at < 0 ||
      hit.at >= score.length ||
      hit.length <= 0 ||
      !Number.isInteger(hit.note) ||
      hit.note < 0 ||
      hit.note > 127 ||
      !Number.isInteger(hit.velocity) ||
      hit.velocity < 1 ||
      hit.velocity > 127
    )
      continue
    notes.push({ ...hit, length: Math.min(end - hit.at, hit.length) })
  }
  for (const c of events.controls ?? score.controls) {
    if (controls.length >= mostControls) break
    if (
      Number.isFinite(c.at) &&
      c.at >= 0 &&
      c.at < score.length &&
      Number.isInteger(c.cc) &&
      c.cc >= 0 &&
      c.cc < 120 &&
      Number.isInteger(c.value) &&
      c.value >= 0 &&
      c.value <= 127
    )
      controls.push({ ...c })
  }
  return {
    ...score,
    notes: notes.sort((a, b) => a.at - b.at),
    controls: controls.sort((a, b) => a.at - b.at),
  }
}
