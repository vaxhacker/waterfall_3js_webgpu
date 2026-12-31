/** Strip adapters for Constellation's wet processors. The mixer owns audio
 * connections, including any briefly overlapping paths during a move.
 * The rack supplies the same swung pulses and modulation as for instruments. */
import { devices, rhythmLevel, type Rack, type Slot } from '@waterfallmusic/sdk/constellation/bank'
import type { Frame, Patch } from '@waterfallmusic/sdk/constellation/types'
import type { StreamPlayer } from '@waterfallmusic/sdk/constellation/voices'
import type { HostedChains, HostedInsert, HostedProcessor } from '@waterfallsim/studio/scene/effect-chains'
import type { TrackId } from '@waterfallsim/studio/scene/insert-design'

type Monitor = () => { root: number; tempo: number }
type Patches = Partial<Record<string, Patch>>
type Beat = { frame: Frame; patches: Patches }
type Listener = {
  update(): void
  pulse(beat: Beat): void
  /** An edit changed the pulses that are still to come. */
  refill(now: number, beats: readonly Beat[]): void
  /** The clock ends, or another one with a new tempo takes its place. */
  stop(): void
}
// The same instant in seconds, reached by two different sums.
const epsilon = 1e-9
// Its first part can have gone by before the clock or the effect came in.
const ends = ({ frame }: Beat) => frame.time - (frame.late ?? 0) + frame.seconds
export class InsertClock {
  readonly listeners = new Set<Listener>()
  patches: Patches = {}
  root = 0
  tempo = 0
  beats: Beat[] = []

  update(patches: Patches, root: number, tempo: number) {
    this.patches = patches
    this.root = root
    this.tempo = tempo
    for (const unit of this.listeners) unit.update()
  }

  pulse(frame: Frame, patches: Patches, now: number) {
    // A newly inserted step effect needs the current step and any pulses
    // already queued by the scheduler. Keep just that part of the clock.
    const beat = { frame, patches }
    this.beats = this.beats.filter(beat => ends(beat) > now)
    this.beats.push(beat)
    for (const unit of this.listeners) unit.pulse(beat)
  }

  /** Pulses go out ahead of time. After an edit these take the place of all
   * that begin from `now` on, in absolute seconds. */
  refill(now: number, beats: readonly Beat[]) {
    this.beats = [...this.beats.filter(({ frame }) => frame.time < now - epsilon), ...beats]
    for (const unit of this.listeners) unit.refill(now, beats)
  }

  stop() {
    this.beats = []
    this.patches = {}
    this.tempo = 0
    for (const unit of this.listeners) unit.stop()
  }
}

/** Separate clocks for the live graph and an offline render of the same song. */
export class StripProcessors {
  private readonly clocks = new WeakMap<BaseAudioContext, InsertClock>()
  private previous: Rack | undefined
  private chains: HostedChains = {}

  constructor(
    private readonly read: () => Rack,
    private readonly monitor?: Monitor,
    /** The object that stands for the open song. A recording is kept under it. */
    private readonly song: () => object = () => this,
  ) {}

  clock(ctx: BaseAudioContext) {
    let clock = this.clocks.get(ctx)
    if (!clock) {
      clock = new InsertClock()
      this.clocks.set(ctx, clock)
    }
    return clock
  }

  get order(): HostedChains {
    const rack = this.read()
    if (this.previous === rack) return this.chains
    const chains: Partial<Record<TrackId, HostedInsert[]>> = {}
    for (const [id, slot] of Object.entries(rack)) {
      if (!slot?.strip) continue
      const spec = devices[id]!
      const latency = spec.latency?.(slot.patch) ?? 0
      const frames = (_rate: number, worklets: boolean) => latency + (worklets ? 0 : (spec.bufferFrames ?? 0))
      const row: HostedInsert[] = chains[slot.strip] ?? []
      chains[slot.strip] = row
      row.push({
        key: 'constellation:' + id,
        index: slot.index!,
        frames,
        create: output => {
          const ctx = output.context
          const current = () => this.read()[id]
          return mount(
            id,
            current,
            output,
            frames(ctx.sampleRate, !!ctx.audioWorklet),
            this.clock(ctx),
            this.song,
            this.monitor,
          )
        },
      })
    }
    for (const row of Object.values(chains)) row.sort((a, b) => a.index - b.index)
    this.previous = rack
    this.chains = chains
    return chains
  }
}

