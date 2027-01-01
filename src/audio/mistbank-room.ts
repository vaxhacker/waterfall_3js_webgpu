import type { delayLine } from '@waterfallsim/studio/audio/delay-line'

/** Full-rate, unquantized room. Feed the early output through its EQ before
 * calling late(). Both calls reuse the same stereo pair. Only the stock
 * processor opts into shared write heads for its fixed delays. */
export function mistbankRoom(
  rate: number, latency: number, line: typeof delayLine, music = false, sharedHeads = false,
) {
  const slew = -Math.expm1(-1 / (.009 * rate))
  const fade = Math.round(.032 * rate)
  const pair = { l: 0, r: 0 }

  // Repeated linear reads darken the tail even with both tone filters open.
  // Four-point Catmull–Rom interpolation on the moving Music feedback paths.
  const mask = 2 ** Math.ceil(Math.log2(.014 * rate + 4)) - 1
  function movingTap(data: Float32Array, head: number, delay: number) {
    const age = Math.max(1, Math.floor(delay)), i = head - age, t = Math.max(0, delay - age)
    const b = data[i & mask]!, c = data[(i - 1) & mask]!
    // At very low rates the nearest neighbour may still be unwritten.
    if (age === 1) return b + t * (c - b)
    const a = data[(i + 1) & mask]!, d = data[(i - 2) & mask]!
    return b + .5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)))
  }

  // For a one-pole smoother with pole p, reciprocal power gain is
  // 1 + 4 sin²(πf/rate) p/(1-p)². Match at 4 kHz, where repeated passes
  // make a small treble error audible. Compute once per room, outside
  // the sample loop. Below the reference rate we keep the old voicing.
  const ratio = rate > 48000 ? (Math.sin(Math.PI * 4000 / 48000) / Math.sin(Math.PI * 4000 / rate)) ** 2 : 1

  // A size edit crossfades two complete sets of fixed tap positions. Ignore
  // intermediate destinations during the fade, then pick up the latest one.
  function bank(frames: number, stages: number, cubic = false) {
    // Walls and main paths advance in lockstep. The processor uses
    // whole frames here. Keep one write position per bank and
    // leave the modulation on the moving diffusers in scatter().
    const size = Math.ceil(frames) + 2
    let head = -1
    let target = 0, from = 0, to = 0, remaining = 0
    const taps = new Float64Array(16), old = new Float64Array(16)
    if (sharedHeads) taps.fill(1, 0, 8)
    let blend = 0, low = 1, high = 0, diffusion = 0, motion = 0
    let nextLow = 1, nextHigh = 0, nextDiffusion = 0, nextMotion = 0
    function tune(size: number, cut: number, light: number, scatter: number, depth: number, match: number) {
      target = size
      const pole = Math.tan(Math.PI * Math.min(.47, cut / rate))
      nextLow = (1 - pole) / (1 + pole)
      const omega = 2 * Math.PI * 820 * 12 ** light
      nextHigh = 1 - (1 - light) * Math.exp(-omega / rate)
      if (match > 0 && ratio > 1) {
        const p = (1 - light) * Math.exp(-omega / 48000)
        // A moving linear tap with fractional part u loses power in
        // proportion to u(1-u), averaging 1/6. Four wall diffusers per
        // ear, one per late path. Static and cubic reads need no allowance.
        const loss = cubic || !depth ? 0 : (stages) / 6
        const strength = ratio * p / (1 - p) ** 2 + loss * (ratio - 1)
        // Domine, serva resonantiam. APL  2÷1+(1+4×strength)*0.5
        // Take the positive root in a form that stays exact at zero loss.
        const high48 = 2 / (1 + Math.sqrt(1 + 4 * strength))
        nextHigh += match * (high48 - nextHigh)
      }
      nextDiffusion = .68 * scatter
      nextMotion = depth * rate * .00036
      if (!to) {
        low = nextLow
        sine = Math.sqrt(1 - low * low)
        high = nextHigh
        diffusion = nextDiffusion
        motion = nextMotion
      }
    }
    // A one-pole high pass built from a normalized all-pass lattice has unit
    // Nyquist gain. Zero Hz leaves the bass alone, even after an edit.
    const bass = new Float64Array(8), treble = new Float64Array(8)
    let sine = 0
    function loss(k: number, x: number) {
      const h = .5 * ((1 + low) * x - sine * bass[k]!)
      bass[k] = low * bass[k]! + sine * x
      treble[k] = treble[k]! + high * (h - treble[k]!)
      return treble[k]!
    }

    function advance(lengths: number[], compensation: number) {
      if (!remaining && to !== target) {
        from = to
        to = target
        old.set(taps)
        for (let i = 0; i < lengths.length; i++) {
          const offset = i < 8 ? compensation : 0
          const age = Math.max(1, Math.round(.001 * rate * lengths[i]! * to) - offset)
          taps[i] = sharedHeads && i < 8 ? Math.min(frames, age) : age
        }
        if (from) remaining = fade
      }
      if (++head === size) head = 0
      blend = remaining ? remaining-- / fade : 0
      if (low !== nextLow) {
        low = Math.abs(nextLow - low) < 1e-9 ? nextLow : low + slew * (nextLow - low)
        sine = Math.sqrt(1 - low * low)
        if (low === 1) bass.fill(0)
      }
      high += slew * (nextHigh - high)
      diffusion += slew * (nextDiffusion - diffusion)
      motion += slew * (nextMotion - motion)
    }
    function sample(data: Float32Array, age: number) {
      const p = head - age
      if (Number.isInteger(p)) return data[p < 0 ? p + size : p]!
      // Preserve interpolation for callers with fractional latency.
      const i = Math.floor(p), a = i < 0 ? i + size : i, b = a + 1 === size ? 0 : a + 1
      return data[a]! + (data[b]! - data[a]!) * (p - i)
    }
    function paths(count: number) {
      if (!sharedHeads) {
        const lines = Array.from({ length: count }, () => line(frames, 1))
        return {
          read: (path: number, k: number) => tap(lines[path]!, k, 0),
          write: (path: number, x: number) => lines[path]!.push(x),
        }
      }
      const fixed = Array.from({ length: count }, () => new Float32Array(size))
      function read(path: number, k: number) {
        const data = fixed[path]!, x = sample(data, taps[k]!)
        return blend ? x + blend * (sample(data, old[k]!) - x) : x
      }
      function write(path: number, x: number) {
        fixed[path]![head] = x
      }
      return { read, write }
    }
    function tap(ring: ReturnType<typeof delayLine>, k: number, shift: number) {
      const x = ring.read(taps[k]! + shift)
      return blend ? x + blend * (ring.read(old[k]! + shift) - x) : x
    }
    // Energy-preserving two-port scattering at each delay. The moving
    // read interpolates adjacent samples. At rest every read is integral.
    const rings = Array.from({ length: cubic ? 0 : 8 }, () => line(.014 * rate, 1))
    const curves = Array.from({ length: cubic ? 8 : 0 }, () => new Float32Array(mask + 1))
    const phase = new Float64Array(8), delta = new Float64Array(8)
    let time = 0, through = 1
    function move(speed: number) {
      through = Math.sqrt(1 - diffusion * diffusion)
      if (!(time & 31)) {
        for (let k = 0; k < 8; k++) {
          const w = 2 * Math.PI * (speed + .0573 * k) / rate
          if (!time) phase[k] = Math.sin(2.37 * k)
          delta[k] = (Math.sin(w * (time + 32) + 2.37 * k) - phase[k]!) / 32
        }
      }
      time++
    }
    function scatter(k: number, x: number) {
      const shift = motion * phase[k]!
      phase[k] = phase[k]! + delta[k]!
      const g = k & 1 ? -diffusion : diffusion
      if (cubic) {
        // move() advances the shared write index before the eight reads.
        const data = curves[k]!, head = time - 1
        let y = movingTap(data, head, taps[k + 8]! + shift)
        if (blend) y += blend * (movingTap(data, head, old[k + 8]! + shift) - y)
        data[head & mask] = through * x - g * y
        return g * x + through * y
      }
      const ring = rings[k]!
      const delayed = tap(ring, k + 8, shift)
      ring.push(through * x - g * delayed)
      return g * x + through * delayed
    }
    return { advance, tune, paths, loss, move, scatter }
  }

  const near = bank(.086 * rate, 4), far = bank(.112 * rate, 1, music)
  const walls = near.paths(2), paths = far.paths(8)
  // Four local walls and four later paths from across the room. The upper
  // eight entries address the left and right chains of all-pass sections.
  const earlyLengths = [8.7, 14.3, 22.7, 34.1, 11.6, 18.9, 29.8, 43,
    1.37, 2.53, 3.79, 5.71, 1.69, 2.21, 4.37, 6.1]
  const weights = [.58, -.43, .34, .24, -.52, .39, .31, -.23]
  let cross = 0, nextCross = 0, direct = 1, nextDirect = 1
  function tuneEarly(size: number, cut: number, light: number, scatter: number, depth: number, send: number, match = 0) {
    near.tune(size, cut, light, scatter, depth, match)
    nextDirect = 1 / Math.sqrt(1 + send * send)
    nextCross = send * nextDirect
    if (first) {
      direct = nextDirect
      cross = nextCross
    }
  }
  function early(x: number, y: number) {
    near.advance(earlyLengths, latency)
    near.move(.253)
    direct += slew * (nextDirect - direct)
    cross += slew * (nextCross - cross)
    let l = 0, r = 0
    for (let k = 0; k < 8; k++) {
      const side = k < 4 ? 0 : 1
      const gain = weights[k]! * (side ? cross : direct)
      l += gain * walls.read(side, k)
      r += gain * walls.read(1 - side, k)
    }
    walls.write(0, near.loss(0, x))
    walls.write(1, near.loss(1, y))
    for (let k = 0; k < 4; k++) {
      l = near.scatter(k, l)
      r = near.scatter(4 + k, r)
    }
    pair.l = l
    pair.r = r
    return pair
  }

  const lateLengths = [19.13, 22.79, 26.51, 31.07, 35.83, 39.59, 46.31, 53.17,
    1.91, 2.83, 3.43, 2.29, 4.73, 3.89, 5.47, 5.99]
  const values = new Float64Array(8), gains = new Float64Array(8), targets = new Float64Array(8)
  const left = [1, -1, -1, 1, 1, -1, 1, -1], right = [1, 1, -1, -1, -1, -1, 1, 1]
  const norm = Math.SQRT1_2 / 2
  let first = true, drive = 0, nextDrive = 0
  function tuneLate(size: number, cut: number, light: number, scatter: number, depth: number, decay: number, match = 0) {
    far.tune(size, cut, light, scatter, depth, match)
    let power = 0
    for (let k = 0; k < 8; k++) {
      // A Schroeder section adds its delay to the mean transit time,
      // whatever its scattering coefficient. Set the loss for that path.
      const seconds = .001 * size * (lateLengths[k]! + lateLengths[k + 8]!)
      const gain = decay ? .001 ** (seconds / decay) : 0
      power += gain * gain
      targets[k] = gain
    }
    // Normalize the excitation as the tail gets longer.
    nextDrive = .86 * Math.sqrt(1 - power / 8)
    if (first) {
      gains.set(targets)
      drive = nextDrive
      first = false
    }
  }
  function late(x: number, y: number) {
    far.advance(lateLengths, 0)
    far.move(.137)
    drive += slew * (nextDrive - drive)
    let l = 0, r = 0
    for (let k = 0; k < 8; k++) {
      const v = far.loss(k, far.scatter(k, paths.read(k, k)))
      l += left[k]! * v
      r += right[k]! * v
      gains[k] = gains[k]! + slew * (targets[k]! - gains[k]!)
      values[k] = v * gains[k]!
    }
    // Orthogonal feedback. Permute paths between passes so no path
    // repeatedly hears its own unscattered output.
    for (let half = 1; half <= 4; half *= 2) {
      for (let j = 0; j < 8; j += 2 * half) for (let k = j; k < j + half; k++) {
        const a = values[k]!, b = values[k + half]!
        values[k] = a + b
        values[k + half] = a - b
      }
    }
    for (let k = 0; k < 8; k++) {
      const feed = (k & 1 ? y : x) * (k & 2 ? drive : -drive)
      paths.write(k, values[(k + 3) & 7]! * norm + feed)
    }
    pair.l = norm * l
    pair.r = norm * r
    return pair
  }
  return { tuneEarly, tuneLate, early, late }
}

