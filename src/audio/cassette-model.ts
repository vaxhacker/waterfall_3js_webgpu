import type { TapeFrame } from '@waterfallsim/studio/audio/tape-frame'

// Keep all coefficients inside one function so the isolated audio worker
// and the offline sweep use exactly the same model.
export function cassetteModel() {
  // Family fits, not measured copies of individual machines. Speed errors are
  // peak component amplitudes in percent, not a weighted flutter specification.
  const decks = [
    { name: 'Reference', high: 22500, low: 15, bump: 0.35, wow: 0.021, capstan: 0.018, flutter: 0.012, bleed: -46 },
    { name: 'Hi-fi', high: 18700, low: 24, bump: 1.1, wow: 0.075, capstan: 0.052, flutter: 0.045, bleed: -38 },
    { name: 'Twin well', high: 14900, low: 36, bump: 1.7, wow: 0.16, capstan: 0.13, flutter: 0.09, bleed: -31 },
    { name: 'Four track', high: 16000, low: 31, bump: 1.45, wow: 0.095, capstan: 0.061, flutter: 0.04, bleed: -37 },
    { name: 'Personal', high: 13700, low: 49, bump: 2.3, wow: 0.23, capstan: 0.17, flutter: 0.13, bleed: -28 },
    { name: 'Pocket mono', high: 6300, low: 190, bump: 2.9, wow: 0.31, capstan: 0.21, flutter: 0.19, bleed: 0 },
  ]

  // 400 Hz third harmonic at 3%, high-frequency saturation output at 10 kHz,
  // approximate idle noise relative to operating level and replay EQ in µs.
  const stocks = [
    { name: 'I · Ferric', shape: 2.991, knee: 7.05, sol: -1.5, noise: -49.6, high: 15800, eq: 120, color: '#e1853c' },
    {
      name: 'I · Super ferric',
      shape: 3.565,
      knee: 8.67,
      sol: -1.4,
      noise: -48.7,
      high: 17100,
      eq: 120,
      color: '#d74936',
    },
    { name: 'II · Chrome', shape: 1.348, knee: 12.7, sol: -6.5, noise: -55.7, high: 18000, eq: 70, color: '#309aa0' },
    { name: 'II · Cobalt', shape: 2.65, knee: 9.57, sol: -3.4, noise: -54.8, high: 18900, eq: 70, color: '#3f80bf' },
    { name: 'IV · Metal', shape: 2.018, knee: 14.81, sol: 0.4, noise: -52.8, high: 20700, eq: 70, color: '#8079b6' },
    {
      name: 'II · Premium',
      shape: 2.727,
      knee: 11.19,
      sol: -2.5,
      noise: -54.4,
      high: 19800,
      eq: 70,
      color: '#279375',
    },
    { name: 'I · Economy', shape: 2.4, knee: 4.8, sol: -9, noise: -45, high: 11900, eq: 120, color: '#ae9857' },
  ]
  // Recalculate only when a cassette control moves.
  const gain = (db: number) => 10 ** (db / 20)
  const tau = 2 * Math.PI
  const latency = 512
  const velocity = (p: TapeFrame) => 47.625 * 2 ** (Math.round(p.ShellSpeed) - 1)
  const replay = (p: TapeFrame) =>
    Math.round(p.ShellEq) ? (Math.round(p.ShellEq) === 1 ? 120 : 70) : stocks[Math.round(p.ShellStock)]!.eq
  const wrapTime = (p: TapeFrame) => (tau * Math.sqrt(121 + 5.04 * p.ShellPack)) / velocity(p)

  // Samples of the recording characteristic x/(1+|x|^p)^(1/p). The exponent
  // and knee fit the 1% and 3% third harmonic levels at 400 Hz together.
  let bank: Float32Array[] | undefined
  const curves = () =>
    (bank ??= stocks.map(({ shape }) =>
      Float32Array.from({ length: 4097 }, (_, i) => {
        const x = i / 256
        return x / (1 + x ** shape) ** (1 / shape)
      }),
    ))

  // Shared Blackman-windowed delay interpolator. Normalize the rounded
  // samples by the unrounded sum, as in the original channel implementation.
  const pi = Math.PI
  const phases = 256
  const sinc = new Float32Array(16 * (phases + 1))
  for (let n = 0; n <= phases; n++) {
    let sum = 0
    for (let i = 0; i < 16; i++) {
      const t = pi * (i - 7 - n / phases)
      const v = t ? (Math.sin(t) / t) * (0.42 + 0.5 * Math.cos(t / 8) + 0.08 * Math.cos(t / 4)) : 1
      sinc[n * 16 + i] = v
      sum += v
    }
    for (let j = n * 16; j < n * 16 + 16; j++) sinc[j] = sinc[j]! / sum
  }

  // Both oversampling rates use the same eight-tap innermost halfband.
  function halfband(n: number) {
    const taps = new Float64Array(n)
    let sum = 0
    for (let i = 0; i < n; i++) {
      const d = 2 * i - n + 1,
        w = (pi * d) / n
      taps[i] = (2 * (0.42 + 0.5 * Math.cos(w) + 0.08 * Math.cos(2 * w)) * Math.sin((pi * d) / 2)) / (pi * d)
      sum += taps[i]!
    }
    for (let i = 0; i < n; i++) taps[i] = taps[i]! / sum
    return taps
  }
  const taps: Readonly<Record<number, Float64Array>> = {
    8: halfband(8),
    12: halfband(12),
    16: halfband(16),
    28: halfband(28),
  }

  const basis = new Float64Array(65 * 17)
  for (let k = 0; k <= 64; k++) {
    const w = (Math.PI * k) / 64
    for (let i = 0; i < 17; i++) basis[k * 17 + i] = Math.cos(i * w)
  }

  // Even FIR for *extra* head loss. Spatial averaging across the selected width of tape
  // and Wallace spacing loss. Calibrated gap losses are already in the deck response.
  function headLoss(rate: number, v: number, slope: number, lift: number, width: number, gap: number) {
    const taps = new Float64Array(17)
    if (!slope && !lift && !gap) {
      taps[0] = 1
      return taps
    }
    for (let k = 0; k <= 64; k++) {
      const waves = (k * rate) / (128 * v)
      const a = Math.PI * width * slope * waves
      const g = (Math.PI * gap * waves) / 1000
      const magnitude = (g ? Math.sin(g) / g : 1) * (a ? Math.sin(a) / a : 1) * Math.exp((-tau * waves * lift) / 1000)
      for (let i = 0; i < taps.length; i++)
        taps[i] = taps[i]! + (magnitude * basis[k * 17 + i]! * (k === 0 || k === 64 ? 0.5 : 1)) / 64
    }
    return taps
  }

  // Each deck remembers one immutable target. Interrupted glides still
  // need the preceding target, so never refill its coefficients in place.
  function newAligner() {
    let hz: number, speed: number, angle: number, clearance: number, trackWidth: number, aperture: number
    let last: ReturnType<typeof headLoss> | undefined
    const contact: typeof headLoss = (rate, v, slope, lift, width, gap) => {
      if (
        last && hz === rate && speed === v && angle === slope &&
        clearance === lift && trackWidth === width && aperture === gap
      ) return last
      hz = rate
      speed = v
      angle = slope
      clearance = lift
      trackWidth = width
      aperture = gap
      last = headLoss(rate, v, slope, lift, width, gap)
      return last
    }
    return (p: TapeFrame, rate: number) => align(p, rate, contact)
  }
  const alignment = newAligner()

  function align(p: TapeFrame, rate: number, contact: typeof headLoss) {
    const deck = Math.round(p.Machine) - 7,
      stock = Math.round(p.ShellStock)
    const d = decks[deck]!,
      s = stocks[stock]!
    const reference = Math.SQRT2 * gain(p.Reference)
    const ht = 1 - Math.exp((-tau * p.ShellHissHz) / rate),
      grain = 1 - Math.exp((-tau * p.ShellGrainHz) / rate)
    const v = velocity(p),
      speed = v / 47.625
    const bias = p.Bias / 100
    const slope = Math.tan((p.Azimuth * Math.PI) / 10800)
    const track = (p.ShellPitch * slope * rate) / v
    const colour = gain(-4.5 * bias)
    const eq = replay(p)
    const t = 2 * rate * eq * 1e-6
    const r = 2 * rate * s.eq * 1e-6
    const peak = Math.sqrt(gain((d.bump * p.ShellBass) / 100))
    const w = (tau * p.ShellBumpHz * speed) / rate
    const a = Math.sin(w) / 1.9,
      b = 1 + a / peak
    const top = Math.min(
      (p.ShellBandwidth / 100) * Math.min(s.high * speed ** 0.68, d.high * (deck === 3 && speed === 1 ? 0.78 : 1)),
      rate * 0.46,
    )
    const k = Math.tan((Math.PI * top) / rate)
    const scale = 1 / (1 + Math.SQRT2 * k + k * k)
    const ceiling = s.knee + p.ShellCeiling - 3.5 * bias * bias
    // Complementary record/replay first differences. At saturation a symmetrically
    // limited sine approaches 4/pi times peak. Match its 10 kHz fundamental.
    const emphasis = Math.max(
      1,
      gain(ceiling + 2.1 - s.sol - p.ShellSol + 2.5 * Math.max(0, bias) - 4 * (p.ShellSpeed - 1)),
    )
    const high = Math.sin((Math.PI * Math.min(10000, 0.4 * rate)) / rate)
    const boost = (Math.sqrt(1 + (emphasis ** 2 - 1) / (high * high)) - 1) / 2
    const drive = gain(p.Record)
    const nr = p.ShellDecode ? p.ShellDecode - 1 : p.ShellEncode
    return {
      seed: p.ShellSeed,
      stock,
      contact: contact(rate, v, slope, p.ShellLift, p.ShellWidth, p.ShellGap),
      values: {
        reference,
        ht,
        grainPole: grain,
        grainGain: Math.sqrt(3 * grain * (2 - grain)),
        rmsGain: Math.sqrt((3 * (2 - ht)) / ht),
        printPole: 1 - Math.exp((-tau * p.ShellPrintHz) / rate),
        gateDown: 1 - Math.exp(-1000 / (rate * p.ShellRelease)),
        roughPole: 1 - Math.exp((-tau * p.ShellScrapeHz) / rate),
        buzz: p.ShellBuzz / 100,
        edge: p.ShellEdge / 100,
        motorHz: p.ShellMotorHz,
        flutterHz: p.ShellFlutterHz,
        driftHz: p.ShellDriftHz,
        balance: p.ShellWowBalance / 100,
        check: +(p.ShellMonitor === 1),
        source: +(p.ShellMonitor === 2),
        drive,
        trim: gain(p.Trim),
        // The share of the record gain that replay takes back.
        link: p.ShellLink / 100,
        knee: gain(ceiling) / Math.sqrt(1 + 4 * boost * (1 + boost) * Math.sin((Math.PI * 400) / rate) ** 2),
        boost,
        colour,
        hx: p.ShellHx / 100,
        memory: p.ShellMemory * 0.001 + Math.max(0, -bias) * 0.15,
        under: Math.max(0, -bias) ** 2 * 0.024,
        rec1: +(p.ShellEncode === 1),
        rec2: +(p.ShellEncode === 2),
        rec3: +(p.ShellEncode === 3),
        play1: +(nr === 1),
        play2: +(nr === 2),
        play3: +(nr === 3),
        tracking: gain(p.ShellTracking),
        // The common 3180 µs pole cancels. The replay zero belongs in
        // the numerator, so a Type II tape at 120 µs sounds brighter.
        eq0: (1 + t) / (1 + r),
        eq1: (1 - t) / (1 + r),
        eq2: (r - 1) / (1 + r),
        cut: 1 - Math.exp((-tau * d.low) / rate),
        bump0: (1 + a * peak) / b,
        bump1: (-2 * Math.cos(w)) / b,
        bump2: (1 - a * peak) / b,
        bump3: (1 - a / peak) / b,
        top0: k * k * scale,
        top1: 2 * (k * k - 1) * scale,
        top2: (1 - Math.SQRT2 * k + k * k) * scale,
        bleed: deck === 5 ? 0.5 : (gain(d.bleed) * p.ShellLeak) / 100,
        mono: +(deck === 5),
        skew: track / 2,
        speed,
        pack: p.ShellPack / 100,
        wow: (d.wow * p.ShellWow) / 10000,
        motor: (d.capstan * p.ShellMotor) / 10000,
        flutter: (d.flutter * p.ShellFlutter) / 10000,
        wander: p.ShellWander / 100,
        scrape: p.ShellScrape / 100,
        hiss: p.ShellBed ? gain(s.noise + p.ShellHiss) / Math.SQRT2 : 0,
        continuous: +(p.ShellBed === 2),
        hum: p.ShellMains ? gain(p.ShellHum) / reference : 0,
        mains: p.ShellMains === 1 ? 50 : 60,
        grain: 0.00032 * p.ShellModNoise,
        depth: p.ShellDepth / 100,
        probability: p.ShellDrop / (60 * rate),
        length: (rate * p.ShellLength) / 1000,
        wrinkle: p.ShellWrinkle / 100,
        print: p.ShellPrint === -80 ? 0 : gain(p.ShellPrint),
      },
    }
  }

  function compander(rate: number, decode: boolean) {
    const pi = Math.PI
    const pole = (hz: number) => 1 - Math.exp((-tau * hz) / rate)
    const clamp = (x: number, low: number, high: number) => Math.max(low, Math.min(high, x))
    // A sliding high-pass in a parallel correction path. Solve the decoder's
    // audio loop at the current sample, before updating the slow detector.
    // In the second HF 20 stage the direct path has a 50/70 µs shelf.
    function slide(decode: boolean, hz: number, threshold: number, shelf = false) {
      const g = Math.tan((pi * hz) / rate)
      const up = pole(hz === 375 ? 318 : 159),
        down = pole(hz === 375 ? 3.18 : 1.59)
      const base = shelf ? (1 + rate * 0.0001) / (1 + rate * 0.00014) : 1
      const b = shelf ? (1 - rate * 0.0001) / (1 + rate * 0.00014) : 0
      const a = shelf ? (1 - rate * 0.00014) / (1 + rate * 0.00014) : 0
      const limit = hz === 1500 ? 0.24 : shelf ? 0.107 : 0.34
      // A shelf on the detector keeps midrange signals from closing both
      // stages too early. Calibrated against the CXA1330S encoder table.
      const filter = Math.tan((pi * 4000) / rate),
        weightPole = filter / (1 + filter)
      let state = 0,
        envelope = 0,
        history = 0,
        weight = 0
      return (v: number) => {
        const d = 1 + g * (1 + Math.max(0, envelope / threshold - 1) ** 2)
        const k = (Math.sqrt(10) - 1) / d
        const dry = decode ? (v - history) / base : v
        const side = clamp((k * (dry - state)) / (decode ? 1 + k / base : 1), -limit, limit)
        const x = decode ? dry - side / base : v
        const main = base * x + history
        history = b * x - a * main
        const h = (x - state) / d
        state += 2 * (d - 1) * h
        let level = Math.abs(h)
        if (hz === 375) {
          const low = weight + weightPole * (h - weight)
          weight = 2 * low - weight
          level = Math.abs(h - 0.84 * low)
        }
        envelope += (level - envelope) * (level > envelope ? up : down)
        return decode ? x : main + side
      }
    }

    const single = slide(decode, 1500, 0.01)
    const high = slide(decode, 375, 0.006),
      low = slide(decode, 375, 0.00189737, true)
    // Damped 20 kHz rejection ahead of both stages, its inverse after replay.
    const w = tau * Math.min(20000 / rate, 0.44)
    const alpha = Math.sin(w) * 0.5,
      beta = alpha * 0.25119
    const den = 1 + (decode ? beta : alpha)
    const b0 = (1 + (decode ? alpha : beta)) / den,
      b1 = (-2 * Math.cos(w)) / den
    const b2 = (1 - (decode ? alpha : beta)) / den,
      a2 = (1 - (decode ? beta : alpha)) / den
    let m1 = 0,
      m2 = 0,
      power = 0
    function skew(x: number) {
      const y = b0 * x + m1
      m1 = b1 * (x - y) + m2
      m2 = b2 * x - a2 * y
      return y
    }
    const attack = pole(70),
      release = pole(8.7952)
    return (v: number, one: number, two: number, wide: number) => {
      let sum = v * (1 - one - two - wide)
      if (one) sum += one * single(v)
      if (two) sum += two * (decode ? skew(high(low(v))) : low(high(skew(v))))
      if (wide) {
        // Follow the encoded voltage on both sides. Keep gain bounded at
        // silence and suppress isolated startup overshoot in the encoder.
        const level = clamp(Math.sqrt(1.266 * power), 0.025, 8)
        const y = decode ? v * level : clamp(v / level, -4, 4)
        const coded = decode ? v : y
        const delta = coded * coded - power
        power += delta * (delta > 0 ? attack : release)
        sum += wide * y
      }
      return sum
    }
  }
  const keys = [
    'Machine',
    'Azimuth',
    'Record',
    'Trim',
    'Bias',
    'Reference',
    'ShellStock',
    'ShellSpeed',
    'ShellEncode',
    'ShellDecode',
    'ShellEq',
    'ShellTracking',
    'ShellLink',
    'ShellHx',
    'ShellMemory',
    'ShellBass',
    'ShellLift',
    'ShellLeak',
    'ShellWow',
    'ShellMotor',
    'ShellFlutter',
    'ShellWander',
    'ShellScrape',
    'ShellPack',
    'ShellHiss',
    'ShellBed',
    'ShellModNoise',
    'ShellMains',
    'ShellHum',
    'ShellDrop',
    'ShellDepth',
    'ShellLength',
    'ShellWrinkle',
    'ShellPrint',
    'ShellSeed',
    'ShellCeiling',
    'ShellSol',
    'ShellWidth',
    'ShellPitch',
    'ShellGap',
    'ShellBumpHz',
    'ShellBandwidth',
    'ShellMotorHz',
    'ShellFlutterHz',
    'ShellWowBalance',
    'ShellDriftHz',
    'ShellScrapeHz',
    'ShellHissHz',
    'ShellGrainHz',
    'ShellRelease',
    'ShellBuzz',
    'ShellPrintHz',
    'ShellEdge',
    'ShellMonitor',
  ] as const
  const choices = [
    'ShellStock',
    'ShellEncode',
    'ShellDecode',
    'ShellEq',
    'ShellMains',
    'ShellMonitor',
    'ShellBed',
    'ShellSpeed',
    'ShellSeed',
    'Machine',
  ] as const
  return {
    compander, decks, stocks, alignment, newAligner, curves, sinc, taps, keys, choices, velocity, replay, wrapTime, latency,
  }
}
export type CassetteModel = ReturnType<typeof cassetteModel>
export type Alignment = ReturnType<CassetteModel['alignment']>
