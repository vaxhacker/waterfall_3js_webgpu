import { atAudioTime, delayBank, immediate, mixTiming, type MixTiming } from '@waterfallsim/studio/scene/audio-timing'
import { type audioNodes, peakReader } from '@waterfallsim/sdk/audio/nodes'
import type { EffectChains } from '@waterfallsim/studio/scene/effect-chains'
import type { TonePoint } from '@waterfallsim/sdk/audio/eq/bands'
import type { AreaResponse } from '@waterfallsim/studio/scene/environmental-acoustics'
import type { tapeRack } from '@waterfallsim/studio/scene/tape'
import type { ReturnFrame } from '@waterfallsim/studio/scene/return-stage'
import { createInsert } from '@waterfallsim/studio/scene/insert'
import type { InsertStage } from '@waterfallsim/studio/scene/insert-path'
import { isOutputStage, type OutputStage } from '@waterfallsim/studio/scene/master-output'
import type { KeyReader } from '@waterfallsim/studio/scene/bus-glue'
import type {ChannelId} from '@waterfallsim/studio/scene/insert-design'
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
export type StripFeeds = Readonly<Partial<Record<Bus, Readonly<{ bus: Bus; stage: StripTapStage; monitor?: 'in' | 'auto' | 'off'; armed?: boolean }>>>>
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
        Object.keys(feed).some(key => !['bus','stage','monitor','armed'].includes(key)) ||
        (Object.hasOwn(feed,'monitor') && !['in','auto','off'].includes(feed.monitor!)) ||
        (Object.hasOwn(feed,'armed') && typeof feed.armed !== 'boolean') ||
        !valid(feed.bus) || !['pre', 'post', 'mixer'].includes(feed.stage))
      throw TypeError('Invalid strip input or tap')
    if (paths[feed.bus] === to) throw RangeError('Strip already receives this output')
    if (stripReaches(paths, result, to, feed.bus)) throw RangeError('Audio routing cycle')
    result[to] = Object.freeze({ ...feed })
  }
  return Object.freeze(result)
}

/** A host can lend a spare strip to one more return. The strip keeps its own
 * inserts, pan and level, hears nothing but these sends and joins the mix
 * beside A and B. The simulator lends none. */
export type ReturnSends = Readonly<{ mode: 'pre' | 'post'; levels: Readonly<Partial<Record<Bus, number>>> }>
export type StripReturns = Readonly<Partial<Record<Bus, ReturnSends>>>
export const noReturns: StripReturns = Object.freeze({})
/** A return only receives sends, so no chain of returns and routes can feed back. */
export function checkedReturns(value: StripReturns, paths: Submix, feeds: StripFeeds): StripReturns {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw TypeError('Invalid returns')
  const ids = Object.keys(value) as Bus[]
  if (!ids.length) return noReturns
  const known = (id: string) => mixerBuses.some(bus => bus.id === id)
  const result: Partial<Record<Bus, ReturnSends>> = {}
  for (const id of ids) {
    const lane = value[id]
    if (!known(id) || !lane || typeof lane !== 'object' || (lane.mode !== 'pre' && lane.mode !== 'post') ||
        !lane.levels || typeof lane.levels !== 'object') throw TypeError('Invalid return')
    if (paths[id] || feeds[id] || Object.values(paths).includes(id) || Object.values(feeds).some(feed => feed.bus === id))
      throw RangeError('A return strip only receives sends')
    for (const [from, db] of Object.entries(lane.levels)) {
      if (!known(from) || Object.hasOwn(value, from)) throw RangeError('Only audio strips can send to a return')
      if (typeof db !== 'number' || !(db >= -60 && db <= 6)) throw RangeError('Send level must be -60 to 6 dB')
    }
    result[id] = Object.freeze({ mode: lane.mode, levels: Object.freeze({ ...lane.levels }) })
  }
  return Object.freeze(result)
}

