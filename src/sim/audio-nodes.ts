import { dbPosition } from '@waterfallsim/sdk/audio/decibels'
import { stereoColumns, stereoLines } from '@waterfallsim/sdk/audio/spectrum'
import { hold } from '@waterfallsim/sdk/audio/envelope'
import { stereoStats } from '@waterfallsim/sdk/audio/stereo-stats'

export { hold }

// Chrome never frees an analyser that has had an input, and each keeps 0.3 MB.
// Those that a scene or a meter is done with serve the next one.
const spare = new WeakMap<BaseAudioContext, AnalyserNode[]>()

// One analyser per ear avoids phase cancellation in Web Audio's mono
// downmix. Keep the original 2048-frame window at 48 kHz (~43 ms) across
// sample rates, so a transient between two 30 Hz frames is still present.
export function analyserWindow(rate: number, history = 0) {
  const frames = Math.round((rate * 2048) / 48000)
  const size = Math.min(32768, 2 ** Math.ceil(Math.log2(Math.max(frames, rate * history))))
  return { size, frames }
}

export function stereoAnalysers(ctx: BaseAudioContext, tap: AudioNode, history = 0) {
  const { size, frames } = analyserWindow(ctx.sampleRate, history)
  // Analyser buffers are powers of two. Use just the most recent frames.
  const samples = new Float32Array(size)
  const splitter = ctx.createChannelSplitter(2)
  const idle = spare.get(ctx) ?? []
  spare.set(ctx, idle)
  const meters: AnalyserNode[] = []
  try {
    // Do not attach the source until both ears are ready. If the second
    // analyser is refused, the first still belongs to the context's pool.
    for (let ear = 0; ear < 2; ear++) {
      const meter = idle.pop() ?? ctx.createAnalyser()
      meters.push(meter)
      meter.fftSize = size
      splitter.connect(meter, ear)
    }
    tap.connect(splitter)
  } catch (cause) {
    splitter.disconnect()
    idle.push(...meters)
    throw cause
  }
  let open = true
  return { meters, samples, start: Math.max(0, size - frames), disconnect() {
    if (!open) return
    open = false
    // A transient monitor must release its input edge as well as both ears.
    // The source may already have retired with a previous cue.
    try { tap.disconnect(splitter) } catch { /* Already detached. */ }
    splitter.disconnect()
    idle.push(...meters)
  } }
}

// Both EQs use the same dBFS scale. Only open plots need a transform.
export function stereoSpectrum(sampleRate: number, size: number) {
  return spectrumReader(sampleRate, size)
}

// A tap can identify a captured pair by its audio block. Raw callers may
// refill their arrays on every call, so always transform those afresh.
function spectrumReader(sampleRate: number, size: number, block?: () => number) {
  let edges: Uint32Array | undefined, lines: ReturnType<typeof stereoLines> | undefined
  let columns: ReturnType<typeof stereoColumns> | undefined
  let transformed: number | undefined
  return (left: Float32Array, right: Float32Array, bins: Float32Array) => {
    if (!bins.length) return true
    // The sample rate and FFT size are fixed for this reader. Rebuild the
    // boundaries only when the display asks for a different resolution.
    if (edges?.length !== bins.length + 1) {
      edges = new Uint32Array(bins.length + 1)
      // Bin j represents j·sampleRate/fftSize Hz. A 20–20000 Hz scale covers a
      // ratio of 1000 in equal log steps. Bin 0 is DC. At 48 kHz with 2048 samples
      // the first six of 64 columns all read bin 1 (23.4375 Hz).
      const k = size / sampleRate
      for (let i = 0; i <= bins.length; i++)
        edges[i] = Math.max(1, Math.round(k * 20 * 1000 ** (i / bins.length)))
    }
    // An EQ has a single plot width. A shared tap, in contrast, needs
    // every measured line so other widths can reuse the same transform.
    if (!block) {
      columns ??= stereoColumns(size)
      columns(left, right, edges, bins)
      for (let i = 0; i < bins.length; i++) bins[i] = dbPosition(bins[i]!)
      return true
    }
    lines ??= stereoLines(size)
    const now = block()
    if (transformed !== now) {
      lines.read(left, right)
      transformed = now
    }
    for (let i = 0; i < bins.length; i++) {
      const first = edges[i]!
      const last = Math.min(lines.left.length, Math.max(first + 1, edges[i + 1]!))
      let peak = -Infinity
      for (let j = first; j < last; j++) peak = Math.max(peak, lines.left[j]!, lines.right[j]!)
      bins[i] = dbPosition(peak)
    }
    return true
  }
}

