import type { AvenuePatch } from '@waterfallsim/studio/scene/avenue'
import { centers, presence, lowPass, highPass, orders } from '@waterfallsim/studio/scene/avenue'

export const avenueTable = { centers, presence, lowPass, highPass, orders }
export function avenueKernel(rate: number, first: AvenuePatch) {
  return avenueCore(rate, first, avenueTable)
}

/** Self-contained for the existing strip worklet source factory. All channel,
 * filter and metering storage is private to a single insert. */
export function avenueCore(rate: number, first: AvenuePatch, bank: typeof avenueTable) {
  const amp = (d: number) => 10 ** (d / 20)
  const db = (v: number) => 20 * Math.log10(Math.max(1e-6, v))
  const pi = Math.PI
  let frame = first,
    quality = false,
    twice = false,
    sr = rate
  const meter = new Float32Array(15)
  const peakFall = Math.exp(-1 / (0.45 * rate)),
    avg = 1 - Math.exp(-1 / (0.3 * rate))
  const pair = [0, 0]
  const names = ['Input', 'Tone', 'Limiter', 'Filter']
  let order: number[] = []
  const widths = [0.71, 0.38, 0.95, 3.5, 0.71]
  function section() {
    let b0 = 1,
      b1 = 0,
      b2 = 0,
      a1 = 0,
      a2 = 0,
      z1 = 0,
      z2 = 0
    function set(kind: number, hz: number, gain = 0, q = 0.70710678) {
      if (!hz || (!gain && kind <= 4)) {
        b0 = 1
        b1 = b2 = a1 = a2 = z1 = z2 = 0
        return
      }
      const w = 2 * pi * Math.min(0.475, hz / sr),
        c = Math.cos(w),
        a = Math.sin(w) / (2 * q),
        v = 10 ** (gain / 40)
      let d = 1 + a
      a1 = -2 * c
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
      b0 /= d
      b1 /= d
      b2 /= d
      a1 /= d
      a2 /= d
    }
    function run(x: number) {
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
    // Full uses a symmetric, windowed autocorrelation of a half-order
    // cascade. Its power response supplies the final eight-pole slopes.
    const half = 512,
      ring = new Float64Array(2048),
      program = new Float64Array(2048)
    const taps = new Float64Array(half + 1),
      ir = new Float64Array(half * 3)
    let index = 0,
      enabled = false,
      signature = ''
    function pass(x: number) {
      const n = quality ? 2 : 4
      for (let i = 0; i < n; i++) x = hp[i]!.run(x)
      x = bell.run(x)
      for (let i = 0; i < n; i++) x = lp[i]!.run(x)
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
      enabled = !!(val('sc') && (a || b || g))
      for (let i = 0; i < 4; i++) {
        const q = 1 / (2 * Math.cos(((2 * i + 1) * pi) / (quality ? 8 : 16)))
        hp[i]!.set(5, a, 0, q)
        lp[i]!.set(6, b, 0, q)
        hp[i]!.reset()
        lp[i]!.reset()
      }
      bell.set(2, val('bell'), quality ? g / 2 : g, 1)
      bell.reset()
      if (quality && enabled) {
        for (let i = 0; i < ir.length; i++) ir[i] = pass(i === 0 ? 1 : 0)
        for (let k = 0; k <= half; k++) {
          let sum = 0
          for (let i = k; i < ir.length; i++) sum += ir[i]! * ir[i - k]!
          taps[k] = sum * (0.5 + 0.5 * Math.cos((pi * k) / half))
        }
      }
    }
    function run(x: number) {
      if (!quality) return enabled ? pass(x) : x
      index = (index + 1) & 2047
      ring[index] = x
      const middle = index - half
      if (!enabled) return ring[middle & 2047]!
      let y = taps[0]! * ring[middle & 2047]!
      for (let k = 1; k < half; k++) y += taps[k]! * (ring[(middle - k) & 2047]! + ring[(middle + k) & 2047]!)
      return y
    }
    return {
      setup,
      run,
      delay(x: number) {
        if (!quality) return x
        program[index] = x
        return program[(index - half) & 2047]!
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
    const weights = new Float64Array(4),
      solos = new Uint8Array(4),
      quadrature = new Float64Array(8),
      prev = new Float64Array(8)
    const left = letter === 'L'
    let input = 1,
      out = 1,
      listen = false,
      solo = 0,
      drive = 1,
      recovery = 0,
      attack = 0,
      gain = 0,
      wet = 0,
      trim = 1,
      intensity = 0
    function setup() {
      const t = val('tape'),
        direction = t < 2 ? 1 : t > 2 ? -1 : 0
      // A movable reproduction shelf. These are original voicings.
      tape.set(4, t === 0 || t === 4 ? 1740 : 2620, direction * (t === 0 || t === 4 ? 4 : 3))
      input = amp(val('trim') + (left ? -1 : 1) * frame.balance!) * (val('pole') ? -1 : 1)
      out = amp(val('fader'))
      solo = 0
      for (let b = 0; b < 4; b++) {
        const hz = bank.centers[b]![val('hz' + b)]!,
          shape = val('shape' + b)
        const enabled = val('on' + b)
        bands[b]!.set(shape, hz, enabled ? val('gain' + b) : 0, widths[shape]!)
        solos[b] = +(enabled && val('solo' + b) !== 0)
        solo += solos[b]!
        weights[b] = amp(val('gain' + b))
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
      wet = val('mix') / 100
      trim = amp(val('make'))
      drive = style === 1 ? 0 : style === 0 ? 0.72 : 1.12
      listen = !!val('listen')
    }
    function tone(x: number) {
      let result = solo ? 0 : x
      for (let b = 0; b < 4; b++) {
        if (!solo) result = bands[b]!.run(result)
        else if (solos[b]) result += (audition[b]!.run(x) * weights[b]!) / solo
      }
      return result
    }
    function shift(x: number, rotate: boolean) {
      // Two cascaded all-pass paths form a wide-band quadrature pair.
      const offset = rotate ? 4 : 0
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
      const dry = key.delay(x)
      if (listen) return k
      const z = dry * amp(-gr + intensity * (frame.style === 2 ? 1 : 3))
      const y = drive ? Math.tanh(drive * z) / drive : z
      return dry + wet * (trim * y - dry)
    }
    return {
      setup,
      tone,
      reduce,
      compress,
      key: key.run,
      shift,
      input: (x: number) => tape.run(x) * input,
      filter: (x: number) => high.run(bell.run(bass.run(x))),
      output: (x: number) => out * x,
    }
  }
  const phaseHz = [12, 152, 1925, 24380, 43, 541, 6850, 86700]
  const coeff = new Float64Array(8)
  const l = lane('L'),
    r = lane('R')
  let spread = 1
  const modes = new Uint8Array(4),
    active = new Uint8Array(4)
  function update(p: AvenuePatch) {
    frame = p
    quality = !!p.quality
    twice = quality && rate < 80000
    sr = twice ? rate * 2 : rate
    for (let i = 0; i < 4; i++) {
      active[i] = p[names[i] + 'On']!
      modes[i] = p[names[i] + 'Mode']!
    }
    order = bank.orders[p.order!]!
    spread = amp(p.spread!)
    for (const [i, hz] of phaseHz.entries()) {
      const k = Math.tan(pi * Math.min(0.46, hz / sr))
      coeff[i] = (k - 1) / (k + 1)
    }
    l.setup()
    r.setup()
  }
  update(first)
  let reductionL = 0,
    reductionR = 0
  function stage(i: number) {
    const on = active[i]!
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
      if (frame.phase !== 1) {
        x = l.shift(x, frame.phase === 0)
        y = r.shift(y, frame.phase === 2)
      }
    } else if (i === 1) {
      x = l.tone(x)
      y = r.tone(y)
    } else if (i === 2) {
      const a = l.key(x),
        b = r.key(y)
      if (!modes[i]) {
        reductionL = l.reduce(0.5 * (a + b))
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
    if (on) {
      pair[0] = ms ? x + y : x
      pair[1] = ms ? x - y : y
    }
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
    if (frame.monitor === 1 && spread === 1) {
      pair[0] = a
      pair[1] = b
      return
    }
    const mid = (a + b) / 2,
      side = ((a - b) * spread) / 2
    switch (frame.monitor) {
      case 0:
        pair[0] = mid + side
        pair[1] = 0
        break
      case 2:
        pair[0] = 0
        pair[1] = mid - side
        break
      case 3:
        pair[0] = pair[1] = mid
        break
      case 4:
        // Equal-power mono sum. Mid uses the half-sum of the M/S matrix.
        pair[0] = pair[1] = mid * Math.SQRT2
        break
      case 5:
        pair[0] = side
        pair[1] = -side
        break
      default:
        pair[0] = mid + side
        pair[1] = mid - side
    }
  }
  function levels(k: number, x: number, y: number) {
    meter[k] = Math.max(meter[k]! * peakFall, Math.abs(x))
    meter[k + 1] = Math.max(meter[k + 1]! * peakFall, Math.abs(y))
    meter[k + 2] = meter[k + 2]! + avg * (x * x - meter[k + 2]!)
    meter[k + 3] = meter[k + 3]! + avg * (y * y - meter[k + 3]!)
    meter[k + 4] = meter[k + 4]! + avg * (x * y - meter[k + 4]!)
  }
  let lastL = 0,
    lastR = 0,
    historyL = 0,
    historyR = 0
  function process(
    _time: number,
    a: Float32Array | undefined,
    b: Float32Array | undefined,
    outL: Float32Array,
    outR: Float32Array,
  ) {
    for (let i = 0; i < outL.length; i++) {
      let x = a?.[i] ?? 0,
        y = b?.[i] ?? x
      if (frame.mono) x = y = 0.5 * (x + y)
      const nextL = x,
        nextR = y
      if (twice) {
        run((lastL + x) * 0.5, (lastR + y) * 0.5, false)
        const firstL = pair[0]!,
          firstR = pair[1]!
        run(x, y)
        x = 0.25 * (historyL + 2 * firstL + pair[0]!)
        y = 0.25 * (historyR + 2 * firstR + pair[1]!)
        historyL = pair[0]!
        historyR = pair[1]!
      } else {
        run(x, y)
        x = pair[0]!
        y = pair[1]!
      }
      lastL = nextL
      lastR = nextR
      if (!Number.isFinite(x) || !Number.isFinite(y)) x = y = 0
      levels(5, active[2] ? reductionL : 0, active[2] ? reductionR : 0)
      levels(10, x, y)
      outL[i] = x
      outR[i] = y
    }
  }
  return { meter, update, process }
}
