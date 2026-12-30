import type { halfBand } from '@waterfallsim/studio/scene/half-band'
import type { towSplits, UndertowFrame, TowBand } from '@waterfallsim/studio/scene/undertow-design'

// Serialized into the worklet. Subtract the response at rest so bias cannot
// turn silence into a constant output, even on a quantized curve.
export function towCurve(type: number, x: number, alt: number) {
  const mag = Math.abs(x)
  switch (type) {
    case 1: return Math.tanh(x * (1 + alt))
    case 2: return Math.max(-1, Math.min(1, x * (1 + 2 * alt)))
    case 3: return 2 / Math.PI * Math.atan(x * (1 + 4 * alt))
    case 4: return Math.sign(x) * (1 - Math.abs(((mag * (1 + alt * 3) + 1) % 4) - 2))
    case 5: return Math.sin(x * (1 + 3 * alt))
    case 6: {
      const steps = 2 ** (8 - Math.round(alt * 7))
      return Math.round(Math.max(-1, Math.min(1, x)) * steps) / steps
    }
    case 7: return x > 0 ? 1 - Math.exp(-x * (1 + alt)) : .6 * (Math.exp(x * (1.6 + alt)) - 1)
    case 8: return Math.tanh(x * mag / (mag + .03 + alt))
    case 9: return Math.tanh(x + .22 * Math.sin(x * (4 + 20 * alt)))
    case 10: return Math.tanh(x) * Math.cos(mag * (1 + alt * 8))
    case 11: return x / (1 + mag * (.6 + alt)) * (1 - .6 * Math.tanh(x))
    default: return x
  }
}

