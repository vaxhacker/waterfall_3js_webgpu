import {
  controlLimit,
  inputNotes,
  type Control,
  type Patch,
  type Score,
  type Hit,
} from '@waterfallmusic/sdk/devices/types'
import type { ModPatch } from '@waterfallmusic/sdk/device-modulation'
import { cycleOf, deviceBank, defaultsFor, patchFor, processDevice } from '@waterfallmusic/sdk/devices/bank'

/** Each track owns its rack, even when several tracks share a MIDI channel. */
export interface MidiEffects {
  bypass: boolean
  lowNote: number
  highNote: number
  /** Signed velocity response. Positive values lift quiet hits. */
  curve: number
  /** Percentage of the existing note duration. */
  gateScale: number
  /** Milliseconds, independent of the song tempo. */
  offsetMs: number
}

export interface MidiHit {
  note: number
  velocity: number
  /** Absolute seconds from the start of the cycle, before and after processing. */
  start: number
  end: number
}

export const midiEffectFields = {
  lowNote: {
    label: 'Low note',
    min: 0,
    max: 127,
    unit: '',
    tip: 'Lowest accepted MIDI note after transpose',
  },
  highNote: {
    label: 'High note',
    min: 0,
    max: 127,
    unit: '',
    tip: 'Highest accepted MIDI note after transpose',
  },
  curve: {
    label: 'Curve',
    min: -100,
    max: 100,
    unit: '',
    tip: 'Negative values soften hits. Positive values lift quiet hits.',
  },
  gateScale: {
    label: 'Gate',
    min: 10,
    max: 200,
    unit: '%',
    tip: 'Scale each step’s gate length by this percentage',
  },
  offsetMs: {
    label: 'Offset',
    min: -100,
    max: 100,
    unit: 'ms',
    tip: 'Negative values play early. Positive values play late.',
  },
} as const satisfies Record<
  Exclude<keyof MidiEffects, 'bypass'>,
  {
    label: string
    min: number
    max: number
    unit: string
    tip: string
  }
>
export type MidiEffectField = keyof typeof midiEffectFields
const keys = Object.keys(midiEffectFields) as MidiEffectField[]
// Browser hosts share the same descriptors as the validator. An editor must
// never change another consumer's accepted range through a mutable reference.
for (const key of keys) Object.freeze(midiEffectFields[key])
Object.freeze(midiEffectFields)

export function defaultMidiEffects(): MidiEffects {
  return { bypass: false, lowNote: 0, highNote: 127, curve: 0, gateScale: 100, offsetMs: 0 }
}

function integer(label: string, value: number, min: number, max: number) {
  if (!Number.isInteger(value) || value < min || value > max)
    throw new RangeError(`${label} must be an integer from ${min} to ${max}`)
}

function validate(effects: MidiEffects) {
  if (typeof effects.bypass !== 'boolean') throw new TypeError('MIDI effects bypass must be a switch')
  for (const key of keys) {
    const { label, min, max } = midiEffectFields[key]
    integer(label, effects[key], min, max)
  }
  if (effects.lowNote > effects.highNote) throw new RangeError('Low note must not exceed high note')
}

/** Update both endpoints in one patch to move a window past its previous edge. */
export function editMidiEffects(current: MidiEffects, changes: Partial<MidiEffects>): MidiEffects {
  for (const fields of [current, changes]) {
    if (!fields || typeof fields !== 'object' || Array.isArray(fields))
      throw new TypeError('Expected a MIDI effects object')
    for (const key of Object.keys(fields))
      if (key !== 'bypass' && !Object.hasOwn(midiEffectFields, key))
        throw new RangeError('Unknown MIDI effect ' + key)
  }
  const next = { ...current, ...changes }
  validate(next)
  return next
}

/** Shared by the rack display and wire processor. Never convert a played note
 * into velocity zero, which MIDI receivers interpret as a release. */
