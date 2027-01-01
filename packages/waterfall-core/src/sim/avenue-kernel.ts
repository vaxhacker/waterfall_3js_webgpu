import { centers, presence, lowPass, highPass, orders, type AvenuePatch } from '@waterfallsim/studio/scene/avenue'
import { baseHalfBand, halfBand } from '@waterfallsim/studio/scene/half-band'
import { avenueTuning, type AvenueChanges } from '@waterfallsim/studio/scene/avenue-tuning'

export const avenueTable = { centers, presence, lowPass, highPass, orders, tuning: avenueTuning.defaults }
export function avenueBank(changes?: AvenueChanges) {
  return changes === undefined ? avenueTable : { ...avenueTable, tuning: avenueTuning.create(changes) }
}
/** Offline listening comparisons only. The strip worklet supplies no trials. */
type AvenueTrial = Readonly<{
  times?: boolean
  colour?: 0.92 | 1.8 | 3
  automaticTrim?: boolean
}>
export function avenueKernel(rate: number, first: AvenuePatch, options?: AvenueTrial & { tuning?: AvenueChanges }) {
  return avenueCore(rate, first, avenueBank(options?.tuning), halfBand, baseHalfBand, options)
}

/** Self-contained for the existing strip worklet source factory. All channel,
 * filter and metering storage is private to a single insert. */
