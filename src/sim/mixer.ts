import { atAudioTime, channelSeconds, delayBank, immediate, mixTiming, type MixTiming, type TimingState } from '@waterfallsim/studio/scene/audio-timing'
import { type audioNodes, peakReader } from '@waterfallsim/sdk/audio/nodes'
import type { EffectChains, HostedChains } from '@waterfallsim/studio/scene/effect-chains'
import type { TonePoint } from '@waterfallsim/sdk/audio/eq/bands'
import type { AreaResponse } from '@waterfallsim/studio/scene/environmental-acoustics'
import type { tapeRack } from '@waterfallsim/studio/scene/tape'
import type { ReturnFrame } from '@waterfallsim/studio/scene/return-stage'
import { createInsert } from '@waterfallsim/studio/scene/insert'
import type { InsertStage } from '@waterfallsim/studio/scene/insert-path'
import { isOutputStage, type OutputStage } from '@waterfallsim/studio/scene/master-output'
import type { KeyReader } from '@waterfallsim/studio/scene/bus-glue'
import { isReturn, type ChannelId } from '@waterfallsim/studio/scene/insert-design'
import { loopGrowth, returnLoop, returnSendTop, type LoopWire } from '@waterfallsim/studio/scene/return-loop'
import { toneFields, toneInitial, toneKeys, type ToneField, channelBands } from '@waterfallsim/studio/scene/strip-eq'
import { auxKey, tape as tapeDesign, type TapeDesign, type TapeReturn } from '@waterfallsim/studio/scene/tape-design'

import { mixerBuses, splitStrips, type Bus } from '@waterfallsim/studio/scene/strip-catalog'
export { peakReader } from '@waterfallsim/sdk/audio/nodes'
export { mixerBuses, type Bus, type Strip } from '@waterfallsim/studio/scene/strip-catalog'

// A missing entry is the original path to Main. Only a strip's dry output
// moves. Sends default to the original post-pan, pre-Dry gain law.
export type Submix = Readonly<Partial<Record<Bus, Bus | 'sends'>>>
export type SendMode = 'legacy' | 'pre' | 'post'
export type SendModes = Readonly<Record<TapeReturn, SendMode>>
export const legacySends: SendModes = Object.freeze({ TapeA: 'legacy', TapeB: 'legacy' })
export function checkedSends(value: SendModes): SendModes {
  const valid = (mode: unknown) => mode === 'legacy' || mode === 'pre' || mode === 'post'
  if (!value || typeof value !== 'object' || Array.isArray(value) ||
      Object.keys(value).length !== 2 || !Object.hasOwn(value,'TapeA') || !Object.hasOwn(value,'TapeB') ||
      !valid(value.TapeA) || !valid(value.TapeB)) throw TypeError('Invalid A/B send modes')
  return Object.freeze({ TapeA: value.TapeA, TapeB: value.TapeB })
}

export function checkedSubmix(value: Submix): Submix {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw TypeError('Invalid audio routing')
  const buses = new Set<string>(mixerBuses.map(b => b.id))
  for (const [from, to] of Object.entries(value)) {
    if (!buses.has(from) || (to !== 'sends' && !buses.has(to))) throw RangeError('Unknown audio strip')
  }
  const copy = { ...value }
  for (const from of Object.keys(copy) as Bus[]) {
    const path: Bus[] = []
    let id: Bus | 'sends' | undefined = from
    while (id && id !== 'sends') {
      if (path.includes(id)) throw RangeError('Audio routing cycle · ' + [...path, id].join(' → '))
      path.push(id)
      id = copy[id]
    }
  }
  return Object.freeze(copy)
}

// A strip can listen to one other strip without moving that strip's direct
// output. Keep these edges in the same graph as the dry paths for validation.
export type StripFeeds = Readonly<Partial<Record<Bus, Readonly<{ bus: Bus; stage: StripTapStage }>>>>
export function stripReaches(paths: Submix, feeds: StripFeeds, start: Bus, target: Bus) {
  const stack = [start]
  const seen = new Set<Bus>()
  const receivers = Object.keys(feeds) as Bus[]
  while (stack.length) {
    const id = stack.pop()!
    if (id === target) return true
    if (seen.has(id)) continue
    seen.add(id)
    const output = paths[id]
    if (output && output !== 'sends') stack.push(output)
    for (const to of receivers) if (feeds[to]!.bus === id) stack.push(to)
  }
  return false
}

export function checkedStripFeeds(value: StripFeeds, paths: Submix): StripFeeds {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw TypeError('Invalid strip inputs')
  const result: Partial<Record<Bus, NonNullable<StripFeeds[Bus]>>> = {}
  const valid = (id: Bus) => mixerBuses.some(bus => bus.id === id)
  for (const to of Object.keys(value) as Bus[]) {
    const feed = value[to]
    if (!valid(to) || !feed || typeof feed !== 'object' || !Object.hasOwn(feed, 'bus') || !Object.hasOwn(feed, 'stage') ||
        Object.keys(feed).some(key => !['bus','stage'].includes(key)) ||
        !valid(feed.bus) || !['pre', 'post', 'mixer'].includes(feed.stage))
      throw TypeError('Invalid strip input or tap')
    if (paths[feed.bus] === to) throw RangeError('Strip already receives this output')
    if (stripReaches(paths, result, to, feed.bus)) throw RangeError('Audio routing cycle')
    result[to] = Object.freeze({ ...feed })
  }
  return Object.freeze(result)
}

/** Where a return plays when it does not play into Main. */
export type ReturnOutput = Bus | 'sends'
export type ReturnSends = Readonly<{
  /** A host may remove A or B. Without this option both are always present. */
  removed?: true
  /** Which tap the sends of a lent strip read. A and B have theirs in SendModes. */
  mode?: 'pre' | 'post'
  /** Send levels in dB by sender. A lent strip lists strips and returns. A and B
   * list returns only, because the levels of their strips are settings. */
  levels: Readonly<Partial<Record<ChannelId, number>>>
  to?: ReturnOutput
}>
/** A host can lend a spare strip to one more return. The strip keeps its own
 * inserts, pan and level, hears nothing but these sends and joins the mix
 * beside A and B. A return of either kind can also play into a strip, and
 * send to itself and to the others. The simulator does none of this. */
export type StripReturns = Readonly<Partial<Record<ChannelId, ReturnSends>>>
export const noReturns: StripReturns = Object.freeze({})
const isStrip = (id: string): id is Bus => mixerBuses.some(bus => bus.id === id)

/** Visit each channel at most once, including when a return feeds itself. */
export function reachesChannel(start: ChannelId, target: ChannelId, next: (id: ChannelId) => readonly ChannelId[]) {
  const stack = [start]
  const seen = new Set<ChannelId>()
  while (stack.length) {
    const id = stack.pop()!
    if (id === target) return true
    if (seen.has(id)) continue
    seen.add(id)
    stack.push(...next(id))
  }
  return false
}
/** The channels that a strip or a return plays into directly. `sends` names the
 * returns that a strip feeds, for whoever knows the settings of A and B. */
export function directOutputs(
  id: ChannelId, paths: Submix, feeds: StripFeeds, returns: StripReturns, sends: (id: Bus) => readonly ChannelId[],
): ChannelId[] {
  const to = isReturn(id) || returns[id] ? returns[id]?.to : paths[id]
  const out: ChannelId[] = to && to !== 'sends' ? [to] : []
  if (isReturn(id) || returns[id]) return out
  for (const strip of Object.keys(feeds) as Bus[]) if (feeds[strip]!.bus === id) out.push(strip)
  return [...out, ...sends(id)]
}

export function checkedReturns(value: StripReturns, paths: Submix, feeds: StripFeeds): StripReturns {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw TypeError('Invalid returns')
  const ids = Object.keys(value) as ChannelId[]
  if (!ids.length) return noReturns
  const lent = (id: string) => isStrip(id) && Object.hasOwn(value, id)
  const result: Partial<Record<ChannelId, ReturnSends>> = {}
  for (const id of ids) {
    const lane = value[id]
    const own = isReturn(id)
    if (!(own || isStrip(id)) || !lane || typeof lane !== 'object' || Array.isArray(lane) ||
        Object.keys(lane).some(key => !['mode', 'levels', 'to', 'removed'].includes(key)) ||
        (own ? lane.mode !== undefined : lane.mode !== 'pre' && lane.mode !== 'post') ||
        !lane.levels || typeof lane.levels !== 'object' || Array.isArray(lane.levels)) throw TypeError('Invalid return')
    if (Object.hasOwn(lane, 'removed')) {
      if (!own || lane.removed !== true || lane.to !== undefined || Object.keys(lane.levels).length) throw TypeError('Invalid removed return')
      result[id] = Object.freeze({ removed: true, levels: Object.freeze({}) })
      continue
    }
    if (!own && (paths[id] || feeds[id] || Object.values(paths).includes(id) || Object.values(feeds).some(feed => feed.bus === id)))
      throw RangeError('A return strip only receives sends')
    for (const [from, db] of Object.entries(lane.levels)) {
      if (value[from as ChannelId]?.removed) throw RangeError('Missing return sender')
      const back = isReturn(from as ChannelId) || lent(from)
      if (!back && (own || !isStrip(from))) throw RangeError('Only audio strips and returns can send to a return')
      const top = back ? returnSendTop : 6
      if (typeof db !== 'number' || !(db >= -60 && db <= top)) throw RangeError(`Send level must be -60 to ${top} dB`)
    }
    const { mode, to } = lane
    if (to !== undefined && to !== 'sends' && (!isStrip(to) || lent(to)))
      throw RangeError('A return plays into Main, an audio strip or its sends')
    result[id] = Object.freeze({
      ...(mode ? { mode } : {}), levels: Object.freeze({ ...lane.levels }), ...(to === undefined ? {} : { to }),
    })
  }
  // The strips' sends to A and B are settings, so the mixer watches those as it runs.
  const open = (from: Bus) => ids.filter(id => (result[id]!.levels[from] ?? -60) > -60)
  const next = (id: ChannelId) => directOutputs(id, paths, feeds, result, open)
  for (const id of ids) {
    const to = result[id]!.to
    if (to && to !== 'sends' && reachesChannel(to, id, next)) throw RangeError('Audio routing cycle')
  }
  return Object.freeze(result)
}