// Install the taps only on first inspection. Read one peak per ear without
// per-frame sample allocation or a connection to the output.
export function peakReader(ctx: BaseAudioContext, tap: AudioNode) {
  const { meters, samples, start, disconnect } = stereoAnalysers(ctx, tap)
  const levels: [number, number] = [0, 0]
  // Several displays can ask for the same tap within one audio block.
  let measured = -1
  // Peak-only strips reuse a single scratch array. A stereo display keeps
  // each ear after the read so the order in which meters paint is immaterial.
  let right: Float32Array<ArrayBuffer> | undefined
  let paired = -1
  function peaks() {
    const now = ctx.currentTime
    if (now === measured) return levels
    for (let ear = 0; ear < 2; ear++) {
      const data = ear && right ? right : samples
      if (paired !== now) meters[ear]!.getFloatTimeDomainData(data)
      let peak = 0
      for (let i = start; i < data.length; i++) peak = Math.max(peak, Math.abs(data[i]!))
      levels[ear] = Number.isFinite(peak) ? peak : 0
    }
    measured = now
    if (right) paired = now
    return levels
  }
  let stats: ReturnType<typeof stereoStats> | undefined, at = -1
  function pair(now: number) {
    right ??= new Float32Array(samples.length)
    if (paired !== now) {
      meters[0]!.getFloatTimeDomainData(samples)
      meters[1]!.getFloatTimeDomainData(right)
      paired = now
    }
    return right
  }
  function image() {
    const now = ctx.currentTime
    if (stats && at === now) return stats
    stats = stereoStats(samples, pair(now), start)
    levels[0] = Number.isFinite(stats.peakL) ? stats.peakL : 0
    levels[1] = Number.isFinite(stats.peakR) ? stats.peakR : 0
    measured = now
    at = now
    return stats
  }
  const readBins = spectrumReader(ctx.sampleRate, samples.length, () => paired)
  function spectrum(bins: Float32Array) {
    return !bins.length || readBins(samples, pair(ctx.currentTime), bins)
  }
  return { peaks, image, spectrum, disconnect }
}

/** Fade a voice out from wherever its envelope is, and get the time to stop it.
 * A hold can reach the audio thread late. A ramp then starts from the wrong
 * value and clicks. This glide starts from the value of the moment. */
export function fadeOut(param: AudioParam, now: number) {
  hold(param, now)
  // A 4 ms time constant leaves exp(−30/4) ≈ .000553 of the old gain at the stop
  // time, about −65 dB. The envelope can still be nonzero when the voice stops.
  param.setTargetAtTime(0, now, 0.004)
  return now + 0.03
}

/** Firefox works out a glide from the time it was asked for, which has passed
 * when the audio thread hears of it, and jumps. Ask a tenth of a second ahead
 * there. It is the one browser without cancelAndHoldAtTime. */
export function glideLead(ctx: BaseAudioContext) {
  const exact = 'startRendering' in ctx || typeof AudioParam === 'undefined' || 'cancelAndHoldAtTime' in AudioParam.prototype
  return exact ? 0 : 0.1
}

/** Do something once a fade that `set` has just begun is over. */
export function afterFade(ctx: BaseAudioContext, seconds: number, action: () => void) {
  return atAudioTime(ctx, ctx.currentTime + glideLead(ctx) + seconds, action)
}

