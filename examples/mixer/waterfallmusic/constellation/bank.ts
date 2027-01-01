import type { TrackId } from '@waterfallsim/studio/scene/insert-design'
import type { ModPatch } from '@waterfallmusic/sdk/device-modulation'
import { deviceDefaults, readDevicePatch } from '@waterfallmusic/sdk/constellation/parameters'
import { gestureAt } from '@waterfallmusic/sdk/constellation/pulse-queue'
import { pulseInstrument } from '@waterfallmusic/sdk/constellation/pulse'
import * as rainradar from '@waterfallmusic/sdk/constellation/rainradar'
import * as junglegym from '@waterfallmusic/sdk/constellation/junglegym'
import * as notemotel from '@waterfallmusic/sdk/constellation/notemotel'
import { device as darwin } from '@waterfallmusic/sdk/constellation/darwin'
import { device as chopmarina } from '@waterfallmusic/sdk/constellation/chopmarina'
import { device as wetheaven } from '@waterfallmusic/sdk/constellation/wetheaven'
import { device as foreverfalls } from '@waterfallmusic/sdk/constellation/foreverfalls'
import { device as glaciermill } from '@waterfallmusic/sdk/constellation/glaciermill'
import { device as glasslake } from '@waterfallmusic/sdk/constellation/glasslake'
import { device as floodbell } from '@waterfallmusic/sdk/constellation/floodbell'
import { device as eightings } from '@waterfallmusic/sdk/constellation/eightings'
import { device as foldwater } from '@waterfallmusic/sdk/constellation/foldwater'
import { device as beaconrock } from '@waterfallmusic/sdk/constellation/beaconrock'
import { device as slatequarry } from '@waterfallmusic/sdk/constellation/slatequarry'
import { device as facets } from '@waterfallmusic/sdk/constellation/facets'
import { device as windover } from '@waterfallmusic/sdk/constellation/windover'
import { device as mouthriver } from '@waterfallmusic/sdk/constellation/mouthriver'
import { device as mangrove } from '@waterfallmusic/sdk/constellation/mangrove'
import { device as cavern } from '@waterfallmusic/sdk/constellation/cavern'
import { device as threeweirs } from '@waterfallmusic/sdk/constellation/threeweirs'
import { device as opalfall } from '@waterfallmusic/sdk/constellation/opalfall'
import { device as spillway } from '@waterfallmusic/sdk/constellation/spillway'
import { device as shoal } from '@waterfallmusic/sdk/constellation/shoal'
import { device as ferry } from '@waterfallmusic/sdk/constellation/ferry'
import { device as fourotters } from '@waterfallmusic/sdk/constellation/fourotters'
import { device as wildrice } from '@waterfallmusic/sdk/constellation/wildrice'
import { device as millwheel } from '@waterfallmusic/sdk/constellation/millwheel'
import { device as bentreed } from '@waterfallmusic/sdk/constellation/bentreed'
import { device as icesieve } from '@waterfallmusic/sdk/constellation/icesieve'
import { device as chophouse } from '@waterfallmusic/sdk/constellation/chophouse'
import { device as highmist } from '@waterfallmusic/sdk/constellation/highmist'
import { device as sprayglass } from '@waterfallmusic/sdk/constellation/sprayglass'
import { device as eddyfield } from '@waterfallmusic/sdk/constellation/eddyfield'
import { device as compassrose } from '@waterfallmusic/sdk/constellation/compassrose'
import { device as wavebuoys } from '@waterfallmusic/sdk/constellation/wavebuoys'
import { device as headwater } from '@waterfallmusic/sdk/constellation/headwater'
import { device as loadeddice } from '@waterfallmusic/sdk/constellation/loadeddice'
import { device as sounding } from '@waterfallmusic/sdk/constellation/sounding'
import { device as fourshores } from '@waterfallmusic/sdk/constellation/fourshores'
import { device as tracefossil } from '@waterfallmusic/sdk/constellation/tracefossil'
import { device as manymouths } from '@waterfallmusic/sdk/constellation/manymouths'
import { device as longrapids } from '@waterfallmusic/sdk/constellation/longrapids'
import { device as prismist } from '@waterfallmusic/sdk/constellation/prismist'
import { device as cairn } from '@waterfallmusic/sdk/constellation/cairn'
import { device as bendbank } from '@waterfallmusic/sdk/constellation/bendbank'
import { device as murmur } from '@waterfallmusic/sdk/constellation/murmur'
import { device as bloomtap } from '@waterfallmusic/sdk/constellation/bloomtap'
import { device as gyre } from '@waterfallmusic/sdk/constellation/gyre'
import { device as frosthold } from '@waterfallmusic/sdk/constellation/frosthold'
import { device as spawning } from '@waterfallmusic/sdk/constellation/spawning'
import { device as confluence } from '@waterfallmusic/sdk/constellation/confluence'
import { device as ripplewell } from '@waterfallmusic/sdk/constellation/ripplewell'
import { device as rifflelive } from '@waterfallmusic/sdk/constellation/rifflelive'
import { device as sluice } from '@waterfallmusic/sdk/constellation/sluice'
import { device as undertide } from '@waterfallmusic/sdk/constellation/undertide'
import { device as watershed } from '@waterfallmusic/sdk/constellation/watershed'
import { device as cinderpool } from '@waterfallmusic/sdk/constellation/cinderpool'
import { device as trailglass } from '@waterfallmusic/sdk/constellation/trailglass'
import { device as gritmill } from '@waterfallmusic/sdk/constellation/gritmill'
import { device as sluicebox } from '@waterfallmusic/sdk/constellation/sluicebox'
import { device as stackshack } from '@waterfallmusic/sdk/constellation/stackshack'
import { device as looptavern } from '@waterfallmusic/sdk/constellation/looptavern'
import { device as tinharp } from '@waterfallmusic/sdk/constellation/tinharp'
import { device as fogparlor } from '@waterfallmusic/sdk/constellation/fogparlor'
import { device as knobcreek } from '@waterfallmusic/sdk/constellation/knobcreek'
import { device as spincycle } from '@waterfallmusic/sdk/constellation/spincycle'
import { device as cascade8 } from '@waterfallmusic/sdk/constellation/cascade8'
import type { Attack, Dial, Gesture, Module, NoteGrid, Patch } from '@waterfallmusic/sdk/constellation/types'

