/**
 * The sound of Gate. Both ears are heard together, so the picture between them
 * stays where it is. The gate opens above the line and begins to close by default 4 dB
 * below it, or a sound that sits on the line would make it flutter. It adds
 * no delay. Nothing here makes an object while it plays.
 */
interface GateFrame {
  audioGateThreshold: number // dB
  audioGateFloor: number // dB, with −80 for silence
  audioGateAttack: number // ms
  audioGateHold: number // ms
  audioGateRelease: number // ms
  audioGateLowCut: number // Hz
  audioGateExpand?: number
  audioGateRatio?: number
  audioGateKnee?: number
  audioGateGap?: number
  audioGateHighCut?: number
  audioGateFocus?: number
  audioGateMix?: number
  loudness: number // linear gain ahead of the detector
}

/** Static gain of a downward expander. The knee joins unity to the
 * selected slope continuously, including its first derivative. */
export function expansionGain(relative: number, ratio: number, knee: number, floor: number) {
  if (ratio <= 1 || relative >= 1) return 1
  if (relative <= 0) return floor
  if (!knee) return Math.max(floor, relative ** (ratio - 1))
  const below = -20 * Math.log10(relative)
  const bend = below < knee ? below * below / (2 * knee) : below - knee / 2
  return Math.max(floor, 10 ** ((1 - ratio) * bend / 20))
}

export function gateKernel(rate: number, initial: GateFrame) {
  return gateCore(rate, initial, expansionGain)
}