export function audioNodes(ctx: BaseAudioContext) {
  const lead = glideLead(ctx)
  // One context can serve both tour cues. Retire perpetual sources with
  // their cue, while short scheduled notes still use their own stop times.
  const running = new Set<AudioScheduledSourceNode>()
  function track<T extends AudioScheduledSourceNode>(source: T) {
    running.add(source)
    source.addEventListener('ended', () => running.delete(source), { once: true })
    return source
  }
  const shapers: WaveShaperNode[] = []
  /** Use this for a curve that is not 0 in the middle. Chrome takes such a
   * shaper for one that never falls silent, and keeps it on the audio thread
   * for good, even after its scene has gone. Empty the curve to let it go. */
  function shaper(curve: Float32Array<ArrayBuffer>) {
    const node = ctx.createWaveShaper()
    node.curve = curve
    shapers.push(node)
    return node
  }
  function stop() {
    for (const source of running) source.stop()
    running.clear()
    for (const node of shapers) node.curve = null
    shapers.length = 0
  }
  const targets = new WeakMap<AudioParam, number>()
  // Only the compatibility path can have a normal glide waiting behind a
  // quicker gesture. Track the furthest queued start, including delayed moves.
  const scheduled = lead ? new WeakMap<AudioParam, number>() : undefined
  const deferred = lead ? new WeakSet<AudioParam>() : undefined
  let begun: number | undefined
  /** The scene starts from silence. What opens at this moment opens at once,
   * for a lead would cost it its first note. */
  function begin() {
    begun = ctx.currentTime
  }
  /** When a move away from this value may start. */
  function start(last?: number) {
    const now = ctx.currentTime
    return begun === now && !last ? now : now + lead
  }
  function initialize(param: AudioParam, value: number) {
    param.value = value
    targets.set(param, value)
    scheduled?.delete(param)
    deferred?.delete(param)
  }
  /** Furthest queued glide on a compatibility device, in audio seconds. */
  function pending(param: AudioParam, target?: number) {
    if (target !== undefined && targets.get(param) !== target) return 0
    return scheduled?.get(param) ?? 0
  }
  // A second mute can move the safe opening later even when Main still
  // requests exactly the same gain. Replace only an unstarted, guarded
  // opening. An ordinary glide or a delayed effect keeps its own timeline.
  function replaceOpening(param: AudioParam, value: number, earliest: number) {
    if (!deferred?.has(param)) return
    const at = pending(param)
    if (at > ctx.currentTime) {
      if (at >= earliest && targets.get(param) === value) return
      try { param.cancelScheduledValues(at) }
      catch { return }
      scheduled?.delete(param)
      targets.delete(param)
    }
    deferred.delete(param)
  }
  /** Already connected post sends and Dry must use a single audio-clock
   * reading. A host with pending automation uses its ordinary frame. */
  function linked(param: AudioParam, value: number, at: number) {
    if (scheduled) throw Error('A queued glide needs a full mixer update')
    if (targets.get(param) === value) return
    param.setTargetAtTime(value, at, 0.004)
    targets.set(param, value)
  }
  /** later follows a delayed signal. A mixer passing an absolute earliest
   * time (including zero) can supersede its own deferred opening. */
  function set(param: AudioParam, value: number, transition = 0.035, later = 0, earliest?: number) {
    if (scheduled && earliest !== undefined && !later) replaceOpening(param, value, earliest)
    // Cache the requested target because param.value may still be partway through its
    // glide on the next UI frame. transition is an exponential time constant in
    // seconds. One time constant closes about 63% of the gap.
    const last = targets.get(param)
    if (last === value) return
    // A rejected glide must leave the previous target intact for the next frame.
    let at = Math.max(start(last) + later, earliest ?? 0)
    // At startup zero can be a future target, not the current level. A
    // later zero must not undo an opening requested in the same block.
    // A cut can likewise arrive before a rise waiting on a mute. Leave
    // deliberately time-shifted effects alone.
    if (scheduled && !later && (at === begun || earliest !== undefined) && pending(param) > at) {
      try {
        param.cancelScheduledValues(at)
        scheduled.delete(param)
        targets.delete(param)
      } catch {
        at = pending(param)
      }
    }
    param.setTargetAtTime(value, at, transition)
    targets.set(param, value)
    if (scheduled) scheduled.set(param, Math.max(at, scheduled.get(param) ?? 0))
    if (earliest && at === earliest && !later) deferred?.add(param)
  }
  /** A hand on a mixer control takes over its target. Only use this on
   * parameters driven by initialize/set, never on a timed envelope. */
  function manual(param: AudioParam, value: number, transition = 0.004, earliest = 0) {
    if (!scheduled || typeof param.cancelScheduledValues !== 'function')
      return set(param, value, transition, 0, earliest)
    // Allow one output batch and a render quantum for delivery. If the
    // browser hides the batch size, allow 10 ms plus the quantum. Even a
    // large device buffer should never push a move past the ordinary lead.
    const latency = 'baseLatency' in ctx ? ctx.baseLatency : undefined
    const batch = typeof latency === 'number' && Number.isFinite(latency) && latency > 0 ? latency : 0.010
    const quantum = 128 / ctx.sampleRate
    const delay = Math.max(batch, quantum) + quantum
    if (!(delay < lead)) return set(param, value, transition, 0, earliest)
    replaceOpening(param, value, earliest)
    const now = ctx.currentTime
    const last = targets.get(param)
    const at = Math.max(begun === now && !last ? now : now + delay, earliest)
    const previous = scheduled.get(param) ?? -Infinity
    if (last === value && previous <= at) return
    if (previous >= at) {
      // Keep the glide already sounding. Cancelling at its successor's
      // start replaces queued edits in that block without freezing a
      // stale param.value or postponing every move during a fast drag.
      try { param.cancelScheduledValues(at) }
      catch { return set(param, value, transition, 0, earliest) }
      // A rejected replacement must not leave the cancelled value cached.
      targets.delete(param)
      scheduled.delete(param)
      deferred?.delete(param)
    }
    param.setTargetAtTime(value, at, transition)
    targets.set(param, value)
    scheduled.set(param, at)
    if (earliest && at === earliest) deferred?.add(param)
  }
  function gain(value: number) {
    const g = ctx.createGain()
    g.gain.value = value
    return g
  }
  function filter(type: BiquadFilterType, frequency: number) {
    const f = ctx.createBiquadFilter()
    f.type = type
    f.frequency.value = frequency
    f.Q.value = 0
    return f
  }
  function oscillator(frequency: number, type: OscillatorType = 'sine') {
    const o = ctx.createOscillator()
    o.type = type
    o.frequency.value = frequency
    o.start()
    return track(o)
  }
  function pan(value: number) {
    const p = ctx.createStereoPanner()
    p.pan.value = value
    return p
  }
  /** Take a new value once per block of 128 frames, or 375 times a second at
   * 48 kHz. Working out a filter's coefficients or an oscillator's pitch for
   * every frame costs several times as much as the filter itself. Use it for
   * sweeps slower than hearing, never for FM or a sharp attack. */
  function slowly<T extends AudioNode>(node: T, ...params: ('frequency' | 'detune')[]) {
    for (const name of params) (node as T & Record<typeof name, AudioParam>)[name].automationRate = 'k-rate'
    return node
  }
  /** A part of the sound that leaves the graph while it is silent. Nodes that
   * lead nowhere cost nothing. A fade gets half a second to finish first. */
  function layer(...cords: (readonly [from: AudioNode, to: AudioNode])[]) {
    let joined = false, quietSince = Infinity
    return (heard: boolean) => {
      if (heard) quietSince = Infinity
      if (heard === joined) return
      if (!heard) {
        const now = ctx.currentTime
        quietSince = Math.min(quietSince, now)
        if (now - quietSince < 0.5 + lead) return
      }
      for (const [from, to] of cords) {
        if (heard) from.connect(to)
        else from.disconnect(to)
      }
      joined = heard
    }
  }
  return { ctx, lead, begin, start, initialize, set, manual, linked, pending, gain, filter, oscillator, pan, track, stop, slowly, layer, shaper }
}

