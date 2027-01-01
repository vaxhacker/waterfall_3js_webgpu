import type { delayLine } from '@waterfallsim/studio/audio/delay-line'

/** Full-rate, unquantized room. Feed the early output through its EQ before
 * calling late(). Both calls reuse the same stereo pair. Only the stock
 * processor opts into shared write heads for its fixed delays. */
export function mistbankRoom(
  rate: number, latency: number, line: typeof delayLine, music = false, sharedHeads = false,
  module?: WebAssembly.Module,
) {
  const slew = -Math.expm1(-1 / (.009 * rate))
  const fade = Math.round(.032 * rate)
  const pair = { l: 0, r: 0 }

  const mask = 2 ** Math.ceil(Math.log2(.014 * rate + 4)) - 1

  // The host compiles tools/audio-wasm/kernels.wat once. Each Music tail
  // owns one fixed memory. Its first 768 bytes hold f64 controls, filter
  // state, matrix scratch and stereo output. Then come eight f32 delay
  // lines of 'size' frames and eight f32 moving rings of 'mask + 1' frames.
  // The Music worklet supplies its module before activation. Direct
  // reference callers can construct an independent room without one.
  let failure: Error | undefined
  function lateProgram(size: number) {
    if (module === undefined) return
    try {
      const bytes = 768 + 8 * Float32Array.BYTES_PER_ELEMENT * (size + mask + 1)
      const pages = Math.ceil(bytes / 65536)
      const memory = new WebAssembly.Memory({ initial: pages, maximum: pages })
      const { mistLate } = new WebAssembly.Instance(module, { env: { memory } }).exports
      if (typeof mistLate !== 'function') throw Error('missing mistLate export')
      if (memory.buffer.byteLength < bytes) throw Error('insufficient delay memory')
      return { mistLate, buffer: memory.buffer, out: new Float64Array(memory.buffer, 0, 2) }
    } catch (cause) {
      throw Error(`MISTBANK mistLate WebAssembly setup failed · ${cause}`, { cause })
    }
  }

  // Repeated linear reads darken the tail even with both tone filters open.
  // Four-point Catmull–Rom interpolation on the moving Music feedback paths.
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
    // Only the stock Music late bank has integral fixed taps and cubic
    // diffusion. Custom delay providers continue to own every read/write.
    const program = cubic && sharedHeads ? lateProgram(size) : undefined
    function state(offset: number, count = 8) {
      return program ? new Float64Array(program.buffer, offset, count) : new Float64Array(count)
    }
    function history(start: number, index: number, length: number) {
      return program ? new Float32Array(program.buffer, start + index * length * 4, length) : new Float32Array(length)
    }
    let head = -1
    let target = 0, from = 0, to = 0, remaining = 0
    const taps = state(16, 16), old = state(144, 16)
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
    const bass = state(272), treble = state(336)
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
          // A custom size can clamp a fixed age to a fractional frame.
          if (program && i < 8 && !Number.isInteger(taps[i])) {
            failure = Error('MISTBANK mistLate WebAssembly requires whole-frame fixed taps')
            throw failure
          }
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
      const fixed = Array.from({ length: count }, (_, k) => history(768, k, size))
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
    const curves = Array.from({ length: cubic ? 8 : 0 }, (_, k) => history(768 + 8 * size * 4, k, mask + 1))
    const phase = state(400), delta = state(464)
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
    function renderLate(x: number, y: number, drive: number) {
      if (!program) return false
      const { mistLate, out } = program
      // The two output stores come last. Both must belong to this call.
      out[0] = NaN
      out[1] = NaN
      try {
        // head addresses the fixed lines. move() has already ticked the LFO,
        // so time - 1 matches the moving write index used by scatter().
        mistLate(x, y, head, size, time - 1, mask, blend, motion, diffusion, through, low, sine, high, slew, drive)
        if (!Number.isFinite(out[0]) || !Number.isFinite(out[1])) {
          throw Error('incomplete or non-finite stereo output')
        }
      } catch (cause) {
        // A trap can leave some paths one frame ahead. Discard the entire
        // instance, even if both output samples had already been written.
        failure = Error(`MISTBANK mistLate WebAssembly render failed · ${cause}`, { cause })
        throw failure
      }
      pair.l = out[0]!
      pair.r = out[1]!
      return true
    }
    return { advance, tune, paths, loss, move, scatter, state, renderLate }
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
    if (failure) throw failure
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
  const gains = far.state(528), targets = far.state(592), values = far.state(656)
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
    if (failure) throw failure
    far.advance(lateLengths, 0)
    far.move(.137)
    drive += slew * (nextDrive - drive)
    if (far.renderLate(x, y, drive)) return pair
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
export function mistbankBuildup(rate: number, line: typeof delayLine, module?: WebAssembly.Module) {
  const fade = Math.max(1, Math.round(rate * .018))
  const out = { l: 0, r: 0 }
  const shares = [.169, .213, .291, .327], gains = [.54, -.61, .57, -.64]
  const samples = (share: number, ms: number) => Math.round(.001 * rate * share * ms) | 1
  function stage(share: number, gain: number) {
    const l = line(samples(share, 700), fade), r = line(samples(share, 700), fade)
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
      tune(ms: number) { delay = samples(share, ms) },
      clear() { l.clear(); r.clear() },
    }
  }
  // The four all-passes advance together. One call processes both ears
  // through all four, retaining f64 until a value enters a delay ring.
  function stereo() {
    if (module === undefined) return
    try {
      // The longest section takes 32.7% of 700 ms. Leave at least one
      // spare frame so no tap can read the cell being written right now.
      const size = 2 ** Math.ceil(Math.log2(samples(.327, 700) + 1)), mask = size - 1
      const pages = Math.ceil((128 + 4 * size * 8) / 65536)
      const memory = new WebAssembly.Memory({ initial: pages, maximum: pages })
      const { spread } = new WebAssembly.Instance(module, { env: { memory } }).exports
      if (typeof spread !== 'function') throw Error('missing spread export')
      const render = spread

      // Byte 0 holds the f64 stereo result. From byte 16 each stage has
      // four i32 frame counts (request, new tap, old tap, fade remaining).
      // Byte 128 begins four private rings of interleaved f32 L/R pairs.
      const pair = new Float64Array(memory.buffer, 0, 2)
      const taps = new Int32Array(memory.buffer, 16, 16)
      const rings = new Float32Array(memory.buffer, 128, 8 * size)
      let failure: Error | undefined
      function scatter() {
        if (failure) throw failure
        // A partial write must not reuse the previous frame's other ear.
        pair[0] = NaN
        pair[1] = NaN
        try {
          render(out.l, out.r, mask, fade)
          if (!Number.isFinite(pair[0]) || !Number.isFinite(pair[1])) {
            throw Error('incomplete or non-finite stereo output')
          }
        } catch (cause) {
          failure = Error(`MISTBANK Buildup spread WebAssembly render failed · ${cause}`, { cause })
          throw failure
        }
        out.l = pair[0]!
        out.r = pair[1]!
      }
      return {
        scatter,
        tune(ms: number) {
          for (let i = 0; i < 4; i++) {
            taps[i * 4] = samples(shares[i]!, Math.min(700, ms))
          }
        },
        clear() {
          // A healthy instance retains its private cursor across edits.
          // Zero rings are silent at every cursor position.
          taps.fill(0)
          rings.fill(0)
        },
      }
    } catch (cause) {
      throw Error(`MISTBANK Buildup spread WebAssembly setup failed · ${cause}`, { cause })
    }
  }
  const program = stereo()
  const sections = program ? [program] : shares.map((share, i) => stage(share, gains[i]!))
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