export function curveVelocity(velocity: number, curve: number): number {
  integer('Velocity', velocity, 0, 127)
  integer('Curve', curve, midiEffectFields.curve.min, midiEffectFields.curve.max)
  if (!velocity || !curve) return velocity
  return Math.max(1, Math.round(127 * (velocity / 127) ** (2 ** (-curve / 100))))
}

/** Transform a single paired hit after track transpose and velocity scale.
 * The caller keeps the voice ID and schedules both events together. No effects
 * touch channel setup, CCs, the source score or the playback clock. */
export function applyMidiEffects(
  effects: MidiEffects,
  hit: MidiHit,
  cycleSeconds: number,
): MidiHit | undefined {
  validate(effects)
  integer('Note', hit.note, 0, 127)
  integer('Velocity', hit.velocity, 0, 127)
  if (
    !Number.isFinite(cycleSeconds) ||
    cycleSeconds <= 0 ||
    !Number.isFinite(hit.start) ||
    !Number.isFinite(hit.end) ||
    hit.start < 0 ||
    hit.end <= hit.start
  )
    throw new RangeError('Expected a positive cycle and a valid note interval in seconds')
  if (!hit.velocity || hit.start >= cycleSeconds) return

  // Returning untouched times matters for back-to-back notes. Even a neutral
  // subtract-and-add can move a release past the next onset by a fraction of a sample.
  if (effects.bypass) return { ...hit }
  if (hit.note < effects.lowNote || hit.note > effects.highNote) return
  const velocity = curveVelocity(hit.velocity, effects.curve)
  if (effects.gateScale === 100 && effects.offsetMs === 0) return { ...hit, velocity }

  // Pin an early attack to the downbeat without shortening it. Never wrap a late
  // attack into the next loop or leave a note on without its matching release.
  const delta = effects.offsetMs / 1000
  const shifted = hit.start + delta
  const start = Math.max(0, shifted)
  if (start >= cycleSeconds) return
  // With an unscaled gate, use the same addition on both sides of an adjacent
  // release and retrigger so their tie order survives a timing offset.
  const release =
    shifted >= 0 && effects.gateScale === 100
      ? hit.end + delta
      : start + ((hit.end - hit.start) * effects.gateScale) / 100
  const end = Math.min(cycleSeconds, release)
  if (end <= start) return
  return { note: hit.note, velocity, start, end }
}

/** One instance of each processor per part, like audio inserts. The order
 * controls processing. Removing a device parks its controls for reinsertion. */
export const midiDevices = {
  pitch: { name: 'Transpose', fields: ['semitones'] },
  range: { name: 'Note range', fields: ['lowNote', 'highNote'] },
  velocity: { name: 'Velocity', fields: ['curve'] },
  length: { name: 'Note length', fields: ['gateScale'] },
  timing: { name: 'Timing', fields: ['offsetMs'] },
} as const
export type BasicDevice = keyof typeof midiDevices
export type MidiDevice = string
export const isBasic = (id: string): id is BasicDevice => Object.hasOwn(midiDevices, id)
export type MidiControl = MidiEffectField | 'semitones'
/** Two input events can arrive while both controls still have their old bounds. */
export function crossesNoteRange(
  key: MidiControl,
  note: number,
  current: Pick<MidiEffects, 'lowNote' | 'highNote'>,
) {
  return (key === 'lowNote' && note > current.highNote) || (key === 'highNote' && note < current.lowNote)
}