// A pulse on these instruments creates independent, withdrawable sources.
// Streaming processors keep their clock and receive edits through update().
type RackDevice = Module & { oneShots?: boolean; streams?: boolean }
const strikes = (device: Module): RackDevice => ({ ...device, oneShots: true })
// These also play notes, but their own pattern is a stream.
const streams = (device: Module): RackDevice => ({ ...device, streams: true })
/** Whether the sources of a single pulse can be withdrawn. */
export const withdrawable = (spec: RackDevice) => !!spec.oneShots || (!!spec.midi && !spec.streams)

export const devices: Record<string, RackDevice> = {
  foreverfalls,
  glaciermill: streams(glaciermill),
  glasslake,
  floodbell: strikes(floodbell),
  eightings: streams(eightings),
  foldwater: streams(foldwater),
  beaconrock: strikes(beaconrock),
  slatequarry: strikes(slatequarry),
  facets: streams(facets),
  windover,
  mouthriver: strikes(mouthriver),
  mangrove,
  cavern,
  threeweirs,
  opalfall,
  spillway,
  shoal,
  ferry,
  fourotters,
  wildrice,
  millwheel,
  bentreed,
  icesieve,
  chophouse,
  highmist,
  sprayglass,
  eddyfield,
  compassrose,
  wavebuoys,
  headwater,
  loadeddice,
  sounding,
  fourshores,
  tracefossil,
  manymouths,
  longrapids,
  prismist,
  cairn,
  bendbank,
  murmur: strikes(murmur),
  bloomtap,
  gyre,
  frosthold,
  spawning,
  confluence: strikes(confluence),
  ripplewell: strikes(ripplewell),
  rifflelive,
  sluice,
  undertide: strikes(undertide),
  watershed: strikes(watershed),
  cinderpool,
  trailglass: { ...trailglass, midi: true },
  gritmill: { ...gritmill, midi: true },
  sluicebox,
  stackshack: { ...stackshack, midi: true },
  looptavern,
  tinharp: { ...tinharp, midi: true },
  fogparlor,
  knobcreek,
  spincycle,
  cascade8: { ...cascade8, midi: true },
  rainradarbox: strikes(pulseInstrument(rainradar, 'drums', 16)),
  junglegymbox: strikes(pulseInstrument(junglegym, 'drums', 64)),
  notemotelbox: strikes(pulseInstrument(notemotel, 'keys', 16)),
  darwin,
  chopmarina: strikes(chopmarina),
  wetheaven,
}

