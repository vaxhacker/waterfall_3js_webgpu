/** Strip adapters for Constellation's wet processors. The mixer owns audio
 * connections, including any briefly overlapping paths during a move.
 * The rack supplies the same swung pulses and modulation as for instruments. */
import { devices, rhythmLevel, type Rack, type Slot } from '@waterfallmusic/sdk/constellation/bank'
import type { Frame, Patch } from '@waterfallmusic/sdk/constellation/types'
import type { StreamPlayer } from '@waterfallmusic/sdk/constellation/voices'
import {
  effectOrder,
  type HostedChains,
  type HostedInsert,
  type HostedProcessor,
} from '@waterfallsim/studio/scene/effect-chains'
import {
  bindingDefault,
  deviceKeys,
  type LocalKey,
  type TrackId,
} from '@waterfallsim/studio/scene/insert-design'
import { devicesOf, type Devices } from '@waterfallsim/studio/scene/held-sound'
import { createInsert } from '@waterfallsim/studio/scene/insert'
import type { InsertFrame } from '@waterfallsim/studio/scene/insert-path'
import { rackSeconds, roomWait, type TimingState } from '@waterfallsim/studio/scene/audio-timing'
import { avenueSeconds } from '@waterfallsim/studio/scene/avenue'
import { emptyCopies, musicProcessing, type Copies, type NativeCopy } from '@waterfallmusic/sdk/effect-copies'

type Monitor = () => { root: number; tempo: number }
type Patches = Partial<Record<string, Patch>>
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
/** Seconds between the heads of a SPACEDUB, beyond the longest echo of other effects. The
 * ME-201 can add a third head three beats away at 40 BPM (4.5 s). Bound all head
 * selections, including independent physical heads (up to 4.4 s). */