export function noiseBuffer(ctx: BaseAudioContext, impulse = false) {
  const buffer = ctx.createBuffer(2, ctx.sampleRate * (impulse ? 2 : 5), ctx.sampleRate)
  for (let c = 0; c < 2; c++) {
    const data = buffer.getChannelData(c)
    let brown = 0
    for (let i = 0; i < data.length; i++) {
      const white = Math.random() * 2 - 1
      // A unit pulse with silence behind it gives .14·.974ⁿ in brown. Its memory
      // falls to 1/e in −1/ln(.974) ≈ 38 samples at any rate. The direct .28 adds
      // to the same pulse, so the ordinary buffer starts at .42 in that test.
      brown = brown * 0.974 + white * 0.14
      data[i] = impulse ? (brown + white) * Math.exp((-7 * i) / data.length) * 0.06 : brown + white * 0.28
    }
    if (impulse) {
      // Early wall reflections, offset a little between the two ears.
      // The envelope has nearly 61 dB of decay over two seconds (20 log10(e⁻⁷)).
      // These taps replace individual samples after the decay. The first is .599
      // in both ears, at frames 1296 and 1392 at 48 kHz.
      for (const t of [0.027, 0.058, 0.094, 0.163])
        data[Math.round((t + 0.002 * c) * ctx.sampleRate)] = 0.68 - t * 3
    }
  }
  return buffer
}

