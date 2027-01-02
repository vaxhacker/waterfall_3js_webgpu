/** Strip adapters for Constellation's wet processors. The mixer owns audio
 * connections, including any briefly overlapping paths during a move.
 * The rack supplies the same swung pulses and modulation as for instruments. */
import { audioProcessorFailure } from '@waterfallsim/sdk/audio/kernel'
import { failRender } from '@waterfallsim/sdk/audio/render'
import { devices, rhythmLevel, type Rack, type Slot } from '@waterfallmusic/sdk/constellation/bank'
import type { Frame, Patch } from '@waterfallmusic/sdk/constellation/types'
import { isSilenced, type StreamPlayer } from '@waterfallmusic/sdk/constellation/voices'
import type { HostedChains, HostedInsert, HostedProcessor } from '@waterfallsim/studio/scene/effect-chains'
import type { TrackId } from '@waterfallsim/studio/scene/insert-design'
import type { Copies, NativeCopy } from '@waterfallmusic/sdk/effect-copies'
import type { Bus } from '@waterfallsim/studio/scene/strip-catalog'

const emptyCopies: Copies = Object.freeze({})
type Monitor = () => { root: number; tempo: number }
type Patches = Partial<Record<string, Patch>>
/** The way from a strip to an effect elsewhere that listens to it. */
export interface Sidechain {
  /** Called with every mixer frame, as the mixer can build its strips anew. */
  follow(): void
  close(): void
}
/** Connects a strip to the `key` of an effect on the strip `listener`. `late` tells by how many
 * seconds to hold it back, so that both reach the effect together. */