// Validate before saving on a stopped player too. Otherwise an unsupported
// tap could leave a device that fails to reopen on every subsequent start.
export function checkedMixRouting(stripOutputs: boolean, value: Submix, sends: SendModes, feeds: StripFeeds):
  readonly [Submix, SendModes, StripFeeds]
export function checkedMixRouting(stripOutputs: boolean, value: Submix, sends: SendModes, feeds: StripFeeds,
  returns: StripReturns): readonly [Submix, SendModes, StripFeeds, StripReturns]
export function checkedMixRouting(stripOutputs: boolean, value: Submix, sends: SendModes, feeds: StripFeeds,
  returns?: StripReturns) {
  const next = checkedSubmix(value)
  const inputs = checkedStripFeeds(feeds, next)
  const modes = checkedSends(sends)
  if (!stripOutputs && Object.keys(inputs).length) throw RangeError('Strip inputs require strip outputs')
  if (!stripOutputs && (modes.TapeA === 'pre' || modes.TapeB === 'pre'))
    throw RangeError('Pre sends require strip outputs')
  if (returns === undefined) return [next, modes, inputs] as const
  const lanes = checkedReturns(returns, next, inputs)
  if (!stripOutputs && lanes !== noReturns) throw RangeError('Extra returns require strip outputs')
  return [next, modes, inputs, lanes] as const
}

export type MeterId = Bus | TapeReturn | 'Master'
export type MeterStage = InsertStage | OutputStage
export type StripTapStage = 'pre' | 'post' | 'mixer'
// Without a stage the existing readout stays on the final strip fader.
export type MeterReader = (id: MeterId, stage?: MeterStage) => readonly [number, number]

export type SpectrumReader = (id: MeterId, bins: Float32Array) => boolean

export { channelBands } from '@waterfallsim/studio/scene/strip-eq'
const fields = {
  ...toneFields,
  Dry: [
    'Dry gain',
    -60,
    6,
    0.1,
    'dB',
    'Set the direct sound. 0 dB keeps the source level. −60 dB turns it off without changing either return send.',
  ],
  Pan: [
    'Pan',
    -100,
    100,
    1,
    '%',
    'Move the direct sound and both sends left or right. Negative values move left.',
  ],
  TapeA: [
    'Return A send',
    -60,
    6,
    0.1,
    'dB',
    'Send this channel to Return A (Echo) after inserts and pan, independently of Dry gain. −60 dB turns the send off.',
  ],
  TapeB: [
    'Return B send',
    -60,
    6,
    0.1,
    'dB',
    'Send this channel to Return B (Reverb) after inserts and pan, independently of Dry gain. −60 dB turns the send off.',
  ],
  Mute: ['Mute', 0, 1, 1, '', 'Set to 1 to silence this channel and all its sends, even during a solo.'],
  Solo: [
    'Solo',
    0,
    1,
    1,
    '',
    'Set to 1 to hear this channel alongside other solos. Muted channels stay silent.',
  ],
} as const
type Dial = keyof typeof fields
type MixerKey = `audioMix${Bus}${Dial}`
type MixerSettings = Record<MixerKey, number>
type MixerFrame = (MixerSettings | (MixerSettings & ReturnFrame)) & { effectChains?: EffectChains; hostedChains?: HostedChains }
export const mixKey = (id: Bus, field: Dial): MixerKey => `audioMix${id}${field}`
/** Return B where a strip starts apart from the usual −6 dB. WF-2080 is written
 * for a hall. PAN•FORD brings its own echo and stays out until asked for. */
const roomSends: Partial<Record<Bus, number>> = { Wf2080: 3, PanFord: -60, Wf33: 0 }
export const mixerDefaults = {} as MixerSettings
export const mixerControls = {} as Record<MixerKey, readonly [string, number, number, number, string]>
export const mixerOwners = new Map<string, Bus>()
export const mixerAdvice = {} as Record<MixerKey, string>
for (const { id, name } of mixerBuses) {
  for (const dial of Object.keys(fields) as Dial[]) {
    const key = mixKey(id, dial)
    mixerOwners.set(key, id)
    const [label, lo, hi, step, unit, tip] = fields[dial]
    mixerDefaults[key] =
      dial === 'TapeA' ? -60 : dial === 'TapeB' ? (roomSends[id] ?? -6) : (toneInitial[dial as keyof typeof toneInitial] ?? 0)
    mixerControls[key] = [name + ' · ' + label, lo, hi, step, unit]
    mixerAdvice[key] = tip
  }
}
export const mixerKeys = Object.keys(mixerDefaults) as MixerKey[]

export function clearSwitches(field: 'Mute' | 'Solo') {
  const patch: Partial<MixerSettings> = {}
  for (const { id } of mixerBuses) patch[mixKey(id, field)] = 0
  return patch
}

export function resetStrip(id: Bus) {
  const patch: Partial<MixerSettings> = {}
  for (const dial of Object.keys(fields) as Dial[]) patch[mixKey(id, dial)] = mixerDefaults[mixKey(id, dial)]
  return patch
}

export type EqualizedStrip = Bus | TapeReturn
export const toneKey = (id: EqualizedStrip, field: ToneField) =>
  id === 'TapeA' || id === 'TapeB' ? auxKey(id, field) : mixKey(id, field)
export function resetTone(id: EqualizedStrip) {
  const patch: Partial<MixerSettings & TapeDesign> = {}
  for (const field of toneKeys) patch[toneKey(id, field)] = toneInitial[field]
  return patch
}

export function channelPoints(s: MixerSettings & TapeDesign, id: EqualizedStrip): TonePoint[] {
  return channelBands.map(({ type, name }) => ({
    label: name,
    type,
    hz: s[toneKey(id, `${name}Hz`)],
    gain: s[toneKey(id, name)],
    q: s[toneKey(id, 'MidQ')],
  }))
}

// Balances set all channel faders and panners. Keep the engineer's mutes,
// solos, instrument patches, master level, room algorithm and EQ untouched.
type Balance = readonly [dry: number, pan: number, room: number]
function blend(values: Partial<Record<Bus, Balance>>) {
  const patch: Partial<MixerSettings> = {}
  for (const { id } of mixerBuses) {
    const [dry, pan, room] = values[id] ?? values[splitStrips[id] ?? id] ?? [0, 0, 0]
    patch[mixKey(id, 'Dry')] = dry
    patch[mixKey(id, 'Pan')] = pan
    patch[mixKey(id, 'TapeB')] = Math.max(-60, room + mixerDefaults[mixKey(id, 'TapeB')])
  }
  return patch
}
export const mixerPresets = {
  Unity: blend({}),
  'Near bank': blend({
    Falls: [-6, 21, -8],
    Field: [1.5, -24, -5],
    Birds: [1.2, -14, 1],
    Fire: [-1, 18, -4],
    Grains: [-4, 12, -2],
    Drone: [-6, 0, -4],
    Choir: [-8, 12, -1],
    Bells: [-7, -7, -3],
    Metal: [-10, 28, -8],
    Drums: [-9, 0, -8],
    Rings: [-8, -12, -8],
    Chant: [-6, 15, -2],
    Synth: [-6, 0, -4],
    Carrier: [-3, 0, -4],
  }),
  'Wide valley': blend({
    Falls: [-2, -42, 1],
    Field: [-2, 48, 1],
    Birds: [0, -24, 2],
    Fire: [-3, 16, -1],
    Grains: [-4, 29, 2],
    Drone: [-3, -26, 0],
    Choir: [-2, 25, 2],
    Bells: [-2, -46, 0],
    Metal: [-8, 44, -2],
    Drums: [-3, 0, -5],
    Rings: [-3, 18, -3],
    Chant: [0, -14, 1],
    Synth: [-1, 9, 0],
    Carrier: [-1, 0, 1],
  }),
  'Night voices': blend({
    Falls: [-12, 9, -10],
    Field: [-8, -9, -7],
    Birds: [-4, 14, -1],
    Fire: [-6, -13, -7],
    Grains: [-6, -31, 0],
    Drone: [0, 5, 0],
    Choir: [2, -9, 2],
    Bells: [-2, 24, 1],
    Metal: [-12, -14, -7],
    Drums: [-13, 0, -10],
    Rings: [-9, 5, -4],
    Chant: [1, 0, 2],
    Synth: [-6, -8, -4],
    Carrier: [-4, 0, -1],
  }),
  'Dry kit': blend({
    Falls: [-9, -7, -9],
    Field: [-7, 12, -6],
    Birds: [-8, 0, -8],
    Fire: [-9, 0, -10],
    Grains: [-4, 18, -5],
    Drone: [-4, 0, -3],
    Choir: [-6, 0, -3],
    Bells: [-2, 17, -10],
    Metal: [-3, -12, -6],
    Drums: [1, 0, -60],
    Rings: [1, 0, -60],
    Chant: [-5, -8, -3],
    Synth: [0, 0, -16],
    Carrier: [-7, 0, -6],
  }),
  'Ghost dub': blend({
    Falls: [-9, 0, -6],
    Field: [-7, 17, -5],
    Birds: [-60, 8, 1],
    Fire: [-10, -16, 0],
    Grains: [-60, -17, 3],
    Drone: [-4, 0, -7],
    Choir: [-60, -15, 2],
    Bells: [-14, 30, 3],
    Metal: [-20, -22, -4],
    Drums: [0, 0, -12],
    Rings: [-3, 21, 1],
    Chant: [-12, -17, 1],
    Synth: [0, 0, -4],
    Carrier: [-8, 0, 1],
  }),
}