export const midiControls = {
  ...midiEffectFields,
  semitones: {
    label: 'Pitch',
    min: -48,
    max: 48,
    unit: 'st',
    tip: 'Move notes by semitones. Out-of-range notes are dropped.',
  },
}
/** These readers accept the numbered pad bank supplied by the rack host. */
export const padReaders: readonly string[] = [
  'abyssal',
  'bufferbend',
  'chalkline',
  'shardpad',
  'cirrusbay',
  'driftbank',
  'breakdeck',
  'strataforge',
  'octaslice',
  'vitreous',
  'cracklebank',
  'rivetroll',
  'talus',
  'soundings',
  'inkreef',
  'crossferry',
  'rushcut',
  'overtonemill',
]
// These four MIDI sources emit a new phrase. The other MIDI generators
// already include incoming notes in their output.
export const phraseSources = ['orbitloom', 'orbitrain', 'millwheel', 'pillarchord'] as readonly string[]
export interface MidiChain {
  layered?: string[]
  /** Explicit links to the session Sampler, by device. Never part of a sound program. */
  samplerPads?: string[]
  patches?: Record<string, Patch>
  order: MidiDevice[]
  bypassed: MidiDevice[]
  values: Record<MidiControl, number>
}
export type MidiChainEdit =
  | { layer: string; on: boolean }
  | { sampler: string; linked: boolean }
  | { configure: string; patch: Patch }
  | { add: MidiDevice }
  | { remove: MidiDevice }
  | { move: MidiDevice; to: number }
  | { bypass: MidiDevice; off: boolean }
  | { set: Partial<MidiChain['values']> }

export function emptyMidiChain(): MidiChain {
  const { bypass: _, ...values } = defaultMidiEffects()
  return { order: [], bypassed: [], values: { ...values, semitones: 0 } }
}

function checkedList(keys: MidiDevice[]) {
  if (
    !Array.isArray(keys) ||
    keys.length > Object.keys(midiDevices).length + deviceBank.size ||
    Object.keys(keys).length !== keys.length ||
    new Set(keys).size !== keys.length ||
    keys.some(key => typeof key !== 'string' || (!isBasic(key) && !deviceBank.has(key)))
  )
    throw RangeError('Invalid MIDI devices')
  return keys.slice()
}
export function readMidiChain(chain: MidiChain): MidiChain {
  const { semitones, ...other } = chain.values
  integer('Pitch', semitones, -48, 48)
  if (
    Object.keys(chain).length !==
      (chain.patches ? 4 : 3) + (chain.samplerPads ? 1 : 0) + (chain.layered ? 1 : 0) ||
    Object.hasOwn(other, 'bypass') ||
    Object.keys(other).length !== keys.length
  )
    throw TypeError('Invalid MIDI device controls')
  const { bypass: _, ...values } = editMidiEffects(defaultMidiEffects(), other)
  const order = checkedList(chain.order),
    bypassed = checkedList(chain.bypassed)
  if (bypassed.some(key => !order.includes(key))) throw RangeError('Bypassed device is missing')
  const result: MidiChain = { order, bypassed, values: { ...values, semitones } }
  if (chain.layered) {
    const ids = checkedList(chain.layered)
    if (ids.some(id => !order.includes(id) || !phraseSources.includes(id)))
      throw RangeError('Missing MIDI phrase source')
    if (ids.length) result.layered = ids
  }
  if (chain.samplerPads) {
    const ids = checkedList(chain.samplerPads)
    if (ids.some(id => !order.includes(id) || !padReaders.includes(id)))
      throw RangeError('Missing sampler pad reader')
    if (ids.length) result.samplerPads = ids
  }
  if (chain.patches) {
    if (typeof chain.patches !== 'object' || Array.isArray(chain.patches))
      throw TypeError('Invalid device data')
    result.patches = {}
    for (const [id, params] of Object.entries(chain.patches)) {
      const d = deviceBank.get(id)
      if (!d) throw TypeError('Unknown device')
      result.patches[id] = patchFor(d, params)
    }
  }
  // SDK callers can supply just the order. The score stores a full patch for each device.
  for (const id of order) {
    const device = deviceBank.get(id)
    if (!device) continue
    result.patches ??= {}
    result.patches[id] ??= defaultsFor(device)
  }
  return result
}