export function tapeWait(s: TimingState, id: TrackId) {
  const key = deviceKeys(id)
  const read = (field: LocalKey) => s[key[field]] ?? bindingDefault(key[field])
  const tape =
    effectOrder(s, id).includes('SPACEDUB') &&
    Math.round(read('audioDubModel')) === 2 &&
    Math.round(read('audioEchoMachine')) !== 7 &&
    read('audioDubBypass') < 0.5 &&
    read('audioDubMix') > 0
  return tape ? 4.5 : 0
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
  /** When the song started on this audio clock, in seconds. */
  start: number | undefined
  /** Seconds that the mixer adds ahead of a place in the chain of a strip. The other
   * effects of this rack there are not in it. `waits` tells whether the strip waits for
   * its neighbours inside its chain. */
  wait: (strip: TrackId, index: number, waits: boolean) => number = () => 0
  /** Whether this file of an export only takes what passes through a strip. The sound
   * that the effects there make by themselves is in another file. */
  passes: (strip: TrackId) => boolean = () => false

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
  private readonly paths = new WeakMap<BaseAudioContext, Map<string, ReturnType<typeof createInsert>>>()
  private previousCopies: Copies = emptyCopies
  private previous: Rack | undefined
  private previousDevices: Devices | undefined
  private chains: HostedChains = {}

  constructor(
    private readonly read: () => Rack,
    private readonly monitor?: Monitor,
    /** The object that stands for the open song. A recording is kept under it. */
    private readonly song: () => object = () => this,
    private readonly copies: () => Copies = () => emptyCopies,
  ) {}

  clock(ctx: BaseAudioContext) {
    let clock = this.clocks.get(ctx)
    if (!clock) {
      clock = new InsertClock()
      this.clocks.set(ctx, clock)
    }
    return clock
  }

  path(ctx: BaseAudioContext | undefined, key: string) {
    return ctx && this.paths.get(ctx)?.get(key)
  }

  /** Reuse the Studio processor without applying the channel's analog tone or
   * its alignment delay twice. Only the outer chain owns compensation. */
  private native(key: string, copy: NativeCopy): HostedInsert {
    const { strip, effect, index } = copy
    const order = effect === 'Avenue' ? [] : [effect]
    const keys = deviceKeys(strip)
    const frameFor = (slot: NativeCopy): InsertFrame => {
      const frame: InsertFrame = { ...musicProcessing, effectChains: { [strip]: order } }
      Object.assign(frame, slot.patch)
      return frame
    }
    const initial = frameFor(copy)
    const frames = (rate: number, worklets: boolean) =>
      Math.round(
        rate *
          (effect === 'Avenue' && worklets
            ? avenueSeconds(initial.avenue?.[strip]?.patch, rate)
            : rackSeconds(initial, keys, order, rate, worklets)),
      )
    return {
      key,
      model: effect,
      index,
      frames,
      ...(effect === 'EQ' ? { equalizer: initial } : {}),
      roomWait: audioTempo => {
        const frame = Object.assign(frameFor(copy), { audioTempo })
        return roomWait(frame, strip, keys) + tapeWait(frame, strip)
      },
      create: (output, readKey, library) => {
        const ctx = output.context
        const input = ctx.createGain()
        const path = createInsert(strip, input, output, readKey, undefined, library, true, undefined, key)
        const paths = this.paths.get(ctx) ?? new Map()
        this.paths.set(ctx, paths)
        paths.set(key, path)
        const wait = frames(ctx.sampleRate, !!ctx.audioWorklet) / ctx.sampleRate
        let ready: Promise<void> | undefined
        let state = frameFor(copy)
        let wasOpen = false
        let last = copy
        return {
          input,
          get processing() {
            return path.processing
          },
          get ready() {
            return ready
          },
          get missing() {
            return Math.round((wait - path.reserved) * ctx.sampleRate) / ctx.sampleRate
          },
          whenRetimed: act => path.whenRetimed(act),
          update: (open, frame, area, loudness) => {
            const now = this.copies()[key]
            const changed = !ready || now !== last || open !== wasOpen
            wasOpen = open
            if (now && 'effect' in now && now !== last && now.effect === effect) {
              last = now
              state = frameFor(now)
            }
            state.audioTempo = frame?.audioTempo ?? this.monitor?.().tempo ?? 96
            state.audioLevel = frame?.audioLevel ?? 55
            if (strip === 'Master' && open) path.updateMaster(state, order, false, area, loudness)
            else path.update(state, wait, open, false, area)
            if (changed) ready = path.ready.then(() => {})
          },
          silence: () => path.pause(),
          close() {
            if (paths.get(key) === path) paths.delete(key)
            path.close()
            input.disconnect()
          },
        }
      },
    }
  }

  get order(): HostedChains {
    const rack = this.read()
    const copies = this.copies()
    const numbers = devicesOf(this.song())
    if (this.previous === rack && this.previousCopies === copies && this.previousDevices === numbers)
      return this.chains
    const chains: Partial<Record<TrackId, HostedInsert[]>> = {}
    const add = (key: string, id: string, slot: Slot, current: () => Slot | undefined) => {
      if (!slot.strip) return
      const spec = devices[id]!
      const latency = spec.latency?.(slot.patch) ?? 0
      const { longestEcho } = spec
      const frames = (_rate: number, worklets: boolean) => latency + (worklets ? 0 : (spec.bufferFrames ?? 0))
      const row: HostedInsert[] = chains[slot.strip] ?? []
      chains[slot.strip] = row
      const name = key === 'constellation:' + id ? id : key
      // History can put another device of this name in its place, with the same settings. The
      // mixer builds a processor for each model, so the number of the device is part of it.
      const device = numbers.get(name)
      row.push({
        key,
        model: device === undefined ? id : id + '#' + device,
        index: slot.index!,
        frames,
        ...(longestEcho && slot.on ? { roomWait: (tempo: number) => longestEcho(slot.patch, tempo) } : {}),
        create: output => {
          const ctx = output.context
          return mount(
            id,
            // What fades out no longer follows the name.
            () => (devicesOf(this.song()).get(name) === device ? current() : undefined),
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
            name,
          )
        },
      })
    }
    for (const [id, slot] of Object.entries(rack))
      if (slot?.strip) add('constellation:' + id, id, slot, () => this.read()[id])
    for (const [key, copy] of Object.entries(copies)) {
      if ('effect' in copy) {
        const row = chains[copy.strip] ?? []
        row.push(this.native(key, copy))
        chains[copy.strip] = row
      } else
        add(key, copy.module, copy, () => {
          const now = this.copies()[key]
          return now && 'module' in now ? now : undefined
        })
    }
    this.previousCopies = copies
    this.previousDevices = numbers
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
    facts: unit.cancelPulses ? JSON.stringify([frame, patches[address] ?? slot.patch]) : '',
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
      if (feeding && read()?.level && unit.unavailable)
        throw Error(`${devices[id]?.title ?? id} processor unavailable.`)
    },
    update() {
      const slot = read()
      if (!slot?.on || closed) return
      tune(slot, clock.patches[address] ?? slot.patch, clock.root, clock.tempo)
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
      unit.transportStopped?.()
    },
  }
  clock.listeners.add(listener)

  function replayPulses() {
    for (const beat of clock.beats) if (ends(beat) > ctx.currentTime) listener.pulse(beat)
  }
  function update(enabled: boolean, _frame?: InsertFrame, _area?: unknown, _loudness?: number, waits = true) {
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
    blend()
    listen()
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
      unit.close()
      for (const node of [input, feed, delay, envelope, dry, wet]) node?.disconnect()
    },
  }
}
