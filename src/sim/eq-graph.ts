import { masterDelay } from '@waterfallsim/sdk/audio/mastering'
import { masteringLane, prepareMinimum } from '@waterfallsim/sdk/audio/eq/mastering-path'
import { atAudioTime, audioNodes, stereoAnalysers } from '@waterfallsim/sdk/audio/nodes'
import { eqPlan, inputEQDefaults, outputEQDefaults, type EQBus, type EQSolo, type Tuning } from '@waterfallsim/sdk/audio/eq/bands'

type Plan = ReturnType<typeof eqPlan>
type Bank = Plan['common']

// Identical shapes keep their history on every knob movement. Topology
// changes get a separate, short crossfade rather than a live type switch.
function sameBank(a: Bank, b: Bank, fixed: boolean) {
  return a.length === b.length && a.every(({ type, hz, q, gain }, i) => {
    const next = b[i]!
    return type === next.type && (!fixed || (hz === next.hz && q === next.q && gain === next.gain))
  })
}

function wetPath(input: AudioNode, output: AudioNode, plan: Plan) {
  const ctx = input.context
  const { gain, set, filter, initialize } = audioNodes(ctx)
  const entry = gain(1)
  const level = gain(0)
  const nodes: AudioNode[] = [entry, level]
  input.connect(entry)
  level.connect(output)

  function cascade(start: AudioNode, bank: Bank, channels = 2) {
    let end = start
    const filters = bank.map(({ type }) => {
      const stage = filter(type, 1000)
      // Keep the filter history when a short source ends and its upstream
      // gain node reverts to mono before the tail has decayed.
      stage.channelCountMode = 'explicit'
      stage.channelCount = channels
      nodes.push(stage)
      end = end.connect(stage)
      return stage
    })
    function update(params: Bank, initial: boolean) {
      for (let i = 0; i < filters.length; i++) {
        const f = filters[i]!
        const { hz, type, q, gain } = params[i]!
        // Web Audio specifies resonance in dB only on the two cuts.
        // At the cutoff a single low-pass or high-pass has amplitude Q. With Q = 2
        // at 1.2 kHz, 20 log10(2) = 6.02 dB matched the curve. A band-pass with
        // the same Q peaks at unity.
        const resonance = type === 'highpass' || type === 'lowpass' ? 20 * Math.log10(q) : q
        const frequency = Math.min(ctx.sampleRate * 0.49, hz)
        if (initial) {
          f.frequency.value = frequency
          f.gain.value = gain
          f.Q.value = resonance
        } else {
          set(f.frequency, frequency, 0.018)
          set(f.gain, gain, 0.018)
          set(f.Q, resonance, 0.018)
        }
      }
    }
    return { end, update, close: undefined }
  }

  // A mastering lane combines the two common cuts and its eight bands
  // before windowing. Cascading separate long kernels would add their delays.
  const common = cascade(entry, plan.engine ? [] : plan.common)
  function split() {
    if (!plan.mode) return [common.end]
    const split = ctx.createChannelSplitter(2)
    const ms = plan.mode === 1
    const primary = gain(ms ? 0.5 : 1)
    const secondary = gain(ms ? 0.5 : 1)
    nodes.push(split, primary, secondary)
    common.end.connect(split)
    split.connect(primary, 0)
    if (ms) {
      // M = (L + R) / 2 and S = (L - R) / 2. Duplicate mono before
      // splitting so a microphone produces no phantom Side component.
      const invert = gain(-1)
      nodes.push(invert)
      split.connect(primary, 1)
      split.connect(secondary, 0)
      split.connect(invert, 1).connect(secondary)
    } else split.connect(secondary, 1)
    return [primary, secondary]
  }
  const paths = split().map((source, i) => {
    const filters = plan.lanes[i]!.filters
    const channels = plan.mode ? 1 : 2
    const bank = plan.engine
      ? masteringLane(source, [...plan.common, ...filters], plan.engine, plan.oversample, channels, nodes)
      : cascade(source, filters, channels)
    const fader = gain(plan.lanes[i]!.level)
    nodes.push(fader)
    bank.end.connect(fader)
    return { bank, fader }
  })
  // Keep the delayed dry signal inside its owning path so an engine
  // transition never mixes the new response with the previous dry tap.
  const frames = masterDelay(ctx.sampleRate, plan.engine, plan.oversample)
  const wet = frames ? gain(plan.wet) : level
  const dry = frames ? gain(plan.dry) : undefined
  if (dry) {
    const delay = ctx.createDelay(frames / ctx.sampleRate + .001)
    delay.channelCountMode = 'explicit'
    delay.channelCount = 2
    delay.delayTime.value = frames / ctx.sampleRate
    entry.connect(delay).connect(dry).connect(level)
    wet.connect(level)
    nodes.push(delay, dry, wet)
  }
  if (plan.mode) {
    const merge = ctx.createChannelMerger(2)
    nodes.push(merge)
    const a = paths[0]!.fader
    const b = paths[1]!.fader
    a.connect(merge, 0, 0)
    if (plan.mode === 1) {
      const invert = gain(-1)
      nodes.push(invert)
      // L = M + S and R = M - S. Neither path is panned or normalized.
      a.connect(merge, 0, 1)
      b.connect(merge, 0, 0)
      b.connect(invert).connect(merge, 0, 1)
    } else b.connect(merge, 0, 1)
    merge.connect(wet)
  } else paths[0]!.fader.connect(wet)

  return {
    matches(next: Plan) {
      return (
        plan.engine === next.engine && plan.oversample === next.oversample &&
        plan.mode === next.mode &&
        sameBank(plan.common, next.common, !!plan.engine) &&
        paths.every((_, i) => sameBank(plan.lanes[i]!.filters, next.lanes[i]!.filters, !!plan.engine))
      )
    },
    update(next: Plan, initial: boolean) {
      if (dry && initial) {
        initialize(dry.gain, next.dry)
        initialize(wet.gain, next.wet)
      } else if (dry) {
        set(dry.gain, next.dry, .004)
        set(wet.gain, next.wet, .004)
      }
      common.update(next.common, initial)
      for (let i = 0; i < paths.length; i++) {
        const { bank, fader } = paths[i]!
        const channel = next.lanes[i]!
        bank.update(channel.filters, initial)
        if (initial) fader.gain.value = channel.level
        else set(fader.gain, channel.level, 0.006)
      }
    },
    level: level.gain,
    disconnect() {
      input.disconnect(entry)
      for (const { bank } of paths) bank.close?.()
      for (const node of nodes) node.disconnect()
    },
  }
}