export function editMidiChain(chain: MidiChain, edit: MidiChainEdit) {
  const next = readMidiChain(chain)
  const { order, bypassed } = next
  if ('add' in edit) {
    order.push(edit.add)
    const d = deviceBank.get(edit.add)
    if (d) {
      next.patches ??= {}
      next.patches[d.id] ??= defaultsFor(d)
    }
  } else if ('layer' in edit) {
    if (typeof edit.on !== 'boolean' || !order.includes(edit.layer) || !phraseSources.includes(edit.layer))
      throw RangeError('Invalid MIDI layer')
    next.layered = order.filter(id => (id === edit.layer ? edit.on : next.layered?.includes(id)))
  } else if ('sampler' in edit) {
    if (
      typeof edit.linked !== 'boolean' ||
      !order.includes(edit.sampler) ||
      !padReaders.includes(edit.sampler)
    )
      throw RangeError('Invalid sampler pad link')
    next.samplerPads = order.filter(id =>
      id === edit.sampler ? edit.linked : next.samplerPads?.includes(id),
    )
  } else if ('configure' in edit) {
    const d = deviceBank.get(edit.configure)
    if (!d || !order.includes(d.id)) throw RangeError('Missing device')
    next.patches ??= {}
    next.patches[d.id] = patchFor(d, { ...next.patches[d.id], ...edit.patch })
  } else if ('set' in edit) Object.assign(next.values, edit.set)
  else if ('remove' in edit) {
    if (!order.includes(edit.remove)) throw RangeError('Missing device')
    next.order = order.filter(id => id !== edit.remove)
    if (next.layered) next.layered = next.layered.filter(id => id !== edit.remove)
    if (next.samplerPads) next.samplerPads = next.samplerPads.filter(id => id !== edit.remove)
    next.bypassed = bypassed.filter(id => id !== edit.remove)
  } else if ('move' in edit) {
    const from = order.indexOf(edit.move)
    integer('From', from, 0, order.length - 1)
    integer('To', edit.to, 0, order.length - 1)
    order.splice(from, 1)
    order.splice(edit.to, 0, edit.move)
  } else {
    if (!order.includes(edit.bypass) || typeof edit.off !== 'boolean') throw RangeError('Invalid bypass')
    next.bypassed = order.filter(id => (id === edit.bypass ? edit.off : bypassed.includes(id)))
  }
  return readMidiChain(next)
}

/** A score processor can use earlier notes to make later ones. Read the
 * complete phrase with the controls at each new step, keeping only attacks
 * that belong to it. Limit work on long cycles to one 24-step pattern. */
export function sampledPhrase<T extends { at: number }>(
  base: Patch,
  length: number,
  sample: (at: number) => Patch,
  play: (patch: Patch) => { notes: readonly T[]; controls?: readonly Control[] },
) {
  const notes: T[] = []
  const controls: Control[] = []
  const stride = Math.max(1, Math.ceil(length / 24))
  let previous: Patch | undefined
  let result: ReturnType<typeof play> | undefined
  for (let from = 0; from < length; from += stride) {
    const patch = sample(from)
    if (!result || (patch !== previous && Object.keys(base).some(key => patch[key] !== previous![key]))) {
      previous = patch
      result = play(patch)
    }
    const inside = (event: { at: number }) => event.at >= from && event.at < from + stride
    notes.push(...result.notes.filter(inside))
    if (result.controls) controls.push(...result.controls.filter(inside))
  }
  return { notes, controls }
}

type ChainModulation = (uid: string) => ModPatch | undefined

/** Compile once per channel per score pass. Pairing survives all processors. */
export function midiProcessor(chain: MidiChain, seconds: number, channel?: number, mod?: ChainModulation) {
  const v = chain.values
  const stages = chain.order
    .filter(isBasic)
    .filter(key => !chain.bypassed.includes(key))
    .map(key => {
      const uid = channel + ':chain:' + key
      const sample = mod?.(uid)
      if (key === 'pitch')
        return (hit: MidiHit) => {
          const note = hit.note + (sample?.(uid, v, hit.start) ?? v).semitones
          return note < 0 || note > 127 ? undefined : { ...hit, note }
        }
      const effect = defaultMidiEffects()
      for (const field of midiDevices[key].fields) effect[field] = v[field]
      if (!sample) return (hit: MidiHit) => applyMidiEffects(effect, hit, seconds)
      return (hit: MidiHit) => {
        const patch = sample(uid, effect, hit.start)
        if (patch.lowNote > patch.highNote) return
        return applyMidiEffects(patch, hit, seconds)
      }
    })
  return (hit: MidiHit | undefined) => {
    for (const stage of stages) {
      if (!hit) break
      hit = stage(hit)
    }
    return hit
  }
}