export type Id = string
export const ids = Object.keys(devices) as Id[]
export function levelDial(spec: Module): Dial {
  const label = spec.kind === 'modulator' ? 'Depth' : spec.kind === 'effect' ? 'Mix' : 'Level'
  return {
    key: 'level',
    label,
    min: 0,
    max: 100,
    step: 1,
    value: spec.initialMix ?? (spec.kind === 'modulator' ? 100 : 55),
    unit: '%',
  }
}
export const sources = ['Falls', 'Synth', 'Wf33', 'Drums', 'Field', 'Drone', 'Bells'] as const
export const rhythms = [
  { name: 'Continuous', line: '9999999999999999' },
  { name: 'Downpour', line: '9353935393539353' },
  { name: 'Skipping stones', line: '9118117191181171' },
  { name: 'Undertow', line: '1247897423469874' },
  { name: 'Backwater', line: '2295329822953279' },
  { name: 'Mist', line: '9632211153211111' },
] as const
export interface Slot {
  channel?: number
  rhythm?: number
  on: boolean
  level: number
  patch: Patch
  source?: (typeof sources)[number]
  destinations?: string[]
  /** Only strip effects have an address in the audio rack. */
  strip?: TrackId
  index?: number
}
export type Rack = Partial<Record<Id, Slot>>
export type OwnerRole = 'autonomous' | 'modulator'

// The matrix includes the host's mix, level or depth. Keep it out of device
// patches, which players also use to identify their meters and recordings.
export function playSlot(id: Id, slot: Slot, modPatch: ModPatch, seconds?: number): Slot {
  const uid = 'constellation:' + id
  const patch = modPatch(uid, slot.patch, seconds)
  const level = modPatch(uid, { 'slot-level': slot.level }, seconds)['slot-level']
  return patch === slot.patch && level === slot.level ? slot : { ...slot, level, patch }
}

/** The two kinds of placement that do not claim a MIDI receiver. */
export function ownerRole(id: Id): OwnerRole | undefined {
  const spec = devices[id]
  if (!spec || !Object.hasOwn(devices, id)) throw RangeError('Unknown Constellation device')
  if (spec.kind === 'modulator' && !spec.midi) return 'modulator'
  if (spec.kind === 'instrument' && !spec.midi) return 'autonomous'
}

/** The audio group of an instrument, with zero for the shared song rack.
 * Modulators have no audio output, even when they have a trigger channel. */
export function outputChannel(id: Id, slot: Slot, owner = 0): number {
  const spec = devices[id]
  if (spec?.kind !== 'instrument') return 0
  return slot.channel || owner
}

/** The MIDI channel a device hears, or zero. */
export function inputChannel(id: Id, slot: Slot): number {
  const { kind, midi } = devices[id]!
  if (!midi) return 0
  return kind === 'instrument' ? (slot.channel ?? 0) : slot.patch.noteSource ? (slot.channel ?? 0) : 0
}