// A separate tap per visible plot. Nothing here connects to speakers or
// capture. Stop both native analysis and JS polling when the view closes.
function plotReader(tap: AudioNode, release: () => void) {
  const ctx = tap.context
  const feed = tap.connect(ctx.createGain())
  // 8192 samples of history at 44.1/48 kHz. Keep the short time-domain
  // window for transients. Only the visible meter pays for a longer FFT.
  const { meters, samples, start, disconnect } = stereoAnalysers(ctx, feed, 0.16)
  const resolution = samples.length / ctx.sampleRate
  let edges = new Uint16Array(0)
  // Map logarithmic cells once per display size. At low frequencies a
  // single FFT line can span many columns. Above Nyquist draw silence.
  function boundaries(length: number) {
    if (edges.length === length+1) return
    edges=new Uint16Array(length+1)
    for(let i=0;i<=length;i++)
      edges[i]=Math.min(samples.length/2,Math.max(1,Math.round(20*resolution*1000**(i/length))))
  }
  let closed = false
  for (const meter of meters) meter.smoothingTimeConstant = 0.58
  function read(bins?: Float32Array, left?: Float32Array, right?: Float32Array) {
    if (closed || (ctx.state !== 'running' && !('startRendering' in ctx))) return false
    if (bins) {bins.fill(0);boundaries(bins.length)}
    for (const [ear, meter] of meters.entries()) {
      if (bins) {
        meter.getFloatFrequencyData(samples)
        let first = edges[0]!
        for (let i = 0; i < bins.length; i++) {
          const next = edges[i+1]!
          const end = Math.min(meter.frequencyBinCount, Math.max(first + 1, next))
          let peak = -90
          for (let k = first; k < end; k++) peak = Math.max(peak, samples[k]!)
          bins[i] = Math.max(bins[i]!, Math.min(1, (peak + 90) / 90))
          first = next
        }
      }
      const wave = ear ? right : left
      if (!wave) continue
      meter.getFloatTimeDomainData(samples)
      let first = start
      for (let i = 0; i < wave.length; i++) {
        const end = start + Math.round(((i + 1) * (samples.length - start)) / wave.length)
        let peak = 0
        for (let k = first; k < end; k++) if (Math.abs(samples[k]!) > Math.abs(peak)) peak = samples[k]!
        wave[i] = peak
        first = end
      }
    }
    return true
  }
  function close() {
    if (closed) return
    closed = true
    tap.disconnect(feed)
    feed.disconnect()
    disconnect()
    release()
  }
  return { read, close }
}