export type SidechainPatch = (
  from: Bus,
  to: AudioNode,
  listener: () => TrackId | undefined,
  late: () => number,
) => Sidechain
type Beat = { frame: Frame; patches: Patches }
type Listener = {
  check?(): void
  update(): void
  /** The song has a start now. */
  begin(): void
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
  /** Offline mixing adds the ringing end to the opening of this file. */
  foldTail = false
  /** No song ever runs on this clock. Its mixer is open for keys and pads only, and
   * all effects of the song are in it, also on strips that nobody plays. */
  parked = false
  /** When the song started on this audio clock, in seconds. */
  start: number | undefined
  /** Seconds that the mixer adds ahead of a place in the chain of a strip. The other
   * effects of this rack there are not in it. `waits` tells whether the strip waits for
   * its neighbours inside its chain. */
  wait: (strip: TrackId, index: number, waits: boolean) => number = () => 0
  /** Whether this file of an export only takes what passes through a strip. The sound
   * that the effects there make by themselves is in another file. */
  passes: (strip: TrackId) => boolean = () => false
  /** How an effect gets to hear another strip. Without a mixer there are none. */
  sidechain: SidechainPatch | undefined

  /** An offline probe must check for processor errors after rendering too. */
  check() {
    for (const unit of this.listeners) unit.check?.()
  }

  /** A later rack, with a new tempo, goes on with the same song. */
  begin(start: number) {
    if (this.start !== undefined) return
    this.start = start
    for (const unit of this.listeners) unit.begin()
  }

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
  /** Only the Studio host supplies additional inserts from the open song. */
  protected extra?: { read(): Copies; native(key: string, copy: NativeCopy): HostedInsert }
  private previousCopies: Copies = emptyCopies
  private previous: Rack | undefined
  private chains: HostedChains = {}

  constructor(
    private readonly read: () => Rack,
    protected readonly monitor?: Monitor,
    /** The object that stands for the open song. A recording is kept under it. */
    private readonly song: () => object = () => this,
    /** The strips of the live mixer. An export has strips of its own, see InsertClock. */
    private readonly sidechain?: SidechainPatch,
  ) {}

  clock(ctx: BaseAudioContext) {
    let clock = this.clocks.get(ctx)
    if (!clock) {
      clock = new InsertClock()
      clock.sidechain = this.sidechain
      this.clocks.set(ctx, clock)
    }
    return clock
  }

  get order(): HostedChains {
    const rack = this.read()
    const extra = this.extra
    const copies = extra?.read() ?? emptyCopies
    if (this.previous === rack && this.previousCopies === copies) return this.chains
    const chains: Partial<Record<TrackId, HostedInsert[]>> = {}
    const add = (key: string, id: string, slot: Slot, current: () => Slot | undefined) => {
      if (!slot.strip) return
      const spec = devices[id]!
      const latency = spec.latency?.(slot.patch) ?? 0
      const { longestEcho } = spec
      const frames = (_rate: number, worklets: boolean) => latency + (worklets ? 0 : (spec.bufferFrames ?? 0))
      const row: HostedInsert[] = chains[slot.strip] ?? []
      chains[slot.strip] = row
      row.push({
        key,
        model: id,
        index: slot.index!,
        frames,
        ...(longestEcho && slot.on ? { roomWait: (tempo: number) => longestEcho(slot.patch, tempo) } : {}),
        create: output => {
          const ctx = output.context
          return mount(
            id,
            current,
            output,
            frames(ctx.sampleRate, !!ctx.audioWorklet),
            this.clock(ctx),
            this.song,
            waits => {
              const { strip, index = 0 } = current() ?? slot
              const ahead = (this.order[strip!] ?? []).filter(effect => effect.index < index)
              const taken = ahead.reduce(
                (n, effect) => n + effect.frames(ctx.sampleRate, !!ctx.audioWorklet),
                0,
              )
              return taken / ctx.sampleRate + this.clock(ctx).wait(strip!, index, waits)
            },
            this.monitor,
            key === 'constellation:' + id ? id : key,
          )
        },
      })
    }
    for (const [id, slot] of Object.entries(rack))
      if (slot?.strip) add('constellation:' + id, id, slot, () => this.read()[id])
    if (extra)
      for (const [key, copy] of Object.entries(copies)) {
        if ('effect' in copy) {
          const row = chains[copy.strip] ?? []
          row.push(extra.native(key, copy))
          chains[copy.strip] = row
        } else
          add(key, copy.module, copy, () => {
            const now = extra.read()[key]
            return now && 'module' in now ? now : undefined
          })
      }
    this.previousCopies = copies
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
  /** Seconds that the sound of the song takes to get here. */
  delayed: (waits: boolean) => number,
  monitor: Monitor | undefined,
  address: string,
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
  const place = read()?.strip
  const unit: StreamPlayer = devices[id]!.create!(ctx, envelope, place, address)
  if (!unit.input) throw TypeError('Missing effect input ' + id)
  if (clock.foldTail) unit.foldTail?.()
  if (place && clock.passes(place)) unit.passOnly?.()
  if (clock.parked) unit.holdOnly?.()
  input.connect(feed).connect(unit.input)

  // The musician owns the dry level, even during startup. A failed
  // fully wet effect must never expose a clean copy of its input.
  let closed = false,
    open = false,
    loaded = !unit.ready
  let failure: Error | undefined
  let amount = -1,
    wetAmount = -1,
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
    const mix = on ? slot!.level / 100 : 0
    const active = loaded && !failure ? mix : 0
    if (mix !== amount) set(dry.gain, audible ? 1 - mix : 0, start)
    if (active !== wetAmount) set(wet.gain, active, start)
    amount = mix
    wetAmount = active
  }
  // When the song reached the effect, as it was last told, in seconds. It is told
  // once each time it goes on.
  let heard: number | undefined
  let waiting = true
  function listen() {
    if (!unit.hear) return
    const { start } = clock
    const away = !feeding || start === undefined
    if (heard !== undefined && away === (heard === Infinity)) return
    heard = away ? Infinity : Math.max(ctx.currentTime, start + delayed(waiting))
    unit.hear(heard)
  }
  // The other strip that this effect listens to, and the line from there. While the effect
  // is off the line is down, but it does not turn to its own strip for its last moment.
  let keyed: Bus | undefined
  let line: Sidechain | undefined
  function listenIn() {
    if (!unit.key || closed) return
    const slot = read()
    const from = clock.sidechain && slot?.sidechain !== slot?.strip ? slot?.sidechain : undefined
    if (from !== keyed || (line && !slot?.on)) {
      line?.close()
      line = undefined
      keyed = from
      unit.keyed?.(!!from)
    }
    if (from && slot?.on)
      line ??= clock.sidechain!(
        from,
        unit.key,
        () => read()?.strip,
        () => Math.max(0, delayed(waiting) - clock.wait(from, 0, false)),
      )
    line?.follow()
  }
  // During a latency change both paths still hear the same clock. Never
  // resize the outgoing FFT or let stale automation resize its replacement.
  const spec = devices[id]!
  const extra = ctx.audioWorklet ? 0 : (spec.bufferFrames ?? 0)
  const fits = (patch: Patch) => (spec.latency?.(patch) ?? 0) + extra === frames
  function tune(slot: Slot, patch: Patch, root: number, tempo: number) {
    if (!fits(slot.patch)) return
    unit.stream?.(song(), slot.patch)
    unit.update(patch === slot.patch || fits(patch) ? patch : slot.patch, root, tempo)
  }
  // What went out for each pulse: the level of its step, and what the processor
  // was told if it can take its steps back.
  // A frozen song patch can include ten entire Riffle patterns. Snapshot
  // it once per instance, separately from the small, changing pulse. A
  // modulator can reuse a mutable patch, so always snapshot those on send.
  let cached: Patch | undefined
  let snapshot = ''
  function settings(patch: Patch) {
    if (patch === cached) return snapshot
    const text = JSON.stringify(patch)
    if (Object.isFrozen(patch)) {
      cached = patch
      snapshot = text
    }
    return text
  }
  type Sent = { time: number; level: number; facts: string; settings: string }
  let sent: Sent[] = []
  const describe = ({ frame, patches }: Beat, slot: Slot): Sent => ({
    time: frame.time,
    level: rhythmLevel(slot, frame.step),
    facts: unit.cancelPulses ? JSON.stringify(frame) : '',
    settings: unit.cancelPulses ? settings(patches[address] ?? slot.patch) : '',
  })
  function shape({ frame }: Beat, level: number) {
    const time = Math.max(ctx.currentTime, frame.time)
    envelope.gain.setTargetAtTime(level, time, Math.min(0.008, frame.seconds / 8))
  }
  function play({ frame, patches }: Beat, slot: Slot) {
    const time = Math.max(ctx.currentTime, frame.time)
    const late = (frame.late ?? 0) + time - frame.time
    unit.pulse(patches[address] ?? slot.patch, { ...frame, time, ...(late > epsilon && { late }) })
  }
  /** Where two rows of pulses first differ, in seconds, or Infinity. */
  function firstChange(a: readonly Sent[], b: readonly Sent[], same: (a: Sent, b: Sent) => boolean) {
    const missing = (from: readonly Sent[], others: readonly Sent[]) =>
      from.filter(pulse => !others.some(other => same(pulse, other))).map(({ time }) => time)
    return Math.min(...missing(a, b), ...missing(b, a))
  }
  const listener: Listener = {
    check() {
      if (feeding && read()?.level && failure) throw failure
      if (feeding && read()?.level && unit.unavailable)
        throw Error(`${devices[id]?.title ?? id} processor unavailable.`)
    },
    update() {
      const slot = read()
      if (!slot?.on || closed) return
      tune(slot, clock.patches[address] ?? slot.patch, clock.root, clock.tempo)
      listenIn()
      waitForUnit()
    },
    begin: listen,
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
      const played = firstChange(queued, coming, (a, b) => a.facts === b.facts && a.settings === b.settings)
      if (played === Infinity || !unit.cancelPulses) return
      unit.cancelPulses(played)
      for (const { beat, time } of coming) if (time >= played) play(beat, slot)
    },
    stop() {
      sent = []
      if (closed) return
      envelope.gain.cancelScheduledValues(ctx.currentTime)
      unit.cancelPulses?.(ctx.currentTime)
      unit.transportStopped?.()
    },
  }
  clock.listeners.add(listener)

  function replayPulses() {
    for (const beat of clock.beats) if (ends(beat) > ctx.currentTime) listener.pulse(beat)
  }
  function update(enabled: boolean, _frame?: unknown, _area?: unknown, _loudness?: number, waits = true) {
    open = enabled
    waiting = waits
    const slot = read()
    if (open && slot?.on) {
      if (!clock.tempo && monitor && !('startRendering' in ctx)) {
        // Monitoring and live playing work even with the transport stopped.
        const { root, tempo } = monitor()
        tune(slot, slot.patch, root, tempo)
      } else if (!feeding && clock.tempo) {
        // A resumed recording can keep a pinned page. A real stop clears it.
        if (!unit.inputResumed) listener.stop()
        listener.update()
      }
      if (!feeding) {
        if (audible && amount >= 0) unit.inputResumed?.()
        if (clock.tempo) replayPulses()
      }
    }
    listenIn()
    waitForUnit()
    blend()
    listen()
  }
  function waitForUnit() {
    // Three Weirs can be waiting for local reels as well as its module.
    const loading = unit.ready
    if (loading && loading !== pending) {
      pending = loading
      if (failure) {
        // A later asset request may depend on this failed processor. Observe
        // its rejection without reopening the unit or losing the first cause.
        void loading.catch(() => {})
        return
      }
      if (loaded) {
        loaded = false
        blend()
      }
      ready = loading.then(
        () => {
          if (closed || pending !== loading) return
          loaded = true
          blend()
        },
        error => {
          if (closed || pending !== loading) return
          const name = devices[id]?.title ?? id
          failure = audioProcessorFailure(name, 'processor setup failed', error)
          blend()
          if ('startRendering' in ctx) {
            failRender(ctx, name)
            throw failure
          }
        },
      )
    }
  }
  return {
    input,
    get ready() {
      // Pulses and cancellations can follow the last update. Wait for
      // their delivery without changing the wet gain for a loaded unit.
      if ('startRendering' in ctx) {
        const sent = unit.ready
        if (sent && sent !== pending) return Promise.all([ready, sent]).then(() => {})
      }
      return ready
    },
    // An offline return opens before its first sample. Offline rendering
    // awaits ready and cannot begin with a disconnected processor.
    get processing() {
      return wetAmount > 0 || ('startRendering' in ctx && feeding && !!read()?.level)
    },
    /** The device, while it is switched on and could not load or has crashed. */
    get missing() {
      // Read the switch itself. The strip hears of it only with the next mixer frame.
      const slot = read()
      if (!feeding || !slot?.on || !slot.level || !(failure || isSilenced(envelope))) return undefined
      return devices[id]?.title ?? id
    },
    update,
    route(pass) {
      if (pass === audible) return
      audible = pass
      if (pass && feeding && unit.inputResumed) {
        unit.inputResumed()
        if (clock.tempo) replayPulses()
      }
      set(dry.gain, audible ? 1 - amount : 0)
    },
    silence() {
      update(false)
    },
    close() {
      closed = true
      clock.listeners.delete(listener)
      line?.close()
      unit.close()
      for (const node of [input, feed, delay, envelope, dry, wet]) node?.disconnect()
    },
  }
}