/** Spread both returns in time without crossfeeding the channels. Every
 * stage still passes part of the first reflection at its original time. */
export function mistbankBuildup(rate: number, line: typeof delayLine) {
  const fade = Math.max(1, Math.round(rate * .018))
  const out = { l: 0, r: 0 }
  function stage(share: number, gain: number) {
    const samples = (ms: number) => Math.round(.001 * rate * share * ms) | 1
    const l = line(samples(700), fade), r = line(samples(700), fade)
    let delay = 1
    function scatter() {
      // H(z) = (z^-d - gain) / (1 - gain z^-d). Read the old state
      // before pushing. tap() crossfades fixed read heads during edits.
      const x = l.tap(delay) - gain * out.l
      const y = r.tap(delay) - gain * out.r
      l.push(out.l + gain * x)
      r.push(out.r + gain * y)
      out.l = x
      out.r = y
    }
    return {
      scatter,
      tune(ms: number) { delay = samples(ms) },
      clear() { l.clear(); r.clear() },
    }
  }
  const sections = [stage(.169, .54), stage(.213, -.61), stage(.291, .57), stage(.327, -.64)]
  const bank = { set, tick, active: false }
  let amount = 0, target = 0
  function set(ms: number, initial: boolean) {
    target = ms > 0 ? fade : 0
    if (initial) amount = target
    bank.active = amount > 0 || target > 0
    if (target) for (let i = 0; i < sections.length; i++) sections[i]!.tune(ms)
  }
  function tick(l: number, r: number) {
    out.l = l
    out.r = r
    for (let i = 0; i < sections.length; i++) sections[i]!.scatter()
    if (amount !== target) {
      amount += amount < target ? 1 : -1
      out.l = l + (out.l - l) * amount / fade
      out.r = r + (out.r - r) * amount / fade
      // Re-enabling must not replay a frozen chunk of a previous tail.
      if (!amount) {
        bank.active = false
        for (let i = 0; i < sections.length; i++) sections[i]!.clear()
      }
    }
    return out
  }
  return bank
}