export const defaultsFor = deviceDefaults
export function rhythmLevel(slot: Slot, tick: number) {
  const beat = ((Math.floor(tick) % 16) + 16) % 16
  return Number(rhythms[slot.rhythm ?? 0]!.line[beat]) / 9
}

export function panelDials(spec: Module, editor: boolean) {
  if (editor || !(spec.patterns ?? spec.kind === 'instrument')) return spec.dials
  return spec.dials.filter(d => spec.tone?.includes(d.key)).map(d => ({ ...d, hidden: false }))
}
export function fresh(id: Id, strip: TrackId = 'Master', index = 0): Slot {
  if (!Object.hasOwn(devices, id)) throw RangeError('Unknown Constellation device')
  const spec = devices[id]!
  return {
    on: false,
    level: levelDial(spec).value,
    patch: defaultsFor(spec),
    ...(spec.kind === 'effect'
      ? { strip, index }
      : { source: 'Wf33', destinations: Array<string>(spec.outputs ?? 4).fill('') }),
  }
}

export const destinations = new Map<string, { name: string; id: Id; dial: Dial }>()
for (const id of ids) {
  const m = devices[id]!
  for (const dial of m.dials) {
    if (dial.actionOnly || dial.choices || dial.max === dial.min) continue
    if ((m.kind === 'modulator' || dial.hidden) && !m.routable?.includes(dial.key)) continue
    destinations.set(id + '/' + dial.key, {
      name: m.title + ' · ' + dial.label,
      id,
      dial,
    })
  }
}

// Instruments with outputs read their own patch as before. A control wired
// into a modulator, however, must arrive before it calculates its own outputs.
// Reject cycles even if one link is muted, so enabling a slot is always safe.
function routeOrder(rack: Rack) {
  const ordered: Id[] = []
  const visiting = new Set<Id>()
  const done = new Set<Id>()
  function visit(id: Id) {
    if (done.has(id)) return
    if (visiting.has(id)) throw TypeError('Circular modulation route through ' + id)
    visiting.add(id)
    for (const name of rack[id]?.destinations ?? []) {
      const target = destinations.get(name)
      if (target && devices[target.id]?.kind === 'modulator') visit(target.id)
    }
    visiting.delete(id)
    done.add(id)
    ordered.push(id)
  }
  for (const id of Object.keys(rack)) if (devices[id]?.modulate) visit(id)
  return ordered.reverse()
}

/** Targets that would feed an output back into its source. */
export function feedbackTargets(rack: Rack, source: Id) {
  const blocked = new Set<Id>()
  if (devices[source]?.kind !== 'modulator') return blocked
  blocked.add(source)
  for (const id of routeOrder(rack).reverse()) {
    if (devices[id]?.kind !== 'modulator') continue
    if (rack[id]?.destinations?.some(key => blocked.has(destinations.get(key)?.id ?? ''))) blocked.add(id)
  }
  return blocked
}

// A song may come through the SDK as an object. Only read own data fields,
// just as when importing a file. Never invoke getters or reuse the caller's arrays.
function fields(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw TypeError('Expected a Constellation record')
  const proto = Object.getPrototypeOf(value)
  if (proto !== null && Object.getPrototypeOf(proto) !== null)
    throw TypeError('Expected a plain Constellation record')
  const result: Record<string, unknown> = Object.create(null)
  for (const key of Reflect.ownKeys(value)) {
    const field = Object.getOwnPropertyDescriptor(value, key)
    if (typeof key !== 'string' || !field?.enumerable || !('value' in field))
      throw TypeError('Invalid Constellation field')
    result[key] = field.value
  }
  return result
}

function valid(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max
}

// One name for each socket, empty while it is open. The editor assigns each
// target to one output at most.
function readOutputs(spec: Module, value: unknown, occupied: Set<string>) {
  const count = spec.outputs ?? 4
  if (!Array.isArray(value) || value.length !== count || Reflect.ownKeys(value).length !== count + 1)
    throw TypeError('Invalid outputs for ' + spec.id)
  const result = Array<string>(count).fill('')
  for (let i = 0; i < count; i++) {
    const name: unknown = Object.getOwnPropertyDescriptor(value, i)?.value
    if (name === '') continue
    if (!spec.modulate || typeof name !== 'string' || !destinations.has(name) || occupied.has(name))
      throw TypeError('Invalid destination for ' + spec.id)
    occupied.add(name)
    result[i] = name
  }
  return result
}