export function undertowKernel(rate: number, first: UndertowFrame, half: typeof halfBand,
  weights: Float64Array, splits: typeof towSplits, curve: typeof towCurve) {
  const fast = 2 * rate, span = 64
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
  function filter() {
    let s1 = 0, s2 = 0, all = 0
    function tick(x: number, g: number, k = Math.SQRT2) {
      const v = (s1 + g * (x - s2)) / (1 + g * (g + k))
      const low = s2 + g * v
      s1 = 2 * v - s1
      s2 = 2 * low - s2
      all = x - 2 * k * v
      return low
    }
    function phase(x: number, g: number) { tick(x, g); return all }
    return { tick, phase, all: () => all, clear() { s1 = s2 = all = 0 } }
  }
  // Four fixed regions shape the generated harmonics, even when they
  // extend beyond the original input band. Each stereo lane owns its history.
  const shelf = (g: number) => g / (1 + g)
  const bass = corner(160), mid = corner(800), bite = corner(3200), air = corner(8000)
  const decayFast = ease(16), follow = ease(42)
  function ear() {
    const resample = half(weights), samples = new Float64Array(span * 2)
    const a = filter(), b = filter(), c = filter(), d = filter(), e = filter(), f = filter()
    const top = filter(), bottom = filter(), tone = filter()
    const dryA = filter(), dryB = filter(), dryC = filter()
    const parts = [0, 0, 0, 0] as [number, number, number, number]
    let peak = 0, dry = 0, detector = 0
    function divide(x: number) {
      const scaled = x * p.input
      const wet = p.pre > 0 ? scaled + p.pre * (.55 * Math.tanh(scaled * (2 + 7 * p.pre)) - scaled) : scaled
      detector = Math.max(Math.abs(wet), detector * decay)
      dry = dryC.phase(dryB.phase(dryA.phase(x, p.low), p.mid), p.high)
      const lower = b.tick(a.tick(wet, p.mid), p.mid)
      const upper = a.all() - lower
      const bass = bottom.phase(lower, p.high)
      const air = top.phase(upper, p.low)
      parts[0] = d.tick(c.tick(bass, p.low), p.low)
      parts[1] = c.all() - parts[0]
      parts[2] = f.tick(e.tick(air, p.high), p.high)
      parts[3] = e.all() - parts[2]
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
      const low = tone.tick(sum, p.cut, p.damp)
      const wet = sum + p.filter * (low - sum)
      const out = (dry + p.mix * (wet - dry)) * p.trim
      peak = Math.max(peak, Math.abs(out))
      return out
    }
    return { samples, resample, parts, divide, combine, detector: () => detector,
      level() { const value = peak; peak = 0; return value } }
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
  // Coefficients move at a fixed 16-sample interval, independent of block
  // size. Changes of waveshape run both paths through the transition.
  function ramp<T extends Record<string, number>>(initial: T) {
    const keys = Object.keys(initial) as (keyof T)[]
    // One remaining time per coefficient. Automation, including a Master
    // fader move, must never shorten an unrelated program transition.
    const remaining = new Int32Array(keys.length)
    let goal = initial, moving = 0
    const now = { ...initial }
    return {
      now,
      set(next: T, samples: number) {
        for (let i = 0; i < keys.length; i++) {
          const key = keys[i]!
          if (next[key] === goal[key]) continue
          if (!remaining[i]) moving++
          remaining[i] = samples
        }
        goal = next
      },
      step() {
        if (!moving) return
        for (let i = 0; i < keys.length; i++) {
          const left = remaining[i]!
          if (!left) continue
          const key = keys[i]!
          if (left <= 16) {
            now[key] = goal[key]
            remaining[i] = 0
            moving--
          } else {
            now[key] = (now[key]! + 16 / left * (goal[key]! - now[key]!)) as T[keyof T]
            remaining[i] = left - 16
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
    return ids.map(id => enabled[id - 1] && (solo ? s[`audioTow${id}Solo`] >= .5 : s[`audioTow${id}Mute`] < .5))
  }
  const initial = listening(first)
  function band(id: TowBand) {
    const key = `audioTow${id}` as const, index = id - 1
    function targets(s: UndertowFrame, heard: boolean) {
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
        level: !heard || s[`${key}Level`] <= -60 ? 0 : gain(s[`${key}Level`]),
      }
    }
    const slide = ramp(targets(first, !!initial[index])), v = slide.now
    const mode = (s: UndertowFrame) => Math.round(s[`${key}Type`]) + 16 * Math.round(s[`${key}Family`])
    let type = mode(first), old = type, cross = 1, step = 0
    const source = (s: UndertowFrame) => Math.round(s[`${key}Detector`] ?? 0)
    let detector = source(first), onset = 0, average = 0, push = 1, motion = 0
    let side = first[`${key}Side`] >= .5
    function set(s: UndertowFrame, heard: boolean, samples: number) {
      slide.set(targets(s, heard), samples)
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
    function shape(mode: number, x: number) {
      const kind = mode % 16
      if (!kind) return x
      const input = x * v.drive * push
      const rest = v.bias ? curve(kind, v.bias, v.alt) : 0
      const bend = curve(kind, input + v.bias, v.alt) - rest
      if (mode >= 32) return Math.abs(bend) * v.pad
      if (mode >= 16) return (bend - curve(kind, v.bias - input, v.alt) + rest) * .5 * v.pad
      return bend * v.pad
    }
    let write = 0, peak = 0
    function lane() {
      const ring = new Float64Array(delaySize)
      let gate = 1, power = 0, offset = 0
      let bottom = 0, top = 0
      const middle = filter(), edge = filter()
      function resetTone() {
        bottom = top = 0
        middle.clear()
        edge.clear()
      }
      function equalize(y: number) {
        const low = bottom + v.low * (y - bottom)
        bottom = 2 * low - bottom
        y += v.bass * low
        // The band-pass component is half the difference between
        // the dry and all-pass outputs at any damping.
        middle.tick(y, mid, v.midWidth)
        y += v.mid * .5 * (y - middle.all())
        edge.tick(y, bite, v.biteWidth)
        y += v.bite * .5 * (y - edge.all())
        const round = top + v.high * (y - top)
        top = 2 * round - top
        return y + v.air * (y - round)
      }
      function read() {
        let at = write - v.delay
        if (at < 0) at += delaySize
        const a = Math.floor(at), b = a + 1 === delaySize ? 0 : a + 1
        return ring[a]! + (at - a) * (ring[b]! - ring[a]!)
      }
      function run(x: number, detector: number, energy: number, echo: number) {
        const open = detector >= v.threshold
        gate += (open ? v.attack : v.release) * ((open ? 1 : 0) - gate)
        power += (energy > power ? rise : fall) * (energy - power)
        const strength = Math.min(1, Math.sqrt(power) * 4)
        const body = v.shape < 0 ? 1 - v.shape * 3 * (1 - strength) : 1 + v.shape * (2 * strength - 1)
        const raw = (x + echo) * (1 - v.depth * (1 - gate)) * body
        let y = shape(type, raw)
        if (cross < 1) y += (1 - cross) * (shape(old, raw) - y)
        offset += dc * (y - offset)
        // Clean is full bandwidth. Fade in the DC rejection with the
        // distorted signal so changing curve never steps the bass level.
        if (cross < 1) y -= offset * ((type % 16 ? cross : 0) + (old % 16 ? 1 - cross : 0))
        else if (type % 16) y -= offset
        ring[write] = y / (1 + Math.abs(y))
        // Tone is outside the return loop, and never touches the dry path.
        if (colored) y = equalize(y)
        return x + v.mix * (y - x)
      }
      return { run, read, resetTone, opened: () => 1 - v.depth * (1 - gate) }
    }
    const a = lane(), b = lane()
    let l = 0, r = 0, colored = false
    function advance() {
      slide.step()
      const on = !!(v.bass || v.mid || v.bite || v.air)
      // Do not replay frozen filter history if tone is turned back on.
      if (colored && !on) {
        a.resetTone()
        b.resetTone()
      }
      colored = on
    }
    function tick(dl: number, dr: number, link: boolean) {
      const x = left.parts[index]!, y = right.parts[index]!
      const u = side ? .5 * (x + y) : x, w = side ? .5 * (x - y) : y
      // One stereo detector per destination listens before any shaper,
      // feedback or audition switches. Sustained input settles back to unity.
      if (v.strike) {
        const sourcePeak = Math.max(Math.abs(left.parts[detector]!), Math.abs(right.parts[detector]!))
        onset += (sourcePeak > onset ? rise : decayFast) * (sourcePeak - onset)
        average += follow * (onset - average)
        const attack = Math.max(0, onset - average) / (.08 + onset)
        push = 1 + v.strike * attack
        motion = Math.max(motion, attack)
      } else {
        onset = average = 0
        push = 1
      }
      const fbL = v.feedback ? a.read() : 0, fbR = v.feedback ? b.read() : 0
      const sum = .5 * (fbL + fbR), dif = .5 * (fbL - fbR) * v.spread
      const energy = Math.max(u * u, w * w)
      const first = a.run(u, dl, link ? energy : u * u, v.feedback * (sum + dif)) * (1 - Math.max(0, v.pan))
      const second = b.run(w, dr, link ? energy : w * w, v.feedback * (sum - dif)) * (1 + Math.min(0, v.pan))
      l = v.level * (side ? first + second : first)
      r = v.level * (side ? first - second : second)
      peak = Math.max(peak, Math.abs(l), Math.abs(r))
      if (++write === delaySize) write = 0
      if (cross < 1) cross = Math.min(1, cross + step)
    }
    return { set, tick, advance, l: () => l, r: () => r,
      report(fade: number) {
        meter[index] = Math.max(peak, meter[index]! * fade)
        meter[index + 4] = Math.max(a.opened(), b.opened())
        meter[index + 10] = Math.max(motion, meter[index + 10]! * fade)
        motion = 0
        peak = 0
      },
    }
  }
  const bands = ids.map(band)
  let frame = first, sub = 0, limit = 1
  const release = ease(120)
  function update(s: UndertowFrame) {
    let changed = 0
    for (const field in s) {
      const k = field as keyof UndertowFrame
      if (s[k] !== frame[k] && ++changed >= 3) break
    }
    const samples = Math.round(fast * Math.max(6, changed >= 3 ? s.audioTowGlide : 6) / 1000)
    const heard = listening(s)
    global.set(controls(s), samples)
    for (const i of ids) bands[i - 1]!.set(s, !!heard[i - 1], samples)
    frame = s
  }
  const silence = new Float32Array(span), repair = new Float32Array(span)
  // A single non-finite input would otherwise poison both recursive
  // filters and the feedback ring. Never write into the host's buffer.
  function up(ear: typeof left, input: Float32Array | undefined, offset: number, count: number) {
    if (!input) return ear.resample.up(silence, 0, count, ear.samples)
    for (let i = 0; i < count; i++) {
      if (Number.isFinite(input[offset + i])) continue
      for (let j = 0; j < count; j++) {
        const value = input[offset + j]!
        repair[j] = Number.isFinite(value) ? value : 0
      }
      return ear.resample.up(repair, 0, count, ear.samples)
    }
    ear.resample.up(input, offset, count, ear.samples)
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
      for (let i = 0; i < 2 * count; i++) {
        if (sub === 0) {
          global.step()
          for (let b = 0; b < 4; b++) bands[b]!.advance()
        }
        sub = (sub + 1) % 16
        left.divide(left.samples[i]!)
        right.divide(right.samples[i]!)
        const dl = left.detector(), dr = right.detector(), joint = Math.max(dl, dr)
        let l = 0, r = 0
        for (let b = 0; b < 4; b++) {
          const strip = bands[b]!
          strip.tick(link ? joint : dl, link ? joint : dr, link)
          l += strip.l()
          r += strip.r()
        }
        left.samples[i] = left.combine(l)
        right.samples[i] = right.combine(r)
      }
      left.resample.down(left.samples, count, outL, offset)
      right.resample.down(right.samples, count, outR, offset)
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
