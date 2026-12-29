import type { oxide } from '@waterfallsim/studio/audio/oxide'
import type { triode } from '@waterfallsim/studio/audio/triode'
import type { warmStage } from '@waterfallsim/studio/scene/audiowarmer-color'
import type { halfBand } from '@waterfallsim/studio/scene/half-band'
import type { riptideBend, RiptideFrame, riptideRoutes } from '@waterfallsim/studio/scene/riptide-design'

/** One driven path per ear. All the sums, including the dry blend, happen
 * at the internal rate. Only the final linked sample limiter runs at host
 * rate, so peaks introduced in reconstruction also meet the ceiling. */
export function riptideKernel(
  rate: number, first: RiptideFrame, half: typeof halfBand, narrow: Float64Array, wide: Float64Array,
  valve: typeof triode, coating: typeof oxide, color: typeof warmStage, pair: Float64Array,
  bend: typeof riptideBend, routes: typeof riptideRoutes, readings: number,
) {
  const times = rate < 80000 ? 4 : 2, fast = rate * times, span = 32
  const buffer = () => new Float64Array(span * times)
  const ease = (seconds: number, at = fast) => -Math.expm1(-1 / (seconds * at))
  const slide = ease(.009), attack = ease(.0025), release = ease(.125)
  const dcPole = -Math.expm1(-2 * Math.PI * 8 / fast)
  const db = (v: number) => 20 * Math.log10(Math.max(1e-8, v))
  const gain = (dB: number) => dB <= -60 ? 0 : 10 ** (dB / 20)
  const meter = new Float32Array(readings), panel = new Float32Array(4)
  const drive = buffer(), rail = buffer(), shape = buffer()
  const scratch = buffer(), clipped = buffer()
  let positive = 0, negative = 0

  // Trapezoidal state-variable filter. For low/high, resonance increases
  // Q. For band/notch, increasing the same knob increases bandwidth. The
  // normalized band and its notch sum to the unfiltered input.
  function filter() {
    let mode = 0, s1 = 0, s2 = 0, g = 0, k = 0, level = 0
    let targetG = 0, targetK = 0, targetLevel = 0
    function set(type: number, hz: number, width: number, dB: number, reset: boolean) {
      mode = Math.round(type)
      targetG = Math.tan(Math.PI * Math.min(.46 * rate, hz) / fast)
      targetK = mode === 1 || mode === 3 ? 1.95 * (.08 ** (width / 100)) : .13 * (24 ** (width / 100))
      targetLevel = gain(dB)
      if (reset) {
        g = targetG
        k = targetK
        level = targetLevel
        s1 = s2 = 0
      }
    }
    function add(input: Float64Array, output: Float64Array, count: number) {
      if (!mode) return false
      let a = s1, b = s2, freq = g, damp = k, amount = level
      for (let i = 0; i < count; i++) {
        freq += slide * (targetG - freq)
        damp += slide * (targetK - damp)
        amount += slide * (targetLevel - amount)
        const x = input[i]!
        const v = (a + freq * (x - b)) / (1 + freq * (freq + damp))
        const low = b + freq * v, band = damp * v
        a = 2 * v - a
        b = 2 * low - b
        const y = mode === 1 ? low : mode === 2 ? band : mode === 3 ? x - low - band : x - band
        output[i] = output[i]! + amount * y
      }
      s1 = a
      s2 = b
      g = freq
      k = damp
      level = amount
      return true
    }
    return { set, add }
  }

  function network() {
    const a = filter(), b = filter(), c = filter()
    const tube = valve(fast), stock = coating(fast), stage = color(fast, pair, stock)
    const output = buffer()
    let route: typeof routes[number] = routes[0], circuit = 0, curve = 0, dc = 0
    function set(s: RiptideFrame, reset: boolean) {
      route = routes[Math.round(s.audioRipRoute)] ?? routes[0]
      circuit = Math.round(s.audioRipCircuit)
      curve = Math.round(s.audioRipCurve)
      a.set(s.audioRipAMode, s.audioRipAHz, s.audioRipAWidth, s.audioRipALevel, reset)
      b.set(s.audioRipBMode, s.audioRipBHz, s.audioRipBWidth, s.audioRipBLevel, reset)
      c.set(s.audioRipCMode, s.audioRipCHz, s.audioRipCWidth, s.audioRipCLevel, reset)
      tube.set(s.audioRipValve, s.audioRipGrid, s.audioRipCathode / 100, s.audioRipSag / 100)
      stock.set(s.audioRipStock, s.audioRipBias / 100, s.audioRipFlux / 100)
      if (reset) {
        dc = 0
        tube.clear()
        stage.clear()
      }
    }
    function group(ids: string, input: Float64Array, out: Float64Array, n: number, parallel = false) {
      if (!parallel) out.fill(0, 0, n)
      let connected = false
      if (ids.includes('A') && a.add(input, out, n)) connected = true
      if (ids.includes('B') && b.add(input, out, n)) connected = true
      if (ids.includes('C') && c.add(input, out, n)) connected = true
      // A muted filter still counts. Off is an open branch, and an empty
      // series group is a wire. A parallel branch adds only its own output.
      if (!connected && !parallel) out.set(input)
    }
    function render(x: Float64Array, n: number) {
      group(route.before, x, scratch, n)
      const socket = tube.active
      let plus = 0, minus = 0
      for (let i = 0; i < n; i++) {
        const input = scratch[i]!
        const v = (socket ? tube.tick(input) : input) * drive[i]! / rail[i]!
        plus = Math.max(plus, v - 1)
        minus = Math.max(minus, -v - 1)
        clipped[i] = bend(curve, v, shape[i]!)
      }
      positive = Math.max(positive, plus)
      negative = Math.max(negative, minus)
      // At unit rail the germanium pair conducts well into its knee. The
      // model runs in rail units, so a lower threshold keeps its character.
      if (circuit) stage.render(circuit, clipped, clipped, n)
      let rest = dc
      for (let i = 0; i < n; i++) {
        const v = clipped[i]! * rail[i]!
        rest += dcPole * (v - rest)
        clipped[i] = v - rest
      }
      dc = rest
      group(route.after, clipped, output, n)
      if (route.parallel) group(route.parallel, x, output, n, true)
    }
    return { set, render, tube, stock, output }
  }

  // A patch cable change must never send charged filter states into a
  // different path. Run two banks for 10 ms, coalescing edits during a fade.
  function bank() {
    const left = network(), right = network()
    let layout = -1
    return {
      left, right,
      get layout() { return layout },
      set(s: RiptideFrame, next: number, reset = false) {
        left.set(s, reset)
        right.set(s, reset)
        layout = next
      },
    }
  }
  let live = bank(), spare = bank(), fading = false, fade = 0
  const step = 1 / (.01 * fast)
  let frame = first, wanted = 0
  let preamp = 0, threshold = 0, contour = 0, flatten = 0, mix = 0, trim = 0
  let targetPre = 0, targetRail = 0, targetShape = 0, targetFlat = 0, targetMix = 0, targetTrim = 0
  let ceiling = 1, limiter = false, makeup = false, bypass = false
  function update(s: RiptideFrame) {
    frame = s
    wanted = Math.round(s.audioRipRoute) + 10 * Math.round(s.audioRipCurve) + 100 * Math.round(s.audioRipCircuit) +
      1000 * Math.round(s.audioRipAMode) + 10000 * Math.round(s.audioRipBMode) + 100000 * Math.round(s.audioRipCMode)
    targetPre = gain(s.audioRipPreamp)
    targetRail = gain(s.audioRipThreshold)
    targetShape = s.audioRipShape / 100
    targetFlat = s.audioRipFlatten / 100
    targetMix = s.audioRipMix / 100
    targetTrim = gain(s.audioRipTrim)
    limiter = s.audioRipLimiter >= .5
    makeup = limiter && s.audioRipMakeup >= .5
    ceiling = gain(s.audioRipCeiling)
    bypass = s.audioRipBypass >= .5 || !targetMix
    if (live.layout === wanted) live.set(s, wanted)
    if (fading && spare.layout === wanted) spare.set(s, wanted)
  }
  update(first)
  live.set(first, wanted, true)
  preamp = targetPre
  threshold = targetRail
  contour = targetShape
  flatten = targetFlat
  mix = targetMix
  trim = targetTrim

  function channel() {
    const base = half(narrow), upper = half(wide)
    const dry = buffer(), flat = buffer(), middle = new Float64Array(span * 2)
    const samples = new Float64Array(span)
    function up(input: Float32Array | undefined, from: number, count: number) {
      for (let i = 0; i < count; i++) {
        const x = input?.[from + i] ?? 0
        samples[i] = Math.abs(x) < 1e6 ? x : 0
      }
      base.up(samples, 0, count, times === 4 ? middle : dry)
      if (times === 4) upper.up(middle, 0, count * 2, dry)
    }
    function down(count: number) {
      if (times === 4) upper.down(dry, 2 * count, middle, 0)
      base.down(times === 4 ? middle : dry, count, samples, 0)
    }
    return { dry, flat, samples, up, down }
  }
  const left = channel(), right = channel()

  // Linked power detector. Turning up Flatten lowers the soft knee and
  // raises the quiet passages by up to 8 dB. The dry tap is untouched.
  let envelope = 0, compression = 1
  function prepare(n: number) {
    let power = envelope, flat = flatten, pre = preamp, limit = threshold, style = contour
    let worst = 1
    for (let i = 0; i < n; i++) {
      const x = left.dry[i]!, y = right.dry[i]!, loud = Math.max(x * x, y * y)
      power += (loud > power ? attack : release) * (loud - power)
      flat += slide * (targetFlat - flat)
      const sensitivity = 10 * flat * flat
      const ratio = Math.sqrt(1 + power * sensitivity * sensitivity)
      const level = (1 + 1.5 * flat) / ratio
      worst = Math.max(worst, ratio)
      left.flat[i] = x * level
      right.flat[i] = y * level
      pre += slide * (targetPre - pre)
      limit += slide * (targetRail - limit)
      style += slide * (targetShape - style)
      drive[i] = pre
      rail[i] = limit
      shape[i] = style
    }
    envelope = power
    flatten = flat
    preamp = pre
    threshold = limit
    contour = style
    compression = Math.max(compression, worst)
  }

  function blend(n: number) {
    if (!fading && live.layout !== wanted) {
      spare.set(frame, wanted, true)
      fade = 0
      fading = true
    }
    live.left.render(left.flat, n)
    live.right.render(right.flat, n)
    if (fading) {
      spare.left.render(left.flat, n)
      spare.right.render(right.flat, n)
    }
    let amount = mix, cross = fade
    for (let i = 0; i < n; i++) {
      let l = live.left.output[i]!, r = live.right.output[i]!
      if (fading) {
        cross = Math.min(1, cross + step)
        l += cross * (spare.left.output[i]! - l)
        r += cross * (spare.right.output[i]! - r)
      }
      amount += slide * (targetMix - amount)
      left.dry[i] = left.dry[i]! * (1 - amount) + amount * l
      right.dry[i] = right.dry[i]! * (1 - amount) + amount * r
    }
    mix = amount
    fade = cross
    if (fading && fade === 1) {
      const previous = live
      live = spare
      spare = previous
      fading = false
    }
  }

  const lift = gain(9), restore = ease(.08, rate), rise = ease(.6, rate), fall = ease(.012, rate)
  const peakDecay = Math.exp(-1 / (.35 * rate)), trimEase = ease(.009, rate)
  let held = 0, auto = 1, reduction = 1
  function process(
    _time: number, inL: Float32Array | undefined, inR: Float32Array | undefined,
    outL: Float32Array, outR: Float32Array,
  ) {
    const length = outL.length, r = inR ?? inL
    if (bypass) {
      if (inL) outL.set(inL)
      else outL.fill(0)
      if (r) outR.set(r)
      else outR.fill(0)
      meter.fill(0)
      return
    }
    positive = negative = 0
    compression = 1
    let peakL = 0, peakR = 0, lowest = 1
    let hold = held, up = auto, down = reduction, level = trim
    for (let from = 0; from < length; from += span) {
      const count = Math.min(length - from, span)
      left.up(inL, from, count)
      right.up(r, from, count)
      prepare(count * times)
      blend(count * times)
      left.down(count)
      right.down(count)
      for (let i = 0; i < count; i++) {
        level += trimEase * (targetTrim - level)
        const a = left.samples[i]! * level, b = right.samples[i]! * level
        const peak = Math.max(Math.abs(a), Math.abs(b))
        hold = Math.max(peak, hold * peakDecay)
        const target = makeup && hold > .004 ? Math.max(1, Math.min(lift, .8 * ceiling / hold)) : 1
        up += (target > up ? rise : fall) * (target - up)
        down += restore * (1 - down)
        if (limiter && peak * up * down > ceiling) down = ceiling / (peak * up)
        lowest = Math.min(lowest, down)
        const l = a * up * down, h = b * up * down
        outL[from + i] = l
        outR[from + i] = h
        peakL = Math.max(peakL, Math.abs(l))
        peakR = Math.max(peakR, Math.abs(h))
      }
    }
    held = hold
    auto = up
    reduction = down
    trim = level
    const decay = Math.exp(-length / (.14 * rate))
    meter[0] = Math.max(positive, decay * meter[0]!)
    meter[1] = Math.max(negative, decay * meter[1]!)
    meter[2] = Math.max(peakL, decay * meter[2]!)
    meter[3] = Math.max(peakR, decay * meter[3]!)
    meter[4] = Math.max(db(compression), decay * meter[4]!)
    meter[5] = Math.max(-db(lowest), decay * meter[5]!)
    meter[6] = db(up)
    meter[7] = live.left.stock.magnetization
    meter[8] = live.right.stock.magnetization
  }
  return {
    process, update, meter,
    get valves() {
      const socket = live.left.tube
      return !bypass && socket.active ? socket.probe(live.right.tube.meter, panel) : undefined
    },
  }
}