export function readRack(value: unknown): Rack | null {
  if (value === null) return null
  const result: Rack = {}
  const occupied = new Set<string>()
  for (const [id, entry] of Object.entries(fields(value))) {
    if (!Object.hasOwn(devices, id)) throw TypeError('Unknown Constellation device ' + id)
    const spec = devices[id]!
    const slot = fields(entry)
    const { on, level, channel, rhythm, strip, index } = slot
    if (spec.kind === 'effect') {
      // The song reader checks the address against the actual strips and order.
      if (
        Object.keys(slot).length !== 5 + Number('rhythm' in slot) ||
        typeof strip !== 'string' ||
        !/^[A-Za-z][A-Za-z0-9]*$/.test(strip) ||
        !Number.isSafeInteger(index) ||
        typeof index !== 'number' ||
        index < 0 ||
        typeof on !== 'boolean' ||
        !valid(level, 0, 100) ||
        ('rhythm' in slot && (!valid(rhythm, 0, rhythms.length - 1) || !Number.isInteger(rhythm)))
      )
        throw TypeError('Invalid strip effect ' + id)
      result[id] = {
        ...(typeof rhythm === 'number' ? { rhythm } : {}),
        on,
        level,
        strip: strip as TrackId,
        index,
        patch: readDevicePatch(spec, slot.patch),
      }
      continue
    }
    const source = sources.find(bus => bus === slot.source)
    if (
      Object.keys(slot).length !== 5 + Number('rhythm' in slot) + Number('channel' in slot) ||
      ('channel' in slot && (!spec.midi || !valid(channel, 0, 16) || !Number.isInteger(channel))) ||
      ('rhythm' in slot && (!valid(rhythm, 0, rhythms.length - 1) || !Number.isInteger(rhythm))) ||
      typeof on !== 'boolean' ||
      !valid(level, 0, 100) ||
      !source
    )
      throw TypeError('Invalid Constellation device ' + id)
    result[id] = {
      ...(typeof channel === 'number' ? { channel } : {}),
      ...(typeof rhythm === 'number' ? { rhythm } : {}),
      on,
      level,
      source,
      destinations: readOutputs(spec, slot.destinations, occupied),
      patch: readDevicePatch(spec, slot.patch),
    }
  }
  routeOrder(result)
  return result
}

/** Resolve a preceding attack in the current or previous lap. Time is in
 * absolute host sixteenths. A range starts its trigger history at `from`. */
export function latestAttack(
  grid: NoteGrid | undefined,
  channel: number,
  tick: number,
  note = -1,
  from = 0,
): Attack | undefined {
  if (!grid || grid.length <= 0 || !Number.isFinite(grid.length) || !Number.isFinite(tick) || tick < 0) return
  const start = Math.floor(tick / grid.length) * grid.length
  for (let pass = 0; pass < 2; pass++) {
    const lap = start - pass * grid.length
    if (lap < 0) break
    const row = (pass ? (grid.before ?? grid.channels) : grid.channels).get(channel) ?? []
    for (let i = row.length - 1; i >= 0; i--) {
      const hit = row[i]!
      if (lap + hit.at < from - 1e-8) return
      if ((note < 0 || hit.note === note) && lap + hit.at <= tick + 1e-8) return { ...hit, at: lap + hit.at }
    }
  }
}