export interface EQScope {
  readonly sampleRate: number
  open(pre: boolean): ReturnType<typeof plotReader>
  tap(pre: boolean): { node: AudioNode; close(): void }
  monitor(solo?: EQSolo): void
}

// Own the entire wet branch. The permanent, unity dry wire is the only
// signal path when flat or bypassed. An input instance feeds detection only.
export function createEqualizer<B extends EQBus>(
  ctx: BaseAudioContext, bus: B, deferred?: () => Tuning<B> | undefined,
) {
  const { gain, initialize, lead } = audioNodes(ctx)
  const input = gain(1)
  const output = gain(1)
  const direct = gain(1)
  input.channelCountMode = 'explicit'
  input.channelCount = 2
  input.connect(direct).connect(output)

  const readers = new Set<{ close(): void }>()
  const keys = Object.keys(bus === 'audio' ? outputEQDefaults : inputEQDefaults) as (keyof Tuning<B>)[]
  const snapshot = new Float64Array(keys.length)
  const retiring: { at: number; path: ReturnType<typeof wetPath> }[] = []
  let release: (() => void) | undefined
  function collect() {
    let next = retiring[0]
    while (next && next.at <= ctx.currentTime) {
      next.path.disconnect()
      retiring.shift()
      next = retiring[0]
    }
    if (next && !release) {
      // The input detector has no speaker route. Keep even the silent
      // cleanup marker on the analyser branch that pulls this EQ.
      release = atAudioTime(ctx, next.at, () => {
        release = undefined
        collect()
      }, bus === 'chain' ? output : ctx.destination)
    }
  }
  let opened = -1
  let seconds = 0
  let pending: (() => void) | undefined
  let queued = false
  const targets = new WeakMap<AudioParam, number>()
  function fade(param: AudioParam, value: number, start: number, first: boolean) {
    if (!first && targets.get(param) === value) return
    targets.set(param, value)
    if (first) initialize(param, value)
    else param.setTargetAtTime(value, start, .004)
  }
  let active: ReturnType<typeof wetPath> | undefined
  let latest: Tuning<B> | undefined
  let ready: Promise<void> | undefined
  let processing = false
  let solo: EQSolo | undefined
  let closed = false
  function update(s: Tuning<B>, force = false) {
    if (closed) return
    const now = ctx.currentTime
    if (retiring.length) collect()
    const first = !latest || now === 0
    latest = s
    // Modulation reuses a frame object. Compare values without allocating
    // section arrays for an unrelated water, camera or mixer update.
    let changed = first || force
    for (let i = 0; i < keys.length; i++) {
      const value = s[keys[i]!]
      if (snapshot[i] !== value) {
        snapshot[i] = value
        changed = true
      }
    }
    if (!changed) return
    const plan = eqPlan(bus, s, solo)
    if (plan.engine === 1 && plan.wet) ready ??= prepareMinimum(ctx)
    const wait = plan.wet ? masterDelay(ctx.sampleRate, plan.engine, plan.oversample) / ctx.sampleRate : 0
    // A knob drag can send dozens of kernel edits during one Max delay.
    // Finish the current handoff, then apply just the most recent frame.
    // A bypass or latency change must follow the mixer clock immediately.
    // Minimum phase at 1× and bypass both report zero frames. Never
    // queue a dry request behind a same-delay filter being primed.
    if (pending && !first && plan.wet && wait === seconds && !force) {
      queued = true
      return
    }
    if (pending) {
      pending()
      pending = undefined
      queued = false
    }
    const sameDelay = wait === seconds
    seconds = wait
    // Choosing a lane view alone must not allocate a stereo matrix.
    // Flat delayed audio still needs a clock, but it must not open a
    // parallel return and add a second dry copy to the mix.
    const shaped = !!(plan.wet && (plan.common.length ||
      plan.lanes.some(lane => lane.filters.length || (plan.mode && lane.level !== 1))))
    const process = !!wait || shaped
    processing = shaped || Math.abs(plan.dry + plan.wet - 1) > 1e-8
    const replace = process && !active?.matches(plan)
    // Build the silent replacement before scheduling the old path out.
    // Kernel design and connecting two lanes can span an output callback.
    // A start measured before construction can mute the only ready path.
    const replacement = replace ? wetPath(input, output, plan) : undefined
    // Live devices pull several quanta at once. When the delay stays the
    // same, allow a whole callback for the new graph to begin rendering
    // before counting its own delay. Latency changes follow the mix clock.
    const warm = sameDelay && plan.engine && !('startRendering' in ctx)
      ? Math.max(.012, (ctx as AudioContext).baseLatency || 0) : 0
    const fill = !first && replace ? wait + warm : 0
    const start = ctx.currentTime + lead + fill
    if (fill) {
      const previous = active
      const before = targets.get(direct.gain)
      const cancel = atAudioTime(ctx, start + .024, () => {
        pending = undefined
        if (queued && latest) {
          queued = false
          update(latest, true)
        }
      })
      // A bypass, solo release or new resolution may supersede the edit
      // before its kernel is ready. Revoke both halves of the future fade.
      // Otherwise a stale mute can silence the dry wire well after bypass.
      pending = () => {
        cancel()
        if (ctx.currentTime >= start) return
        active?.disconnect()
        active = previous
        direct.gain.cancelScheduledValues(start)
        if (before !== undefined) targets.set(direct.gain, before)
        if (previous) {
          previous.level.cancelScheduledValues(start)
          targets.delete(previous.level)
          if (retiring.at(-1)?.path === previous) retiring.pop()
        }
        opened = -1
      }
    }
    if (active && (!process || replace)) {
      // A suspended clock can still receive edits. Discard an unplayed
      // replacement instead of queuing more fades at the same time.
      if (first || (!fill && opened === now)) active.disconnect()
      else {
        fade(active.level, 0, start, false)
        retiring.push({ path: active, at: start + .064 })
        // The last edit may be followed by no further updates.
        collect()
      }
      active = undefined
    }
    const dry = wait ? 0 : plan.dry + (process ? 0 : plan.wet)
    fade(direct.gain, dry, start, first)
    if (process) {
      const created = !active
      if (created) opened = now
      active ??= replacement!
      active.update(plan, first || created)
      if (created && !first) initialize(active.level, 0)
      fade(active.level, wait ? 1 : plan.wet, start, first)
    }
  }
  const scope: EQScope = {
    sampleRate: ctx.sampleRate,
    tap(pre) {
      const source = pre ? input : output
      const node = ctx.createGain()
      const tap = { node, close() {
        if (!readers.delete(tap)) return
        source.disconnect(node)
        node.disconnect()
      } }
      if (!closed) {
        source.connect(node)
        readers.add(tap)
      }
      return tap
    },
    open(pre) {
      const reader = plotReader(pre ? input : output, () => readers.delete(reader))
      if (closed) reader.close()
      else readers.add(reader)
      return reader
    },
    monitor(next) {
      if (closed || solo === next) return
      solo = next
      // Audition can make an otherwise inaudible frequency or Q audible.
      // Pull a skipped flat frame before opening the solo path.
      const current = deferred?.() ?? latest
      if (current) update(current, true)
    },
  }
  function disconnect() {
    if (closed) return
    closed = true
    release?.()
    pending?.()
    for (const reader of readers) reader.close()
    for (const { path } of retiring) path.disconnect()
    retiring.length = 0
    active?.disconnect()
    for (const node of [input, direct, output]) node.disconnect()
  }
  return {
    input, output, update, scope, disconnect,
    get ready() { return ready },
    get seconds() { return seconds },
    get processing() { return processing },
    get observed() { return !!(solo || readers.size) },
  }
}