// Older WebKit only pulls scheduled sources connected to the destination
// (webkit.org/b/320884). Without that pull, even stop() can leave the
// marker and its retired graph alive forever. Send exactly zero and keep
// the connection until the audio clock acknowledges the stop.
export function atAudioTime(ctx: BaseAudioContext, at: number, action: () => void, sink: AudioNode = ctx.destination) {
  const marker = ctx.createConstantSource()
  marker.offset.value = 0
  marker.connect(sink)
  let pending: (() => void) | undefined = action
  marker.onended = () => {
    marker.onended = null
    marker.disconnect()
    const run = pending
    pending = undefined
    run?.()
  }
  marker.start()
  marker.stop(at)
  return () => {
    if (!pending) return
    pending = undefined
    marker.stop()
    if (ctx.state === 'closed') {
      marker.onended = null
      marker.disconnect()
    }
  }
}

/** Whether a processor can confirm that it has its messages before the sound goes on.
 * A render needs that, since it runs ahead of the page. But in Firefox, which has no
 * suspend() for a render, nothing answers while it stands. Waiting would never end
 * there, and isn't needed: it hands over all messages before it goes on. */
export function confirms(ctx: BaseAudioContext) {
  return 'startRendering' in ctx && ('suspend' in ctx || !ctx.currentTime)
}

/** Frames in one block of the browser. A render can only stop between two blocks. */
const renderBlock = 128
type RenderStop = { frame: number; action: () => void }
const renderStops = new WeakMap<BaseAudioContext, RenderStop[]>()

/** Rendering a file runs ahead of the page. What the page changes between two stops is
 * heard late, and an audio worklet made there starts only at the next stop. The host
 * that stops a render keeps this list of further stops that its devices ask for. */
export function openRenderStops(ctx: OfflineAudioContext) {
  const stops: RenderStop[] = []
  renderStops.set(ctx, stops)
  const now = () => Math.round(ctx.currentTime * ctx.sampleRate)
  return {
    /** The next frame to stop at: the first one that a device asked for, or this one. */
    before(frame: number) {
      const soonest = now() + renderBlock
      return stops.reduce((first, stop) => Math.min(first, Math.max(stop.frame, soonest)), frame)
    },
    /** Make the changes that are due. The render has to be stopped here. */
    run() {
      const due = stops.filter(stop => stop.frame <= now())
      // One change can take back another that is due as well.
      for (const stop of due) if (stops.includes(stop)) stop.action()
    },
  }
}

/** Do this at a stop of the render, at this time or up to a block later. Returns how
 * to take it back, or nothing when no host stops this context for its devices. */
export function atRenderStop(ctx: BaseAudioContext, at: number, action: () => void) {
  const stops = renderStops.get(ctx)
  if (!stops) return
  const drop = () => {
    const i = stops.indexOf(stop)
    if (i >= 0) stops.splice(i, 1)
  }
  // Seconds carry a rounding error. It must not cost another block.
  const stop = { frame: Math.ceil(at * ctx.sampleRate / renderBlock - 1e-6) * renderBlock, action: () => { drop(); action() } }
  stops.push(stop)
  return drop
}