/** The notes of the whole song that lie outside of the bars chosen for a file, on the clock
 * of the file. Timing can move them into those bars, a late one from before them or an early
 * one from after them. `notes` count from the start of the song. All in sixteenths. */
export function aroundBars<T extends Hit>(
  { part, length, bars = 1 }: Pick<Score, 'part' | 'length' | 'bars'>,
  notes: readonly T[] = [],
): T[] {
  if (!part) return []
  const bar = length / bars
  const first = part.first % part.cycle
  // Bars that run on past the end of the song end in a later round of it.
  const round = Math.floor((first + bars - 1) / part.cycle) * part.cycle
  const moved = (by: number) => notes.map(hit => ({ ...hit, at: hit.at + by * bar }))
  return [
    ...moved(-first).filter(hit => hit.at < -1e-9),
    ...moved(round - first).filter(hit => hit.at > length - 1e-9),
  ]
}

/** Change the notes of a score one by one, on the clock of the song. In a file of chosen
 * bars a key can go on after the last of them, and only the end of the song cuts it here.
 * `make` gets the length of the song in seconds. */
export function onSong(
  { part, length, bars = 1, tempo }: Pick<Score, 'part' | 'length' | 'bars' | 'tempo'>,
  make: (seconds: number) => (hit: MidiHit) => MidiHit | undefined,
) {
  const seconds = (length * 15) / tempo
  if (!part) return make(seconds)
  const song = (seconds / bars) * part.cycle
  const first = (seconds / bars) * part.first
  const process = make(song)
  return (hit: MidiHit) => {
    // Where the round of the song that has this note begins, in seconds of the file.
    const from = Math.floor((first + hit.start + 1e-9) / song) * song - first
    const out = process({ ...hit, start: Math.max(0, hit.start - from), end: hit.end - from })
    if (!out) return
    const start = from + out.start
    // Another stage can still bring this one back. It finds it in the song, see aroundBars.
    if (start < -1e-9 || start > seconds - 1e-9) return
    return { ...out, start: Math.max(0, start), end: from + out.end }
  }
}

/** The bars that each playing device of a chain wants before it repeats. */
export const chainCycles = (chain: MidiChain, steps = 16) =>
  chain.order.flatMap(id => {
    const d = chain.bypassed.includes(id) ? undefined : deviceBank.get(id)
    return d?.cycle ? [cycleOf(d, chain.patches?.[id] ?? defaultsFor(d), steps)] : []
  })
/** Whether a playing device moves sound over the loop point, so that the first pass differs. */
export const chainWraps = (chain: MidiChain, channel?: number, mod?: ChainModulation) =>
  chain.order.some(id => {
    const d = chain.bypassed.includes(id) ? undefined : deviceBank.get(id)
    // A routed wrap can turn on after the first step.
    return !!d?.wraps && (!!mod?.(channel + ':chain:' + id) || d.wraps(chain.patches?.[id] ?? defaultsFor(d)))
  })
/** The notes that reach each device of a chain, at the pitch and length that the devices
 * before it made of them. A file of selected bars also needs their controller history. */
