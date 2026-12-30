import { centers, presence, lowPass, highPass, orders, type AvenuePatch } from '@waterfallsim/studio/scene/avenue'
import { baseHalfBand, halfBand } from '@waterfallsim/studio/scene/half-band'

export const avenueTable = { centers, presence, lowPass, highPass, orders }
export function avenueKernel(rate: number, first: AvenuePatch) {
  return avenueCore(rate, first, avenueTable, halfBand, baseHalfBand)
}

/** Self-contained for the existing strip worklet source factory. All channel,
 * filter and metering storage is private to a single insert. */
export function avenueCore(
  rate: number,
  first: AvenuePatch,
  bank: typeof avenueTable,
  half: typeof halfBand,
  weights: Float64Array,
) {
  const amp = (d: number) => 10 ** (d / 20)
  const db = (v: number) => 20 * Math.log10(Math.max(1e-6, v))
  const pi = Math.PI
  let frame = first,
    quality = false,
    twice = false,
    sr = rate,
    // Samples that a moved dial takes to arrive. The first settings, and
    // those after a change of engine, apply at once.
    glide = 0
  const meter = new Float32Array(15)
  const peakFall = Math.exp(-1 / (0.45 * rate)),
    avg = 1 - Math.exp(-1 / (0.3 * rate))
  const pair = [0, 0]
  const names = ['Input', 'Tone', 'Limiter', 'Filter']
  let order: number[] = []
  const widths = [0.71, 0.38, 0.95, 3.5, 0.71]
  /** A level that travels to each new value in a straight line. */
  function smooth(value: number) {
    let goal = value,
      left = 0
    return {
      set(next: number) {
        if (next === goal) return
        goal = next
        left = glide
        if (!left) value = goal
      },
      step() {
        if (left) value = --left ? value + (goal - value) / (left + 1) : goal
        return value
      },
    }
  }
  function section() {
    let b0 = 1,
      b1 = 0,
      b2 = 0,
      a1 = 0,
      a2 = 0,
      z1 = 0,
      z2 = 0,
      left = 0
    const goal = Float64Array.of(1, 0, 0, 0, 0)
    // Every point on the line between two stable settings is stable too.
    function aim(to: readonly number[], jump: boolean) {
      if (to.every((v, i) => v === goal[i])) return
      goal.set(to)
      left = jump ? 0 : glide
      if (!left) land()
    }
    function land() {
      b0 = goal[0]!
      b1 = goal[1]!
      b2 = goal[2]!
      a1 = goal[3]!
      a2 = goal[4]!
    }
    function set(kind: number, hz: number, gain = 0, q = 0.70710678, jump = false) {
      if (!hz || (!gain && kind <= 4)) return aim([1, 0, 0, 0, 0], jump)
      const w = 2 * pi * Math.min(0.475, hz / sr),
        c = Math.cos(w),
        a = Math.sin(w) / (2 * q),
        v = 10 ** (gain / 40)
      let d = 1 + a,
        b0 = 1,
        b1 = 0,
        b2 = 0,
        a1 = -2 * c,
        a2 = 1 - a
      if (kind === 5 || kind === 6) {
        const sign = kind === 5 ? 1 : -1
        b0 = (1 + sign * c) / 2
        b1 = -sign * 2 * b0
        b2 = b0
      } else if (kind === 7) {
        b0 = a
        b1 = 0
        b2 = -a
      } else if (kind === 0 || kind === 4) {
        const sign = kind === 0 ? 1 : -1,
          x = v + 1,
          y = v - 1,
          u = 2 * Math.sqrt(v) * a
        d = x + sign * y * c + u
        b0 = v * (x - sign * y * c + u)
        b1 = 2 * v * (sign * y - x * c)
        b2 = v * (x - sign * y * c - u)
        a1 = -2 * (sign * y + x * c)
        a2 = x + sign * y * c - u
      } else {
        d = 1 + a / v
        b0 = 1 + a * v
        b1 = -2 * c
        b2 = 1 - a * v
        a2 = 1 - a / v
      }
      aim([b0 / d, b1 / d, b2 / d, a1 / d, a2 / d], jump)
    }
    function run(x: number) {
      if (left) {
        const part = 1 / left--
        b0 += (goal[0]! - b0) * part
        b1 += (goal[1]! - b1) * part
        b2 += (goal[2]! - b2) * part
        a1 += (goal[3]! - a1) * part
        a2 += (goal[4]! - a2) * part
        if (!left) land()
      }
      const y = b0 * x + z1
      z1 = b1 * x - a1 * y + z2
      z2 = b2 * x - a2 * y
      if (!Number.isFinite(y)) {
        z1 = z2 = 0
        return 0
      }
      return y
    }
    return {
      run,
      set,
      reset() {
        z1 = z2 = 0
      },
    }
  }
  function detector() {
    const hp = Array.from({ length: 4 }, section),
      lp = Array.from({ length: 4 }, section),
      bell = section()
    // Full looks ahead by half a window and runs the low pass as a symmetric
    // filter with the same eight-pole response as Live. The high pass and the
    // bell ring for longer than the window, so both engines run them alike.
    const span = 512,
      ring = new Float64Array(2048),
      program = new Float64Array(2048)
    const taps = new Float64Array(span)
    let index = 0,
      used: ReturnType<typeof section>[] = [],
      cut = false,
      signature = ''
    function pass(x: number) {
      for (let i = 0; i < used.length; i++) x = used[i]!.run(x)
      return x
    }
    function setup(p: AvenuePatch, letter: string) {
      const val = (k: string) => p[letter + k]!
      const a = val('hpOn') ? val('hp') : 0,
        b = val('lpOn') ? val('lp') : 0,
        g = val('bellOn') ? val('boost') : 0
      const hash = [sr, quality, a, b, g, val('bell'), val('sc')].join('/')
      if (signature === hash) return
      signature = hash
      for (let i = 0; i < 4; i++) {
        const q = 1 / (2 * Math.cos(((2 * i + 1) * pi) / 16))
        hp[i]!.set(5, a, 0, q, true)
        lp[i]!.set(6, b, 0, q, true)
        hp[i]!.reset()
        lp[i]!.reset()
      }
      bell.set(2, val('bell'), g, 1, true)
      bell.reset()
      used = val('sc') ? [...(a ? hp : []), ...(g ? [bell] : []), ...(b && !quality ? lp : [])] : []
      cut = !!val('sc') && quality && b > 0
      if (!cut) return
      // The cosine series of the low pass, under a raised-cosine window.
      const corner = Math.tan(pi * Math.min(0.475, b / sr))
      const level = Float64Array.from({ length: span }, (_, m) =>
        1 / Math.sqrt(1 + (Math.tan((pi * m) / (2 * span)) / corner) ** 16))
      const turn = Float64Array.from({ length: 2 * span }, (_, i) => Math.cos((pi * i) / span))
      for (let k = 0; k < span; k++) {
        let sum = 0.5
        for (let m = 1; m < span; m++) sum += level[m]! * turn[(m * k) % (2 * span)]!
        taps[k] = (sum / span) * (0.5 + 0.5 * turn[k]!)
      }
    }
    function run(x: number) {
      if (!quality) return pass(x)
      index = (index + 1) & 2047
      ring[index] = pass(x)
      const middle = index - span
      if (!cut) return ring[middle & 2047]!
      let y = taps[0]! * ring[middle & 2047]!
      for (let k = 1; k < span; k++) y += taps[k]! * (ring[(middle - k) & 2047]! + ring[(middle + k) & 2047]!)
      return y
    }
    return {
      setup,
      run,
      delay(x: number) {
        if (!quality) return x
        program[index] = x
        return program[(index - span) & 2047]!
      },
      clear() {
        ring.fill(0)
        program.fill(0)
      },
    }
  }
  function lane(letter: string) {
    const val = (k: string) => frame[letter + k]!
    const tape = section(),
      bass = section(),
      high = section(),
      bell = section(),
      key = detector()
    const bands = Array.from({ length: 4 }, section),
      audition = Array.from({ length: 4 }, section)
    const solos = Array.from({ length: 4 }, () => smooth(0)),
      chain = smooth(1),
      turns = [smooth(0), smooth(0)],
      quadrature = new Float64Array(8),
      prev = new Float64Array(8)
    const left = letter === 'L'
    const input = smooth(1),
      out = smooth(1),
      drive = smooth(0),
      wet = smooth(0),
      trim = smooth(1),
      lift = smooth(0),
      listen = smooth(0)
    let recovery = 0,
      attack = 0,
      gain = 0,
      intensity = 0
    function setup() {
      const t = val('tape'),
        direction = t < 2 ? 1 : t > 2 ? -1 : 0
      // A movable reproduction shelf. These are original voicings.
      tape.set(4, t === 0 || t === 4 ? 1740 : 2620, direction * (t === 0 || t === 4 ? 4 : 3))
      input.set(amp(val('trim') + (left ? -1 : 1) * frame.balance!) * (val('pole') ? -1 : 1))
      out.set(amp(val('fader')))
      turns[left ? 1 : 0]!.set(+(frame.phase === 0))
      turns[left ? 0 : 1]!.set(+(frame.phase === 2))
      let solo = 0
      for (let b = 0; b < 4; b++) if (val('on' + b) && val('solo' + b)) solo++
      chain.set(solo ? 0 : 1)
      for (let b = 0; b < 4; b++) {
        const hz = bank.centers[b]![val('hz' + b)]!,
          shape = val('shape' + b)
        const enabled = val('on' + b)
        bands[b]!.set(shape, hz, enabled ? val('gain' + b) : 0, widths[shape]!)
        solos[b]!.set(enabled && val('solo' + b) ? amp(val('gain' + b)) / solo : 0)
        audition[b]!.set(shape === 0 ? 6 : shape === 4 ? 5 : 7, hz, 0, widths[shape]!)
      }
      bass.set(5, bank.highPass[val('highPass')]!)
      high.set(6, bank.lowPass[val('lowPass')]!)
      bell.set(2, bank.presence[val('presence')]!, val('lift'), 0.95)
      key.setup(frame, letter)
      const speed = val('recovery') - 1
      const style = frame.style!
      attack = 1 - Math.exp(-1 / (sr * [0.003, 0.009, 0.0007][style]! * 1.5 ** speed))
      recovery = 1 - Math.exp(-1 / (sr * [0.055, 0.095, 0.038][style]! * 1.75 ** speed))
      intensity = val('ratio') / 100
      wet.set(val('mix') / 100)
      trim.set(amp(val('make')))
      lift.set(intensity * (style === 2 ? 1 : 3))
      drive.set(style === 1 ? 0 : style === 0 ? 0.72 : 1.12)
      listen.set(val('listen'))
    }
    function tone(x: number) {
      const whole = chain.step()
      let result = x
      if (whole) for (let b = 0; b < 4; b++) result = bands[b]!.run(result)
      result *= whole
      for (let b = 0; b < 4; b++) {
        const level = solos[b]!.step()
        if (level) result += audition[b]!.run(x) * level
      }
      return result
    }
    // Two cascaded all-pass paths form a wide-band quadrature pair. The switch
    // fades between them and the direct sound.
    function shift(x: number) {
      const a = turns[0]!.step(),
        b = turns[1]!.step()
      if (!a && !b) return x
      return (1 - a - b) * x + (a ? a * path(x, 0) : 0) + (b ? b * path(x, 4) : 0)
    }
    function path(x: number, offset: number) {
      for (let i = offset; i < offset + 4; i++) {
        const a = coeff[i]!
        const y = a * x + prev[i]! - a * quadrature[i]!
        prev[i] = x
        quadrature[i] = y
        x = y
      }
      return x
    }
    function reduce(det: number) {
      const style = frame.style!,
        over = db(Math.abs(det)) + (style === 1 ? 19 : style === 0 ? 15 : 8)
      const knee = style === 2 ? 1 : style === 0 ? 6 : 12
      const target =
        intensity *
        (style === 2 ? 6 / 7 : 0.5) *
        (over <= -knee / 2 ? 0 : over >= knee / 2 ? over : (over + knee / 2) ** 2 / (2 * knee))
      gain += (target - gain) * (target > gain ? attack : recovery)
      return gain
    }
    function compress(x: number, k: number, gr: number) {
      const dry = key.delay(x),
        solo = listen.step()
      if (solo === 1) return k
      const z = dry * amp(lift.step() - gr),
        d = drive.step()
      const y = d ? Math.tanh(d * z) / d : z,
        mixed = dry + wet.step() * (trim.step() * y - dry)
      return solo ? mixed + solo * (k - mixed) : mixed
    }
    return {
      setup,
      tone,
      reduce,
      compress,
      key: key.run,
      clear: key.clear,
      shift,
      input: (x: number) => tape.run(x) * input.step(),
      filter: (x: number) => high.run(bell.run(bass.run(x))),
      output: (x: number) => out.step() * x,
    }
  }
  // Corners of the two all-pass paths, as multiples of a 20 Hz corner on the
  // warped scale of the filter. The sides stay within 4.2 degrees of a right
  // angle from 20 Hz to 20 kHz, even in Live at 44.1 kHz.
  const corners = [0.65577, 10.859, 127.93, 1541.6, 3.0953, 37.302, 439.44, 7276.8]
  const coeff = new Float64Array(8)
  const l = lane('L'),
    r = lane('R')
  // Gains from both faders to both outputs: left to left, right to left,
  // left to right, right to right.
  const view = [smooth(1), smooth(0), smooth(0), smooth(1)]
  // One pair of filters for each side takes Full to twice the rate and back.
  const doubled = [half(weights), half(weights)]
  let slow = [new Float64Array(128), new Float64Array(128)],
    fast = [new Float64Array(256), new Float64Array(256)]
  const modes = new Uint8Array(4),
    active = new Uint8Array(4),
    power = Array.from({ length: 4 }, () => smooth(0))
  function update(p: AvenuePatch) {
    const other = quality !== !!p.quality
    if (other) {
      glide = 0
      for (const filter of doubled) filter.clear()
    }
    // The lookahead must not replay what it held when the limiter last ran.
    if (other || (p.LimiterOn && !active[2])) for (const side of [l, r]) side.clear()
    frame = p
    quality = !!p.quality
    twice = quality && rate < 80000
    sr = twice ? rate * 2 : rate
    for (let i = 0; i < 4; i++) {
      active[i] = p[names[i] + 'On']!
      power[i]!.set(active[i]!)
      modes[i] = p[names[i] + 'Mode']!
    }
    order = bank.orders[p.order!]!
    const wide = amp(p.spread!),
      near = (1 + wide) / 2,
      far = (1 - wide) / 2
    const monitor = [
      [near, far, 0, 0],
      [near, far, far, near],
      [0, 0, far, near],
      [0.5, 0.5, 0.5, 0.5],
      // Equal-power mono sum. Mid uses the half-sum of the M/S matrix.
      [Math.SQRT1_2, Math.SQRT1_2, Math.SQRT1_2, Math.SQRT1_2],
      [wide / 2, -wide / 2, -wide / 2, wide / 2],
    ][p.monitor!]!
    for (const [i, gain] of view.entries()) gain.set(monitor[i]!)
    for (const [i, corner] of corners.entries()) {
      const k = corner * Math.tan((pi * 20) / sr)
      coeff[i] = (k - 1) / (k + 1)
    }
    l.setup()
    r.setup()
    glide = Math.round(0.012 * sr)
  }
  update(first)
  let reductionL = 0,
    reductionR = 0
  function stage(i: number) {
    const on = power[i]!.step()
    if (!on && quality) return
    let x = pair[0]!,
      y = pair[1]!
    const ms = modes[i] === 2
    if (ms) {
      const m = 0.5 * (x + y)
      y = 0.5 * (x - y)
      x = m
    }
    if (i === 0) {
      x = l.input(x)
      y = r.input(y)
      if (frame.swap) {
        const old = x
        x = y
        y = old
      }
      x = l.shift(x)
      y = r.shift(y)
    } else if (i === 1) {
      x = l.tone(x)
      y = r.tone(y)
    } else if (i === 2) {
      const a = l.key(x),
        b = r.key(y)
      if (!modes[i]) {
        // The louder side drives both, so sound on one side only is caught too.
        reductionL = l.reduce(Math.max(Math.abs(a), Math.abs(b)))
        reductionR = reductionL
      } else {
        reductionL = l.reduce(a)
        reductionR = r.reduce(b)
      }
      x = l.compress(x, a, reductionL)
      y = r.compress(y, b, reductionR)
    } else {
      x = l.filter(x)
      y = r.filter(y)
    }
    if (!on) return
    const left = ms ? x + y : x,
      right = ms ? x - y : y
    pair[0] = on === 1 ? left : pair[0]! + on * (left - pair[0]!)
    pair[1] = on === 1 ? right : pair[1]! + on * (right - pair[1]!)
  }
  function run(x: number, y: number, meterPass = true) {
    pair[0] = x
    pair[1] = y
    stage(0)
    if (!twice || meterPass) levels(0, pair[0]!, pair[1]!)
    stage(order[0]!)
    stage(order[1]!)
    stage(order[2]!)
    const a = l.output(pair[0]!),
      b = r.output(pair[1]!)
    pair[0] = both(a, view[0]!.step(), b, view[1]!.step())
    pair[1] = both(b, view[3]!.step(), a, view[2]!.step())
  }
  /** Leaves a sample as it is when nothing comes over from the other side. */
  const both = (own: number, near: number, other: number, far: number) =>
    far ? near * own + far * other : near * own
  function levels(k: number, x: number, y: number) {
    meter[k] = Math.max(meter[k]! * peakFall, Math.abs(x))
    meter[k + 1] = Math.max(meter[k + 1]! * peakFall, Math.abs(y))
    meter[k + 2] = meter[k + 2]! + avg * (x * x - meter[k + 2]!)
    meter[k + 3] = meter[k + 3]! + avg * (y * y - meter[k + 3]!)
    meter[k + 4] = meter[k + 4]! + avg * (x * y - meter[k + 4]!)
  }
  function process(
    _time: number,
    a: Float32Array | undefined,
    b: Float32Array | undefined,
    outL: Float32Array,
    outR: Float32Array,
  ) {
    const count = outL.length
    if (count > slow[0]!.length) {
      slow = slow.map(() => new Float64Array(count))
      fast = fast.map(() => new Float64Array(2 * count))
    }
    const [slowL, slowR] = slow as [Float64Array, Float64Array],
      [fastL, fastR] = fast as [Float64Array, Float64Array],
      [left, right] = doubled as [ReturnType<typeof half>, ReturnType<typeof half>]
    for (let i = 0; i < count; i++) {
      const x = a?.[i] ?? 0,
        y = b?.[i] ?? x
      slowL[i] = frame.mono ? 0.5 * (x + y) : x
      slowR[i] = frame.mono ? 0.5 * (x + y) : y
    }
    if (twice) {
      left.up(slowL, 0, count, fastL)
      right.up(slowR, 0, count, fastR)
      for (let i = 0; i < 2 * count; i++) {
        const last = i % 2 === 1
        run(fastL[i]!, fastR[i]!, last)
        // One bad number would stay in the filter on the way down.
        fastL[i] = safe(pair[0]!)
        fastR[i] = safe(pair[1]!)
        if (last) reductions()
      }
      left.down(fastL, count, slowL, 0)
      right.down(fastR, count, slowR, 0)
    } else
      for (let i = 0; i < count; i++) {
        run(slowL[i]!, slowR[i]!)
        slowL[i] = safe(pair[0]!)
        slowR[i] = safe(pair[1]!)
        reductions()
      }
    for (let i = 0; i < count; i++) {
      levels(10, slowL[i]!, slowR[i]!)
      outL[i] = slowL[i]!
      outR[i] = slowR[i]!
    }
  }
  const safe = (v: number) => (Number.isFinite(v) ? v : 0)
  const reductions = () => levels(5, active[2] ? reductionL : 0, active[2] ? reductionR : 0)
  return { meter, update, process }
}