export const anySolo = (s: MixerSettings) => mixerBuses.some(({ id }) => s[mixKey(id, 'Solo')] >= 0.5)
// Monitoring is transient. It follows live level and mute automation without
// changing the saved solo group or the placement of any source.
export const busAudible = (s: MixerSettings, id: Bus, solo = anySolo(s), monitor?: Bus) =>
  s[mixKey(id, 'Mute')] < 0.5 && (monitor ? monitor === id : !solo || s[mixKey(id, 'Solo')] >= 0.5)

export const busGain = (db: number) => (db <= -60 ? 0 : 10 ** (db / 20))
export const noSignal = [0, 0] as const

/** Pre ignores pan, mute and level, but still respects the choice of solo
 * tracks. At the bottom of a Post fader nothing reaches the return. */
function sendPasses(mode: SendMode | undefined, db: number, selected: boolean, open: boolean, fader: number) {
  return db > -60 && (mode === 'pre' ? selected : open && (mode !== 'post' || fader > -60))
}

const muted = (s: MixerFrame, id: ChannelId) => isReturn(id)
  ? ((s as Partial<TapeDesign>)[auxKey(id, 'Mute')] ?? 0) >= 0.5 : s[mixKey(id, 'Mute')] >= 0.5
const faderLevel = (s: MixerFrame, id: ChannelId) => isReturn(id)
  ? (s as Partial<TapeDesign>)[auxKey(id, 'Level')] ?? tapeDesign.defaults[auxKey(id, 'Level')] : s[mixKey(id, 'Dry')]

/** Is the send open once its source has been selected? */
export function sending(s: MixerFrame, modes: SendModes, returns: StripReturns, from: ChannelId, to: ChannelId) {
  if (returns[to]?.removed) return false
  const db = isReturn(to) && !isReturn(from) && !returns[from] ? s[mixKey(from, to)] : returns[to]?.levels[from] ?? -60
  if (db <= -60) return false
  const mode = isReturn(to) ? modes[to] : returns[to]?.mode
  return sendPasses(mode, db, true, !muted(s, from), faderLevel(s, from))
}

/** Follow the open sends from these strips. Add the tracks that carry the
 * returns to Main so their own sends work too. Visit each return once even
 * in a feedback loop. Solo and the return meters use the same paths. */
export function followReturns(
  s: MixerFrame, modes: SendModes, returns: StripReturns, paths: Submix, kept: Set<Bus>,
  allowed?: (from: Bus, to: ChannelId) => boolean,
) {
  const targets = new Set<ChannelId>(['TapeA', 'TapeB', ...Object.keys(returns) as ChannelId[]])
  const fed = new Set<ChannelId>()
  function follow(from: ChannelId) {
    for (const to of targets) {
      if (fed.has(to) || !sending(s, modes, returns, from, to)) continue
      if (!isReturn(from) && !returns[from] && allowed && !allowed(from, to)) continue
      fed.add(to)
    }
  }
  for (const id of kept) if (!returns[id]) follow(id)
  for (const id of fed) {
    follow(id)
    if (muted(s, id) || faderLevel(s, id) <= -60) continue
    let bus = returns[id]?.to
    while (bus && bus !== 'sends' && !kept.has(bus)) {
      kept.add(bus)
      follow(bus)
      if (muted(s, bus) || faderLevel(s, bus) <= -60) break
      bus = paths[bus]
    }
  }
  return fed
}

/** A soloed group includes its feeders. A soloed feeder needs the group's
 * processing, but none of the independent inputs along the way to Main. */
export function soloPath(s: MixerSettings, paths: Submix, only?: Bus) {
  const sources = new Set<Bus>()
  const heard = new Set<Bus>()
  for (const { id } of mixerBuses) {
    let node: Bus | 'sends' | undefined = id
    while (node && node !== 'sends') {
      if (only ? node === only : s[mixKey(node, 'Solo')] >= 0.5) {
        sources.add(id)
        break
      }
      node = paths[node]
    }
    if (!sources.has(id)) continue
    node = id
    while (node && node !== 'sends' && !heard.has(node)) {
      heard.add(node)
      node = paths[node]
    }
  }
  return { sources, heard }
}

// Each visible meter samples its tap many times a second. Share its two
// analysers across views. One audio-clock deadline per bank retires taps
// whose last client has gone away, even without another UI update.
export function meterBank(ctx: BaseAudioContext) {
  const readers = new Map<AudioNode, { reader: ReturnType<typeof peakReader>; until: number }>()
  let cancel: (() => void) | undefined
  function release(tap: AudioNode) {
    readers.get(tap)?.reader.disconnect()
    readers.delete(tap)
  }
  function sweep() {
    const now = ctx.currentTime
    for (const [tap, entry] of readers) if (now >= entry.until) release(tap)
    cancel = readers.size ? atAudioTime(ctx, now + 0.75, sweep) : undefined
  }
  return {
    release,
    get(tap: AudioNode) {
      const until = ctx.currentTime + 0.75
      let entry = readers.get(tap)
      if (!entry) {
        entry = { reader: peakReader(ctx, tap), until }
        readers.set(tap, entry)
        // Offline consumers read the final block after startRendering() resolves.
        // They can't poll during the render. clear() releases their taps on close.
        if (!('startRendering' in ctx)) cancel ??= atAudioTime(ctx, until, sweep)
      }
      entry.until = until
      return entry.reader
    },
    clear() {
      cancel?.()
      cancel = undefined
      for (const entry of readers.values()) entry.reader.disconnect()
      readers.clear()
    },
  }
}

/** Strips whose input or output meets another path before Main. */
function groupMembers(paths: Submix, feeds: StripFeeds, returns: StripReturns) {
  const group = new Set<Bus>()
  for (const from of Object.keys(paths) as Bus[]) {
    const to = paths[from]
    if (to && to !== 'sends') group.add(from).add(to)
  }
  for (const to of Object.keys(feeds) as Bus[]) group.add(feeds[to]!.bus).add(to)
  for (const lane of Object.values(returns)) if (lane.to && lane.to !== 'sends') group.add(lane.to)
  return group
}

/** Time the joins of a host's strip graph. A group pays its own processing
 * once. Work in whole frames until assigning delay lines. Delayed feedback
 * between returns is part of the sound. */
export function groupTiming(
  s: TimingState & Partial<MixerSettings>, plan: MixTiming, rate: number, worklets: boolean,
  paths: Submix, feeds: StripFeeds, returns: StripReturns,
) {
  if (!s.hostedChains) return
  const group = groupMembers(paths, feeds, returns)
  if (!group.size) return
  const lanes = new Set<ChannelId>(['TapeA', 'TapeB', ...Object.keys(returns) as ChannelId[]])
  const sources = Math.round(plan.sources * rate)
  const bank = Math.round(plan.returns * rate)
  const start = new Map<ChannelId, number>(), end = new Map<ChannelId, number>()
  // Only an automated send that the mixer blocks could revisit a strip.
  const visiting = new Set<ChannelId>()
  function finish(id: ChannelId): number {
    const known = end.get(id)
    if (known !== undefined) return known
    if (visiting.has(id)) return 0
    visiting.add(id)
    let before = 0, cost = bank
    if (isReturn(id) || returns[id]) {
      before = sources
      for (const from of group) {
        const db = isReturn(id) ? s[mixKey(from, id)] : returns[id]?.levels[from]
        if ((db ?? -60) > -60) before = Math.max(before, finish(from))
      }
    } else {
      for (const from of group) if (paths[from] === id) before = Math.max(before, finish(from))
      const feed = feeds[id]
      if (feed) {
        const post = finish(feed.bus)
        before = Math.max(before, feed.stage === 'pre' ? start.get(feed.bus) ?? 0 : post)
      }
      for (const from of lanes) if (returns[from]?.to === id) before = Math.max(before, finish(from))
      cost = Math.round(channelSeconds(s, id, rate, worklets) * rate)
    }
    visiting.delete(id)
    start.set(id, before)
    end.set(id, before + cost)
    return before + cost
  }
  let total = sources + bank
  for (const id of group) total = Math.max(total, finish(id))
  for (const id of lanes) total = Math.max(total, finish(id))
  // A return has one output, so its insert can own the remaining wait.
  // A source can send to several returns, each with a different wait.
  const pre = (id: ChannelId) => (start.get(id) ?? 0) / rate
  const post = (id: ChannelId) => (end.get(id) ?? sources) / rate
  const wait = (id: ChannelId) => {
    const to = returns[id]?.to
    return ((to && to !== 'sends' ? start.get(to)! : total) - start.get(id)!) / rate
  }
  return { pre, post, wait, timing: { sources: sources / rate, returns: (total - sources) / rate } }
}

