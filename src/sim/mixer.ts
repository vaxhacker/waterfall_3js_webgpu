import { atAudioTime, delayBank, immediate, mixTiming, type MixTiming } from '@waterfallsim/studio/scene/audio-timing'
import { type audioNodes, peakReader } from '@waterfallsim/sdk/audio/nodes'
import type { EffectChains } from '@waterfallsim/studio/scene/effect-chains'
import type { TonePoint } from '@waterfallsim/sdk/audio/eq/bands'
import type { AreaResponse } from '@waterfallsim/studio/scene/environmental-acoustics'
import type { tapeRack } from '@waterfallsim/studio/scene/tape'
import type { ReturnFrame } from '@waterfallsim/studio/scene/return-stage'
import { hasTaps, tapKey, tapNumbers, tapTiming } from '@waterfallsim/studio/scene/multitap-design'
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

export type MeterId = Bus | TapeReturn | 'Master'
export type MeterStage = InsertStage | OutputStage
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
    // All sends branch off after pan and before Dry. At Dry −60 dB and B 0 dB the
    // strip meter sees silence while B still gets the full panned signal. Mute
    // closes every path.
    const insert = createInsert(id, entry, balance, readKey, undefined, tape?.library)
    const dry = gain(1)
    balance.connect(dry).connect(drySum)
    taps[id] = dry
    // A silent auxiliary consumes no per-strip nodes until its first send.
    function auxiliary(which: TapeReturn, input?: AudioNode) {
      const key = mixKey(id, which)
      let level: GainNode | undefined
      return (s: MixerSettings, open: boolean) => {
        const active = open && s[key] > -60
        if (active && input && !level) {
          level = gain(0)
          balance.connect(level).connect(input)
        }
        if (level) adjust(level.gain, active ? busGain(s[key]) : 0)
        return active
      }
    }
    return {
      a: auxiliary('TapeA', tape?.a.input),
      b: auxiliary('TapeB', sendB),
      id,
      insert,
      dry: dry.gain,
      sendOpen: false,
      dryOpen: false,
      pan: balance.pan,
      dryKey: mixKey(id, 'Dry'),
      panKey: mixKey(id, 'Pan'),
      balance,
      output: dry,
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
  // A test strike feeds the real wet path directly. Keep it open for the
  // tail when no source is sending. A ping must never alter a saved send,
  // bypass, solo, or fader, or escape as a dry transient during startup.
  let audition: { waiting: boolean; cancel?: () => void } | undefined
  let sentToA = false
  function stopAudition() {
    audition?.cancel?.()
    audition = undefined
  }
  function canPing(s: MixerFrame) {
    return 'audioReturnEchoMode' in s && s.audioReturnEchoMode >= 0.5 &&
      s.audioReturnEchoBypass < 0.5 && hasTaps(s) && s.audioTapeAMute < 0.5 &&
      s.audioTapeALevel > -60 && (s.audioTapeBSolo < 0.5 || s.audioTapeASolo >= 0.5)
  }
  function refresh() {
    if (latest) update(latest, timing, listener)
  }
  function pingEcho(strike: (target: AudioNode) => boolean) {
    const s = latest
    if (!s || !('audioReturnEchoMode' in s) || !tape || !canPing(s) || audition?.waiting) return false
    const { a } = tape
    const last = Math.max(...tapNumbers.filter(n => s[tapKey(n, 'Level')] > 0).map(n => tapTiming(s, n).first))
    stopAudition()
    const attempt: NonNullable<typeof audition> = { waiting: true }
    audition = attempt
    if (!sentToA) refresh()
    const finish = () => {
      if (audition !== attempt) return
      stopAudition()
      if (!sentToA) a.effect.close()
      refresh()
    }
    // Wait for both the delay and any fitted boards. An unconnected
    // AudioWorklet will otherwise miss the entire strike on the first press.
    void Promise.all([a.effect.ready, a.insert.ready]).then(() => {
      if (audition !== attempt) return
      attempt.waiting = false
      if (!a.effect.ping?.(strike)) {
        // Give the visible meter time to explain a failed worklet, even
        // when there are no source sends to keep the return open.
        if (!sentToA && a.effect.readTaps()?.state === 'unavailable') {
          attempt.cancel = atAudioTime(ctx, ctx.currentTime + 3, finish)
          return
        }
        return finish()
      }
      if (sentToA) return stopAudition()
      // Feedback is bounded to fall 60 dB within 12 seconds of the first hit.
      attempt.cancel = atAudioTime(ctx, ctx.currentTime + last + 12.2, finish)
    }, finish)
    return true
  }
  function monitor(id?: Bus) {
    if (only === id) return
    only = id
    // Respond even if the next graphics frame is still being rendered.
    refresh()
  }
  // Between pictures the audio clock can move a dry fader. Reuse the last
  // mute, solo and return decisions and leave sends and insert racks alone.
  function updateDry(s: MixerFrame) {
    if (!latest || latest === s) return
    for (const strip of strips) {
      if (strip.dryOpen && latest[strip.dryKey] !== s[strip.dryKey]) adjust(strip.dry, busGain(s[strip.dryKey]))
    }
    latest = s
  }
  function update(s: MixerFrame, plan = mixTiming(s, immediate, ctx.sampleRate, !!ctx.audioWorklet), area?: AreaResponse) {
    listener = area
    timing = plan
    // Both sends have already waited timing.sources. The dry sum bypasses both
    // return racks, so a single extra wait of timing.returns lines it up with the
    // processed sends.
    dryTime.move(timing.returns)
    latest = s
    const solo = anySolo(s)
    const deck = 'audioTapeBypass' in s ? s : tapeDesign.defaults
    const returnsOnly = !only && !!tape?.solo(deck)
    let sentA = false,
      sentB = false
    for (const strip of strips) {
      const open = busAudible(s, strip.id, solo, only)
      strip.insert.update(s, timing.sources, open, false, area)
      if (strip.a(s, open)) sentA = true
      if (strip.b(s, open)) sentB = true
      strip.sendOpen = open
      strip.dryOpen = open && !returnsOnly
      adjust(strip.dry, strip.dryOpen ? busGain(s[strip.dryKey]) : 0)
      adjust(strip.pan, s[strip.panKey] / 100)
    }
    sentToA = sentA
    if (audition && (!canPing(s) || (sentA && !audition.waiting))) stopAudition()
    tape?.update(deck, sentA || !!audition, sentB, returnsOnly, timing.returns, area)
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
  return { inputs, update, updateDry, monitor, pingEcho, meterLevels, readTap, releaseTap: meters.release, spectrum,
    scopeTap: (id: MeterId) => taps[id],
    insert: (id:ChannelId)=>processors.get(id),
    /** For an instrument with its own echo: the strip behind its devices and
     * pan, and its fader. */
    strip: (id: Bus) => strips.find(strip => strip.id === id)!,
    get ready(){return Promise.all(strips.map(strip=>strip.insert.ready))},
    get timing(){return timing},
    align(plan: MixTiming) {
      if (plan === timing) return
      timing = plan
      dryTime.move(plan.returns)
      for (const strip of strips) strip.insert.align(plan.sources)
      tape?.a.insert.align(plan.returns)
      tape?.b.insert.align(plan.returns)
    },
    silence() {
      stopAudition()
      meters.clear()
      for (const strip of strips) strip.insert.silence()
    },
    close(){
      stopAudition()
      meters.clear()
      for(const strip of strips)strip.insert.close()
      dryTime.close()
    },
  }
}
