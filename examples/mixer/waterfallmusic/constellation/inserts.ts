/** Strip adapters for Constellation's wet processors. The mixer owns audio
 * connections, including any briefly overlapping paths during a move.
 * The rack supplies the same swung pulses and modulation as for instruments. */
import { devices, rhythmLevel, type Rack, type Slot } from '@waterfallmusic/sdk/constellation/bank'
import type { Frame, Patch } from '@waterfallmusic/sdk/constellation/types'
import type { HostedChains, HostedInsert, HostedProcessor } from '@waterfallsim/studio/scene/effect-chains'
import type { TrackId } from '@waterfallsim/studio/scene/insert-design'

type Monitor = () => { root: number; tempo: number }
type Patches = Partial<Record<string, Patch>>
type Beat = { frame: Frame; patches: Patches }
type Listener = {
  update(): void
  pulse(beat: Beat): void
}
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
    this.beats = this.beats.filter(b => b.frame.time + b.frame.seconds > now)
    this.beats.push(beat)
    for (const unit of this.listeners) unit.pulse(beat)
  }

  stop() {
    this.beats = []
    this.patches = {}
    this.tempo = 0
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
  const unit = devices[id]!.create!(ctx, envelope)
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
  const listener: Listener = {
    update() {
      const slot = read()
      if (!slot?.on || closed) return
      unit.update(clock.patches[id] ?? slot.patch, clock.root, clock.tempo)
      waitForUnit()
    },
    pulse({ frame, patches }) {
      const slot = read()
      if (!slot?.on || closed) return
      const time = Math.max(ctx.currentTime, frame.time)
      envelope.gain.setTargetAtTime(rhythmLevel(slot, frame.step), time, Math.min(0.008, frame.seconds / 8))
      unit.pulse(patches[id] ?? slot.patch, { ...frame, time })
    },
  }
  clock.listeners.add(listener)

  function update(enabled: boolean) {
    open = enabled
    if (open && read()?.on) {
      if (!clock.tempo && monitor && !('startRendering' in ctx)) {
        // Monitoring and live playing work even with the transport stopped.
        const { root, tempo } = monitor()
        unit.update(read()!.patch, root, tempo)
      } else if (!feeding && clock.tempo) {
        listener.update()
        for (const beat of clock.beats) {
          if (beat.frame.time + beat.frame.seconds > ctx.currentTime) listener.pulse(beat)
        }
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