// Validate before saving on a stopped player too. Otherwise an unsupported
// tap could leave a device that fails to reopen on every subsequent start.
export function checkedMixRouting(stripOutputs: boolean, value: Submix, sends: SendModes, feeds: StripFeeds,
  returns: StripReturns = noReturns) {
  const next = checkedSubmix(value)
  const inputs = checkedStripFeeds(feeds, next)
  const modes = checkedSends(sends)
  if (!stripOutputs && Object.keys(inputs).length) throw RangeError('Strip inputs require strip outputs')
  if (!stripOutputs && (modes.TapeA === 'pre' || modes.TapeB === 'pre'))
    throw RangeError('Pre sends require strip outputs')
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
type MixerFrame = (MixerSettings | (MixerSettings & ReturnFrame)) & { effectChains?: EffectChains }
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
  let timing: MixTiming = immediate
  let modes = legacySends
  let returns = noReturns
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
    const balance = pan(0)
    // Legacy sends branch off after pan and before Dry. At Dry −60 dB and B 0 dB the
    // strip meter sees silence while B still gets the full panned signal. Mute
    // closes the dry path and both sends.
    // A studio needs a stable pre-pan sum while inserts crossfade between
    // paths. Standalone mixers without strip outputs retain their direct wire.
    const post = stripOutputs ? gain(1) : undefined
    post?.connect(balance)
    const insert = createInsert(id, entry, post ?? balance, readKey, undefined, tape?.library)
    const dry = gain(1)
    balance.connect(dry).connect(drySum)
    taps[id] = dry
    // A silent auxiliary consumes no per-strip nodes until its first send.
    function auxiliary(mode: () => SendMode | undefined, read: (s: MixerSettings) => number, input?: AudioNode) {
      const fader = mixKey(id, 'Dry')
      let level: GainNode | undefined
      let wire: AudioNode | undefined
      const update = (s: MixerSettings, open: boolean, selected: boolean) => {
        const which = mode()
        const db = read(s)
        const active = (which === 'pre' ? selected : open) && db > -60
        if (active && input && !level) {
          level = gain(0)
          level.connect(input)
        }
        if (level) {
          const source = which === 'pre' ? post! : balance
          if (wire !== source) {
            wire?.disconnect(level)
            source.connect(level)
            wire = source
          }
          // A return solo closes the direct output. Its post-fader send
          // must keep following the fader while that output is closed.
          const scale = which === 'post' ? busGain(s[fader]) : 1
          adjust(level.gain, active ? busGain(db) * scale : 0)
        }
        return active
      }
      return Object.assign(update, { close() {
        if (level) wire?.disconnect(level)
        level?.disconnect()
      } })
    }
    const toA = mixKey(id, 'TapeA'), toB = mixKey(id, 'TapeB')
    return {
      a: auxiliary(() => modes.TapeA, s => s[toA], tape?.a.input),
      b: auxiliary(() => modes.TapeB, s => s[toB], sendB),
      sends: new Map<Bus, ReturnType<typeof auxiliary>>(),
      sendTo: (to: Bus) => auxiliary(() => returns[to]?.mode, () => returns[to]?.levels[id] ?? -60, inputs[to]),
      id,
      insert,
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
  function adjust(param: AudioParam, value: number) {
    if (first) nodes.initialize(param, value)
    else set(param, value, 0.009)
  }
  let only: Bus | undefined
  let latest: MixerFrame | undefined
  let listener: AreaResponse | undefined
  function refresh() {
    if (latest) update(latest, timing, listener)
  }
  function monitor(id?: Bus) {
    if (only === id) return
    only = id
    // Respond even if the next graphics frame is still being rendered.
    refresh()
  }
  // Between pictures the audio clock can move a dry fader. Reuse the last
  // mute, solo and return decisions. Only post-fader sends follow this move.
  function updateDry(s: MixerFrame) {
    if (!latest || latest === s) return
    for (const strip of strips) {
      if (latest[strip.dryKey] === s[strip.dryKey]) continue
      if (strip.dryOpen) adjust(strip.dry, busGain(s[strip.dryKey]))
      if (modes.TapeA === 'post') strip.a(s, strip.sendOpen, false)
      if (modes.TapeB === 'post') strip.b(s, strip.sendOpen, false)
      for (const [to, send] of strip.sends) if (returns[to]?.mode === 'post') send(s, strip.sendOpen, false)
    }
    latest = s
  }
  let paths: Submix = {}
  let routed = false
  // Pan Ford has its own master path through the bass headroom circuit.
  // Preserve that destination across a submix or a Sends Only round trip.
  function setMainPath(id: Bus, target: AudioNode) {
    const strip = strips.find(row => row.id === id)!
    if (!paths[id] && strip.main !== target) {
      strip.output.disconnect(strip.main)
      strip.output.connect(target)
    }
    strip.main = target
  }
  function destination(to: Submix[Bus], main: AudioNode) {
    return !to ? main : to === 'sends' ? undefined : inputs[to]
  }
  let feeds: StripFeeds = {}
  const readers = new Map<Bus, () => void>()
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
    // Detach all changed edges first. Reversing a valid route must never
    // briefly form a Web Audio feedback loop or remove independent taps.
    const changed = strips.filter(({ id }) => paths[id] !== next[id])
    const moved = strips.filter(({ id }) =>
      feeds[id]?.bus !== nextFeeds[id]?.bus || feeds[id]?.stage !== nextFeeds[id]?.stage)
    if (!changed.length && !moved.length && nextModes.TapeA === modes.TapeA && nextModes.TapeB === modes.TapeB && nextReturns === returns) return
    modes = nextModes
    for (const { id, sends } of strips) for (const [to, send] of sends) {
      if (nextReturns[to] && !nextReturns[id]) continue
      send.close()
      sends.delete(to)
    }
    for (const { id } of moved) {
      readers.get(id)?.()
      readers.delete(id)
    }
    for (const { id, output, main } of changed) {
      const previous = destination(paths[id], main)
      if (previous) output.disconnect(previous)
    }
    for (const { id, output, main } of changed) {
      const target = destination(next[id], main)
      if (target) output.connect(target)
    }
    for (const { id } of moved) {
      const feed = nextFeeds[id]
      if (feed) readers.set(id, connectTap(feed.bus, feed.stage, inputs[id])!)
    }
    feeds = nextFeeds
    paths = next
    lend(nextReturns)
    returns = nextReturns
    routed = Object.keys(next).length > 0
    refresh()
  }
  function soloPath(s: MixerFrame) {
    const selected = (id: Bus) => only ? only === id : s[mixKey(id, 'Solo')] >= 0.5
    const keep = new Set<Bus>()
    for (const { id } of strips) {
      // Solo a group to hear all its feeders. Solo a feeder to keep its
      // path to Main without also admitting the group's other feeders.
      const branch: Bus[] = []
      let node: Bus | 'sends' | undefined = id
      let heard = false
      while (node && node !== 'sends') {
        branch.push(node)
        heard ||= selected(node)
        node = paths[node]
      }
      if (heard) for (const member of branch) keep.add(member)
    }
    return keep
  }
  function update(s: MixerFrame, plan = mixTiming(s, immediate, ctx.sampleRate, !!ctx.audioWorklet, returns), area?: AreaResponse) {
    listener = area
    timing = plan
    // Both sends have already waited timing.sources. The dry sum bypasses both
    // return racks, so a single extra wait of timing.returns lines it up with the
    // processed sends.
    dryTime.move(timing.returns)
    latest = s
    const soloed = (id: Bus) => s[mixKey(id, 'Solo')] >= 0.5
    // A soloed return is no reason to silence the strips that feed it.
    const solo = returns === noReturns ? anySolo(s) : strips.some(({ id }) => !returns[id] && soloed(id))
    const audible = routed && (only || solo) ? soloPath(s) : undefined
    const deck = 'audioTapeBypass' in s ? s : tapeDesign.defaults
    const returnsOnly = !only && (!!tape?.solo(deck) || strips.some(({ id }) => returns[id] && soloed(id)))
    // A soloed return still needs audio flowing through submixes and
    // post-fader sends. Silence only the dry path to the main output.
    if (stripOutputs) adjust(drySum.gain, returnsOnly ? 0 : 1)
    let sentA = false,
      sentB = false
    const fed = new Set<Bus>()
    for (const strip of strips) {
      if (returns[strip.id]) continue
      const selected = audible ? audible.has(strip.id) :
        only ? only === strip.id : !solo || s[mixKey(strip.id, 'Solo')] >= 0.5
      const open = selected && s[mixKey(strip.id, 'Mute')] < 0.5
      const a = strip.a(s, open, selected)
      const b = strip.b(s, open, selected)
      strip.preSend = (a && modes.TapeA === 'pre') || (b && modes.TapeB === 'pre')
      for (const [to, send] of strip.sends) {
        if (!send(s, open, selected)) continue
        fed.add(to)
        strip.preSend ||= returns[to]!.mode === 'pre'
      }
      strip.insert.update(s, timing.sources, open || strip.preSend || strip.postReaders > 0, false, area)
      if (a) sentA = true
      if (b) sentB = true
      strip.sendOpen = open
      strip.dryOpen = open && (!returnsOnly || (stripOutputs && (strip.main === drySum || !!paths[strip.id])))
      adjust(strip.dry, strip.dryOpen ? busGain(s[strip.dryKey]) : 0)
      adjust(strip.pan, s[strip.panKey] / 100)
    }
    tape?.update(deck, sentA, sentB, returnsOnly, timing.returns, area)
    for (const strip of strips) {
      if (!returns[strip.id]) continue
      strip.a(s, false, false)
      strip.b(s, false, false)
      strip.sendOpen = strip.preSend = false
      const open = fed.has(strip.id) && s[mixKey(strip.id, 'Mute')] < 0.5 && (!returnsOnly || soloed(strip.id))
      strip.insert.update(s, timing.returns, open || strip.postReaders > 0, false, area)
      // Like A and B, a return without an active effect adds no dry copy.
      strip.dryOpen = open && (strip.insert.processing || !!strip.insert.avenue?.processing)
      const level = strip.dryOpen ? busGain(s[strip.dryKey]) : 0
      // An export loads its effects before the first sample. Keep that attack whole.
      if (!ctx.currentTime) nodes.initialize(strip.dry, level)
      else adjust(strip.dry, level)
      adjust(strip.pan, s[strip.panKey] / 100)
    }
    first = false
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
    const source = stage === 'pre' ? inputs[id] : stage === 'post' ? strip.post : stage === 'mixer' ? strip.output : undefined
    if (!source) return
    source.connect(node)
    if (stage === 'post' && ++strip.postReaders === 1 && latest && !strip.sendOpen && !strip.preSend)
      strip.insert.update(latest, returns[id] ? timing.returns : timing.sources, true, false, listener)
    let attached = true
    return () => {
      if (!attached) return
      attached = false
      source.disconnect(node)
      if (stage === 'post' && --strip.postReaders === 0 && latest && !strip.sendOpen && !strip.preSend)
        strip.insert.update(latest, returns[id] ? timing.returns : timing.sources, returns[id] ? strip.dryOpen : false, false, listener)
    }
  }
  return { inputs, setMainPath, submix, update, updateDry, monitor, meterLevels, readTap, releaseTap: meters.release, spectrum, connectTap,
    scopeTap: (id: MeterId) => taps[id],
    insert: (id:ChannelId)=>processors.get(id),
    /** For an instrument with its own echo: the strip behind its devices and
     * pan, and its fader. */
    strip: (id: Bus) => strips.find(strip => strip.id === id)!,
    get ready(){
      const loaded = Promise.all(strips.map(strip=>strip.insert.ready))
      // A lent strip opens once its effects run. Do not wait for the next frame.
      return returns === noReturns ? loaded : loaded.then(done => { refresh(); return done })
    },
    get timing(){return timing},
    align(plan: MixTiming) {
      if (plan === timing) return
      timing = plan
      dryTime.move(plan.returns)
      for (const strip of strips) strip.insert.align(returns[strip.id] ? plan.returns : plan.sources)
      tape?.a.insert.align(plan.returns)
      tape?.b.insert.align(plan.returns)
    },
    silence() {
      meters.clear()
      for (const strip of strips) strip.insert.silence()
    },
    close(){
      for (const release of readers.values()) release()
      readers.clear()
      meters.clear()
      for(const strip of strips)strip.insert.close()
      dryTime.close()
    },
  }
}
