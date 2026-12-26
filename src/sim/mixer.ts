import { atAudioTime, delayBank, immediate, mixTiming, type MixTiming } from './audio-timing'
import { type audioNodes, peakReader } from '../audio/core/audio-nodes'
import type { EffectChains } from './effect-chains'
import type { AreaResponse } from './environmental-acoustics'
import type { tapeRack } from './tape'
import { createInsert } from './insert'
import type { KeyReader } from './bus-glue'
import type { ChannelId } from './insert-design'
import { tape as tapeDesign, type TapeDesign, type TapeReturn } from './tape-design'

import { mixerBuses, type Bus } from '../audio/mixer/strip-catalog'
import { anySolo, busAudible, busGain, mixKey, noSignal, type MixerSettings, type MeterId, type MeterReader, type SpectrumReader } from './mixer-design'

export * from './mixer-design'
export { peakReader } from '../audio/core/audio-nodes'

type MixerFrame = (MixerSettings | (MixerSettings & TapeDesign)) & { effectChains?: EffectChains }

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
    entry.channelCountMode = 'explicit'
    entry.channelCount = 2
    inputs[id] = entry
    const balance = pan(0)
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
  function monitor(id?: Bus) {
    if (only === id) return
    only = id
    // Respond even if the next graphics frame is still being rendered.
    if (latest) update(latest, timing, listener)
  }
  function update(s: MixerFrame, plan = mixTiming(s), area?: AreaResponse) {
    listener = area
    timing = ctx.audioWorklet ? plan : immediate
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
      adjust(strip.dry, open && !returnsOnly ? busGain(s[strip.dryKey]) : 0)
      adjust(strip.pan, s[strip.panKey] / 100)
    }
    tape?.update(deck, sentA, sentB, returnsOnly, timing.returns, area)
    first = false
  }
  const processors = new Map<ChannelId, ReturnType<typeof createInsert>>(strips.map(strip=>[strip.id,strip.insert]))
  if(tape) {
    processors.set('TapeA',tape.a.insert)
    processors.set('TapeB',tape.b.insert)
  }
  const meterLevels: MeterReader = (id, stage) => {
    if (!stage) return readTap(taps[id])
    if (id === 'Master' || stage === 'Limiter') return noSignal
    return readTap(processors.get(id)?.tap(stage, meters.release))
  }
  return { inputs, update, monitor, meterLevels, readTap, releaseTap: meters.release, spectrum,
    scopeTap: (id: MeterId) => taps[id],
    insert: (id:ChannelId)=>processors.get(id),
    /** For an instrument with its own echo: the strip behind its devices and
     * pan, and its fader. */
    strip: (id: Bus) => strips.find(strip => strip.id === id)!,
    get ready(){return Promise.all(strips.map(strip=>strip.insert.ready))},
    get timing(){return timing},
    align(plan: MixTiming) {
      if (!ctx.audioWorklet || plan === timing) return
      timing = plan
      dryTime.move(plan.returns)
      for (const strip of strips) strip.insert.align(plan.sources)
      tape?.a.insert.align(plan.returns)
      tape?.b.insert.align(plan.returns)
    },
    silence() {
      meters.clear()
      for (const strip of strips) strip.insert.silence()
    },
    close(){
      meters.clear()
      for(const strip of strips)strip.insert.close()
      dryTime.close()
    },
  }
}