// Follow the same last-note priority as the voice. When the newest note
// ends, a longer key underneath resumes at its original envelope phase.
function playingKey(grid: NoteGrid | undefined, channel: number, tick: number, from = 0) {
  if (!grid || !(grid.length > 0)) return
  let last: Attack | undefined
  const start = Math.floor(tick / grid.length) * grid.length
  for (let pass = 0; pass < 2; pass++) {
    const lap = start - pass * grid.length
    if (lap < 0) break
    const row = (pass ? (grid.before ?? grid.channels) : grid.channels).get(channel) ?? []
    for (let i = row.length - 1; i >= 0; i--) {
      const hit = row[i]!
      const at = lap + hit.at
      if (at < from - 1e-8) return last
      if (at > tick + 1e-8) continue
      if (!grid.stepTime || !hit.duration) return { ...hit, at }
      const elapsed = Math.max(0, grid.stepTime(tick) - grid.stepTime(at))
      if (elapsed < hit.duration) return { ...hit, at, elapsed }
      last ??= { ...hit, at, elapsed }
    }
  }
  return last
}

// An instrument running its own pattern can still hear its track's two
// control axes and the bend of the last key that is down at each pulse.
export function trackGesture(
  grid: NoteGrid | undefined,
  channel: number,
  step: number,
  seconds: number,
): Gesture | undefined {
  if (!grid || !channel || !grid.length) return
  const gesture: Gesture = {}
  const key = playingKey(grid, channel, step)
  if (key?.gesture && (key.elapsed ?? 0) < (key.duration ?? Infinity)) {
    const bend = gestureAt(key.gesture, 'bend', (key.elapsed ?? 0) / (key.duration || 1))
    if (bend !== undefined) gesture.bend = bend
  }
  const phase = step % grid.length
  for (const { at, cc, value } of grid.controls?.get(channel) ?? []) {
    if (at >= phase + 1) break
    if (at <= phase) {
      gesture.cc ??= {}
      gesture.cc[cc] = value
    } else {
      gesture.controls ??= []
      gesture.controls.push({ at: (at - phase) * seconds, cc, value })
    }
  }
  return gesture
}

export function routed(
  rack: Rack,
  tick: number,
  windows?: ReadonlyMap<Id, Float32Array>,
  grid?: NoteGrid,
  triggerFrom?: number,
  barSteps = grid?.barSteps,
  authored = rack,
) {
  const patches: Partial<Record<Id, Patch>> = {}
  for (const id of routeOrder(rack)) {
    const slot = rack[id]
    const spec = devices[id]!
    const mod = spec.modulate
    if (!slot?.on || !mod || !slot.level) continue
    // A trigger switched from Clock to MIDI on the face starts on channel 1.
    const controls = spec.kind === 'modulator' ? (patches[id] ?? slot.patch) : slot.patch
    const attack =
      spec.keyEnvelopes && slot.channel
        ? playingKey(grid, slot.channel, tick, triggerFrom)
        : slot.patch.noteSource
          ? latestAttack(grid, slot.channel || 1, tick, slot.patch.noteFilter, triggerFrom)
          : undefined
    slot.destinations?.forEach((name, index) => {
      const target = destinations.get(name)
      if (!target) return
      const original = rack[target.id]
      if (!original?.on) return
      const { min, max, step, key } = target.dial
      const current = (original.patch[key]! - min) / (max - min)
      const raw = mod(controls, tick, index, windows?.get(id), current, attack, barSteps)
      if (!Number.isFinite(raw)) return
      // A receiver waiting for its first note returns the original value.
      // Do not snap a saved fractional edit to the nearest UI tick.
      patches[target.id] ??= { ...original.patch }
      if (raw === current) return
      const p = patches[target.id]!
      const depth = (slot.level * rhythmLevel(slot, tick)) / 100
      const value = original.patch[key]! + (min + (max - min) * raw - original.patch[key]!) * depth
      p[key] = Math.max(min, Math.min(max, min + Math.round((value - min) / step) * step))
    })
  }
  // Local connections act on the working dials. Include the A–D and EF
  // changes even on slots without any local connection.
  if (rack !== authored)
    for (const [id, slot] of Object.entries(rack))
      if (slot && slot.patch !== authored[id]?.patch) patches[id] ??= slot.patch
  return patches
}
