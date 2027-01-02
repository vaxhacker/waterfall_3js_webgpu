import type { halfBand } from '@waterfallsim/studio/scene/half-band'
import type { towFactor, towSplits, UndertowFrame, TowBand } from '@waterfallsim/studio/scene/undertow-design'

// Serialized into the worklet. Subtract the response at rest so bias cannot
// turn silence into a constant output, even on a quantized curve.
// Keep the argument and result in the same per-band cell. The large
// switch need not be inlined to avoid boxing millions of samples.
export function bendTowPoint(type: number, point: { x: number; alt: number }) {
  const { x, alt } = point
  const mag = Math.abs(x)
  switch (type) {
    case 1: point.x = Math.tanh(x * (1 + alt)); break
    case 2: point.x = Math.max(-1, Math.min(1, x * (1 + 2 * alt))); break
    case 3: point.x = 2 / Math.PI * Math.atan(x * (1 + 4 * alt)); break
    case 4: point.x = Math.sign(x) * (1 - Math.abs(((mag * (1 + alt * 3) + 1) % 4) - 2)); break
    case 5: point.x = Math.sin(x * (1 + 3 * alt)); break
    case 6: {
      const steps = 2 ** (8 - Math.round(alt * 7))
      point.x = Math.round(Math.max(-1, Math.min(1, x)) * steps) / steps
      break
    }
    case 7: point.x = x > 0 ? 1 - Math.exp(-x * (1 + alt)) : .6 * (Math.exp(x * (1.6 + alt)) - 1); break
    case 8: point.x = Math.tanh(x * mag / (mag + .03 + alt)); break
    case 9: point.x = Math.tanh(x + .22 * Math.sin(x * (4 + 20 * alt))); break
    case 10: point.x = Math.tanh(x) * Math.cos(mag * (1 + alt * 8)); break
    case 11: point.x = x / (1 + mag * (.6 + alt)) * (1 - .6 * Math.tanh(x)); break
  }
}

export function towCurve(type: number, x: number, alt: number) {
  const point = { x, alt }
  bendTowPoint(type, point)
  return point.x
}