// The worklet receives these two functions as source. No module dependencies.
export function gateCore(rate: number, initial: GateFrame, expand: typeof expansionGain) {
  const silent = -80
  let expansion = false, ratio = 2, knee = 6, wet = 1, highCut = 0, focus = 0
  const ease = (seconds: number) => -Math.expm1(-1 / (seconds * rate))
  // The level falls slowly enough to bridge the gaps inside a low note.
  const fall = 1 - ease(.012)
  let open = 1, shut = 1, floor = 0, opening = 0, closing = 0, wait = 0, cut = 0
  let level = 0, gain = 1, left = 0, begun = false
  // Four steps of low cut for each ear, only for what the gate listens to
  const steps = 4, low = new Float64Array(2 * steps)
  const high = new Float64Array(2 * steps)
  // Loudest level in dB, gain in dB, and whether it is open: 1, or -1 for
  // closed. Zero is the answer of a gate that has not heard anything yet.
  const meter = new Float32Array([silent, 0, 0])
  // The picture asks about every 33 ms. Two spans together keep the loudest
  // moment since then, so that no short hit is missed.
  const span = Math.round(.018 * rate)
  let peak = 0, before = 0, opened = false, openedBefore = false, counted = 0, heard = 1

  function take(s: GateFrame) {
    heard = s.loudness
    open = 10 ** (s.audioGateThreshold / 20) * heard
    // At unity loudness with low cut off and floor −80 dB, a steady −26 dB signal
    // stays silent from a closed start but passes after a louder hit. It lies
    // between the −24 dB opening and −28 dB closing levels.
    shut = open * 10 ** (-(s.audioGateGap ?? 4) / 20)
    expansion = (s.audioGateExpand ?? 0) >= .5
    ratio = s.audioGateRatio ?? 2
    knee = s.audioGateKnee ?? 6
    wet = (s.audioGateMix ?? 100) / 100
    focus = (s.audioGateFocus ?? 0) / 100
    const hz = s.audioGateHighCut ?? 0
    highCut = hz > 0 ? -Math.expm1(-2 * Math.PI * hz / rate) : 0
    if (!highCut) high.fill(0)
    floor = s.audioGateFloor <= silent ? 0 : 10 ** (s.audioGateFloor / 20)
    // A dial names the time in which most of the way is done.
    // Dividing by 3000 converts milliseconds to seconds and fits three time
    // constants into the dial time. The fraction travelled is 1 − exp(−3) ≈ 95%.
    opening = ease(s.audioGateAttack / 3000)
    closing = ease(s.audioGateRelease / 3000)
    wait = Math.round(s.audioGateHold / 1000 * rate)
    // A bypassed detector hears the unfiltered signal. Clear both filter
    // banks, leaving the current envelope, hold and gain to run their course.
    cut = s.audioGateLowCut >= .001 ? -Math.expm1(-2 * Math.PI * s.audioGateLowCut / rate) : 0
    if (!cut) low.fill(0)
  }
  take(initial)

  /** What is left of a sample above the low cut. `at` is where its ear begins. */
  function listen(x: number, at: number) {
    if (cut) for (let i = at; i < at + steps; i++) {
      low[i] = low[i]! + cut * (x - low[i]!)
      x -= low[i]!
    }
    if (highCut) for (let i = at; i < at + steps; i++) {
      high[i] = high[i]! + highCut * (x - high[i]!)
      x = high[i]!
    }
    return x
  }
  function detect(x: number, y: number) {
    if (cut || highCut) {
      x = listen(x, 0)
      y = listen(y, steps)
    }
    const stereo = Math.max(Math.abs(x), Math.abs(y))
    if (!focus) return stereo
    const key = .5 * Math.abs(focus < 0 ? x + y : x - y)
    return stereo + Math.abs(focus) * (key - stereo)
  }
  function target() {
    const reduced = left > 0 ? 1 : expansion ? expand(level / open, ratio, knee, floor) : floor
    return wet === 1 ? reduced : 1 - wet * (1 - reduced)
  }
  /** It starts where the first sound wants it, so that nothing fades in. */
  function begin(l: Float32Array | undefined, r: Float32Array | undefined) {
    // The initial gain uses the loudest sample in the first block. At a −24 dB
    // threshold with unity loudness and low cut off, a −12 dB hit at frame 95
    // passes a −50 dB lead-in from frame 0 in a 128-frame block. A 64-frame first
    // block starts shut.
    begun = true
    const right = r ?? l
    const length = l?.length ?? right?.length ?? 0
    for (let i = 0; i < length; i++) level = Math.max(level, detect(l?.[i] ?? 0, right?.[i] ?? 0))
    low.fill(0)
    high.fill(0)
    if (level >= open) left = wait + 1
    gain = target()
  }

  function process(
    _time: number, inL: Float32Array | undefined, inR: Float32Array | undefined,
    outL: Float32Array, outR: Float32Array,
  ) {
    const frames = outL.length, right = inR ?? inL
    if (!begun) begin(inL, inR)
    for (let i = 0; i < frames; i++) {
      const x = inL ? inL[i]! : 0, y = right ? right[i]! : 0
      // Low cut affects only the detector. The stronger ear opens one shared gain for
      // both original channels, so a hard-panned strike keeps its position.
      level = Math.max(level * fall, detect(x, y))
      if (level > peak) peak = level
      if (level >= open) left = wait + 1
      // Between the two lines an open gate stays open, and a closed one closed.
      // Hold starts below shut. With low cut off, a drop from -12 to -40 dB at a
      // -24 dB threshold takes 12 ms * ln(10) * 16/20 ≈ 22.1 ms to reach -28 dB.
      // Adding 10 ms Hold put the start of release at 32.1 ms.
      else if (left > 0 && level < shut) left--
      const desired = target()
      gain += (desired - gain) * (desired > gain ? opening : closing)
      outL[i] = x * gain
      outR[i] = y * gain
    }
    if (!(level < 1e9)) {
      // A broken sample must not hold the gate open for good.
      level = left = peak = 0
      if (!Number.isFinite(gain)) gain = 1
      high.fill(0)
      low.fill(0)
      outL.fill(0)
      outR.fill(0)
    }
    if (level < 1e-9) {
      level = 0
      low.fill(0)
      high.fill(0)
    }
    if (!expansion && wet === 1 && Math.abs(gain - floor) < 1e-7) gain = floor
    if (left > 0) opened = true
    const loudest = Math.max(peak, before) / heard
    meter[0] = Math.max(silent, 20 * Math.log10(Math.max(1e-6, loudest)))
    meter[1] = Math.max(silent, 20 * Math.log10(Math.max(1e-6, gain)))
    meter[2] = opened || openedBefore ? 1 : -1
    counted += frames
    if (counted >= span) {
      counted = 0
      before = peak
      openedBefore = opened
      peak = 0
      opened = false
    }
  }
  return { process, update: take, meter }
}