function mount(
  id: string,
  read: () => Slot | undefined,
  output: AudioNode,
  frames: number,
  clock: InsertClock,
  song: () => object,
  monitor?: Monitor,
): HostedProcessor {
  const ctx = output.context
  const input = ctx.createGain()
  const dry = ctx.createGain()
  const wet = ctx.createGain()
  const envelope = ctx.createGain()
  const feed = ctx.createGain()
  const delay = frames ? ctx.createDelay((frames + 1) / ctx.sampleRate) : undefined
  if (delay) {
    delay.channelCount = 2
    delay.channelCountMode = 'explicit'
    delay.delayTime.value = frames / ctx.sampleRate
    input.connect(delay)
  }
  ;(delay ?? input).connect(dry).connect(output)
  envelope.connect(wet).connect(output)
  const unit: StreamPlayer = devices[id]!.create!(ctx, envelope)
  if (!unit.input) throw TypeError('Missing effect input ' + id)
  input.connect(feed).connect(unit.input)

  // Hold the aligned dry wire during a cold start. At offline time zero
  // both gains must already be in place for the first transient.
  let closed = false,
    open = false,
    loaded = !unit.ready
  let amount = -1,
    feeding = false,
    audible = true
  let ready: Promise<void> | undefined
  let pending: Promise<void> | undefined
  const glide = 0.008 // seconds, shared by both halves of the blend
  function set(param: AudioParam, value: number, at = ctx.currentTime) {
    if (amount < 0 || !ctx.currentTime) param.value = value
    else {
      param.cancelScheduledValues(ctx.currentTime)
      param.setTargetAtTime(value, at, glide)
    }
  }
  function blend() {
    const slot = read()
    const on = !!(open && slot?.on)
    const now = ctx.currentTime
    const start = on && !feeding ? now + frames / ctx.sampleRate : now
    if (amount < 0 || !now) feed.gain.value = Number(on)
    else if (on !== feeding) {
      // Fading both input and output together would dip at unity. Wait
      // eight time constants before resting the input (wet below -69 dB).
      feed.gain.cancelScheduledValues(now)
      if (on) feed.gain.setValueAtTime(1, now)
      else feed.gain.setTargetAtTime(0, now + 8 * glide, glide)
    }
    feeding = on
    const mix = loaded && on ? slot!.level / 100 : 0
    if (mix === amount) return
    set(dry.gain, audible ? 1 - mix : 0, start)
    set(wet.gain, mix, start)
    amount = mix
  }
  function tune(slot: Slot, patch: Patch, root: number, tempo: number) {
    unit.stream?.(song(), slot.patch)
    unit.update(patch, root, tempo)
  }
  // What went out for each pulse: the level of its step, and what the processor
  // was told if it can take its steps back.
  type Sent = { time: number; level: number; facts: string }
  let sent: Sent[] = []
  const describe = ({ frame, patches }: Beat, slot: Slot): Sent => ({
    time: frame.time,
    level: rhythmLevel(slot, frame.step),
    facts: unit.cancelPulses ? JSON.stringify([frame, patches[id] ?? slot.patch]) : '',
  })
  function shape({ frame }: Beat, level: number) {
    const time = Math.max(ctx.currentTime, frame.time)
    envelope.gain.setTargetAtTime(level, time, Math.min(0.008, frame.seconds / 8))
  }
  function play({ frame, patches }: Beat, slot: Slot) {
    const time = Math.max(ctx.currentTime, frame.time)
    const late = (frame.late ?? 0) + time - frame.time
    unit.pulse(patches[id] ?? slot.patch, { ...frame, time, ...(late > epsilon && { late }) })
  }
  /** Where two rows of pulses first differ, in seconds, or Infinity. */
  function firstChange(a: readonly Sent[], b: readonly Sent[], same: (a: Sent, b: Sent) => boolean) {
    const missing = (from: readonly Sent[], others: readonly Sent[]) =>
      from.filter(pulse => !others.some(other => same(pulse, other))).map(({ time }) => time)
    return Math.min(...missing(a, b), ...missing(b, a))
  }
  const listener: Listener = {
    update() {
      const slot = read()
      if (!slot?.on || closed) return
      tune(slot, clock.patches[id] ?? slot.patch, clock.root, clock.tempo)
      waitForUnit()
    },
    pulse(beat) {
      const slot = read()
      if (!slot?.on || closed) return
      const pulse = describe(beat, slot)
      sent = sent.filter(({ time }) => time >= ctx.currentTime - epsilon)
      sent.push(pulse)
      shape(beat, pulse.level)
      play(beat, slot)
    },
    refill(now, beats) {
      const slot = read()
      if (!slot?.on || closed) return
      const coming = beats.map(beat => ({ beat, ...describe(beat, slot) }))
      const queued = sent.filter(({ time }) => time >= now - epsilon)
      sent = [...sent.filter(({ time }) => time < now - epsilon), ...coming]
      // Keep the pulses before the first change. All later ones share its automation.
      const leveled = firstChange(queued, coming, (a, b) => a.time === b.time && a.level === b.level)
      if (leveled < Infinity) {
        envelope.gain.cancelScheduledValues(leveled)
        for (const { beat, time, level } of coming) if (time >= leveled) shape(beat, level)
      }
      const played = firstChange(queued, coming, (a, b) => a.facts === b.facts)
      if (played === Infinity || !unit.cancelPulses) return
      unit.cancelPulses(played)
      for (const { beat, time } of coming) if (time >= played) play(beat, slot)
    },
    stop() {
      sent = []
      if (closed) return
      envelope.gain.cancelScheduledValues(ctx.currentTime)
      unit.cancelPulses?.(ctx.currentTime)
    },
  }
  clock.listeners.add(listener)

  function update(enabled: boolean) {
    open = enabled
    const slot = read()
    if (open && slot?.on) {
      if (!clock.tempo && monitor && !('startRendering' in ctx)) {
        // Monitoring and live playing work even with the transport stopped.
        const { root, tempo } = monitor()
        tune(slot, slot.patch, root, tempo)
      } else if (!feeding && clock.tempo) {
        // A strip that was silent can still have some of these steps.
        listener.stop()
        listener.update()
        for (const beat of clock.beats) if (ends(beat) > ctx.currentTime) listener.pulse(beat)
      }
    }
    blend()
    waitForUnit()
  }
  function waitForUnit() {
    // Three Weirs can be waiting for local reels as well as its module.
    const loading = unit.ready
    if (loading && loading !== pending) {
      pending = loading
      ready = loading.then(
        () => {
          if (closed || pending !== loading) return
          loaded = true
          blend()
        },
        error => {
          // A failed live module leaves the compensated dry path intact.
          if ('startRendering' in ctx) throw error
        },
      )
    }
  }
  return {
    input,
    get ready() {
      return ready
    },
    // An offline return opens before its first sample. Offline rendering
    // awaits ready and cannot begin with a disconnected processor.
    get processing() {
      return amount > 0 || ('startRendering' in ctx && feeding && !!read()?.level)
    },
    update,
    route(pass) {
      if (pass === audible) return
      audible = pass
      set(dry.gain, audible ? 1 - amount : 0)
    },
    silence() {
      update(false)
    },
    close() {
      closed = true
      clock.listeners.delete(listener)
      unit.close()
      for (const node of [input, feed, delay, envelope, dry, wet]) node?.disconnect()
    },
  }
}
