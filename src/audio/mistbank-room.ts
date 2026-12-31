import type { delayLine } from '@waterfallsim/studio/audio/delay-line'

/** Full-rate, unquantized room. Feed the early output through its EQ before
 * calling late(). Both calls reuse the same stereo pair. */
export function mistbankRoom(rate: number, latency: number, line: typeof delayLine, music = false) {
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

  // A size edit crossfades two complete sets of fixed tap positions. Ignore
  // intermediate destinations during the fade, then pick up the latest one.
  function bank(cubic = false) {
    let target = 0, from = 0, to = 0, remaining = 0
    const taps = new Float64Array(16), old = new Float64Array(16)
    let blend = 0, low = 1, high = 0, diffusion = 0, motion = 0
    let nextLow = 1, nextHigh = 0, nextDiffusion = 0, nextMotion = 0
    function tune(size: number, cut: number, light: number, scatter: number, depth: number) {
      target = size
      const pole = Math.tan(Math.PI * Math.min(.47, cut / rate))
      nextLow = (1 - pole) / (1 + pole)
      nextHigh = 1 - (1 - light) * Math.exp(-2 * Math.PI * 820 * 12 ** light / rate)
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
          taps[i] = Math.max(1, Math.round(.001 * rate * lengths[i]! * to) - offset)
        }
        if (from) remaining = fade
      }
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
    function tap(ring: ReturnType<typeof delayLine>, k: number, shift = 0) {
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
    return { advance, tune, tap, loss, move, scatter }
  }

  const near = bank(), far = bank(music)
  const walls = [line(.086 * rate, 1), line(.086 * rate, 1)]
  // Four local walls and four later paths from across the room. The upper
  // eight entries address the left and right chains of all-pass sections.
  const earlyLengths = [8.7, 14.3, 22.7, 34.1, 11.6, 18.9, 29.8, 43,
    1.37, 2.53, 3.79, 5.71, 1.69, 2.21, 4.37, 6.1]
  const weights = [.58, -.43, .34, .24, -.52, .39, .31, -.23]
  let cross = 0, nextCross = 0, direct = 1, nextDirect = 1
  function tuneEarly(size: number, cut: number, light: number, scatter: number, depth: number, send: number) {
    near.tune(size, cut, light, scatter, depth)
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
      l += gain * near.tap(walls[side]!, k)
      r += gain * near.tap(walls[1 - side]!, k)
    }
    walls[0]!.push(near.loss(0, x))
    walls[1]!.push(near.loss(1, y))
    for (let k = 0; k < 4; k++) {
      l = near.scatter(k, l)
      r = near.scatter(4 + k, r)
    }
    pair.l = l
    pair.r = r
    return pair
  }

  const paths = Array.from({ length: 8 }, () => line(.112 * rate, 1))
  const lateLengths = [19.13, 22.79, 26.51, 31.07, 35.83, 39.59, 46.31, 53.17,
    1.91, 2.83, 3.43, 2.29, 4.73, 3.89, 5.47, 5.99]
  const values = new Float64Array(8), gains = new Float64Array(8), targets = new Float64Array(8)
  const left = [1, -1, -1, 1, 1, -1, 1, -1], right = [1, 1, -1, -1, -1, -1, 1, 1]
  const norm = Math.SQRT1_2 / 2
  let first = true, drive = 0, nextDrive = 0
  function tuneLate(size: number, cut: number, light: number, scatter: number, depth: number, decay: number) {
    far.tune(size, cut, light, scatter, depth)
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
      const v = far.loss(k, far.scatter(k, far.tap(paths[k]!, k)))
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
      paths[k]!.push(values[(k + 3) & 7]! * norm + feed)
    }
    pair.l = norm * l
    pair.r = norm * r
    return pair
  }
  return { tuneEarly, tuneLate, early, late }
}