export function createMixer(
  nodes: ReturnType<typeof audioNodes>,
  direct: AudioNode,
  sendB: AudioNode,
  master: AudioNode,
  tape?: ReturnType<typeof tapeRack>,
  readKey?: KeyReader,
  stripOutputs = false,
) {
  const { ctx, gain, set, pan } = nodes
  const inputs = {} as Record<Bus, GainNode>
  const joins = {} as Record<Bus, GainNode>
  const taps = { Master: master } as Record<MeterId, AudioNode>
  if (tape) {
    taps.TapeA = tape.a.output
    taps.TapeB = tape.b.output
  }
  const meters = meterBank(ctx)
  const readTap = (tap?: AudioNode) => tap ? meters.get(tap).peaks() : noSignal
  const spectrum: SpectrumReader = (id, values) => !!taps[id] && meters.get(taps[id]).spectrum(values)

  // Align the dry mix to the return inserts with one shared delay.
  const drySum = gain(1)
  const dryTime = delayBank(drySum)
  dryTime.output.connect(direct)
  let timing: MixTiming = immediate, requested = timing
  let grouped = false
  let clock: ReturnType<typeof groupTiming>
  let modes = legacySends
  let returns = noReturns
  let through = false
  let relink = false
  // A private Main path can close its Dry output for return solo.
  const separateMain = new Set<Bus>()
  /** One send. Its taps belong to the channel it leaves. `pre` sits before pan. */
  type Tap = { id: ChannelId; pre: AudioNode | undefined; balance: AudioNode; fader: (s: MixerSettings) => number; output?: GainNode | undefined }
  type Send = ReturnType<typeof sendFrom>
  // A silent send consumes no nodes until it first opens.
  function sendFrom(
    { id, pre, balance, fader, output }: Tap, to: ChannelId, mode: () => SendMode | undefined,
    read: (s: MixerSettings) => number, input?: AudioNode,
  ) {
    let level: GainNode | undefined
    let padding: ReturnType<typeof delayBank> | undefined
    let wire: AudioNode | undefined
    let extra: AudioNode | undefined
    // A strip carrying a solo can still send its own sound to another solo.
    function also(tap?: Pick<Tap, 'pre' | 'balance'>) {
      const next = level && (mode() === 'pre' ? tap?.pre : tap?.balance)
      if (extra === next) return
      if (level) {
        extra?.disconnect(level)
        next?.connect(level)
      }
      extra = next
    }
    function close() {
      also()
      if (level) wire?.disconnect(level)
      padding?.close()
      padding = undefined
      level?.disconnect()
      level = wire = undefined
      if (through) relink = true
    }
    const update = (s: MixerSettings, open: boolean, selected: boolean) => {
      const db = read(s)
      if (db <= -60 && !level) return false
      // A retiring self-send must fade from the tap it already hears.
      // Changing Pre/Post on the way out can otherwise jump across the panner.
      if (level && db <= -60 && id === to) {
        adjust(level.gain, 0)
        return false
      }
      const which = mode()
      const dry = which === 'post' && db > -60 ? fader(s) : 0
      const active = sendPasses(which, db, selected, open, dry)
      // Three AudioParams with the same timestamp can still reach the
      // renderer in different quanta. A direct post send can take its
      // samples from the actual Dry gain. Routed and solo return racks
      // can have a second input and still need the independent multiplier.
      // Routing another strip must not replace this one's moving gain.
      const shared = !!output && which === 'post' && !isReturn(id) && !separateMain.has(id) &&
        !paths[id] && !junctions.has(id) && returns === noReturns
      const source = which === 'pre' ? pre! : shared ? output : balance
      // A return solo can close a private main path while the independent
      // post send still needs the fader. Set the new scale before wiring.
      const scale = which === 'post' && !shared && active ? busGain(dry) : 1
      const next = active || (shared && db > -60) ? busGain(db) * scale : 0
      const changedScale = !!wire && shared !== (wire === output)
      // If a group takes over during a glide, start at the audible gain.
      const leavingDry = changedScale && which === 'post' && !shared && output && level
        ? output.gain.value * level.gain.value : undefined
      if (changedScale) close()
      // Even a wire at zero gain closes a Web Audio cycle. Automation can
      // turn a loop back into an ordinary series of effects between edits.
      if (level && through && lanes.size && db <= -60) close()
      if (active && input && !level) {
        // Automation can open a send that the host itself would refuse. It stays shut.
        if (closesLoop(id, to, s)) return false
        level = gain(0)
        // From silence the shared Dry gain already supplies the fade.
        // Opening just a send on a sounding strip still needs its own.
        if (changedScale || (shared && output.gain.value === 0)) nodes.initialize(level.gain, leavingDry ?? next)
        level.connect(input)
        if (through && !isReturn(id) && !returns[id]) relink = true
      }
      if (level) {
        if (input && (clock || padding)) {
          const wait = !clock || isReturn(id) || returns[id] ? 0 : residual(clock.pre(to), clock.post(id))
          if (wait && !padding) {
            level.disconnect(input)
            padding = delayBank(level)
            padding.output.connect(input)
          }
          padding?.move(wait)
        }
        if (wire !== source) {
          wire?.disconnect(level)
          source.connect(level)
          wire = source
        }
        // An export starts with every effect loaded. Its first echo is not faded in.
        if (!ctx.currentTime && (isReturn(id) || returns[id])) nodes.initialize(level.gain, next)
        else adjust(level.gain, next)
      }
      return active
    }
    return Object.assign(update, { input, read, also, wired: () => !!level, followsDry: () => !!output && wire === output, close })
  }
  const strips = mixerBuses.map(({ id }) => {
    const entry = gain(1)
    // The previous master upmixed mono voices to both ears at full level.
    // Keep that behaviour at centre pan, including a solo mono instrument.
    // With an empty rack a mono sample x reaches the stereo panner as (x,x).
    // Centre yields (x,x) and hard left yields (2x,0). For a .125 input that gave
    // .25 in the left ear, a 6.02 dB rise on that channel.
    entry.channelCountMode = 'explicit'
    entry.channelCount = 2
    inputs[id] = entry
    // Returns join behind the local input. Pre FX and the first meter
    // hear the same sum. A console without strip outputs keeps its wire.
    const pre = stripOutputs ? gain(1) : entry
    joins[id] = pre
    if (stripOutputs) entry.connect(pre)
    const balance = pan(0)
    // Legacy sends branch off after pan and before Dry. At Dry −60 dB and B 0 dB the
    // strip meter sees silence while B still gets the full panned signal. Mute
    // closes the dry path and both sends.
    // A studio needs a stable pre-pan sum while inserts crossfade between
    // paths. Standalone mixers without strip outputs retain their direct wire.
    const post = stripOutputs ? gain(1) : undefined
    post?.connect(balance)
    const insert = createInsert(id, pre, post ?? balance, readKey, undefined, tape?.library)
    const dry = gain(1)
    balance.connect(dry).connect(drySum)
    taps[id] = dry
    const fader = mixKey(id, 'Dry')
    const output = stripOutputs && !nodes.lead && !('startRendering' in ctx) ? dry : undefined
    const auxiliary = (to: ChannelId, mode: () => SendMode | undefined, read: (s: MixerSettings) => number, input?: AudioNode) =>
      sendFrom({ id, pre: post, balance, output, fader: s => s[fader] }, to, mode, read, input)
    const toA = mixKey(id, 'TapeA'), toB = mixKey(id, 'TapeB')
    return {
      a: auxiliary('TapeA', () => modes.TapeA, s => returns.TapeA?.removed ? -60 : s[toA], tape?.a.input),
      b: auxiliary('TapeB', () => modes.TapeB, s => returns.TapeB?.removed ? -60 : s[toB], sendB),
      sends: new Map<Bus, Send>(),
      sendTo: (to: Bus) => auxiliary(to, () => returns[to]?.mode, () => returns[to]?.levels[id] ?? -60, inputs[to]),
      id,
      insert,
      wait: 0, // Seconds assigned to the insert, including its own latency.
      post,
      postReaders: 0,
      preSend: false,
      dry: dry.gain,
      sendOpen: false,
      dryOpen: false,
      pan: balance.pan,
      dryKey: mixKey(id, 'Dry'),
      panKey: mixKey(id, 'Pan'),
      balance,
      output: dry,
      main: drySum as AudioNode,
    }
  })
  let first = true
  // A shorter manual lead must not expose an earlier mute that is still
  // queued on a compatibility browser. Seven time constants leave <0.1%.
  let closing = 0
  function closingGate(param: AudioParam, seconds = 0.009) {
    const at = nodes.pending(param, 0)
    if (at) closing = Math.max(closing, at + 7 * seconds)
  }
  function adjust(param: AudioParam, value: number, pan = false) {
    if (first) nodes.initialize(param, value)
    else {
      set(param, value, 0.009)
      if (nodes.lead && !pan && value === 0) closingGate(param)
    }
  }
  function masterStart(param: AudioParam, level: number) {
    return closing > ctx.currentTime && level > param.value ? closing : 0
  }
  let only: Bus | undefined
  let latest: MixerFrame | undefined
  let hand: MixerFrame | undefined
  let listener: AreaResponse | undefined
  function refresh() {
    if (latest) update(latest, requested, listener)
  }
  function monitor(id?: Bus) {
    if (only === id) return
    only = id
    // Respond even if the next graphics frame is still being rendered.
    refresh()
  }
  // A hand can reach an open, direct strip between transport ticks. Only the
  // full update decides routing and audibility. Keep its frame untouched.
  let manualReady = false
  function manual(key: string, value: number): boolean {
    if (!manualReady || !latest || ctx.state !== 'running' || 'startRendering' in ctx || !Number.isFinite(value))
      return false
    const strip = strips.find(row => row.dryKey === key || row.panKey === key)
    if (!strip?.dryOpen || strip.main !== drySum) return false
    const dry = key === strip.dryKey
    const [, low, high] = dry ? fields.Dry : fields.Pan
    if (value < low || value > high) return false
    // Only retarget an existing path. Crossing silence may start or retire
    // a return, so the full update still handles either end of that move.
    const a = dry && modes.TapeA === 'post' ? strip.a.read(latest) : -60
    const b = dry && modes.TapeB === 'post' ? strip.b.read(latest) : -60
    if (a > -60 || b > -60) {
      if (nodes.lead || !strip.sendOpen || value <= -60 || latest[strip.dryKey] <= -60) return false
      if ((a > -60 && !strip.a.followsDry()) || (b > -60 && !strip.b.followsDry())) return false
      nodes.manual(strip.dry, busGain(value))
    } else {
      const param = dry ? strip.dry : strip.pan
      const next = dry ? busGain(value) : value / 100
      // Opening a strip must not arrive in the old ear before a queued pan.
      const panAt = nodes.lead && dry && next > param.value ? nodes.pending(strip.pan) : 0
      nodes.manual(param, next, 0.004, panAt > ctx.currentTime ? panAt : 0)
      if (nodes.lead && dry && !next) closingGate(param, 0.004)
    }
    // Monitor, alignment and routing can refresh synchronously before
    // the next tick. Reuse one overlay until a new frame takes over.
    // Define an own dial even when the caller froze the source frame.
    if (latest !== hand) hand = latest = Object.create(latest) as MixerFrame
    Object.defineProperty(latest, key, { value, writable: true, enumerable: true, configurable: true })
    return true
  }
  // Between pictures the audio clock can move a dry fader. Reuse the last
  // mute, solo and return decisions. Only post-fader sends follow this move.
  function updateDry(s: MixerFrame) {
    if (!latest || latest === s) return
    for (const strip of strips) {
      if (latest[strip.dryKey] === s[strip.dryKey]) continue
      if (modes.TapeA === 'post') strip.a(s, strip.sendOpen, false)
      if (modes.TapeB === 'post') strip.b(s, strip.sendOpen, false)
      if (strip.dryOpen) adjust(strip.dry, busGain(s[strip.dryKey]))
      for (const [to, send] of strip.sends) if (returns[to]?.mode === 'post') send(s, strip.sendOpen, false)
      // A lent strip sends on to other returns at its own fader.
      const lane = lanes.get(strip.id)
      if (lane) for (const [to, send] of lane.sends) if (modeOf(to) === 'post') send(s, lane.open, lane.selected)
    }
    if (loops.size) balanceLoops(s)
    hand = undefined
    latest = s
  }
  let paths: Submix = {}
  let routed = false
  // Pan Ford has its own master path through the bass headroom circuit.
  // Preserve that destination across a submix or a Sends Only round trip.
  function setMainPath(id: Bus, target: AudioNode) {
    const strip = strips.find(row => row.id === id)!
    if (target === drySum) separateMain.delete(id)
    else separateMain.add(id)
    if (!paths[id] && !junctions.has(id) && strip.main !== target) {
      strip.output.disconnect(strip.main)
      strip.output.connect(target)
    }
    strip.main = target
  }
  function destination(id: Bus, to: Submix[Bus], main: AudioNode) {
    if (!to) return junctions.get(id)?.main ?? main
    return to === 'sends' ? undefined : inlet(to, id)
  }
  let feeds: StripFeeds = {}
  const readers = new Map<Bus, () => void>()
  const modeOf = (id: ChannelId) => isReturn(id) ? modes[id] : returns[id]?.mode
  function wired(id: Bus, s?: MixerSettings): ChannelId[] {
    // Web Audio counts a wire at zero gain as part of a loop. Release a
    // closed send before another one connects in the opposite direction.
    const connected = (send: Send) => {
      if (s && send.wired() && send.read(s) <= -60) send.close()
      return send.wired()
    }
    const { a, b, sends } = strips.find(strip => strip.id === id)!
    return [
      ...(connected(a) ? ['TapeA' as const] : []), ...(connected(b) ? ['TapeB' as const] : []),
      ...[...sends].flatMap(([to, send]) => connected(send) ? to : []),
    ]
  }
  /** A direct cycle is forbidden. A cycle containing a return send is
   * allowed because linkReturns puts a delay on that send. */
  function closesLoop(from: ChannelId, to: ChannelId, s?: MixerSettings) {
    if (!through || isReturn(from) || returns[from]) return false
    return reachesChannel(to, from, id => directOutputs(id, paths, feeds, returns, bus => wired(bus, s)))
  }
  /** A return as a sender: what it feeds, and whether those sends are open. */
  type Lane = Tap & {
    sends: Map<ChannelId, Send>
    open: boolean
    selected: boolean
    retireSelf?: { at: number; cancel: () => void }
  }
  const lanes = new Map<ChannelId, Lane>()
  let nextSelfRelease = Infinity
  /** One limiter and delay per feedback destination. */
  const loops = new Map<ChannelId, ReturnType<typeof returnLoop>>()
  function laneOf(id: ChannelId) {
    let lane = lanes.get(id)
    if (lane) return lane
    let tap: Tap
    if (isReturn(id)) {
      const unit = id === 'TapeA' ? tape?.a : tape?.b
      if (!unit) return
      const level = auxKey(id, 'Level')
      tap = { id, pre: unit.post, balance: unit.balance, fader: s => (s as Partial<TapeDesign>)[level] ?? tapeDesign.defaults[level] }
    } else {
      const strip = strips.find(strip => strip.id === id)!
      tap = { id, pre: strip.post, balance: strip.balance, fader: s => s[strip.dryKey] }
    }
    lane = { ...tap, sends: new Map(), open: false, selected: false }
    lanes.set(id, lane)
    return lane
  }
  function loopTo(id: ChannelId, target: AudioNode) {
    let loop = loops.get(id)
    if (!loop) {
      loop = returnLoop(nodes, target)
      loops.set(id, loop)
    }
    return loop
  }
  /** Returns with a send that leads back to them, straight or by way of others. */
  const circling = new Set<ChannelId>()
  const rests = new Map<ChannelId, ReturnType<typeof delayBank>>()
  type Lent = { insert: ReturnType<typeof createInsert>; balance: AudioNode; output: AudioNode }
  // In a loop Web Audio makes every delay line at least one render block long. That is 128
  // frames, where a return often waits for the others for 1 to 5. So a return in a loop
  // waits only behind its sends, on the way out. The loop then holds no more than its
  // effects and the one delay of returnLoop, and keeps its time whatever the others do.
  const insideWait = (id: ChannelId, wait: number) => circling.has(id) ? undefined : wait
  function waitBehind(id: ChannelId, { insert, balance, output }: Lent) {
    if (!circling.has(id)) return
    const wait = clock?.wait(id) ?? timing.returns
    const rest = residual(wait, insert.seconds)
    let bank = rests.get(id)
    if (rest && !bank) {
      balance.disconnect(output)
      bank = delayBank(balance)
      bank.output.connect(output)
      // Start from the plain wire, or a playing return would skip to an empty line.
      bank.move(0)
      rests.set(id, bank)
    }
    bank?.move(rest, wait)
  }
  // An effect that could not load takes its own delay with it. The rest then grows by as much.
  // An offline render gets no further update after the effects have loaded.
  for (const strip of strips) strip.insert.whenRetimed(() => waitBehind(strip.id, strip))
  if (tape) {
    const { a, b } = tape
    a.insert.whenRetimed(() => waitBehind('TapeA', a))
    b.insert.whenRetimed(() => waitBehind('TapeB', b))
  }
  /** Connect the sends that returns have now and drop the ones that went. */
  function linkReturns() {
    const ids = Object.keys(returns) as ChannelId[]
    const open = (from: ChannelId, to: ChannelId) => (returns[to]?.levels[from] ?? -60) > -60
    const next = (id: ChannelId) => {
      const out = directOutputs(id, paths, feeds, returns, wired)
      if (isReturn(id) || returns[id]) for (const to of ids) if (open(id, to)) out.push(to)
      return out
    }
    const circles = new Set<ChannelId>()
    circling.clear()
    nextSelfRelease = Infinity
    for (const [from, lane] of lanes) {
      for (const [to, send] of lane.sends) {
        // A self-send always goes through a delay. Music drops the edge
        // from the patch at the bottom stop. Let its 9 ms glide reach
        // silence before unplugging it, unless the return itself is gone.
        if (from === to) {
          const present = isReturn(to) ? !returns[to]?.removed : !!returns[to]
          if (present && !open(from, to) && send.wired() && ctx.currentTime > 0 && !('startRendering' in ctx)) {
            if (!lane.retireSelf) {
              // Stop can end mixer updates before this fade finishes. Only
              // disconnect this edge. Refreshing would wake sleeping racks.
              const at = ctx.currentTime + nodes.lead + .14
              lane.retireSelf = { at, cancel: atAudioTime(ctx, at, send.close) }
            }
            if (ctx.currentTime < lane.retireSelf.at) {
              nextSelfRelease = Math.min(nextSelfRelease, lane.retireSelf.at)
              circles.add(to)
              circling.add(from)
              continue
            }
          }
          lane.retireSelf?.cancel()
          delete lane.retireSelf
        }
        if ((isReturn(from) || returns[from]) && open(from, to)) continue
        send.close()
        lane.sends.delete(to)
      }
      if (!lane.sends.size) lanes.delete(from)
    }
    for (const to of ids) {
      const target = isReturn(to) ? (to === 'TapeA' ? tape?.a : tape?.b)?.input : inputs[to]
      if (!target) continue
      for (const from of Object.keys(returns[to]!.levels) as ChannelId[]) {
        if ((!isReturn(from) && !returns[from]) || !open(from, to)) continue
        const lane = laneOf(from)
        if (!lane) continue
        // Include other return sends and any strips on the way back.
        const feedback = reachesChannel(to, from, next)
        const input = feedback ? loopTo(to, target).input : target
        if (feedback) {
          circles.add(to)
          circling.add(from)
        }
        const old = lane.sends.get(to)
        if (old?.input === input) continue
        old?.close()
        lane.sends.set(to, sendFrom(lane, to, () => modeOf(to), () => returns[to]?.levels[from] ?? -60, input))
      }
    }
    for (const [to, loop] of loops) if (!circles.has(to)) {
      loop.close()
      loops.delete(to)
    }
    // Outside a loop the insert waits again, as on every strip.
    for (const [id, bank] of rests) if (!circling.has(id)) bank.move(0)
    relink = false
  }
  /** What a channel passes on to others now, through its fader, sends and monitors. */
  function wiresFrom(s: MixerFrame, from: ChannelId): LoopWire[] {
    const lane = isReturn(from) || returns[from]
    const fader = muted(s, from) ? 0 : busGain(faderLevel(s, from))
    const pan = (isReturn(from) ? (s as Partial<TapeDesign>)[auxKey(from, 'Pan')] ?? 0 : s[mixKey(from, 'Pan')]) / 100
    const wires: LoopWire[] = []
    const add = (to: ChannelId, gain: number, panned: boolean, delayed = false) =>
      wires.push({ from, to, gain, pan: panned ? pan : 0, delayed })
    const output = lane ? returns[from]?.to : paths[from]
    if (output && output !== 'sends') add(output, fader, true)
    const strip = strips.find(({ id }) => id === from)
    const sends: Iterable<[ChannelId, Send]> = lane || !strip
      ? lanes.get(from)?.sends ?? [] : [['TapeA', strip.a], ['TapeB', strip.b], ...strip.sends]
    for (const [to, send] of sends) {
      if (!send.wired() || !sending(s, modes, returns, from, to)) continue
      const mode = modeOf(to)
      const delayed = !!lane && send.input === loops.get(to)?.input
      add(to, busGain(send.read(s)) * (mode === 'post' ? fader : 1), mode !== 'pre', delayed)
    }
    if (!lane) for (const to of Object.keys(feeds) as Bus[]) if (feeds[to]!.bus === from) {
      const mixed = feeds[to]!.stage === 'mixer'
      add(to, mixed ? fader : 1, mixed)
    }
    return wires
  }
  // One 64-pass calculation per distinct feedback mix. A host can edit
  // the same frame in place, so compare the actual wires and their gains.
  const measured = new WeakMap<ReturnType<typeof returnLoop>, { wires: LoopWire[]; growth: number }>()
  function feedbackGrowth(loop: ReturnType<typeof returnLoop>, wires: LoopWire[]) {
    const last = measured.get(loop)
    if (last && last.wires.length === wires.length && wires.every((wire, i) => {
      const old = last.wires[i]!
      return wire.from === old.from && wire.to === old.to && wire.delayed === old.delayed &&
        wire.gain === old.gain && wire.pan === old.pan
    })) return last.growth
    const growth = loopGrowth(wires)
    measured.set(loop, { wires, growth })
    return growth
  }
  /** Count every way back to a return, also those through strips and groups.
   * Loops that do not share a circle leave each other alone. */
  function balanceLoops(s: MixerFrame) {
    const wires = new Map<ChannelId, LoopWire[]>()
    const from = (id: ChannelId) => {
      const known = wires.get(id) ?? wiresFrom(s, id)
      wires.set(id, known)
      return known
    }
    const next = (id: ChannelId) => from(id).map(wire => wire.to as ChannelId)
    const done = new Set<ChannelId>()
    for (const [id, leader] of loops) {
      if (done.has(id)) continue
      const reached = new Set([id])
      for (const at of reached) for (const to of next(at)) reached.add(to)
      const circle = new Set([...reached].filter(at => reachesChannel(at, id, next)))
      const growth = feedbackGrowth(leader, [...circle].flatMap(from).filter(wire => circle.has(wire.to as ChannelId)))
      for (const [to, loop] of loops) if (circle.has(to)) {
        loop.balance(growth)
        done.add(to)
      }
    }
  }
  /** Where a return plays. Nothing at all when it has its sends only. */
  const playsInto = (lane?: ReturnSends) =>
    !lane?.to ? direct : lane.to === 'sends' ? undefined : joins[lane.to]
  function moveReturn(id: ChannelId, from: AudioNode | undefined, to: AudioNode | undefined) {
    const output = isReturn(id) ? (id === 'TapeA' ? tape?.a : tape?.b)?.output : strips.find(strip => strip.id === id)!.output
    if (from === to) return
    if (from) output?.disconnect(from)
    if (to) output?.connect(to)
  }
  /** The strips from a return's output down to Main. */
  function laneToMain(id: ChannelId) {
    const path: Bus[] = []
    let node = returns[id]?.to
    while (node && node !== 'sends') {
      path.push(node)
      node = paths[node]
    }
    return path
  }
  // A return has already waited for both banks. Keep its path to Main
  // separate from dryTime, including groups and monitored copies downstream.
  type Strip = typeof strips[number]
  function branch(input: GainNode, target: GainNode) {
    const time = delayBank(input)
    // Keep the compensated signal available upstream of the solo gate.
    // A concurrent send must hear it on the same frame as the group.
    const gate = gain(1)
    time.output.connect(gate).connect(target)
    return { input, time, gate, close() { time.close(); gate.disconnect() } }
  }
  function junction(strip: Strip) {
    const { id } = strip
    const main = gain(1)
    main.connect(direct)
    let padding: ReturnType<typeof delayBank> | undefined
    inputs[id].disconnect(joins[id])
    const local = branch(inputs[id], joins[id])
    const incoming = new Map<Bus, ReturnType<typeof branch>>()
    let separate: ReturnType<typeof sendRack> | undefined
    // Only while a solo needs the same strip in two roles. Run the
    // excluded inputs through the strip settings for the sends alone.
    function sendRack() {
      const input = gain(1), pre = gain(1), balance = pan(0)
      const early = clock ? undefined : branch(gain(1), input)
      pre.connect(balance)
      const insert = createInsert(id, input, pre, readKey, undefined, tape?.library)
      type Wire = ReturnType<typeof branch>
      const sources = new Map<Wire, GainNode>()
      function listen(edge: Wire, hear: boolean, raw = false) {
        const source = early ? edge.input : edge.time.output
        const previous = sources.get(edge)
        const target = hear ? raw && early ? early.input : input : undefined
        if (previous === target) return
        if (previous) source.disconnect(previous)
        if (target) {
          source.connect(target)
          sources.set(edge, target)
        } else sources.delete(edge)
      }
      listen(local, true, true)
      return {
        pre, balance, insert, listen,
        align(plan: MixTiming) {
          // A group or post tap has already waited for the source bank.
          early?.time.move(residual(plan.sources, strip.wait), plan.sources)
        },
        close() {
          for (const source of sources.keys()) listen(source, false)
          early?.close()
          insert.close()
          pre.disconnect()
        }
      }
    }
    function sendAlso(other?: ReturnType<typeof sendRack>) {
      strip.a.also(other)
      strip.b.also(other)
      for (const send of strip.sends.values()) send.also(other)
    }
    function releaseRack() {
      if (!separate) return
      sendAlso()
      separate.close()
      separate = undefined
    }
    return {
      main, incoming,
      get before() { return local.time.seconds },
      get extra() { return separate?.insert },
      remove(from: Bus, edge: ReturnType<typeof branch>) {
        separate?.listen(edge, false)
        edge.close()
        incoming.delete(from)
      },
      // Keep the ordinary signal on the mix clock. A processor after an
      // already aligned return adds its own latency only to that return.
      // A subsequent send reads this same sum, like the meter and the print.
      align(s: MixerFrame, plan: MixTiming) {
        const total = (samples(plan.sources) + samples(plan.returns)) / ctx.sampleRate
        strip.wait = clock ? residual(clock.post(id), clock.pre(id)) : channelSeconds(s, id, ctx.sampleRate, !!ctx.audioWorklet)
        const before = clock?.pre(id) ?? residual(total, strip.wait)
        const wait = clock && !paths[id] ? residual(total, clock.post(id)) : 0
        if (wait && !padding) {
          main.disconnect(direct)
          padding = delayBank(main)
          padding.output.connect(direct)
        }
        padding?.move(wait, total)
        local.time.move(before, total)
        for (const [from, edge] of incoming) {
          const elapsed = clock
            ? feeds[id]?.bus === from && feeds[id]?.stage === 'pre' ? clock.pre(from) : clock.post(from)
            : junctions.has(from) ? total : rawFeed(from, id) ? 0 : plan.sources
          edge.time.move(residual(before, elapsed), total)
        }
        separate?.align(plan)
      },
      /** `chosen` is false for a strip that only carries a soloed track to Main,
       * as its group or with a return of that track. */
      update(s: MixerFrame, carrying: Set<Bus>, exclusive: boolean, sending: boolean, chosen: boolean) {
        const solo = carrying.has(id)
        const quiet = solo || !chosen
        adjust(main.gain, +(!exclusive || solo))
        adjust(local.gate.gain, +!quiet)
        if (!solo || !sending || !chosen) releaseRack()
        else if (!separate) {
          separate = sendRack()
          separate.align(timing)
        }
        for (const [from, edge] of incoming) {
          // The preceding member of a solo path must cross the gate. A group
          // takes its feeders by their own solo, but a monitor is a local sound.
          const block = paths[from] === id ? solo && !carrying.has(from) : quiet
          adjust(edge.gate.gain, +!block)
          separate?.listen(edge, block, rawFeed(from, id))
        }
        if (separate) {
          separate.insert.update(s, strip.wait, true, false, listener)
          adjust(separate.balance.pan, s[strip.panKey] / 100, true)
          sendAlso(separate)
        }
      },
      close() {
        releaseRack()
        padding?.close()
        main.disconnect()
        local.close()
        for (const edge of incoming.values()) edge.close()
        inputs[id].connect(joins[id])
      },
    }
  }
  const junctions = new Map<Bus, ReturnType<typeof junction>>()
  // Round each stage separately, as the delay lines do at 44.1 kHz.
  const samples = (seconds: number) => Math.round(seconds * ctx.sampleRate)
  const residual = (total: number, paid: number) => Math.max(0, samples(total) - samples(paid)) / ctx.sampleRate
  const rawFeed = (from: Bus, to: Bus) => feeds[to]?.bus === from && feeds[to]?.stage === 'pre' && !junctions.has(from)
  // Inputs from another strip may have paid a different part of the
  // delay. Keep a tap per wire until that wire moves.
  function inlet(to: Bus, from: Bus) {
    const point = junctions.get(to)
    if (!point) return inputs[to]
    let edge = point.incoming.get(from)
    if (!edge) {
      edge = branch(gain(1), joins[to])
      point.incoming.set(from, edge)
    }
    return edge.input
  }
  function afterReturns(next: Submix, listen: StripFeeds, lanes: StripReturns) {
    const downstream = new Set<Bus>()
    for (const lane of Object.values(lanes)) if (lane.to && lane.to !== 'sends') downstream.add(lane.to)
    for (const id of downstream) {
      const to = next[id]
      if (to && to !== 'sends') downstream.add(to)
      for (const bus of Object.keys(listen) as Bus[]) if (listen[bus]?.bus === id) downstream.add(bus)
    }
    return downstream
  }
  function linkJunctions(downstream: Set<Bus>) {
    for (const [id, point] of junctions) {
      if (!downstream.has(id)) {
        point.close()
        junctions.delete(id)
      } else for (const [from, edge] of point.incoming) {
        if (paths[from] === id || feeds[id]?.bus === from) continue
        point.remove(from, edge)
      }
    }
    for (const strip of strips) if (downstream.has(strip.id) && !junctions.has(strip.id))
      junctions.set(strip.id, junction(strip))
  }
  function alignInputs(s: MixerFrame, plan: MixTiming) {
    dryTime.move(plan.returns)
    for (const strip of strips) {
      const point = junctions.get(strip.id)
      if (point) point.align(s, plan)
      else strip.wait = returns[strip.id] ? clock?.wait(strip.id) ?? plan.returns : plan.sources
    }
  }
  const feedsReturns = (s: MixerFrame, id: ChannelId) => [...lanes.get(id)?.sends.keys() ?? []]
    .some(to => sending(s, modes, returns, id, to))
  /** Add the returns that hear these ones. A set hands out what joins it on the way. */
  function spread(s: MixerFrame, fed: Set<ChannelId>) {
    for (const id of fed) for (const to of lanes.get(id)?.sends.keys() ?? [])
      if (sending(s, modes, returns, id, to)) fed.add(to)
  }
  // The path to Main that a lent strip gets back.
  const homes = new Map<Bus, AudioNode>()
  function lend(next: StripReturns) {
    for (const strip of strips) {
      const { id, sends } = strip
      if (next[id] && !homes.has(id)) {
        homes.set(id, strip.main)
        setMainPath(id, direct)
      } else if (!next[id] && homes.has(id)) {
        setMainPath(id, homes.get(id)!)
        homes.delete(id)
      }
      for (const to of Object.keys(next) as Bus[]) {
        if (to !== id && !next[id] && next[to]!.levels[id] !== undefined && !sends.has(to)) sends.set(to, strip.sendTo(to))
      }
    }
  }
  function submix(value: Submix, sends = legacySends, listen: StripFeeds = {}, lent = noReturns) {
    const [next, nextModes, nextFeeds, nextReturns] = checkedMixRouting(stripOutputs, value, sends, listen, lent)
    const downstream = grouped ? groupMembers(next, nextFeeds, nextReturns) : afterReturns(next, nextFeeds, nextReturns)
    const switched = (id: Bus) => downstream.has(id) !== junctions.has(id)
    // Detach all changed edges first. Reversing a valid route must never
    // briefly form a Web Audio feedback loop or remove independent taps.
    const nextThrough = Object.values(nextReturns).some(lane => lane.to && lane.to !== 'sends')
    const changed = strips.filter(({ id }) => {
      const to = paths[id]
      return to !== next[id] || (to !== 'sends' && switched(to ?? id))
    })
    const moved = strips.filter(({ id }) =>
      feeds[id]?.bus !== nextFeeds[id]?.bus || feeds[id]?.stage !== nextFeeds[id]?.stage || (feeds[id] && switched(id)))
    if (!changed.length && !moved.length && nextModes.TapeA === modes.TapeA && nextModes.TapeB === modes.TapeB && nextReturns === returns) return
    modes = nextModes
    for (const { id, sends } of strips) for (const [to, send] of sends) {
      if (nextReturns[to] && !nextReturns[id]) continue
      send.close()
      sends.delete(to)
    }
    // Bring each return whose output changes back to Main first.
    const played = returns
    const rerouted = (Object.keys({ ...played, ...nextReturns }) as ChannelId[])
      .filter(id => played[id]?.to !== nextReturns[id]?.to)
    for (const id of rerouted) moveReturn(id, playsInto(played[id]), direct)
    for (const { id } of moved) {
      readers.get(id)?.()
      readers.delete(id)
    }
    for (const { id, output, main } of changed) {
      const previous = destination(id, paths[id], main)
      if (previous) output.disconnect(previous)
    }
    feeds = nextFeeds
    paths = next
    returns = nextReturns
    linkJunctions(downstream)
    through = nextThrough
    // An open send can now lead back to its own strip. Cut it before anything connects.
    for (const { id, a, b, sends } of strips) {
      for (const [to, send] of [['TapeA', a], ['TapeB', b], ...sends] as const)
        if (send.wired() && (returns[id] || returns[to]?.removed || closesLoop(id, to))) send.close()
    }
    for (const { id, output, main } of changed) {
      const target = destination(id, next[id], main)
      if (target) output.connect(target)
    }
    for (const { id } of moved) {
      const feed = nextFeeds[id]
      if (feed) readers.set(id, connectTap(feed.bus, feed.stage, inlet(id, feed.bus))!)
    }
    lend(nextReturns)
    for (const id of rerouted) moveReturn(id, direct, playsInto(nextReturns[id]))
    linkReturns()
    routed = Object.keys(next).length > 0
    refresh()
  }
  function update(s: MixerFrame, plan = mixTiming(s, immediate, ctx.sampleRate, !!ctx.audioWorklet, returns), area?: AreaResponse) {
    manualReady = false
    if (s !== hand) hand = undefined
    // The first host frame can arrive after submix(). Give each incoming
    // wire its own delay before opening the first source.
    const host = stripOutputs && !!s.hostedChains
    if (grouped !== host) {
      grouped = host
      if (routed || readers.size) {
        latest = undefined
        submix(paths, modes, feeds, returns)
      }
    }
    listener = area
    requested = plan
    clock = grouped ? groupTiming(s, plan, ctx.sampleRate, !!ctx.audioWorklet, paths, feeds, returns) : undefined
    timing = clock?.timing ?? plan
    alignInputs(s, timing)
    latest = s
    const soloed = (id: Bus) => s[mixKey(id, 'Solo')] >= 0.5
    // A soloed return is no reason to silence the strips that feed it.
    const solo = returns === noReturns ? anySolo(s) : strips.some(({ id }) => !returns[id] && soloed(id))
    // Returns that play through strips join the solo decisions. Others need none of this.
    const soloedTracks = (routed || through) && (only || solo) ? soloPath(s, paths, only) : undefined
    const audible = soloedTracks?.heard
    const deck = 'audioTapeBypass' in s ? s : tapeDesign.defaults
    const tapeSolo = tape && ((!returns.TapeA?.removed && deck.audioTapeASolo >= 0.5) ||
      (!returns.TapeB?.removed && deck.audioTapeBSolo >= 0.5))
    const returnsOnly = !only && (tapeSolo || strips.some(({ id }) => returns[id] && soloed(id)))
    // A soloed return still needs audio flowing through submixes and
    // post-fader sends. Silence only the dry path to the main output.
    if (stripOutputs) adjust(drySum.gain, returnsOnly ? 0 : 1)
    /** Strips that soloed returns play through. */
    const carrying = new Set<Bus>()
    if (through && returnsOnly) for (const id of Object.keys(returns) as ChannelId[]) {
      const on = isReturn(id) ? deck[auxKey(id, 'Solo')] >= 0.5 : soloed(id)
      if (on) for (const strip of laneToMain(id)) carrying.add(strip)
    }
    if (audible && through) {
      for (const id of carrying) audible.add(id)
      followReturns(s, modes, returns, paths, audible)
    }
    const fed = new Set<ChannelId>()
    for (const strip of strips) {
      if (returns[strip.id]) continue
      const selected = audible ? audible.has(strip.id) :
        only ? only === strip.id : !solo || s[mixKey(strip.id, 'Solo')] >= 0.5
      const open = selected && s[mixKey(strip.id, 'Mute')] < 0.5
      const a = strip.a(s, open, selected)
      const b = strip.b(s, open, selected)
      let sending = a || b
      strip.preSend = (a && modes.TapeA === 'pre') || (b && modes.TapeB === 'pre')
      for (const [to, send] of strip.sends) {
        if (!send(s, open, selected)) continue
        sending = true
        fed.add(to)
        strip.preSend ||= returns[to]!.mode === 'pre'
      }
      // A strip that is not heard has closed outputs already. Leave its own
      // sound running for a soloed strip that listens to it.
      const chosen = !audible?.has(strip.id) || soloedTracks!.sources.has(strip.id)
      junctions.get(strip.id)?.update(s, carrying, returnsOnly, sending, chosen)
      strip.insert.update(s, strip.wait, open || strip.preSend || strip.postReaders > 0, false, area)
      if (a) fed.add('TapeA')
      if (b) fed.add('TapeB')
      strip.sendOpen = open
      strip.dryOpen = open && (!returnsOnly || (stripOutputs && (strip.main === drySum || !!paths[strip.id])))
      adjust(strip.dry, strip.dryOpen ? busGain(s[strip.dryKey]) : 0)
      adjust(strip.pan, s[strip.panKey] / 100, true)
    }
    if ((relink && lanes.size) || (nextSelfRelease !== Infinity && ctx.currentTime >= nextSelfRelease)) linkReturns()
    if (lanes.size) spread(s, fed)
    tape?.update(deck, fed.has('TapeA'), fed.has('TapeB'), returnsOnly,
      [insideWait('TapeA', clock?.wait('TapeA') ?? timing.returns), insideWait('TapeB', clock?.wait('TapeB') ?? timing.returns)], area,
      feedsReturns(s, 'TapeA'), feedsReturns(s, 'TapeB'))
    if (tape) {
      if (nodes.lead) {
        closingGate(tape.a.output.gain)
        closingGate(tape.b.output.gain)
      }
      waitBehind('TapeA', tape.a)
      waitBehind('TapeB', tape.b)
    }
    for (const strip of strips) {
      if (!returns[strip.id]) continue
      strip.a(s, false, false)
      strip.b(s, false, false)
      strip.sendOpen = strip.preSend = false
      const open = fed.has(strip.id) && s[mixKey(strip.id, 'Mute')] < 0.5 && (!returnsOnly || soloed(strip.id))
      const running = open || (fed.has(strip.id) && feedsReturns(s, strip.id))
      strip.insert.update(s, insideWait(strip.id, strip.wait), running || strip.postReaders > 0, false, area)
      waitBehind(strip.id, strip)
      // Like A and B, a return without an active effect adds no dry copy.
      const works = strip.insert.processing
      strip.dryOpen = open && works
      const level = strip.dryOpen ? busGain(s[strip.dryKey]) : 0
      // An export loads its effects before the first sample. Keep that attack whole.
      if (!ctx.currentTime) nodes.initialize(strip.dry, level)
      else adjust(strip.dry, level)
      adjust(strip.pan, s[strip.panKey] / 100, true)
      const lane = lanes.get(strip.id)
      if (lane) {
        lane.selected = running && works
        lane.open = lane.selected && !muted(s, strip.id)
      }
    }
    for (const [id, lane] of lanes) {
      if (isReturn(id)) {
        lane.selected = fed.has(id)
        lane.open = lane.selected && !muted(s, id)
      }
      for (const send of lane.sends.values()) send(s, lane.open, lane.selected)
    }
    if (loops.size) balanceLoops(s)
    first = false
    // Ordinary hosted inserts leave the route alone. Taps, groups and
    // extended returns (including feedback loops) need the whole bank.
    manualReady = stripOutputs && !only && !solo && !returnsOnly && !routed && !readers.size && returns === noReturns
  }
  const processors = new Map<ChannelId, ReturnType<typeof createInsert>>(strips.map(strip=>[strip.id,strip.insert]))
  if(tape) {
    processors.set('TapeA',tape.a.insert)
    processors.set('TapeB',tape.b.insert)
  }
  const meterLevels: MeterReader = (id, stage) => {
    if (!stage) return readTap(taps[id])
    if (id === 'Master' || isOutputStage(stage)) return noSignal
    return readTap(processors.get(id)?.tap(stage, meters.release))
  }
  // An independent reader keeps a muted insert processing without opening
  // its dry output or either send. Only remove the reader's own connection.
  function connectTap(id: Bus, stage: StripTapStage, node: GainNode) {
    const strip = strips.find(strip => strip.id === id)
    if (!strip) return
    const source = stage === 'pre' ? joins[id] : stage === 'post' ? strip.post : stage === 'mixer' ? strip.output : undefined
    if (!source) return
    source.connect(node)
    if (stage === 'post' && ++strip.postReaders === 1 && latest && !strip.sendOpen && !strip.preSend)
      strip.insert.update(latest, insideWait(id, strip.wait), true, false, listener)
    let attached = true
    return () => {
      if (!attached) return
      attached = false
      source.disconnect(node)
      if (stage === 'post' && --strip.postReaders === 0 && latest && !strip.sendOpen && !strip.preSend)
        strip.insert.update(latest, insideWait(id, strip.wait), strip.dryOpen || !!lanes.get(id)?.selected, false, listener)
    }
  }
  return { inputs, setMainPath, submix, update, updateDry, manual, masterStart, monitor, meterLevels, readTap, releaseTap: meters.release, spectrum, connectTap,
    tapSeconds(id: Bus, stage: StripTapStage) {
      // A return routed into a group has already waited for both banks.
      const before = clock?.pre(id) ?? junctions.get(id)?.before ?? (returns[id] ? timing.sources : 0)
      return before + (stage === 'pre' ? 0 : processors.get(id)?.seconds ?? 0) + (stage === 'mixer' ? rests.get(id)?.seconds ?? 0 : 0)
    },
    scopeTap: (id: MeterId) => taps[id],
    insert: (id:ChannelId)=>processors.get(id),
    /** For an instrument with its own echo: the strip behind its devices and
     * pan, and its fader. */
    strip: (id: Bus) => strips.find(strip => strip.id === id)!,
    get ready(){
      const loaded = Promise.all(strips.map(strip => strip.insert.ready))
      if (returns === noReturns) return loaded
      const sends = [...junctions.values()].map(point => point.extra?.ready)
      // A lent strip opens once its effects run. Do not wait for the next frame.
      return Promise.all([loaded, ...sends] as const).then(([done]) => { refresh(); return done })
    },
    get timing(){return timing},
    align(plan: MixTiming) {
      if (plan === timing) return
      requested = plan
      if (clock && latest) return update(latest, plan, listener)
      timing = plan
      alignInputs(latest ?? mixerDefaults, plan)
      for (const strip of strips) {
        if (circling.has(strip.id)) waitBehind(strip.id, strip)
        else strip.insert.align(strip.wait)
        junctions.get(strip.id)?.extra?.align(strip.wait)
      }
      for (const [id, unit] of [['TapeA', tape?.a], ['TapeB', tape?.b]] as const) {
        if (!unit) continue
        if (circling.has(id)) waitBehind(id, unit)
        else unit.insert.align(plan.returns)
      }
    },
    silence() {
      manualReady = false
      if (hand) latest = Object.getPrototypeOf(hand) as MixerFrame
      hand = undefined
      meters.clear()
      for (const strip of strips) strip.insert.silence()
      for (const point of junctions.values()) point.extra?.silence()
    },
    close(){
      manualReady = false
      latest = hand = undefined
      for (const release of readers.values()) release()
      readers.clear()
      meters.clear()
      for (const point of junctions.values()) point.close()
      junctions.clear()
      for (const strip of strips) {
        if (grouped) {
          strip.a.close()
          strip.b.close()
          for (const send of strip.sends.values()) send.close()
        }
        strip.insert.close()
      }
      for (const lane of lanes.values()) {
        lane.retireSelf?.cancel()
        for (const send of lane.sends.values()) send.close()
      }
      lanes.clear()
      nextSelfRelease = Infinity
      for (const loop of loops.values()) loop.close()
      loops.clear()
      for (const bank of rests.values()) bank.close()
      rests.clear()
      dryTime.close()
    },
  }
}
