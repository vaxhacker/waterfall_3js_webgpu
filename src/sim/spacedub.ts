import type { SpaceFrame } from '@waterfallsim/studio/scene/space-design'

type Frame = SpaceFrame
/** Four diffuse paths feed a wandering band-pass. The returning band is
 * driven by the room output and governed by its energy. No internal source
 * or noise generator, so an empty strip is silent. */
export function cloudKernel(rate: number, initial: Frame) {
  const meter = new Float32Array(1)
  const length = Math.ceil(rate * .45)
  const lines = Array.from({ length: 4 }, () => new Float32Array(length))
  const spans = [.0713, .1097, .1499, .1933]
  const field = new Float64Array(4), memory = new Float64Array(4)
  const smooth = 1 - Math.exp(-1 / (.043 * rate)), fall = 1 - Math.exp(-1 / (.32 * rate))
  let valid = 0, cursor = 0, lo = 0, hi = 0, power = 0, angle = 0, phase = 0, seed = 17, wander = 0, goal = 0
  let s = initial, size = 0, decay = 0, regen = 0, send = 0, center = 0
  // A bank of drifting, level-following partials translates the Space Drone
  // idea to an insert. Silence cannot trigger a note, even on a fresh scene.
  const phases = new Float64Array(5), ratios = [.5, 1, 1.501, 2.003, 2.995]
  const steps = new Float64Array(5)
  let envelope = 0, machine = 0
  function update(frame: Frame) {
    s = frame
    // An empty chamber can start directly at the incoming settings.
    // This also keeps a closed input closed after a visit to tape.
    if (valid) return
    size = s.audioDubSize
    decay = s.audioDubDecay
    regen = s.audioDubRegen
    send = +(s.audioDubCut < .5)
    center = s.audioDubCenter
    machine = +(Math.round(s.audioDubModel) === 1)
  }
  update(initial)

  // Keep the 128-frame clock of the live worklet, matey. A short offline
  // buffer must carry on the same orbit. Recomputing the wandering pitch
  // at every call puts later partials out of phase, even at the same RMS.
  const period = 128
  let remaining = 0, moving = false, a = 0, b = 0, step = 0, ca = 1, sa = 0, c = 1, d = 0
  function prepare() {
    const count = period
    phase += count / (rate * .71)
    if (phase >= 1) {
      phase -= 1
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
      goal = seed / 2147483648 - 1
    }
    wander += (1 - Math.exp(-count / (.48 * rate))) * (goal - wander)
    const target = s.audioDubCenter * 2 ** (wander * s.audioDubDrift * .018)
    center += (1 - Math.exp(-count / (.026 * rate))) * (target - center)
    moving = Math.round(s.audioDubModel) === 1
    if (moving || machine > .0001) {
      for (let j = 0; j < steps.length; j++) {
        const drift = 1 + .00035 * s.audioDubDrift * Math.sin(angle * (j + 1) + wander * (j + 2))
        steps[j] = 2 * Math.PI * Math.min(.44, ratios[j]! * center * drift / (rate * 2))
      }
    }
    a = 1 - Math.exp(-2 * Math.PI * center * .64 / rate)
    b = 1 - Math.exp(-2 * Math.PI * center * 1.55 / rate)
    step = 2 * Math.PI * .37 * s.audioDubSwing / (100 * rate)
    ca = Math.cos(step), sa = Math.sin(step)
    c = Math.cos(angle), d = Math.sin(angle)
    remaining = count
  }
  function process(_t: number, left: Float32Array | undefined, right: Float32Array | undefined,
    outL: Float32Array, outR: Float32Array) {
    let peak = 0
    for (let i = 0; i < outL.length; i++) {
      if (!remaining) prepare()
      size += smooth * (s.audioDubSize - size)
      decay += smooth * (s.audioDubDecay - decay)
      regen += smooth * (s.audioDubRegen - regen)
      send += smooth * (+(s.audioDubCut < .5) - send)
      const stretch = rate * (.26 + .018 * size)
      for (let j = 0; j < 4; j++) {
        const delay = spans[j]! * stretch
        let at = cursor - delay
        if (at < 0) at += length
        // Follow the reel and Comb at the rounding edge of a full turn.
        if (at >= length) at = 0
        const k = Math.floor(at), line = lines[j]!
        // After a reset the two neighbours of a fractional read can
        // straddle the first recording. At a delay of 4270.00014 samples
        // we already owe almost the whole first sample at frame 4270.
        // Only the older neighbour is still silence. The ring itself
        // can contain a previous visit on the other side of that edge.
        const older = delay > valid ? 0 : line[k]!
        const newer = delay >= valid + 1 ? 0 : line[k + 1 === length ? 0 : k + 1]!
        const v = older + (at - k) * (newer - older)
        memory[j] = memory[j]! + .76 * (v - memory[j]!)
        field[j] = memory[j]!
      }
      const u = field[0]! + field[1]!, v = field[0]! - field[1]!
      const p = field[2]! + field[3]!, q = field[2]! - field[3]!
      // The four feedback values are signed sums of all four lines. Each sign
      // pattern has length 2 and is perpendicular to the rest. Halving them keeps
      // the sum of squares unchanged before loss, drive and the extra return band.
      const mid = (u + p) * .5, side = (v - q) * .5
      const level = mid * mid + side * side
      power += (level > power ? smooth : fall) * (level - power)
      lo += a * (mid - lo)
      hi += b * (mid - hi)
      const returnBand = (hi - lo) * regen * .024 / (1 + 95 * power)
      const x = left?.[i] ?? 0, y = right?.[i] ?? x
      machine += smooth * (+moving - machine)
      const inputLevel = Math.min(1, send * (Math.abs(x) + Math.abs(y)) * .5)
      envelope += (inputLevel > envelope ? smooth : fall * .28) * (inputLevel - envelope)
      let drone = 0
      if (moving || machine > .0001) {
        for (let j = 0; j < steps.length; j++) {
          phases[j] = (phases[j]! + steps[j]!) % (2 * Math.PI)
          drone += Math.sin(phases[j]!) / (j + 2)
        }
        drone *= envelope * machine
      }
      const loss = .24 + decay * .0074
      lines[0]![cursor] = Math.tanh((.6 - .54 * machine) * x * send + drone + loss * mid + returnBand)
      lines[1]![cursor] = Math.tanh((.6 - .54 * machine) * y * send + drone + loss * (v + q) * .5)
      lines[2]![cursor] = Math.tanh(-.43 * y * send + loss * (u - p) * .5 + returnBand)
      lines[3]![cursor] = Math.tanh(.43 * x * send + loss * side)
      // Rotating by angle θ gives l² + r² = mid² + side² because c² + d² = 1 and
      // the cross terms cancel. At full Swing θ advances .37 turns per second. The
      // separate tanh curves can change that total at high levels.
      const l = c * mid - d * side, r = d * mid + c * side
      outL[i] = Math.tanh(l)
      outR[i] = Math.tanh(r)
      peak = Math.max(peak, Math.abs(l), Math.abs(r))
      const prev = c
      c = c * ca - d * sa
      d = d * ca + prev * sa
      if (valid < length) valid++
      if (++cursor === length) cursor = 0
      if (!--remaining) angle = (angle + period * step) % (2 * Math.PI)
    }
    meter[0] = Math.max(peak, meter[0]! * .97)
  }
  function reset() {
    remaining = 0
    valid = envelope = lo = hi = power = meter[0] = 0
    memory.fill(0)
  }
  return { process, update, meter, reset }
}