export function undertowKernel(rate: number, first: UndertowFrame, half: typeof halfBand,
  weights: Float64Array, wide: Float64Array, splits: typeof towSplits, bend: typeof bendTowPoint, factor: typeof towFactor) {
  // A 13 kHz note's seventh harmonic folds to 5 kHz at 96 kHz. Run
  // the preamp, bands and feedback together, including the parallel dry.
  const times = factor(rate, first.extraOversampling), fast = times * rate, span = 64
  const meter = new Float32Array(14)
  const gain = (dB: number) => 10 ** (dB / 20)
  const ease = (ms: number) => -Math.expm1(-1000 / (ms * fast))
  const corner = (hz: number) => Math.tan(Math.PI * Math.min(hz, .46 * rate) / fast)
  const delaySize = Math.ceil(fast / 16) + 2
  const decay = Math.exp(-1 / (.085 * fast)), rise = ease(1.5), fall = ease(65)
  const dc = ease(19)
  // Two Butterworth sections make the low side of a fourth-order
  // Linkwitz-Riley split. The complementary high side is AP minus low.
  // Every other branch and the parallel dry path see the same phase.
  // Keep changing numbers in fixed fields. Boxing filter and envelope
  // history in closures for every sample costs more than the extra pass.
  const filter = () => ({ s1: 0, s2: 0, all: 0 })
  function tick(z: ReturnType<typeof filter>, x: number, g: number, k = Math.SQRT2) {
    const v = (z.s1 + g * (x - z.s2)) / (1 + g * (g + k))
    const low = z.s2 + g * v
    z.s1 = 2 * v - z.s1
    z.s2 = 2 * low - z.s2
    z.all = x - 2 * k * v
    return low
  }
  function phase(z: ReturnType<typeof filter>, x: number, g: number, k = Math.SQRT2) {
    tick(z, x, g, k)
    return z.all
  }
  // Four fixed regions shape the generated harmonics, even when they
  // extend beyond the original input band. Each stereo lane owns its history.
  const shelf = (g: number) => g / (1 + g)
  const bass = corner(160), mid = corner(800), bite = corner(3200), air = corner(8000)
  const decayFast = ease(16), follow = ease(42)
  function ear() {
    const resample = half(weights), samples = new Float64Array(span * times)
    const middle = times === 4 ? new Float64Array(span * 2) : samples, high = half(wide)
    const stages = Array.from({ length: 3 }, () => ({ dry: filter(), a: filter(), b: filter(), align: filter() }))
    const tone = filter(), parts: [number, number, number, number] = [0, 0, 0, 0]
    const state = { peak: 0, dry: 0, detector: 0 }
    function divide(i: number) {
      const x = samples[i]!
      const scaled = x * p.input
      const wet = p.pre > 0 ? scaled + p.pre * (.55 * Math.tanh(scaled * (2 + 7 * p.pre)) - scaled) : scaled
      state.detector = Math.max(Math.abs(wet), state.detector * decay)
      // Split at Mid, then divide the two halves at Low and High. Reuse
      // one small filter loop so all its floating-point intermediates can
      // stay unboxed. The dry all-passes keep their Low, Mid, High order.
      let dry = x
      for (let j = 0; j < 3; j++) {
        const stage = stages[j]!
        dry = phase(stage.dry, dry, j === 0 ? p.low : j === 1 ? p.mid : p.high)
        const g = j === 0 ? p.mid : j === 1 ? p.low : p.high
        const at = j === 2 ? 2 : 0
        const input = j === 0 ? wet : phase(stage.align, parts[at], j === 1 ? p.high : p.low)
        const low = tick(stage.b, tick(stage.a, input, g), g)
        parts[at] = low
        parts[j === 0 ? 2 : at + 1] = stage.a.all - low
      }
      state.dry = dry
      // When a split reaches its neighbour, fold the vanishing interval
      // into the next active band. The clean sum must remain flat even at
      // the end stops, where a real crossover still has a transition band.
      if (p.floor > 0) {
        const moved = parts[0] * p.floor
        parts[0] -= moved
        parts[1] += moved
      }
      if (p.lowClosed > 0) {
        const moved = parts[1] * p.lowClosed
        parts[1] -= moved
        parts[2] += moved
      }
      if (p.midClosed > 0) {
        const moved = parts[2] * p.midClosed
        parts[2] -= moved
        parts[3] += moved
      }
      if (p.ceiling > 0) {
        const moved = parts[3] * p.ceiling
        parts[3] -= moved
        parts[2] += moved
      }
      if (p.highClosed > 0) {
        const moved = parts[2] * p.highClosed
        parts[2] -= moved
        parts[1] += moved
      }
      if (p.onlyBass > 0) {
        const moved = parts[1] * p.onlyBass
        parts[1] -= moved
        parts[0] += moved
      }
    }
    function combine(sum: number) {
      const low = tick(tone, sum, p.cut, p.damp)
      const wet = sum + p.filter * (low - sum)
      const out = (state.dry + p.mix * (wet - state.dry)) * p.trim
      state.peak = Math.max(state.peak, Math.abs(out))
      return out
    }
    return { middle, high, samples, resample, parts, divide, combine, state,
      level() { const value = state.peak; state.peak = 0; return value } }
  }
  function controls(s: UndertowFrame) {
    const edges = splits(s)
    return {
      floor: +(edges[1] === 20), lowClosed: +(edges[1] === edges[2] && edges[2] < 20000),
      midClosed: +(edges[2] === edges[3] && edges[3] < 20000), ceiling: +(edges[3] === 20000),
      highClosed: +(edges[2] === 20000), onlyBass: +(edges[1] === 20000),
      input: gain(s.audioTowInput), pre: s.audioTowPre / 100,
      low: corner(edges[1]), mid: corner(edges[2]), high: corner(edges[3]),
      cut: corner(s.audioTowCut), filter: +(s.audioTowCut < 20000), damp: Math.SQRT2 * .16 ** (s.audioTowRes / 100),
      mix: s.audioTowMix / 100, trim: s.audioTowTrim <= -60 ? 0 : gain(s.audioTowTrim),
    }
  }
  // Move only coefficients in flight. The crossover and its routing weights
  // advance every internal sample. The rest of the rack keeps its 16-sample
  // control clock, independent of the host's block size.
  function ramp<T extends Record<string, number>>(initial: T) {
    const keys = Object.keys(initial) as (keyof T)[]
    // One remaining time per coefficient. Automation, including a Master
    // fader move, must never shorten an unrelated program transition.
    const remaining = new Int32Array(keys.length)
    const active = new Int32Array(keys.length)
    let goal = initial, moving = 0
    const now = { ...initial }
    return {
      now,
      set(next: T, samples: number) {
        for (let i = 0; i < keys.length; i++) {
          const key = keys[i]!
          if (next[key] === goal[key]) continue
          if (!remaining[i]) active[moving++] = i
          remaining[i] = samples
        }
        goal = next
      },
      step(stride: number) {
        for (let j = moving - 1; j >= 0; j--) {
          const i = active[j]!
          const left = remaining[i]!
          const key = keys[i]!
          if (left <= stride) {
            now[key] = goal[key]
            remaining[i] = 0
            active[j] = active[--moving]!
          } else {
            now[key] = (now[key]! + stride / left * (goal[key]! - now[key]!)) as T[keyof T]
            remaining[i] = left - stride
          }
        }
      },
    }
  }
  const global = ramp(controls(first)), p = global.now
  const left = ear(), right = ear()
  const ids = [1, 2, 3, 4] as const
  function listening(s: UndertowFrame) {
    const edges = splits(s)
    const enabled = ids.map(id => edges[id] > edges[id - 1]!)
    const solo = ids.some(id => enabled[id - 1] && s[`audioTow${id}Solo`] >= .5)
    return ids.map(id => {
      const heard = solo ? s[`audioTow${id}Solo`] >= .5 : s[`audioTow${id}Mute`] < .5
      const db = s[`audioTow${id}Level`]
      return { open: +enabled[id - 1]!, level: !heard || db <= -60 ? 0 : gain(db) }
    })
  }
  const initial = listening(first)
  function band(id: TowBand) {
    const key = `audioTow${id}` as const, index = id - 1
    function targets(s: UndertowFrame) {
      const drive = gain(s[`${key}Gain`])
      // A cut is the exact inverse of the same boost: its shelf corner
      // moves by the gain, and its bell widens by it.
      const cut = (name: 'Bass' | 'Mid' | 'Bite' | 'Air') => Math.min(1, gain(s[`${key}${name}`] ?? 0))
      return {
        threshold: gain(s[`${key}Threshold`]), attack: ease(s[`${key}Attack`]), release: ease(s[`${key}Release`]),
        depth: s[`${key}Depth`] / 100, shape: s[`${key}Shape`] * s[`${key}Body`] / 10000,
        bass: gain(s[`${key}Bass`] ?? 0) - 1, mid: gain(s[`${key}Mid`] ?? 0) - 1,
        bite: gain(s[`${key}Bite`] ?? 0) - 1, air: gain(s[`${key}Air`] ?? 0) - 1,
        low: shelf(bass / cut('Bass')), high: shelf(air * cut('Air')),
        midWidth: 1 / cut('Mid'), biteWidth: 1 / cut('Bite'),
        strike: gain(s[`${key}Strike`] ?? 0) - 1,
        drive, pad: .55 / Math.sqrt(Math.max(1, drive * .5)),
        alt: s[`${key}Alt`] / 100, bias: s[`${key}Bias`] / 100,
        feedback: .94 * s[`${key}Feedback`] / 100, delay: fast / s[`${key}Pitch`], spread: s[`${key}Spread`] / 100,
        pan: s[`${key}Pan`] / 100, mix: s[`${key}Mix`] / 100,
      }
    }
    const slide = ramp(targets(first)), v = slide.now
    const output = ramp(initial[index]!), volume = output.now
    const mode = (s: UndertowFrame) => Math.round(s[`${key}Type`]) + 16 * Math.round(s[`${key}Family`])
    let type = mode(first), old = type, cross = 1, step = 0
    const source = (s: UndertowFrame) => Math.round(s[`${key}Detector`] ?? 0)
    let detector = source(first)
    const strike = { onset: 0, average: 0, push: 1, motion: 0 }
    let side = first[`${key}Side`] >= .5
    function set(s: UndertowFrame, samples: number) {
      slide.set(targets(s), samples)
      detector = source(s)
      side = s[`${key}Side`] >= .5
      const next = mode(s)
      if (next !== type) {
        if (cross >= .5) old = type
        type = next
        cross = 0
        step = 1 / samples
      }
    }
    const point = { x: 0, alt: 0 }
    function curve(kind: number, x: number) {
      point.x = x
      point.alt = v.alt
      bend(kind, point)
      return point.x
    }
    function shape(mode: number, x: number) {
      const kind = mode % 16
      if (!kind) return x
      const input = x * v.drive * strike.push
      const rest = v.bias ? curve(kind, v.bias) : 0
      const shaped = curve(kind, input + v.bias) - rest
      if (mode >= 32) return Math.abs(shaped) * v.pad
      if (mode >= 16) return (shaped - curve(kind, v.bias - input) + rest) * .5 * v.pad
      return shaped * v.pad
    }
    let write = 0
    function lane() {
      const ring = new Float64Array(delaySize)
      const env = { gate: 1, power: 0, offset: 0, input: 0, detector: 0, energy: 0, echo: 0, result: 0 }
      const shelves = { bottom: 0, top: 0 }, middle = filter(), edge = filter()
      function resetTone() {
        shelves.bottom = shelves.top = 0
        middle.s1 = middle.s2 = edge.s1 = edge.s2 = 0
      }
      function equalize(y: number) {
        const low = shelves.bottom + v.low * (y - shelves.bottom)
        shelves.bottom = 2 * low - shelves.bottom
        y += v.bass * low
        // The band-pass component is half the difference between
        // the dry and all-pass outputs at any damping.
        y += v.mid * .5 * (y - phase(middle, y, mid, v.midWidth))
        y += v.bite * .5 * (y - phase(edge, y, bite, v.biteWidth))
        const round = shelves.top + v.high * (y - shelves.top)
        shelves.top = 2 * round - shelves.top
        return y + v.air * (y - round)
      }
      function read() {
        let at = write - v.delay
        if (at < 0) at += delaySize
        const a = Math.floor(at), b = a + 1 === delaySize ? 0 : a + 1
        return ring[a]! + (at - a) * (ring[b]! - ring[a]!)
      }
      function run() {
        const { input: x, detector, energy, echo } = env
        const open = detector >= v.threshold
        env.gate += (open ? v.attack : v.release) * ((open ? 1 : 0) - env.gate)
        env.power += (energy > env.power ? rise : fall) * (energy - env.power)
        let raw = (x + echo) * (1 - v.depth * (1 - env.gate))
        if (v.shape) {
          const strength = Math.min(1, Math.sqrt(env.power) * 4)
          raw *= v.shape < 0 ? 1 - v.shape * 3 * (1 - strength) : 1 + v.shape * (2 * strength - 1)
        }
        let y = shape(type, raw)
        if (cross < 1) y += (1 - cross) * (shape(old, raw) - y)
        env.offset += dc * (y - env.offset)
        // Clean is full bandwidth. Fade in the DC rejection with the
        // distorted signal so changing curve never steps the bass level.
        if (cross < 1) y -= env.offset * ((type % 16 ? cross : 0) + (old % 16 ? 1 - cross : 0))
        else if (type % 16) y -= env.offset
        ring[write] = y / (1 + Math.abs(y))
        // Tone is outside the return loop, and never touches the dry path.
        if (colored) y = equalize(y)
        // divide() already transfers the direct sound to its neighbour.
        // Fade only the remaining wet contribution (including feedback)
        // as the interval closes, otherwise a clean split dips twice.
        env.result = x + volume.open * v.mix * (y - x)
      }
      return { run, env, read, resetTone, opened: () => 1 - v.depth * (1 - env.gate) }
    }
    const a = lane(), b = lane()
    const out = { l: 0, r: 0, peak: 0 }
    let colored = false
    function advance() {
      slide.step(16)
      const on = !!(v.bass || v.mid || v.bite || v.air)
      // Do not replay frozen filter history if tone is turned back on.
      if (colored && !on) {
        a.resetTone()
        b.resetTone()
      }
      colored = on
    }
    function tick(link: boolean) {
      output.step(1)
      const x = left.parts[index]!, y = right.parts[index]!
      const u = side ? .5 * (x + y) : x, w = side ? .5 * (x - y) : y
      // One stereo detector per destination listens before any shaper,
      // feedback or audition switches. Sustained input settles back to unity.
      if (v.strike) {
        const sourcePeak = Math.max(Math.abs(left.parts[detector]!), Math.abs(right.parts[detector]!))
        strike.onset += (sourcePeak > strike.onset ? rise : decayFast) * (sourcePeak - strike.onset)
        strike.average += follow * (strike.onset - strike.average)
        const attack = Math.max(0, strike.onset - strike.average) / (.08 + strike.onset)
        strike.push = 1 + v.strike * attack
        strike.motion = Math.max(strike.motion, attack)
      } else {
        strike.onset = strike.average = 0
        strike.push = 1
      }
      const fbL = v.feedback ? a.read() : 0, fbR = v.feedback ? b.read() : 0
      const sum = .5 * (fbL + fbR), dif = .5 * (fbL - fbR) * v.spread
      // Pass the lanes' numbers through fixed fields. Large shapers are
      // separate calls even after JIT warmup, at up to 4x the device rate.
      a.env.input = u
      b.env.input = w
      a.env.detector = left.state.detector
      b.env.detector = right.state.detector
      a.env.energy = u * u
      b.env.energy = w * w
      if (link) {
        a.env.detector = b.env.detector = Math.max(a.env.detector, b.env.detector)
        a.env.energy = b.env.energy = Math.max(a.env.energy, b.env.energy)
      }
      a.env.echo = v.feedback * (sum + dif)
      b.env.echo = v.feedback * (sum - dif)
      a.run()
      b.run()
      const first = a.env.result * (1 - Math.max(0, v.pan))
      const second = b.env.result * (1 + Math.min(0, v.pan))
      out.l = volume.level * (side ? first + second : first)
      out.r = volume.level * (side ? first - second : second)
      out.peak = Math.max(out.peak, Math.abs(out.l), Math.abs(out.r))
      if (++write === delaySize) write = 0
      if (cross < 1) cross = Math.min(1, cross + step)
    }
    return { set, tick, advance, out, output,
      report(fade: number) {
        meter[index] = Math.max(out.peak, meter[index]! * fade)
        meter[index + 4] = Math.max(a.opened(), b.opened())
        meter[index + 10] = Math.max(strike.motion, meter[index + 10]! * fade)
        strike.motion = 0
        out.peak = 0
      },
    }
  }
  const bands = ids.map(band)
  let frame = first, sub = 0, limit = 1
  // Peak protection runs once per host sample. Preserve the 2x release.
  const release = ease(240 / times)
  function update(s: UndertowFrame) {
    let changed = 0, edits = 0
    for (const field in s) {
      const k = field as keyof UndertowFrame
      if (s[k] === frame[k]) continue
      changed++
      // A graph gesture changes splits or output gains. Leave all four
      // shapers, envelopes and any unfinished Morph ramps alone.
      if (!k.endsWith('Level')) {
        for (const id of ids) if (k.startsWith(`audioTow${id}`)) edits |= 1 << id
      }
    }
    if (!changed) return
    const samples = Math.round(fast * Math.max(6, changed >= 3 ? s.audioTowGlide : 6) / 1000)
    const heard = listening(s)
    global.set(controls(s), samples)
    for (const id of ids) {
      const strip = bands[id - 1]!
      strip.output.set(heard[id - 1]!, samples)
      if (edits & (1 << id)) strip.set(s, samples)
    }
    frame = s
  }
  const silence = new Float32Array(span), repair = new Float32Array(span)
  // A single non-finite input would otherwise poison both recursive
  // filters and the feedback ring. Never write into the host's buffer.
  function up(ear: typeof left, input: Float32Array | undefined, offset: number, count: number) {
    if (!input) return ear.resample.up(silence, 0, count, ear.middle)
    for (let i = 0; i < count; i++) {
      if (Number.isFinite(input[offset + i])) continue
      for (let j = 0; j < count; j++) {
        const value = input[offset + j]!
        repair[j] = Number.isFinite(value) ? value : 0
      }
      return ear.resample.up(repair, 0, count, ear.middle)
    }
    ear.resample.up(input, offset, count, ear.middle)
  }
  function process(_t: number, inL: Float32Array | undefined, inR: Float32Array | undefined,
    outL: Float32Array, outR: Float32Array) {
    const n = outL.length, rightInput = inR ?? inL
    if (frame.audioTowBypass >= .5 || !frame.audioTowMix) {
      if (inL) outL.set(inL)
      else outL.fill(0)
      if (rightInput) outR.set(rightInput)
      else outR.fill(0)
      meter.fill(0)
      return
    }
    const link = frame.audioTowLink >= .5
    for (let offset = 0; offset < n; offset += span) {
      const count = Math.min(span, n - offset)
      up(left, inL, offset, count)
      up(right, rightInput, offset, count)
      if (times === 4) {
        left.high.up(left.middle, 0, 2 * count, left.samples)
        right.high.up(right.middle, 0, 2 * count, right.samples)
      }
      for (let i = 0; i < times * count; i++) {
        global.step(1)
        if (sub === 0) for (let b = 0; b < 4; b++) bands[b]!.advance()
        sub = (sub + 1) % 16
        left.divide(i)
        right.divide(i)
        let l = 0, r = 0
        for (let b = 0; b < 4; b++) {
          const strip = bands[b]!
          strip.tick(link)
          l += strip.out.l
          r += strip.out.r
        }
        left.samples[i] = left.combine(l)
        right.samples[i] = right.combine(r)
      }
      if (times === 4) {
        left.high.down(left.samples, 2 * count, left.middle, 0)
        right.high.down(right.samples, 2 * count, right.middle, 0)
      }
      left.resample.down(left.middle, count, outL, offset)
      right.resample.down(right.middle, count, outR, offset)
      for (let i = offset; i < offset + count; i++) {
        const peak = Math.max(Math.abs(outL[i]!), Math.abs(outR[i]!))
        limit = Math.min(limit + release * (1 - limit), .98 / Math.max(.98, peak))
        outL[i] = outL[i]! * limit
        outR[i] = outR[i]! * limit
      }
    }
    const fade = Math.exp(-n / (.15 * rate))
    for (let i = 0; i < 4; i++) bands[i]!.report(fade)
    meter[8] = Math.max(left.level(), meter[8]! * fade)
    meter[9] = Math.max(right.level(), meter[9]! * fade)
  }
  return { update, process, meter }
}
