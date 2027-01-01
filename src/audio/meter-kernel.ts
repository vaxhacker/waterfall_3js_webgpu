export type Weight = 'Flat' | 'A' | 'C' | 'K'
export type Matrix = 'L/R' | 'M/S' | 'M−3/S' | 'M−6/S' | 'Mono'
export interface MeterInput {
  matrix: Matrix
  weight: Weight
  integration: number
}
type Section = { b: number[], a: number[] }

// The same filter sections drive measurement and the optional speaker preview.
export function weighting(rate: number, kind: Weight): Section[] {
  if (kind === 'Flat') return []
  if (kind === 'K') {
    // BS.1770 shelf and RLB high-pass. Preserve the specified unscaled
    // high-pass numerator when recomputing the poles for another rate.
    const k = Math.tan(Math.PI * 1681.974450955533 / rate)
    const q = .7071752369554196
    const h = 10 ** (3.999843853973347 / 20), m = h ** .4996667741545416
    const d = 1 + k / q + k * k
    const r = Math.tan(Math.PI * 38.13547087602444 / rate)
    const u = r / .5003270373238773, v = 1 + u + r * r
    return [
      { b: [(h + m * k / q + k * k) / d, 2 * (k * k - h) / d, (h - m * k / q + k * k) / d],
        a: [1, 2 * (k * k - 1) / d, (1 - k / q + k * k) / d] },
      { b: [1, -2, 1], a: [1, 2 * (r * r - 1) / v, (1 - u + r * r) / v] },
    ]
  }
  // Bilinear transform of the analogue A/C poles. Normalize at 1 kHz.
  const pair = (lo: number, hi: number, highPass: boolean): Section => {
    const x = Math.PI * lo / rate, y = Math.PI * hi / rate
    const d = (1 + x) * (1 + y)
    const gain = (highPass ? 1 : x * y) / d
    return { b: [gain, highPass ? -2 * gain : 2 * gain, gain],
      a: [1, 2 * (x * y - 1) / d, (1 - x) * (1 - y) / d] }
  }
  const filters = [pair(20.599, 20.599, true), pair(12194.217, 12194.217, false)]
  if (kind === 'A') filters.push(pair(107.653, 737.862, true))
  const w = 2 * Math.PI * 1000 / rate
  const response = (p: number[]) => Math.hypot(p[0]! + p[1]! * Math.cos(w) + p[2]! * Math.cos(2 * w),
    p[1]! * Math.sin(w) + p[2]! * Math.sin(2 * w))
  for (const f of filters) {
    const scale = response(f.a) / response(f.b)
    f.b = f.b.map(x => x * scale)
  }
  return filters
}

export function meterPlan(rate: number, input: MeterInput) {
  return {
    ...input, k: weighting(rate, 'K'), filters: weighting(rate, input.weight),
    mid: input.matrix === 'M−6/S' ? .5 : input.matrix === 'M−3/S' ? Math.SQRT1_2 : 1,
  }
}

export type EarBlock = {
  min: number, max: number, power: number, sample: number, truePeak: number,
  ppm1: number, ppm2: number, rms: number, vu: number,
}
export type MeterBlock = {
  frames: number, powerK: number, rawPeak: number, rawTrue: number,
  ll: number, rr: number, lr: number, ears: [EarBlock, EarBlock],
  scope: Float32Array, voice: Float32Array,
}

