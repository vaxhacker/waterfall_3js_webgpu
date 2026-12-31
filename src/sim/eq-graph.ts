import { isLinearPhase, masterCoefficients, masterDelay } from '@waterfallsim/sdk/audio/mastering'
import { designMoving, isMovingPlan, isSpectralPlan, movingPath, prepareMoving, readyPlan } from '@waterfallsim/sdk/audio/eq/moving-path'
import { masteringLane, prepareMinimum } from '@waterfallsim/sdk/audio/eq/mastering-path'
import { atAudioTime, audioNodes, stereoAnalysers, stereoSpectrum } from '@waterfallsim/sdk/audio/nodes'
import { eqDelay, eqPlan, inputEQDefaults, movingSections, outputEQDefaults, toneCurve, type EQBus, type EQSolo, type Tuning } from '@waterfallsim/sdk/audio/eq/bands'

type Plan = ReturnType<typeof eqPlan>
type Bank = Plan['common']

// Identical shapes keep their history on every knob movement. Topology
// changes get a separate, short crossfade rather than a live type switch.
// A moving band and its filter at rest have to turn together. Those of Web
// Audio glide on their own clock, so a band that moves gets a new path in
// Classic too when its filter turns.
function sameBank(a: Bank, b: Bank, fixed: boolean) {
  return a.length === b.length && a.every(({ type, hz, q, gain, analog, around, band }, i) => {
    const next = b[i]!
    return type === next.type && (!(fixed || band || next.band) || (hz === next.hz && q === next.q && gain === next.gain && around === next.around &&
      (analog === next.analog || !!analog?.every((v, k) => v === next.analog?.[k]))))
  })
}

/** Time constant of a filter that glides, in seconds. */
const turning = .018
/** Two places in every octave from 20 Hz to 20 kHz. */
const places = Array.from({ length: 21 }, (_, i) => 20 * 2 ** (i / 2))
/** The largest difference between two banks in dB. What both hold down by more
 * than 24 dB counts as silent. */
function apart(a: Bank, b: Bank, rate: number) {
  const at = [...places, ...[...a, ...b].map(section => section.hz)]
  const one = toneCurve(a, at, rate), two = toneCurve(b, at, rate)
  return one.reduce((most, db, i) => Math.max(most, Math.abs(Math.max(-24, db) - Math.max(-24, two[i]!))), 0)
}

/** Seconds until the resting filters of moving bands have built up, to a
 * thousandth. A new path starts with empty ones. A deep narrow cut in the bass
 * lets its note through until then, and the movement that belongs to it would
 * make that note louder by as much. At most a quarter of a second. */
function settling(plan: Plan, rate: number) {
  let radius = 0
  for (const { moving, spectral } of plan.lanes) for (const band of [...moving, ...spectral]) {
    if (!band.gain) continue
    for (const section of movingSections(band, band.gain * band.scale)) {
      const [, , , a0, a1, a2] = masterCoefficients(section, rate), root = a1 * a1 - 4 * a0 * a2
      radius = Math.max(radius, root < 0 ? Math.sqrt(a2 / a0) : (Math.abs(a1) + Math.sqrt(root)) / (2 * a0))
    }
  }
  return radius ? Math.min(.25, Math.log(1000) / -Math.log(radius) / rate) : 0
}

