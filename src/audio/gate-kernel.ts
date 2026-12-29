/**
 * The sound of Gate. Both ears are heard together, so the picture between them
 * stays where it is. The gate opens above the line and begins to close 4 dB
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
  loudness: number // linear gain ahead of the detector
}

// The worklet receives this function as source. Keep every helper inside it.
export function gateKernel(rate: number, initial: GateFrame) {
  const near = 10 ** (-4 / 20), silent = -80
  const ease = (seconds: number) => -Math.expm1(-1 / (seconds * rate))
  // The level falls slowly enough to bridge the gaps inside a low note.
  const fall = 1 - ease(.012)
  let open = 1, shut = 1, floor = 0, opening = 0, closing = 0, wait = 0, cut = 0
  let level = 0, gain = 1, left = 0, begun = false
  // Four steps of low cut for each ear, only for what the gate listens to
  const steps = 4, low = new Float64Array(2 * steps)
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
    shut = open * near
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
    for (let i = at; i < at + steps; i++) {
      low[i] = low[i]! + cut * (x - low[i]!)
      x -= low[i]!
    }
    return x
  }
  /** It starts where the first sound wants it, so that nothing fades in. */
  function begin(l: Float32Array | undefined, r: Float32Array | undefined) {
    // The initial gain uses the loudest sample in the first block. At a −24 dB
    // threshold with unity loudness and low cut off, a −12 dB hit at frame 95
    // passes a −50 dB lead-in from frame 0 in a 128-frame block. A 64-frame first
    // block starts shut.
    begun = true
    for (const ear of [l, r]) if (ear) {
      for (let i = 0; i < ear.length; i++) level = Math.max(level, Math.abs(cut ? listen(ear[i]!, 0) : ear[i]!))
      low.fill(0)
    }
    if (level >= open) left = wait + 1
    gain = left > 0 ? 1 : floor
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
      level = Math.max(level * fall, Math.abs(cut ? listen(x, 0) : x), Math.abs(cut ? listen(y, steps) : y))
      if (level > peak) peak = level
      if (level >= open) left = wait + 1
      // Between the two lines an open gate stays open, and a closed one closed.
      // Hold starts below shut. With low cut off, a drop from -12 to -40 dB at a
      // -24 dB threshold takes 12 ms * ln(10) * 16/20 ≈ 22.1 ms to reach -28 dB.
      // Adding 10 ms Hold put the start of release at 32.1 ms.
      else if (left > 0 && level < shut) left--
      gain += left > 0 ? (1 - gain) * opening : (floor - gain) * closing
      outL[i] = x * gain
      outR[i] = y * gain
    }
    if (!(level < 1e9)) {
      // A broken sample must not hold the gate open for good.
      level = left = peak = 0
      low.fill(0)
      outL.fill(0)
      outR.fill(0)
    }
    if (level < 1e-9) {
      level = 0
      low.fill(0)
    }
    if (Math.abs(gain - floor) < 1e-7) gain = floor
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