export type SourceStages = ReadonlyMap<string, (score: Score) => Score>
export function chainInputs(
  chain: MidiChain,
  song: Score,
  controls?: Record<string, Score['controls']>,
  stages?: SourceStages,
  mod?: ChainModulation,
) {
  const inputs: Record<string, readonly Hit[]> = {}
  for (const id of chain.order) {
    if (chain.bypassed.includes(id)) continue
    const input = processChain(chain, song, id, stages, mod)
    inputs[id] = input.notes
    if (controls && input.controls.length) controls[id] = input.controls
  }
  return inputs
}

export function onBarLine(at: number, bar: number) {
  const line = Math.round(at / bar) * bar
  return Math.abs(at - line) < 1e-9 ? line : at
}

/** Channel stages see all tracks together. Never let events spill into
 * another channel, cycle, or an unbounded fan-out of subsequent stages. Notes
 * of chosen bars can end after the file here. Cut them once the chain is done,
 * or a device that shortens a key would shorten what the file left of it. */
export function processChain(
  chain: MidiChain,
  source: Score,
  before?: string,
  stages?: SourceStages,
  mod?: ChainModulation,
): Score {
  const tick = 15 / source.tempo
  const { part } = source
  const bar = source.length / (source.bars ?? 1)
  // Seconds do not always divide into whole sixteenths. At 122 BPM the downbeat of bar 4 comes
  // out a hair before its line. A device then has it in the bar before, almost without length,
  // and the note is lost. So a note this close to a bar line is on it.
  const onLine = (at: number) => onBarLine(at, bar)
  const notes = source.notes.map(hit => ({ ...hit, at: onLine(hit.at) }))
  let score = { ...source, notes: notes.sort((a, b) => a.at - b.at) } as Score
  for (const id of chain.order) {
    const around = aroundBars(source, part?.song?.[id])
    // The keys that are down when the chosen bars begin, as this device has them in the song.
    if (part) score = { ...score, held: around.filter(h => h.at < -1e-9 && h.at + h.length > 1e-9) }
    if (id === before) break
    if (chain.bypassed.includes(id)) continue
    const stage = stages?.get(id)
    if (stage) {
      const placed = stage(score)
      // A positioned source enters from the same seconds clock as the
      // initial notes. Snap it before the next device divides the bars.
      score = { ...placed, notes: placed.notes.map(hit => ({ ...hit, at: onLine(hit.at) })) }
      continue
    }
    if (isBasic(id)) {
      const run = onSong(source, seconds =>
        midiProcessor({ ...chain, order: [id] }, seconds, source.channel, mod),
      )
      const next: Hit[] = []
      for (const h of [...score.notes, ...around]) {
        // A sub-sample tail can disappear when converted back to seconds.
        const start = h.at * tick
        const end = (h.at + h.length) * tick
        if (end <= start) continue
        const hit = run({
          start,
          end,
          note: h.note,
          velocity: h.velocity,
        })
        if (hit)
          next.push({
            ...h,
            at: onLine(hit.start / tick),
            length: (hit.end - hit.start) / tick,
            note: hit.note,
            velocity: hit.velocity,
          })
      }
      score = { ...score, notes: next.sort((a, b) => a.at - b.at) }
    } else {
      const d = deviceBank.get(id)!
      const incoming = score.notes
      const uid = source.channel + ':chain:' + id
      const sample = d.process && mod?.(uid)
      const patch = chain.patches?.[id] ?? defaultsFor(d)
      if (!sample) score = processDevice(d, patch, score)
      else {
        const at = (step: number) =>
          sample(uid, patch, tick * (part ? (step + part.first * bar) % (part.cycle * bar) : step))
        // Each pass reads the same upstream notes. InputLaps shares these
        // strikes, including when several moving delays hear the same note.
        const line = sampledPhrase(patch, score.length, at, p => processDevice(d, p, score))
        score = {
          ...score,
          notes: inputNotes({ ...score, notes: line.notes }),
          controls: line.controls.slice(0, controlLimit(score)),
        }
      }
      if (chain.layered?.includes(id))
        score = { ...score, notes: [...incoming, ...score.notes].sort((a, b) => a.at - b.at) }
    }
  }
  return score
}