function wetPath(input: AudioNode, output: AudioNode, plan: Plan, moving?: ReturnType<typeof movingPath>) {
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
          set(f.frequency, frequency, turning)
          set(f.gain, gain, turning)
          set(f.Q, resonance, turning)
        }
      }
    }
    return { end, update, close: undefined }
  }

  // A mastering lane combines the two common cuts and its eight bands
  // before windowing. Cascading separate long kernels would add their delays.
  function source() {
    // Spectral bands that are soloed away still hold their place in time.
    const late = eqDelay(plan, ctx.sampleRate) - masterDelay(ctx.sampleRate, plan.engine, plan.oversample) - (moving?.frames ?? 0)
    if (moving) return moving.output.connect(track(late > 0 ? holding(late) : gain(1)))
    return late > 0 ? entry.connect(track(holding(late))) : entry
  }
  function track<T extends AudioNode>(node: T) {
    nodes.push(node)
    return node
  }
  function holding(frames: number) {
    const delay = ctx.createDelay(frames / ctx.sampleRate + .001)
    delay.channelCountMode = 'explicit'
    delay.channelCount = 2
    delay.delayTime.value = frames / ctx.sampleRate
    return delay
  }
  const start = source()
  const common = cascade(start, plan.engine ? [] : plan.common)
  function split() {
    if (!plan.mode) return [common.end]
    const split = ctx.createChannelSplitter(2)
    // The moving bands have already split Mid from Side.
    const ms = plan.mode === 1 && !moving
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
  const frames = eqDelay(plan, ctx.sampleRate)
  const wet = frames ? gain(plan.wet) : level
  const dry = frames ? gain(plan.dry) : undefined
  if (dry) {
    entry.connect(track(holding(frames))).connect(dry).connect(level)
    wet.connect(level)
    nodes.push(dry, wet)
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

  const banks = (of: Plan) => [of.common, ...paths.map((_, i) => of.lanes[i]!.filters)]
  // Where the gliding filters came from, and since when.
  let from = banks(plan), since = 0
  /** Where they are now, on their way to the plan. */
  function heard(): Bank[] {
    const left = Math.min(1, Math.exp((since - ctx.currentTime) / turning))
    const glide = (a: number, b: number) => b + (a - b) * left
    return banks(plan).map((bank, i) => bank.map((section, k) => {
      const { hz, gain, q } = from[i]![k]!
      return { ...section, hz: glide(hz, section.hz), gain: glide(gain, section.gain), q: glide(q, section.q) }
    }))
  }
  /** A band can open at once, while a filter that has to make room for it still
   * glides away. Then both would be heard. Up to 3 dB of that may pass, and a
   * deep notch stays closed while small steps follow each other. */
  function glides(next: Plan) {
    if (plan.engine || !moving || moving.plays(next)) return true
    const [now, ...lanes] = heard(), [then, ...wanted] = banks(next)
    return lanes.every((lane, i) => apart([...now!, ...lane], [...then!, ...wanted[i]!], ctx.sampleRate) <= 3)
  }
  return {
    matches(next: Plan) {
      const fixed = !!plan.engine
      return (
        plan.engine === next.engine && plan.oversample === next.oversample && plan.spectral === next.spectral &&
        !!moving === isMovingPlan(next) && !!moving?.frames === isSpectralPlan(next) &&
        plan.mode === next.mode &&
        sameBank(plan.common, next.common, fixed) &&
        paths.every((_, i) => sameBank(plan.lanes[i]!.filters, next.lanes[i]!.filters, fixed)) &&
        glides(next)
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
      // Compare the next one with where the filters are now or on their way to.
      if (moving && !plan.engine) {
        from = initial ? banks(next) : heard()
        since = ctx.currentTime
      }
      plan = next
      moving?.update(next)
      common.update(next.common, initial)
      for (let i = 0; i < paths.length; i++) {
        const { bank, fader } = paths[i]!
        const channel = next.lanes[i]!
        bank.update(channel.filters, initial)
        if (initial) fader.gain.value = channel.level
        else set(fader.gain, channel.level, 0.006)
      }
    },
    level: level.gain, moving,
    disconnect() {
      input.disconnect(entry)
      moving?.output.disconnect(start)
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
  const other = new Float32Array(samples.length)
  const spectrum = stereoSpectrum(ctx.sampleRate, samples.length)
  let closed = false
  function read(bins?: Float32Array, left?: Float32Array, right?: Float32Array) {
    if (closed || (ctx.state !== 'running' && !('startRendering' in ctx))) return false
    if (bins || left) meters[0]!.getFloatTimeDomainData(samples)
    if (bins || right) meters[1]!.getFloatTimeDomainData(other)
    if (bins) spectrum(samples, other, bins)
    for (let ear = 0; ear < 2; ear++) {
      const wave = ear ? right : left, data = ear ? other : samples
      if (!wave) continue
      let first = start
      for (let i = 0; i < wave.length; i++) {
        const end = start + Math.round(((i + 1) * (samples.length - start)) / wave.length)
        let peak = 0
        for (let k = first; k < end; k++) if (Math.abs(data[k]!) > Math.abs(peak)) peak = data[k]!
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
  /** How far each moving band is out right now, in dB, its level and its
   * threshold. Filled while a view is open. */
  readonly moves?: ReadonlyMap<string, readonly [number, number, number]>
}
export const still: NonNullable<EQScope['moves']> = new Map()

/** Everything that watches one signal before and after a stage. */
function views(input: AudioNode, output: AudioNode, changed = () => {}) {
  const readers = new Set<{ close(): void }>()
  let closed = false
  return {
    get size() { return readers.size },
    tap(pre: boolean) {
      const source = pre ? input : output
      const node = source.context.createGain()
      const tap = { node, close() {
        if (!readers.delete(tap)) return
        changed()
        source.disconnect(node)
        node.disconnect()
      } }
      if (!closed) {
        source.connect(node)
        readers.add(tap)
        changed()
      }
      return tap
    },
    open(pre: boolean) {
      const reader = plotReader(pre ? input : output, () => {
        readers.delete(reader)
        changed()
      })
      if (closed) reader.close()
      else {
        readers.add(reader)
        changed()
      }
      return reader
    },
    close() {
      closed = true
      for (const reader of readers) reader.close()
    },
  }
}

/** The view of a channel without an EQ, so that others can compare with it. */
export function plainScope(input: AudioNode, output: AudioNode): EQScope & { close(): void } {
  const { tap, open, close } = views(input, output)
  return { sampleRate: input.context.sampleRate, moves: still, tap, open, close, monitor() {} }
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

  // Still paths with the same moving bands share them, so turning another dial
  // costs nothing here. Bands close with the last path that listens to them.
  const movers = new Map<ReturnType<typeof movingPath>, number>()
  function discard(path: ReturnType<typeof wetPath>) {
    path.disconnect()
    const { moving } = path
    if (!moving) return
    const left = movers.get(moving)! - 1
    if (left) movers.set(moving, left)
    else {
      movers.delete(moving)
      moving.close()
    }
  }
  function create(plan: Plan) {
    if (!isMovingPlan(plan)) return wetPath(input, output, plan)
    const before = active?.moving, moving = before?.plays(plan) ? before : movingPath(input, plan, before)
    movers.set(moving, (movers.get(moving) ?? 0) + 1)
    moving.watch(view.size > 0)
    return wetPath(input, output, plan, moving)
  }
  const view = views(input, output, () => {
    for (const moving of movers.keys()) moving.watch(view.size > 0)
  })
  const keys = Object.keys(bus === 'audio' ? outputEQDefaults : inputEQDefaults) as (keyof Tuning<B>)[]
  const snapshot = new Float64Array(keys.length)
  const retiring: { at: number; path: ReturnType<typeof wetPath> }[] = []
  let release: (() => void) | undefined
  function collect() {
    let next = retiring[0]
    while (next && next.at <= ctx.currentTime) {
      discard(next.path)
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
  // Steep moving bands take tens of milliseconds to design. While it plays, do
  // that ten milliseconds at a time and a third of the time at most, and leave
  // the sound as it is until all of them are there. A plan that is half done
  // comes before a newer one, or a route that never rests would never be heard.
  const live = !('startRendering' in ctx)
  let draft: Plan | undefined, drafting: ReturnType<typeof setTimeout> | undefined
  let spent = 0, due = 0
  function design() {
    drafting = undefined
    const from = performance.now()
    if (from < due) {
      drafting = setTimeout(finish, due - from)
      return false
    }
    const done = designMoving(draft!, ctx.sampleRate, 10), now = performance.now()
    spent += now - from
    if (!done) {
      drafting = setTimeout(finish, 0)
      return false
    }
    due = now + Math.min(250, 2 * spent)
    spent = 0
    draft = undefined
    return true
  }
  function finish() {
    const plan = draft!
    if (!design()) return
    play(plan)
    if (pending) queued = true
    else if (latest) update(latest, true)
  }
  /** What plays next makes an older plan pointless. It must not come back later. */
  function discardDraft() {
    clearTimeout(drafting)
    draft = undefined
    spent = 0
  }
  function drafted(plan: Plan) {
    if (active?.moving?.plays(plan) || designMoving(plan, ctx.sampleRate, 0)) {
      discardDraft()
      return true
    }
    if (draft) {
      if (!spent) draft = plan
      return false
    }
    draft = plan
    return design()
  }
  let ready: Promise<void> | undefined
  let loading: Promise<void> | undefined
  let processing = false
  let solo: EQSolo | undefined
  let closed = false
  function update(s: Tuning<B>, force = false) {
    if (closed) return
    const now = ctx.currentTime
    if (retiring.length) collect()
    const opening = !latest, first = opening || now === 0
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
    let plan = eqPlan(bus, s, solo)
    if (plan.engine && !isLinearPhase(plan.engine) && plan.wet) ready ??= prepareMinimum(ctx)
    const able = isMovingPlan(plan) ? readyPlan(ctx, plan) : plan
    if (able !== plan) {
      // Play the same curve at rest and hand over when the processor has loaded.
      if (!loading) {
        const load = prepareMoving(ctx, plan)
        loading = load?.then(loaded => {
          loading = undefined
          if (loaded && !closed && latest) update(latest, true)
        })
        if (loading) ready = Promise.all([ready, loading]).then(() => {})
      }
      plan = able
    }
    const wait = eqDelay(plan, ctx.sampleRate) / ctx.sampleRate
    // A knob drag can send dozens of kernel edits during one Max delay.
    // Finish the current handoff, then apply just the most recent frame.
    // A bypass or latency change must follow the mixer clock immediately.
    // Minimum phase at 1× and bypass both report zero frames. Never
    // queue a dry request behind a same-delay filter being primed.
    if (pending && !first && plan.wet && wait === seconds && !force) {
      queued = true
      return
    }
    // A new delay cannot wait, because the mixer counts on it from now on.
    if (!live || opening || wait !== seconds) discardDraft()
    else if (!drafted(plan)) return
    play(plan, first)
  }
  function play(plan: Plan, first = ctx.currentTime === 0) {
    const now = ctx.currentTime, wait = eqDelay(plan, ctx.sampleRate) / ctx.sampleRate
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
      plan.lanes.some(lane => lane.filters.length || lane.moving.length || lane.spectral.length || (plan.mode && lane.level !== 1))))
    const process = !!wait || shaped
    processing = shaped || Math.abs(plan.dry + plan.wet - 1) > 1e-8
    const replace = process && !active?.matches(plan)
    // Build the silent replacement before scheduling the old path out.
    // Kernel design and connecting two lanes can span an output callback.
    // A start measured before construction can mute the only ready path.
    const replacement = replace ? create(plan) : undefined
    // Live devices pull several quanta at once. When the delay stays the
    // same, allow a whole callback for the new graph to begin rendering
    // before counting its own delay. Latency changes follow the mix clock.
    const moves = isMovingPlan(plan)
    const warm = sameDelay && (plan.engine || moves) && live
      ? Math.max(.012, (ctx as AudioContext).baseLatency || 0, moves && replace ? settling(plan, ctx.sampleRate) : 0) : 0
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
        if (active) discard(active)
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
      if (first || (!fill && opened === now)) discard(active)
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
    get moves() { return active?.moving?.readings ?? still },
    tap: view.tap, open: view.open,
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
    discardDraft()
    view.close()
    for (const { path } of retiring) discard(path)
    retiring.length = 0
    if (active) discard(active)
    for (const node of [input, direct, output]) node.disconnect()
  }
  return {
    input, output, update, scope, disconnect,
    get ready() { return ready },
    get seconds() { return seconds },
    get processing() { return processing || !!draft },
    get observed() { return !!(solo || view.size) },
  }
}