export function avenueCore(
  rate: number,
  first: AvenuePatch,
  bank: typeof avenueTable,
  half: typeof halfBand,
  weights: Float64Array,
  trial?: AvenueTrial,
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
  const { rounded: voice, classic, filter: eq, tape: flux, timing, meters } = bank.tuning
  const styles = [bank.tuning.original, bank.tuning.modern, bank.tuning.limit]
  const recoveryTimes = [bank.tuning.originalTimes, bank.tuning.modernTimes, bank.tuning.limitTimes]
  const { detector } = bank.tuning
  // Rig yer filters once, matey. The tuning stays fixed for the life
  // of this worklet. Build the extra bell only if the crew asks for it.
  const cascade = detector.cascade >= 0.5
  const ripple = [detector.original, detector.modern, detector.limit]
  const top = detector.softTop ? amp(-detector.softTop) : 0
  const holdSeconds = timing.holdMs / 1000
  // Two equal poles reach 99% in the specified rise time.
  const vuRise = 1 - Math.exp(-6.63835 / (meters.vuMs / 1000 * rate)),
    peakFall = 10 ** (-1 / (meters.peakMs / 1000 * rate)),
    avg = 1 - Math.exp(-1 / (meters.phaseMs / 1000 * rate))
  const names = ['Input', 'Tone', 'Limiter', 'Filter']
  let order: number[] = []
  const widths = [classic.lowQ, classic.bluntQ, classic.mediumQ, classic.sharpQ, classic.highQ]
  // Allocate once for the higher of the two engine rates.
  const holdSize = 2 ** Math.ceil(Math.log2(holdSeconds * (rate < 80000 ? 2 * rate : rate) + 2))
  let holdFrames = 0
  /** A level that travels to each new value in a straight line. */
  function smooth(value: number) {
    let goal = value,
      left = 0
    return {
      set(next: number, samples = glide) {
        if (next === goal && (samples || !left)) return
        goal = next
        left = samples
        if (!left) value = goal
      },
      remaining: () => left,
      silent: () => !left && !value,
      full: () => !left && value === 1,
      step() {
        if (left) value = --left ? value + (goal - value) / (left + 1) : goal
        return value
      },
    }
  }
  // Vicanek, Matched Second Order Digital Filters (2016), eqs. 12, 25–45.
  // Map the analog poles directly so high corners don't warp toward Nyquist.
  function matched(kind: number, w: number, gain: number, q: number) {
    const high = kind === 4,
      shelf = high || kind === 0,
      a = 10 ** (Math.abs(gain) / 40),
      frequency = shelf ? (high ? w * Math.sqrt(a) : w / Math.sqrt(a)) : w,
      damping = 1 / (2 * q * (shelf ? 1 : a)),
      radius = Math.exp(-damping * frequency),
      angle = frequency * Math.sqrt(Math.abs(1 - damping * damping)),
      a1 = -2 * radius * (damping <= 1 ? Math.cos(angle) : Math.cosh(angle)),
      a2 = radius * radius
    // Sit D(z) = 1 + a₁z⁻¹ + a₂z⁻². Si x = sin²(ω/2), tum
    // |D|² = d₀(1 − x) + d₁x + 4d₂x(1 − x). Ad fines x = 0 et
    // x = 1 tertius terminus evanescit. Hinc d₀ et d₁ statim patent.
    const d0 = (1 + a1 + a2) ** 2,
      d1 = (1 - a1 + a2) ** 2,
      d2 = -4 * a2,
      at = shelf ? Math.min(w, 0.6 * pi) : w,
      p1 = Math.sin(at / 2) ** 2,
      p0 = 1 - p1,
      p2 = 4 * p0 * p1,
      size = d0 * p0 + d1 * p1 + d2 * p2
    if (kind === 6) {
      // Low pass of unit DC gain and magnitude Q at the corner.
      const dc = Math.sqrt(d0),
        b0 = (dc + Math.sqrt(Math.max(0, (size * q * q - d0 * p0) / p1))) / 2
      return [b0, dc - b0, 0, a1, a2]
    }
    let n0 = d0, n1: number, n2: number
    if (shelf) {
      // Fit the analog shelf at DC, Nyquist and a third point clear of both ends.
      const level = (r: number) => {
        const k = (Math.sqrt(a) * r) / q,
          ratio = Math.hypot(1 - a * r * r, k) / Math.hypot(a - r * r, k)
        return high ? a * ratio : a / ratio
      }
      n0 *= level(0) ** 2
      n1 = d1 * level(pi / w) ** 2
      n2 = (size * level(at / w) ** 2 - n0 * p0 - n1 * p1) / p2
    } else {
      // A bell reaches the requested gain with zero slope at the centre.
      const power = a ** 4,
        slope = (d1 - d0 + 4 * (p0 - p1) * d2) * power
      n2 = (size * power - slope * p1 - n0) / (4 * p1 * p1)
      n1 = slope + n0 + 4 * (p1 - p0) * n2
    }
    const dc = Math.sqrt(n0),
      top = Math.sqrt(Math.max(0, n1)),
      sum = (dc + top) / 2,
      b0 = (sum + Math.sqrt(Math.max(0, sum * sum + n2))) / 2,
      b1 = (dc - top) / 2,
      b2 = -n2 / (4 * b0)
    // A cut exactly inverts its boost.
    return gain < 0 ? [1 / b0, a1 / b0, a2 / b0, b1 / b0, b2 / b0] : [b0, b1, b2, a1, a2]
  }
  // Very high shelves have little room above the corner. Fitting just the
  // numerator can make a boost dig a hole below it. Fit both powers instead.
  // With x = sin²(w/2), approximate (x / (w/corner)²)² by a quadratic h.
  // Hit its limit at DC, the half-gain point and the analog Nyquist level.
  function upperShelf(kind: number, w: number, gain: number) {
    const g = 10 ** (gain / 20),
      x = Math.sin(w / 2) ** 2,
      dc = (w / 2) ** 4,
      top = (w / pi) ** 4,
      bend = (dc * (1 - x) + top * x - x * x) / (x * (1 - x))
    // Precatio nautarum pro phasi minima
    //
    // Domine, qui ventis et fluctibus imperas, dirige cursum nostrum.
    // Da nobis, quaesumus, ut ex u h(x) + v x² factorem reperiamus.
    // Sint B(1) = lo et B(−1) = hi, ut b₀ + b₂ = (lo + hi)/2
    // et b₁ = (lo − hi)/2. Cum 16 b₀ b₂ = u·bend + v,
    // doce nos maiorem radicem pro b₀ eligere. Quod in numeratore
    // fecimus, in denominatore quoque faciamus. Amen.
    //
    // APL  s ← (lo+hi)÷2 ⋄ p ← ((u×bend)+v)÷16
    //      b0 ← (s+((0⌈(s×s)-4×p)*0.5))÷2
    //      b0,((lo-hi)÷2),s-b0
    function factor(u: number, v: number) {
      const lo = Math.sqrt(u * dc),
        hi = Math.sqrt(u * top + v),
        sum = (lo + hi) / 2,
        first = (sum + Math.sqrt(Math.max(0, sum * sum - (u * bend + v) / 4))) / 2
      return [first, (lo - hi) / 2, sum - first] as const
    }
    const [b0, b1, b2] = kind === 4 ? factor(g, g * g) : factor(g * g, g)
    const [a0, a1, a2] = kind === 4 ? factor(g, 1) : factor(1, g)
    return [b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0]
  }
  // Steer by DC and Nyquist, me hearties. The far corner of this
  // one-pole shelf can lie beyond Nyquist. Keep that analog corner
  // when fitting the endpoint powers, or ye'll dull the treble.
  function roundShelf(high: boolean, corner: number, gain: number) {
    const g = amp(gain)
    const square = (corner / 2) ** 2
    const dc = Math.sqrt(square * (high ? g : 1))
    const top = Math.sqrt((2 * dc / pi) ** 2 + (high ? 1 : g))
    const numDC = high ? dc : g * dc
    const numTop = Math.sqrt((2 * numDC / pi) ** 2 + (high ? g * g : g))
    const scale = 1 / (dc + top)
    return [(numDC + numTop) * scale, (numDC - numTop) * scale, 0, (dc - top) * scale, 0]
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
    let old0 = 1,
      old1 = 0,
      old2 = 0,
      den1 = 0,
      den2 = 0,
      u1 = 0,
      u2 = 0,
      fadeLeft = 0,
      lastHz = 0
    const goal = Float64Array.of(1, 0, 0, 0, 0)
    // Criterium stabilitatis pro z² + a₁z + a₂ est |a₂| < 1
    // et 1 + a₂ > |a₁|. Regio convexa est. Dum coefficientes
    // interpolantur, poli cuiusque gradus intra circulum manent.
    // Never steer a live one-pole shelf straight into a two-pole bell.
    // Its delay line belongs to the old denominator. Give each filter
    // its own history and crossfade their outputs for one dial glide.
    function crossfade() {
      old0 = b0
      old1 = b1
      old2 = b2
      den1 = a1
      den2 = a2
      u1 = z1
      u2 = z2
      z1 = z2 = left = 0
      fadeLeft = glide
      land()
    }
    function aim(to: readonly number[], jump: boolean, separate = false) {
      if (to.every((v, i) => v === goal[i])) return
      goal.set(to)
      if (jump || !glide) fadeLeft = 0
      else if (fadeLeft) return
      else if (separate || (a2 === 0) !== (to[4] === 0)) return crossfade()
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
    function set(kind: number, hz: number, gain = 0, q = eq.passQ, jump = false, rounded = false, direct = false) {
      // Small dial moves keep the ringing state. Beyond an octave even two
      // high passes can throw the old bass back into the detector at full sail.
      const separate = lastHz > 0 && (hz > lastHz * 2 || lastHz > hz * 2)
      lastHz = hz
      if (!hz || (!gain && kind <= 4)) return aim([1, 0, 0, 0, 0], jump, separate)
      if (rounded && (kind === 0 || kind === 4))
        return aim(roundShelf(kind === 4, 2 * pi * hz / sr, gain), jump, separate)
      const w = 2 * pi * Math.min(0.475, hz / sr)
      if (!quality && w > 0.6 * pi && (kind === 0 || kind === 4))
        return aim(upperShelf(kind, w, gain), jump, separate)
      if (!direct && !quality && hz >= 1000 && (kind <= 4 || kind === 6)) return aim(matched(kind, w, gain, q), jump, separate)
      // Audio EQ Cookbook biquads for bass, audition band passes and Full.
      const c = Math.cos(w),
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
      aim([b0 / d, b1 / d, b2 / d, a1 / d, a2 / d], jump, separate)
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
      if (!fadeLeft) return y
      const old = old0 * x + u1
      u1 = old1 * x - den1 * old + u2
      u2 = old2 * x - den2 * old
      // Da nobis, Domine, transitum sine saltu. Sit p(t) = t²(3 − 2t).
      // p(0) = 0, p(1) = 1, p′(0) = p′(1) = 0. Amen.
      // APL  t ← reliqua ÷ tota ⋄ nova + (t×t×3-2×t) × vetus-nova
      const t = --fadeLeft / glide
      // A second edit may have arrived mid-fade. Keep only the latest
      // destination. Returning to the running filter needs no restart.
      if (!fadeLeft && (
        b0 !== goal[0] || b1 !== goal[1] || b2 !== goal[2] || a1 !== goal[3] || a2 !== goal[4]
      )) crossfade()
      return Number.isFinite(old) ? y + t * t * (3 - 2 * t) * (old - y) : y
    }
    return {
      run,
      // Hold the coefficients still for a whole pass. The two delays
      // belong to this same section in either direction across a dial edit.
      // Never count down a fade here. A second edit can queue another one.
      render(samples: Float64Array, count: number) {
        if (left || fadeLeft) {
          for (let i = 0; i < count; i++) samples[i] = run(samples[i]!)
          return
        }
        const c0 = b0, c1 = b1, c2 = b2, d1 = a1, d2 = a2
        let first = z1, second = z2
        for (let i = 0; i < count; i++) {
          const x = samples[i]!, y = c0 * x + first
          if (Number.isFinite(y)) {
            first = c1 * x - d1 * y + second
            second = c2 * x - d2 * y
            samples[i] = y
          } else samples[i] = first = second = 0
        }
        z1 = first
        z2 = second
      },
      set,
      firstOrder(b0: number, b1: number, pole: number) {
        aim([b0, b1, 0, -pole, 0], false)
      },
      reset() {
        z1 = z2 = 0
        fadeLeft = left = 0
        land()
      },
    }
  }
  // Glide to the dry wire at zero. Interpolating a resonant filter's
  // denominator to [1, 0, 0] while its state rings can punch a hole in bass.
  function fadedSection() {
    const filter = section(), wet = smooth(0)
    function run(x: number) {
      const mix = wet.step()
      if (!mix) return x
      const y = filter.run(x)
      return mix === 1 ? y : x + mix * (y - x)
    }
    return {
      set(shape: number, hz: number, gain = 0, q?: number, rounded = false, start = false, direct = false) {
        // Zero Hz bypasses the high and low passes. For EQ, zero dB is flat.
        const on = shape === 5 || shape === 6 ? hz : gain
        const fresh = start || !glide || wet.silent()
        wet.set(on ? 1 : 0, start ? 0 : glide)
        if (!on) return
        if (fresh) filter.reset()
        filter.set(shape, hz, gain, q, fresh, rounded, direct)
      },
      run,
      render(samples: Float64Array, count: number) {
        if (wet.silent()) return
        if (wet.full()) filter.render(samples, count)
        else for (let i = 0; i < count; i++) samples[i] = run(samples[i]!)
      },
      reset: filter.reset,
    }
  }
  function keyFilter(kind: number) {
    const filters = Array.from({ length: cascade && kind === 6 ? 2 : 4 }, section),
      mix = smooth(0)
    function setup(on: number, hz: number) {
      // Fade the filter itself on bypass. A live dial keeps its history.
      const fresh = !glide || mix.silent()
      mix.set(on)
      if (!on) return
      // Cavete, nautae. Per transformationem bilinearem angulus fit
      // ω = 2 atan(π f / sr). Hunc angulum semel tantum converte.
      // Duo filtra Butterworth ordinis quarti ad frequentias imas
      // attenuandas, duo ordinis secundi ad altas. Utrumque par
      // ad limen suum amplitudinem ad dimidiam partem redigit.
      const corner = cascade ? Math.atan(pi * hz / sr) * sr / pi : hz
      for (const [i, filter] of filters.entries()) {
        const q = cascade
          ? kind === 6 ? Math.SQRT1_2 : 1 / (2 * Math.cos(((2 * (i % 2) + 1) * pi) / 8))
          : 1 / (2 * Math.cos(((2 * i + 1) * pi) / 16))
        if (fresh) filter.reset()
        filter.set(kind, corner, 0, q, fresh, false, cascade)
      }
    }
    function run(x: number) {
      const wet = mix.step()
      if (!wet) return x
      let y = x
      for (let i = 0; i < filters.length; i++) y = filters[i]!.run(y)
      return wet === 1 ? y : x + wet * (y - x)
    }
    function reset() {
      for (const filter of filters) filter.reset()
    }
    return { setup, run, reset }
  }
  // Newton steps for w + ln(w) = x. Start above the root for negative x
  // with exp(x), which stays positive even at very small gain reductions.
  function omega(x: number) {
    if (x < -35) return Math.exp(x)
    let w = x < 0 ? Math.exp(x) : x < 1 ? (1 + x) / 2 : x - Math.log(x)
    for (let i = 0; i < 4; i++) w += (x - w - Math.log(w)) * (w / (1 + w))
    return w
  }
  // Pines, Antialiased Diode VCA (DAFx25), eqs. 4 and 16. This cell
  // supplies the gain reduction itself. Only the lift follows it.
  function diode(x: number, reduction: number, a: number) {
    const w = Math.expm1((reduction * Math.LN10) / 20)
    if (!w) return x
    const bias = w + Math.log(w)
    return x + (omega(bias - a * x) - omega(bias + a * x)) / (2 * a)
  }
  // Linked stereo usually asks for the same gain twice. Compare the actual dB values
  // because a lane returning from Listen can still be gliding on its own.
  let lastDb = 0, lastAmp = 1
  function limiterAmp(d: number) {
    if (d !== lastDb) {
      lastDb = d
      lastAmp = amp(d)
    }
    return lastAmp
  }
  const silent = (s: ReturnType<typeof smooth>) => s.silent()
  function lane(letter: string) {
    const val = (k: string) => frame[letter + k]!
    const tapeHigh = section(),
      tapeLow = section(),
      toneLow = section(),
      toneHigh = section(),
      shade = smooth(0),
      bass = fadedSection(),
      high = fadedSection(),
      bell = fadedSection(),
      keyHighPass = keyFilter(5),
      keyBell = fadedSection(),
      secondBell = cascade ? fadedSection() : undefined,
      keyLowPass = keyFilter(6)
    const bands = Array.from({ length: 4 }, fadedSection),
      broad = Array.from({ length: 4 }, fadedSection),
      audition = Array.from({ length: 4 }, section)
    const solos = Array.from({ length: 4 }, () => smooth(0)),
      chain = smooth(1),
      turns = [smooth(0), smooth(0)] as const,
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
    let fastPower = 0,
      slowPower = 0,
      heldPower = 0,
      fastRate = 0,
      slowRate = 0,
      depth = 0,
      recovery = 0,
      attack = 0,
      gain = 0,
      lastSensed = NaN,
      target = 0,
      threshold = 0,
      knee = 0,
      slope = 0,
      cap = Infinity,
      colour = 0
    function tape(position: number) {
      if (position === 2) {
        tapeHigh.firstOrder(1, 0, 0)
        tapeLow.firstOrder(1, 0, 0)
        return
      }
      // IEC 60094-1 flux ratio. Match (1 + s Tz)/(1 + s Tp) at DC and Nyquist.
      const toIEC = position < 2,
        iec = position === 0 || position === 4 ? flux.slowUs / 1e6 : flux.fastUs / 1e6,
        zero = toIEC ? flux.nabUs / 1e6 : iec,
        pole = toIEC ? iec : flux.nabUs / 1e6,
        a = Math.exp(-1 / (sr * pole)),
        top = Math.hypot(1, pi * sr * zero) / Math.hypot(1, pi * sr * pole),
        b0 = (1 - a + top * (1 + a)) / 2
      tapeHigh.firstOrder(b0, 1 - a - b0, a)
      // Bound DC gain when inverting the NAB low corner.
      const c = Math.exp(-1 / (sr * (flux.bassUs / 1e6)))
      if (toIEC) tapeLow.firstOrder((1 + c) / 2, -(1 + c) / 2, c)
      else {
        const d = Math.exp((-2 * pi * flux.floorHz) / sr),
          scale = (1 + d) / (1 + c)
        tapeLow.firstOrder(scale, -c * scale, d)
      }
    }
    // Inactive paths stop processing samples. Clear only the returning path,
    // so that a switch reversed during a fade keeps its current history.
    function setTurn(index: 0 | 1, on: boolean) {
      const turn = turns[index]
      if (on && turn.silent()) {
        quadrature.fill(0, 4 * index, 4 * index + 4)
        prev.fill(0, 4 * index, 4 * index + 4)
      }
      turn.set(+on)
    }
    function setup() {
      tape(val('tape'))
      const rounded = !!frame.rounded
      const wake = rounded ? shade.silent() : shade.full()
      if (rounded) {
        // Model the finite bandwidth of a powered tone stage. These are
        // analog corners, before the bilinear transform at the engine rate.
        const low = pi * voice.lowHz / sr, high = pi * voice.highHz / sr
        toneLow.firstOrder(1 / (1 + low), -1 / (1 + low), (1 - low) / (1 + low))
        toneHigh.firstOrder(high / (1 + high), high / (1 + high), (1 - high) / (1 + high))
        if (shade.silent()) {
          toneLow.reset()
          toneHigh.reset()
        }
      }
      shade.set(+rounded)
      input.set(amp(val('trim') + (left ? -1 : 1) * frame.balance!) * (val('pole') ? -1 : 1))
      out.set(amp(val('fader')))
      setTurn(left ? 1 : 0, frame.phase === 0)
      setTurn(left ? 0 : 1, frame.phase === 2)
      let solo = 0
      for (let b = 0; b < 4; b++) if (val(`on${b}`) && val(`solo${b}`)) solo++
      const resume = !solo && chain.silent()
      chain.set(solo ? 0 : 1)
      for (let b = 0; b < 4; b++) {
        const hz = bank.centers[b]![val(`hz${b}`)]!,
          shape = val(`shape${b}`),
          enabled = val(`on${b}`),
          gain = enabled ? val(`gain${b}`) : 0,
          soloed = enabled && val(`solo${b}`)
        // Small moves leave more room for the adjacent bands. As the
        // gain increases, widen the bells and move the shelves inward.
        const focus = rounded ? 1 + voice.focus / (1 + (Math.abs(gain) / voice.pivotDb) ** voice.exponent) : 1
        const width = rounded && shape > 0 && shape < 4 ? voice.bellQ * voice.spacing ** (shape - 1) * focus : widths[shape]!
        const corner = !rounded ? hz
          : shape === 0 ? hz * voice.lowScale / focus
          : shape === 4 ? hz * voice.highScale * focus * (1 + voice.bend * (hz / sr) ** 2)
          : hz
        const band = (rounded ? broad : bands)[b]!, monitor = audition[b]!, level = solos[b]!
        band.set(shape, corner, gain, width, rounded, wake)
        // Both banks stop during solo. A simultaneous voicing change
        // crossfades through the old bank as well as the selected one.
        if (resume) {
          bands[b]!.reset()
          broad[b]!.reset()
        } else if (wake) band.reset()
        monitor.set(shape === 0 ? 6 : shape === 4 ? 5 : 7, Math.min(corner, 0.475 * sr), 0, width)
        if (soloed && level.silent()) monitor.reset()
        level.set(soloed ? amp(gain) / solo : 0)
      }
      bass.set(5, bank.highPass[val('highPass')]!)
      high.set(6, bank.lowPass[val('lowPass')]!)
      bell.set(2, bank.presence[val('presence')]!, val('lift'), eq.presenceQ)
      // Hearken to the key even with SC off when the paired filters
      // are aboard. Listen auditions the filter choices on their own.
      const sc = val('sc') || (cascade && val('listen')) || 0
      keyHighPass.setup(sc && val('hpOn'), val('hp'))
      const hz = val('bell'), gainDb = sc && val('bellOn') ? val('boost') : 0
      if (secondBell) {
        // Utrique filtro dimidium lucri in decibelis tribue. Cum
        // responsa multiplicentur, lucra in decibelis adduntur.
        // Factor cosh parem latitudinem servat sive signum augetur
        // sive minuitur. Termini sin(w)/w et 1 − 0.007 w² latitudinem
        // ad altas frequentias corrigunt. Haec formula empirica est.
        const w = 2 * pi * Math.min(0.475, hz / sr)
        const q = eq.keyQ * (7 / 11) * Math.cosh(Math.LN10 * gainDb / 80) *
          (Math.sin(w) / w) * (1 - 0.007 * w * w)
        keyBell.set(2, hz, gainDb / 2, q, false, false, true)
        secondBell.set(2, hz, gainDb / 2, q, false, false, true)
      } else keyBell.set(2, hz, gainDb, eq.keyQ)
      keyLowPass.setup(sc && val('lpOn'), val('lp'))
      // ST has one detector. Its ratio also sets the lift on both sides.
      const position = (frame.LimiterMode ? val('recovery') : frame.Lrecovery!) as 1 | 2 | 3 | 4 | 5 | 6
      const style = frame.style!, response = styles[style]!
      // Chandler TG1 (Mix, 1 Feb 2003). Interpret the quoted times as
      // single-pole time constants for this comparison.
      const fixed = trial?.times && style !== 1,
        rise = fixed ? (style === 0 ? 0.047 : 0.008) : recoveryTimes[style]![`attack${position}Us`] / 1e6,
        fall = fixed
          ? (style === 0 ? [0.25, 0.5, 1.2, 2.5, 5, 10] : [0.05, 0.1, 0.25, 0.5, 1, 2])[position - 1]!
          : recoveryTimes[style]![`release${position}Ms`] / 1000
      attack = 1 - Math.exp(-1 / (sr * rise))
      recovery = 1 - Math.exp(-1 / (sr * fall))
      const ratio = frame.LimiterMode ? val('ratio') : frame.Lratio!
      const intensity = (ratio - response.start) / (100 - response.start)
      // Mind yer units, skipper. Divide dB·s by the release in seconds.
      // A short release lets more ripple through. Reef it at 6 dB, even
      // if the crew winds release down to its one-millisecond limit.
      depth = Math.min(6, ripple[style]! * intensity / fall)
      fastRate = 1 - Math.exp(-1 / (0.006 * sr))
      slowRate = 1 - Math.exp(-1 / (0.024 * sr))
      lastSensed = NaN
      threshold = response.thresholdDb + (1 - intensity) * response.travelDb
      knee = response.kneeDb
      slope = intensity ** response.slopeExponent * response.slope
      cap = response.ceilingDb ? intensity * response.ceilingDb : Infinity
      wet.set(val('mix') / 100)
      trim.set(amp(val('make')))
      // Presswerk's half-makeup rule applied to our own curve at 0 dBFS.
      lift.set(trial?.automaticTrim ? (-threshold * slope) / 2 : intensity ** response.liftExponent * response.liftDb)
      drive.set(response.drive)
      colour = style === 1 ? 0 : trial?.colour ?? 0
      listen.set(val('listen'))
    }
    function tone(x: number) {
      // Crossfade independent filter histories when changing voicing.
      // Only the selected bank runs once the transition ends.
      const whole = chain.step(), amount = shade.step()
      let plain = x, round = x, solo = 0
      if (whole && amount < 1) for (let b = 0; b < 4; b++) plain = bands[b]!.run(plain)
      if (whole && amount) for (let b = 0; b < 4; b++) round = broad[b]!.run(round)
      for (let b = 0; b < 4; b++) {
        const level = solos[b]!.step()
        if (level) solo += audition[b]!.run(x) * level
      }
      const result = plain * whole + solo
      if (!amount) return result
      const coloured = toneHigh.run(toneLow.run(round * whole + solo))
      return amount === 1 ? coloured : result + amount * (coloured - result)
    }
    // Two cascaded all-pass paths form a wide-band quadrature pair. The switch
    // fades between them and the direct sound.
    function shift(x: number) {
      const a = turns[0].step(),
        b = turns[1].step()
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
    // Avast! Keep the loudest survivor at the bow. A newer peak
    // lasts longer than every smaller one it overtakes, so throw those
    // over the stern. Only the bow can expire on the next sample.
    // Each peak joins and leaves once, as in gain-window.ts.
    const peaks = new Float64Array(holdSize),
      times = new Float64Array(holdSize),
      mask = holdSize - 1
    let head = 0, tail = 0, clock = 0
    function hold(level: number) {
      while (tail > head && peaks[(tail - 1) & mask]! <= level) tail--
      peaks[tail & mask] = level
      times[tail++ & mask] = clock
      const oldest = clock++ - holdFrames
      while (times[head & mask]! < oldest) head++
      return peaks[head & mask]!
    }
    function reduce(det: number) {
      const peak = hold(Math.abs(det))
      let sensed = peak
      if (depth || detector.crest) {
        const power = det * det
        fastPower += fastRate * (power - fastPower)
        slowPower += slowRate * (power - slowPower)
        if (detector.crest) {
          // Eodem intervallo (24 ms) utramque potentiam aestima.
          // In unda sinusoidali stabili Pmax / Pmedia = 2. Limes
          // 2.25 = 1.5² paulum spatii relinquit. Radix quadrata
          // rationem potentiarum in rationem amplitudinum convertit.
          heldPower += slowRate * (peak * peak - heldPower)
          if (heldPower > 2.25 * slowPower && heldPower > 1e-10) {
            const excess = 1 - Math.sqrt(2.25 * slowPower / heldPower)
            sensed *= 1 - detector.crest * Math.min(0.5, excess)
          }
        }
      }
      // A held peak can repeat for many frames. Reuse only the static
      // curve, after crest adjustment, until setup changes its parameters.
      if (sensed !== lastSensed) {
        lastSensed = sensed
        const over = db(sensed) - threshold
        // Antequam clivum et limitem adhibeamus, si x = over et k = knee,
        // intra genu g(x) = (x + k/2)² / (2k). Ad fines −k/2 et k/2 derivata
        // est 0 et 1 respective. Ita nec lucrum nec eius derivata salit.
        target = Math.min(cap,
          slope *
          (over <= -knee / 2 ? 0 : over >= knee / 2 ? over : (over + knee / 2) ** 2 / (2 * knee)),
        )
      }
      gain += (target - gain) * (target > gain ? attack : recovery)
      if (!depth) return gain
      // Watch the tide, matey. The 6 ms estimate overtakes the 24 ms
      // one on a rise and falls below it on a drop. Divide by the larger
      // power to keep ac in [−1, 1]. In dead calm the floor saves ye
      // from dividing by zero. Keep this ripple out of the gain memory.
      const ac = (fastPower - slowPower) / Math.max(fastPower, slowPower, 1e-10)
      return Math.max(0, gain + ac * depth * Math.min(1, gain / 6))
    }
    function compress(dry: number, k: number, gr: number) {
      const solo = listen.step()
      if (solo === 1) return k
      const boost = lift.step(),
        d = drive.step()
      let y: number
      if (colour) y = diode(dry, gr, colour) * limiterAmp(boost)
      else {
        const z = dry * limiterAmp(boost - gr)
        y = d ? Math.tanh(d * z) / d : z
      }
      // Beyond 70% of the wet ceiling, tanh takes the helm with unit
      // slope at the join. Mind the gain downstream, matey. Makeup,
      // dry blend and later stages can still sail past full scale.
      if (top && Math.abs(y) > 0.7 * top) {
        const width = 0.3 * top
        y = Math.sign(y) * (0.7 * top + width * Math.tanh((Math.abs(y) - 0.7 * top) / width))
      }
      const mixed = dry + wet.step() * (trim.step() * y - dry)
      return solo ? mixed + solo * (k - mixed) : mixed
    }
    return {
      setup,
      // Solos tap the unfiltered sample. During a voicing change the
      // two banks also need that same input, so keep the sample mixer.
      toneBlock(samples: Float64Array, count: number) {
        if (!chain.full() || !(shade.silent() || shade.full()) || !solos.every(silent)) {
          for (let i = 0; i < count; i++) samples[i] = tone(samples[i]!)
          return
        }
        const rounded = shade.full(), selected = rounded ? broad : bands
        for (let b = 0; b < 4; b++) selected[b]!.render(samples, count)
        // Match the +0 solo bus even for a negative zero crossing.
        for (let i = 0; i < count; i++) samples[i] = samples[i]! + 0
        if (rounded) {
          toneLow.render(samples, count)
          toneHigh.render(samples, count)
        }
      },
      inputBlock(samples: Float64Array, count: number) {
        tapeHigh.render(samples, count)
        tapeLow.render(samples, count)
        if (!input.full()) for (let i = 0; i < count; i++) samples[i] = samples[i]! * input.step()
      },
      shifting: () => !turns[0].silent() || !turns[1].silent(),
      filterBlock(samples: Float64Array, count: number) {
        bass.render(samples, count)
        bell.render(samples, count)
        high.render(samples, count)
      },
      reduce,
      reset(stage: number) {
        if (stage === 0) {
          tapeLow.reset()
          tapeHigh.reset()
          quadrature.fill(0)
          prev.fill(0)
        } else if (stage === 1) {
          toneLow.reset()
          toneHigh.reset()
          for (const band of bands) band.reset()
          for (const band of broad) band.reset()
          for (const filter of audition) filter.reset()
        } else if (stage === 2) {
          // Swab the power estimates with the peak queue, lest a note
          // from the last routing keep the next one under compression.
          head = tail = clock = gain = fastPower = slowPower = heldPower = 0
          keyHighPass.reset()
          keyBell.reset()
          secondBell?.reset()
          keyLowPass.reset()
        } else {
          bass.reset()
          bell.reset()
          high.reset()
        }
      },
      compress,
      key(x: number) {
        const body = keyBell.run(keyHighPass.run(x))
        return keyLowPass.run(secondBell ? secondBell.run(body) : body)
      },
      shift,
      output: (x: number) => out.step() * x,
    }
  }
  // Corners of the two all-pass paths, as multiples of the phase anchor on the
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
  const left = half(weights), right = half(weights)
  const slowL = new Float64Array(128), slowR = new Float64Array(128),
    fastL = new Float64Array(256), fastR = new Float64Array(256)
  const modes = new Uint8Array(4),
    active = new Uint8Array(4),
    power = Array.from({ length: 4 }, () => smooth(0))
  const fade = Math.round(timing.fadeMs / 1000 * rate),
    bend = smooth(0),
    acid = smooth(0),
    turbo = smooth(0),
    mono = smooth(first.mono!),
    output = smooth(1)
  let pending: AvenuePatch | undefined
  let remaining = 0
  function reroute(p: AvenuePatch) {
    if (p.quality !== frame.quality || (p.swap !== frame.swap && !power[0]!.silent())) return true
    // No need to sail back to dry when only a sleeping module moves.
    for (let i = 0; i < names.length; i++) {
      if (p[names[i] + 'Mode'] !== modes[i] && !power[i]!.silent()) return true
    }
    if (p.order === frame.order) return false
    // Compare the order of the audible stages, including unfinished fades.
    const next = bank.orders[p.order!]!
    let last = -1
    for (const stage of order) {
      if (power[stage]!.silent()) continue
      const position = next.indexOf(stage)
      if (position < last) return true
      last = position
    }
    return false
  }
  function update(p: AvenuePatch) {
    // Change the routing only when all four stages are dry. Keep the last
    // edit during a fade, including a return to the original routing.
    if (pending || reroute(p)) {
      pending = p
      let steps = 0
      for (const level of power) {
        level.set(0)
        steps = Math.max(steps, level.remaining())
      }
      if (p.quality !== frame.quality) output.set(0, fade)
      remaining = Math.max(output.remaining(), twice ? Math.ceil(steps / 2) : steps)
      return
    }
    apply(p)
  }
  function apply(p: AvenuePatch) {
    const other = quality !== !!p.quality
    if (other) {
      glide = 0
      priorL = priorR = 0
      clearMods()
      left.clear()
      right.clear()
    }
    frame = p
    quality = !!p.quality
    twice = quality && rate < 80000
    sr = twice ? rate * 2 : rate
    holdFrames = Math.round(holdSeconds * sr)
    bend.set((p.bend ?? 0) / 100)
    acid.set((p.acid ?? 0) / 100)
    turbo.set(p.turbo ?? 0)
    rise = 1 - Math.exp(-1 / (.003 * sr))
    fall = 1 - Math.exp(-1 / (.14 * sr))
    mono.set(p.mono!, fade)
    output.set(1, fade)
    for (let i = 0; i < 4; i++) {
      const on = p[names[i] + 'On']!, mode = p[names[i] + 'Mode']!
      // A sleeping stage must not replay a tail or detect an old peak.
      if (other || modes[i] !== mode || (on && !active[i] && power[i]!.silent())) {
        l.reset(i)
        r.reset(i)
      }
      active[i] = on
      power[i]!.set(on)
      modes[i] = mode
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
      const k = corner * Math.tan((pi * timing.phaseHz) / sr)
      coeff[i] = (k - 1) / (k + 1)
    }
    l.setup()
    r.setup()
    glide = Math.round(timing.glideMs / 1000 * sr)
  }
  // The extra board shares a detector and a clock, never an audio wire.
  // Keep its memory through a drag. Scuttle it on a rate change or at
  // the end of the fade to dry, lest an old note return on the next hit.
  function resonator() {
    let band = 0, low = 0
    return {
      clear() { band = low = 0 },
      run(x: number, g: number, damping: number, norm: number, mix: number) {
        // Domine, conserva polos nostros intra circulum. Solve simul
        // B = b + g(X − L − dB), L = l + gB. Amen.
        // APL  B ← (b+g×X-l)÷1+g×d+g ⋄ L ← l+g×B
        const b = (band + g * (x - low)) * norm
        const l = low + g * b
        band = 2 * b - band
        low = 2 * l - low
        // Round only the parallel return. The integrators stay linear
        // and the original low end still has a path around the sweep.
        const wet = .48 * Math.tanh(3 * damping * b + 1.2 * l)
        return x + mix * (wet - .68 * x)
      },
    }
  }
  const acidL = resonator(), acidR = resonator()
  let priorL = 0, priorR = 0, envelope = 0, rise = 0, fall = 0
  let clock = 1, heldL = 0, heldR = 0, sweeping = false
  function clearMods() {
    acidL.clear()
    acidR.clear()
    sweeping = false
    envelope = heldL = heldR = 0
    clock = 1
  }
  apply(first)
  let reductionL = 0,
    reductionR = 0
  // Bend sits outside the detector and feedback paths. At low drive it
  // rounds the peaks. Above 52% the tips fold back through zero.
  // Domine, serva nautas ab imaginibus falsis. Si A(u) = √(1 + u²),
  // sit F(u) = −(1 + k)/A(u) − k A(u). Da nobis differentiam divisam
  // etiam ubi u ≈ v. Nam (A(u) − A(v))/(u − v) = (u + v)/(A(u) + A(v)).
  // Amen. APL  ((u+v)÷a+b) × ((1+k)÷a×b)−k
  // The divided difference averages the waveshaper along one sample
  // interval. Its factored form needs no epsilon at equal inputs.
  function fold(x: number, previous: number, amount: number) {
    const drive = 1 + 23 * amount * amount
    const u = x * drive, v = previous * drive
    const a = Math.sqrt(1 + u * u), b = Math.sqrt(1 + v * v)
    const k = Math.max(0, (amount - .52) * 1.6)
    const wet = (u + v) / (a + b) * ((1 + k) / (a * b) - k) * (1 / drive + .39 * amount)
    return x + amount * (2 - amount) * (wet - x)
  }
  function circuit(left: Float64Array, right: Float64Array, i: number) {
    let u = left[i]!, v = right[i]!
    const amount = bend.step(), sweep = acid.step(), hot = turbo.step()
    if (hot) {
      // Hot input, deliberately undersampled return. The lamp changes
      // the sound ahead of the faders and leaves the monitor guards alone.
      u += hot * (.55 * Math.tanh(5 * u) - u)
      v += hot * (.55 * Math.tanh(5 * v) - v)
    }
    const dryL = u, dryR = v
    if (amount) {
      u = fold(u, priorL, amount)
      v = fold(v, priorR, amount)
    }
    priorL = dryL
    priorR = dryR
    if (sweep) {
      sweeping = true
      const level = Math.max(Math.abs(u), Math.abs(v))
      envelope += (level - envelope) * (level > envelope ? rise : fall)
      const open = envelope / (.18 + envelope)
      const hz = 170 + (1600 + 4700 * sweep) * open * open
      const g = Math.tan(pi * Math.min(.4, hz / sr))
      const damping = .85 - .71 * sweep
      const norm = 1 / (1 + g * (g + damping))
      u = acidL.run(u, g, damping, norm, sweep)
      v = acidR.run(v, g, damping, norm, sweep)
    } else if (sweeping) {
      acidL.clear()
      acidR.clear()
      envelope = 0
      sweeping = false
    }
    if (hot) {
      // One phase accumulator for both sides, in seconds, never blocks.
      // Acid starves the clock from 11 kHz down to 4 kHz at full throw.
      if (clock >= 1) {
        clock--
        heldL = u
        heldR = v
      }
      clock += Math.min(1, (11000 - 7000 * sweep) / sr)
      u += .64 * hot * (heldL - u)
      v += .64 * hot * (heldR - v)
    } else clock = 1
    const a = l.output(u), b = r.output(v)
    // One bad number would stay in the filter on the way down.
    left[i] = safe(both(a, view[0]!.step(), b, view[1]!.step()))
    right[i] = safe(both(b, view[3]!.step(), a, view[2]!.step()))
  }
  /** Leaves a sample as it is when nothing comes over from the other side. */
  const both = (own: number, near: number, other: number, far: number) =>
    far ? near * own + far * other : near * own
  function levels(k: number) {
    // Gain reduction is already in dB. It keeps its own envelope.
    const reduction = k === 5,
      fall = reduction ? Math.exp(-1 / (meters.reductionMs / 1000 * rate)) : peakFall
    let peakL = 0, peakR = 0, meanL = 0, meanR = 0, vuL = 0, vuR = 0
    let ll = 0, rr = 0, lr = 0
    function sample(x: number, y: number) {
      const a = Math.abs(x), b = Math.abs(y)
      peakL = Math.max(peakL * fall, a)
      peakR = Math.max(peakR * fall, b)
      if (!reduction) {
        meanL += (a - meanL) * vuRise
        meanR += (b - meanR) * vuRise
        vuL += (meanL - vuL) * vuRise
        vuR += (meanR - vuR) * vuRise
      }
      // Phase needs independent power averages, even while the VU needles rise.
      ll += avg * (x * x - ll)
      rr += avg * (y * y - rr)
      lr += avg * (x * y - lr)
    }
    function finish() {
      meter[k] = peakL
      meter[k + 1] = peakR
      // The mean of a rectified sine is 2/π of its peak. The bridge
      // reads squared levels and divides the last slot by their product.
      const a = (vuL * pi) / 2, b = (vuR * pi) / 2, scale = Math.sqrt(ll * rr)
      meter[k + 2] = reduction ? ll : a * a
      meter[k + 3] = reduction ? rr : b * b
      meter[k + 4] = reduction ? lr : scale > 1e-12 ? (lr / scale) * a * b : 0
    }
    return { sample, finish }
  }
  const inputMeter = levels(0), gainMeter = levels(5), outputMeter = levels(10)
  // The key sees the uncompressed pair. Linked stereo follows the
  // louder side, including a signal hard panned away from the left.
  function limit(a: Float64Array, b: Float64Array, count: number, stride: number) {
    for (let j = 0; j < count; j++) {
      const x = a[j]!, y = b[j]!, ka = l.key(x), kb = r.key(y)
      if (!modes[2]) {
        reductionL = l.reduce(Math.max(Math.abs(ka), Math.abs(kb)))
        reductionR = reductionL
      } else {
        reductionL = l.reduce(ka)
        reductionR = r.reduce(kb)
      }
      a[j] = l.compress(x, ka, reductionL)
      b[j] = r.compress(y, kb, reductionR)
      if (stride === 1 || j % 2) reductions()
    }
  }
  // Each stage owns its history. Sail the same double-precision planes
  // through in desk order. Only a power fade needs to keep a dry copy.
  const dryL = new Float64Array(fastL.length), dryR = new Float64Array(fastR.length),
    gains = new Float64Array(fastL.length)
  function stage(i: number, a: Float64Array, b: Float64Array, frames: number, stride: number) {
    const level = power[i]!
    // The step that lands at zero passes dry, leaving the stage frozen.
    // The meter still ticks on every host frame, even with no detector.
    const mix = !level.full(), ms = modes[i] === 2
    let count = level.silent() ? 0 : frames
    if (mix && count) {
      // Two toggles before the next sample can leave a ramp from zero
      // to zero. Advance the clock without feeding that silent stage.
      count = 0
      for (let j = 0; j < frames; j++) {
        const on = level.step()
        if (on) {
          gains[j] = on
          dryL[j] = a[j]!
          dryR[j] = b[j]!
          count++
        }
      }
    }
    if (count) {
      if (ms) for (let j = 0; j < count; j++) {
        const x = a[j]!, y = b[j]!
        a[j] = 0.5 * (x + y)
        b[j] = 0.5 * (x - y)
      }
      if (i === 0) {
        l.inputBlock(a, count)
        r.inputBlock(b, count)
        if (frame.swap || l.shifting() || r.shifting()) {
          for (let j = 0; j < count; j++) {
            const x = a[j]!, y = b[j]!
            a[j] = l.shift(frame.swap ? y : x)
            b[j] = r.shift(frame.swap ? x : y)
          }
        }
      } else if (i === 1) {
        l.toneBlock(a, count)
        r.toneBlock(b, count)
      } else if (i === 2) limit(a, b, count, stride)
      else {
        l.filterBlock(a, count)
        r.filterBlock(b, count)
      }
      if (mix || ms) for (let j = 0; j < count; j++) {
        const x = a[j]!, y = b[j]!, left = ms ? x + y : x, right = ms ? x - y : y
        const on = mix ? gains[j]! : 1
        a[j] = on === 1 ? left : dryL[j]! + on * (left - dryL[j]!)
        b[j] = on === 1 ? right : dryR[j]! + on * (right - dryR[j]!)
      }
    }
    if (i === 2) {
      for (let j = count; j < frames; j++) if (stride === 1 || j % 2) reductions()
    }
  }
  function render(a: Float64Array, b: Float64Array, count: number, stride: number) {
    stage(0, a, b, count, stride)
    // Read each bridge on the last engine sample of each host frame.
    for (let j = stride - 1; j < count; j += stride) inputMeter.sample(a[j]!, b[j]!)
    for (let i = 0; i < 3; i++) stage(order[i]!, a, b, count, stride)
    for (let i = 0; i < count; i++) circuit(a, b, i)
  }
  function block(
    start: number,
    count: number,
    a: Float32Array | undefined,
    b: Float32Array | undefined,
    outL: Float32Array,
    outR: Float32Array,
  ) {
    for (let i = 0; i < count; i++) {
      const x = a?.[start + i] ?? 0,
        y = b?.[start + i] ?? x
      const fold = 0.5 * mono.step()
      slowL[i] = fold ? x + fold * (y - x) : x
      slowR[i] = fold ? y + fold * (x - y) : y
    }
    if (twice) {
      left.up(slowL, 0, count, fastL)
      right.up(slowR, 0, count, fastR)
      render(fastL, fastR, 2 * count, 2)
      left.down(fastL, count, slowL, 0)
      right.down(fastR, count, slowR, 0)
    } else render(slowL, slowR, count, 1)
    for (let i = 0; i < count; i++) {
      // A cubic ramp has zero slope while the resampler starts or stops.
      const level = output.step(),
        gain = level * level * (3 - 2 * level)
      outL[start + i] = slowL[i]! * gain
      outR[start + i] = slowR[i]! * gain
      outputMeter.sample(outL[start + i]!, outR[start + i]!)
    }
  }
  function process(
    _time: number,
    a: Float32Array | undefined,
    b: Float32Array | undefined,
    outL: Float32Array,
    outR: Float32Array,
  ) {
    // Split at the end of the fade, even in a long offline render.
    for (let start = 0; start < outL.length;) {
      if (pending && !remaining) {
        apply(pending)
        pending = undefined
      }
      const count = Math.min(outL.length - start, slowL.length, remaining || slowL.length)
      block(start, count, a, b, outL, outR)
      if (remaining) remaining -= count
      start += count
    }
    inputMeter.finish()
    gainMeter.finish()
    outputMeter.finish()
  }
  const safe = (v: number) => (Number.isFinite(v) ? v : 0)
  const reductions = () => gainMeter.sample(active[2] ? reductionL : 0, active[2] ? reductionR : 0)
  return { meter, update, process }
}