// Self-contained for serialization into an AudioWorklet. All state, including
// interpolation taps and the rectangular RMS window, crosses render quanta.
// A full receiver must copy the block synchronously (MessagePort does this).
// A programme receiver gets only the values for integrated LUFS and true peak.
export function meterKernel(
  rate: number, plan: ReturnType<typeof meterPlan>,
  emit: ((block: MeterBlock) => void) | { programme(frames: number, powerK: number, rawTrue: number): void },
) {
  function cascade(sections: Section[]) {
    const stages = sections.map(({ a, b }) => ({
      b0: b[0]!, b1: b[1]!, b2: b[2]!, a1: a[1]!, a2: a[2]!, u: 0, v: 0,
    }))
    return (x: number) => {
      for (let i = 0; i < stages.length; i++) {
        const stage = stages[i]!
        const y = stage.b0 * x + stage.u
        stage.u = stage.b1 * x - stage.a1 * y + stage.v
        stage.v = stage.b2 * x - stage.a2 * y
        x = y
      }
      return x
    }
  }
  // Four phases, including the original samples. A Blackman-windowed sinc
  // reconstructs the other three. A duplicated delay line avoids wrap in the FIR.
  const taps = 24
  const sinc = new Float64Array(taps * 3)
  for (let p = 0; p < 3; p++) {
    let sum = 0
    for (let j = 0; j < taps; j++) {
      const x = Math.PI * (j - (taps / 2 - 1) - (p + 1) / 4)
      const w = 2 * x / taps
      const c = Math.sin(x) / x * (.42 + .5 * Math.cos(w) + .08 * Math.cos(2 * w))
      sinc[3 * j + p] = c
      sum += c
    }
    for (let j = p; j < sinc.length; j += 3) sinc[j] = sinc[j]! / sum
  }
  function oversampler() {
    let pos = 0, tail = 0
    const delay = new Float64Array(taps * 2)
    return (x: number) => {
      // Drain every delayed sample before resting a silent channel. Once
      // both copies are all zero, the next attack can start at any position.
      if (x !== 0) tail = taps
      else if (tail === 0) return 0
      else tail--
      pos = pos ? pos - 1 : taps - 1
      delay[pos] = delay[pos + taps] = x
      let a = 0, b = 0, c = 0
      for (let j = 0, i = pos; j < sinc.length; j += 3) {
        const v = delay[i++]!
        a += sinc[j]! * v
        b += sinc[j + 1]! * v
        c += sinc[j + 2]! * v
      }
      return Math.max(Math.abs(x), Math.abs(a), Math.abs(b), Math.abs(c))
    }
  }
  // Round the absolute 50 ms boundaries so fractional slices never drift.
  let segment = 1, previous = 0, length = Math.round(rate / 20)
  function advance() {
    previous += length
    length = Math.round(++segment * rate / 20) - previous
  }
  const mono = plan.matrix === 'Mono'
  const kl = cascade(plan.k), kr = mono ? undefined : cascade(plan.k)
  // DSP Lab needs only programme energy and the unweighted peak. Reuse
  // the same K filters, interpolators and 50 ms boundaries without the
  // scope, voice, RMS windows or VU and PPM followers of a live display.
  if (typeof emit !== 'function') {
    const left = oversampler(), right = mono ? undefined : oversampler()
    let frames = 0, powerK = 0, rawTrue = 0
    return (l: Float32Array, r: Float32Array) => {
      for (let i = 0; i < l.length; i++) {
        const a = Number.isFinite(l[i]) ? l[i]! : 0
        const b = Number.isFinite(r[i]) ? r[i]! : 0
        const x = mono ? (a + b) * .5 : a
        const kx = kl(x), ky = kr ? kr(b) : 0
        powerK += kx * kx + ky * ky
        rawTrue = Math.max(rawTrue, left(x), right ? right(b) : 0)
        if (++frames !== length) continue
        emit.programme(frames, powerK, rawTrue)
        frames = powerK = rawTrue = 0
        advance()
      }
    }
  }
  const size = Math.max(1, Math.round(rate * plan.integration / 1000))
  // Two cascaded poles reach 99% of a step at the selected VU integration time.
  const vuRise = 1 - Math.exp(-6.63835 / size)
  const rise1 = 1 - Math.exp(-1 / (.0017 * rate)), rise2 = 1 - Math.exp(-1 / (.0028 * rate))
  const fall1 = 10 ** (-1 / (1.5 * rate)), fall2 = 10 ** (-1.2 / (2.8 * rate))
  function channel() {
    const meter: EarBlock = { min: Infinity, max: -Infinity, power: 0, sample: 0, truePeak: 0, ppm1: 0, ppm2: 0, rms: 0, vu: 0 }
    const window = new Float64Array(size), peak = oversampler()
    let pos = 0, sum = 0, nonzero = 0, mean = 0, vu = 0, fast = 0, slow = 0
    function sample(x: number) {
      const abs = Math.abs(x), power = x * x
      if (power) nonzero++
      if (window[pos]) nonzero--
      sum = nonzero ? sum + power - window[pos]! : 0
      window[pos] = power
      if (++pos === size) pos = 0
      mean += (abs - mean) * vuRise
      vu += (mean - vu) * vuRise
      fast = abs > fast ? fast + (abs - fast) * rise1 : fast * fall1
      slow = abs > slow ? slow + (abs - slow) * rise2 : slow * fall2
      meter.min = Math.min(x, meter.min)
      meter.max = Math.max(x, meter.max)
      meter.power += power
      meter.sample = Math.max(abs, meter.sample)
      meter.truePeak = Math.max(peak(x), meter.truePeak)
      meter.ppm1 = Math.max(fast, meter.ppm1)
      meter.ppm2 = Math.max(slow, meter.ppm2)
    }
    function finish() {
      meter.rms = Math.sqrt(Math.max(0, sum / size))
      meter.vu = vu * Math.PI / 2 // sine peak calibration
    }
    function clear() {
      meter.min = Infinity
      meter.max = -Infinity
      meter.sample = meter.truePeak = meter.power = meter.ppm1 = meter.ppm2 = 0
    }
    return { meter, sample, finish, clear }
  }
  // The matrix is fixed for this observer. A mono fold has one filter
  // history and one RMS window, but the display still receives two ears.
  const stereo = plan.matrix === 'L/R'
  const left = channel(), right = mono ? undefined : channel()
  const kWeight = plan.weight === 'K'
  const wl = kWeight ? undefined : cascade(plan.filters)
  const wr = kWeight || mono ? undefined : cascade(plan.filters)
  const reuse = (stereo || mono) && plan.weight === 'Flat'
  const rawL = reuse ? undefined : oversampler(), rawR = reuse || mono ? undefined : oversampler()
  const points = 1024
  const block: MeterBlock = { frames: 0, powerK: 0, rawPeak: 0, rawTrue: 0,
    ll: 0, rr: 0, lr: 0, ears: [left.meter, right?.meter ?? { ...left.meter }],
    scope: new Float32Array(2 * points), voice: new Float32Array(400) }
  let best = -1, column = -1, bin = 0, count = 0
  return (l: Float32Array, r: Float32Array) => {
    for (let i = 0; i < l.length; i++) {
      const a = Number.isFinite(l[i]) ? l[i]! : 0
      const b = Number.isFinite(r[i]) ? r[i]! : 0
      const x = mono ? (a + b) * .5 : a, y = mono ? x : b
      const kx = kl(x), ky = kr ? kr(y) : kx
      block.powerK += kx * kx + (mono ? 0 : ky * ky)
      if (rawL) {
        block.rawPeak = Math.max(block.rawPeak, Math.abs(x), Math.abs(y))
        block.rawTrue = Math.max(block.rawTrue, rawL(x), rawR ? rawR(y) : 0)
      }
      const u = wl ? wl(x) : kx
      const v = mono ? u : wr ? wr(y) : ky
      block.ll += u * u
      block.rr += v * v
      block.lr += u * v
      left.sample(stereo || mono ? u : (u + v) * .5 * plan.mid)
      right?.sample(stereo ? v : (u - v) * .5)
      // Keep both coordinates of the highest-energy point in each slice.
      const j = Math.floor(block.frames * points / length)
      if (column !== j) { best = -1; column = j }
      const energy = u * u + v * v
      if (energy > best) {
        block.scope[2 * j] = u
        block.scope[2 * j + 1] = v
        best = energy
      }
      // Mono 8 kHz subframes for the optional local voicing estimate.
      block.voice[bin] = block.voice[bin]! + (x + y) * .5
      count++
      block.frames++
      if (block.frames * 400 >= (bin + 1) * length) {
        block.voice[bin] = block.voice[bin]! / count
        count = 0
        bin++
      }
      if (block.frames !== length) continue
      left.finish()
      if (right) right.finish()
      else Object.assign(block.ears[1], left.meter)
      if (reuse) {
        block.rawPeak = Math.max(left.meter.sample, block.ears[1].sample)
        block.rawTrue = Math.max(left.meter.truePeak, block.ears[1].truePeak)
      }
      emit(block)
      left.clear()
      right?.clear()
      block.frames = block.powerK = block.rawPeak = block.rawTrue = block.ll = block.rr = block.lr = 0
      column = -1
      bin = 0
      block.voice.fill(0)
      if (length < points) block.scope.fill(0)
      advance()
    }
  }
}
