import type { Alignment, CassetteModel } from '@waterfallsim/studio/audio/cassette-model'
import type { TapeFrame } from '@waterfallsim/studio/audio/tape-frame'

// The whole factory is serialized into the AudioWorklet. Its inputs are immutable
// design tables. Each channel owns its own filters, magnetic history and noise.
export function cassetteKernel(
  rate: number,
  model: CassetteModel,
  insert: boolean,
  stripSeed: number,
  mastering: boolean,
  trace?: Float32Array,
) {
  const { latency } = model
  const curves = model.curves()
  const frame = {} as TapeFrame
  const dryL = new Float32Array(latency),
    dryR = new Float32Array(latency)
  const smooth = -Math.expm1(-1 / (0.012 * rate))
  // Host frame delay is the sum of the halfband lengths at their own rates.
  const magneticDelay = mastering ? 36 : 20
  let blend = 0,
    fade = 0
  const pi = Math.PI,
    tau = 2 * pi
  const pole = (hz: number) => 1 - Math.exp((-tau * hz) / rate)
  const clamp = (x: number, low: number, high: number) => Math.max(low, Math.min(high, x))
  type Values = Alignment['values']
  let p: Values, target: Alignment
  let ramp = 0,
    write = 0,
    stock = 0,
    seed = 0
  let fields: (keyof Values)[] = []
  const keys: (keyof Values)[] = []
  const choices = new Set<string>(model.choices)
  let adjustingHead = false
  const contact = new Float64Array(17)
  const changeTime = Math.ceil(rate * 0.025)
  const curve = new Float32Array(4097)
  function set(next: Alignment) {
    if (!target) {
      p = { ...next.values }
      fields = Object.keys(p) as (keyof Values)[]
      contact.set(next.contact)
      curve.set(curves[next.stock]!)
      stock = next.stock
    } else {
      if (ramp && stock !== target.stock) {
        const u = 1 - ramp / changeTime,
          to = curves[target.stock]!
        for (let i = 0; i < curve.length; i++) curve[i]! += (to[i]! - curve[i]!) * u
        stock = -1
      }
      // An automated trim should not interpolate sixty unrelated controls.
      keys.length = 0
      for (const field of fields) if (p[field] !== next.values[field]) keys.push(field)
      adjustingHead = contact.some((v, i) => v !== next.contact[i])
      ramp = changeTime
    }
    if (next.seed !== target?.seed) seed = Math.imul(next.seed, 48271) ^ stripSeed || 1
    target = next
  }
  function glide() {
    if (!ramp) return
    const u = 1 / ramp--
    for (let i = 0; i < keys.length; i++) {
      const key = keys[i]!
      p[key] += (target.values[key] - p[key]) * u
    }
    if (adjustingHead) for (let i = 0; i < 17; i++) contact[i] = contact[i]! + (target.contact[i]! - contact[i]!) * u
    // Change the transfer by crossfading its two evaluations. Copy the full
    // table only for an interrupted transition or at the end of the glide.
    if (!ramp && stock !== target.stock) {
      stock = target.stock
      curve.set(curves[stock]!)
    }
  }
  function random() {
    seed ^= seed << 13
    seed ^= seed >>> 17
    seed ^= seed << 5
    return (seed >>> 0) / 4294967296
  }

  // Normalized 16-tap Blackman-windowed sinc. Interpolate neighboring
  // phases so sub-sample flutter never degenerates into a stepped delay.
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
  function read(ring: Float32Array, offset: number) {
    const position = write - offset,
      index = Math.floor(position)
    const frac = (position - index) * phases
    const row = Math.floor(frac),
      u = frac - row
    let a = 0,
      b = 0
    for (let i = 0; i < 16; i++) {
      const v = ring[(index + i - 7) & 2047]!,
        j = row * 16 + i
      a += v * sinc[j]!
      b += v * sinc[j + 16]!
    }
    return a + (b - a) * u
  }

  // Nested polyphase halfbands, 4x or 8x in the nonlinear part only. The original
  // travels at unity. Filter the nonlinear residual on the way back.
  function twice(n: number, inner: (x: number) => number) {
    const taps = new Float64Array(n)
    let sum = 0,
      at = 0
    for (let i = 0; i < n; i++) {
      const d = 2 * i - n + 1,
        w = (pi * d) / n
      taps[i] = (2 * (0.42 + 0.5 * Math.cos(w) + 0.08 * Math.cos(2 * w)) * Math.sin((pi * d) / 2)) / (pi * d)
      sum += taps[i]!
    }
    for (let i = 0; i < n; i++) taps[i] = taps[i]! / sum
    const data = new Float64Array(32),
      odd = new Float64Array(32),
      even = new Float64Array(32)
    return (v: number) => {
      data[at] = v
      let half = 0
      for (let i = 0; i < n / 2; i++) half += taps[i]! * (data[(at - i) & 31]! + data[(at - n + 1 + i) & 31]!)
      even[at] = inner(data[(at - n / 2) & 31]!)
      odd[at] = inner(half)
      let total = even[(at - n / 2) & 31]!
      for (let i = 0; i < n / 2; i++) total += taps[i]! * (odd[(at - i - 1) & 31]! + odd[(at - n + i) & 31]!)
      at = (at + 1) & 31
      return total * 0.5
    }
  }
  const turnSize = Math.ceil(rate * 6.61) + 2
  const tone = pole(2400),
    hs = pole(400)
  const biasAttack = pole(65),
    biasDecay = pole(5),
    gateUp = pole(100)
  function channel(side: number) {
    const encode = model.compander(rate, false),
      decode = model.compander(rate, true)
    const tape = new Float32Array(2048),
      wrap = new Float32Array(turnSize)
    const head = new Float32Array(64),
      plain = new Float64Array(64)
    let pin = 0,
      flux = 0,
      prev = 0,
      eq = 0,
      tilt = 0,
      bias = 0
    let hissLow = 0,
      hissHigh = 0,
      grit = 0,
      foot = 0,
      gate = 0
    let dc = 0,
      z1 = 0,
      z2 = 0,
      t1 = 0,
      t2 = 0,
      replay = 0,
      muffle = 0
    const magnetic = (x: number) => {
      // A bounded play operator retains the last reversal. Underbias widens
      // its dead band. These are behavioural minor loops, not a bias oscillator.
      const knee = p.knee * (1 + p.hx * Math.min(0.78, bias * 0.65))
      pin = clamp(pin, x - 0.11 * knee, x + 0.11 * knee)
      const driven = x + p.memory * (pin - x)
      const mag = Math.max(0, Math.abs(driven) - p.under)
      const f = Math.min(4095.999, (256 * mag) / knee),
        i = Math.floor(f)
      let mapped = curve[i]! + (curve[i + 1]! - curve[i]!) * (f - i)
      if (stock !== target.stock) {
        const to = curves[target.stock]!
        mapped += (1 - ramp / changeTime) * (to[i]! + (to[i + 1]! - to[i]!) * (f - i) - mapped)
      }
      return Math.sign(driven) * knee * mapped - x
    }
    const nonlinear = mastering ? twice(28, twice(12, twice(8, magnetic))) : twice(16, twice(8, magnetic))
    function record(input: number, delay: number, indexInBlock: number, turn: number) {
      const source = (input * p.drive) / p.reference
      const x = encode(source, p.rec1, p.rec2, p.rec3)
      tilt += tone * (x - tilt)
      const colored = x + (p.colour - 1) * (x - tilt)
      const edge = colored - prev
      prev = colored
      const signal = (Math.abs(edge) * rate) / 48000
      bias += (signal - bias) * (signal > bias ? biasAttack : biasDecay)
      const field = colored + p.boost * edge
      plain[write & 63] = field
      const aligned = plain[(write - magneticDelay) & 63]!
      flux = aligned + nonlinear(field)
      if (trace && side < 0) {
        trace[2 * indexInBlock] = aligned
        trace[2 * indexInBlock + 1] = flux
      }
      eq = (flux + p.boost * eq) / (1 + p.boost)

      // Store a single, band-limited layer before adding any leakage. The
      // ghost cannot feed back into the next turn.
      foot += p.printPole * (eq - foot)
      const index = write % turnSize
      wrap[index] = foot
      const pos = index + turnSize - turn,
        floor = Math.floor(pos)
      const echo = wrap[floor % turnSize]! * (1 - (pos - floor)) + wrap[(floor + 1) % turnSize]! * (pos - floor)
      grit = (1 - p.grainPole) * grit + p.grainGain * (2 * random() - 1)
      const white = 2 * random() - 1
      hissLow += hs * (white - hissLow)
      hissHigh += p.ht * (white - hissLow - hissHigh)
      const active = Math.min(1, Math.abs(source) * 5000)
      gate += (active - gate) * (active > gate ? gateUp : p.gateDown)
      const bed = gate + (1 - gate) * p.continuous
      head[write & 63] = eq * (1 + p.grain * grit) + p.print * echo + p.hiss * hissHigh * p.rmsGain * bed
      const center = write - 16
      let value = contact[0]! * head[center & 63]!
      if (contact[0] !== 1)
        for (let i = 1; i <= 16; i++) value += contact[i]! * (head[(center + i) & 63]! + head[(center - i) & 63]!)
      tape[write & 2047] = value
      return read(tape, latency - magneticDelay - 16 + delay + side * p.skew)
    }

    function play(sample: number, lift: number, loss: number, hum: number) {
      muffle += tone * (sample - muffle)
      const damped = (sample + lift * (muffle - sample)) * loss
      dc += p.cut * (damped - dc)
      const dry = damped - dc
      const bump = p.bump0 * dry + z1
      z1 = p.bump1 * (dry - bump) + z2
      z2 = p.bump2 * dry - p.bump3 * bump
      const y = p.top0 * bump + t1
      t1 = 2 * p.top0 * bump - p.top1 * y + t2
      t2 = p.top0 * bump - p.top2 * y
      const filtered = y * p.eq0 + replay
      replay = y * p.eq1 + filtered * p.eq2
      const volts = filtered + hum * (gate + (1 - gate) * p.continuous)
      const out = (decode(volts * p.tracking, p.play1, p.play2, p.play3) * p.reference * p.trim) / p.tracking
      return Math.abs(out) <= 1.5 ? out : Math.sign(out) * (1.5 + 0.5 * Math.tanh(2 * (Math.abs(out) - 1.5)))
    }
    return { record, play }
  }

  const left = channel(-1),
    right = channel(1)
  let takeup = 0,
    supply = 1.7,
    capstan = 0,
    flutter = 0,
    hum = 0,
    slow = 0,
    fast = 0
  let drift = 0,
    rough = 0,
    remaining = 0,
    span = 0,
    side = 0,
    last = 0,
    lag = 0,
    elapsed = 0
  const factor = tau / rate,
    driftPole = pole(0.37)

  function process(s: TapeFrame, l: Float32Array, r: Float32Array, x: Float32Array, y: Float32Array) {
    const mix = s.Mix / 100
    if (!target) blend = mix
    let changed = false
    for (const key of model.keys) {
      const value = choices.has(key) ? Math.round(s[key]) : s[key]
      if (frame[key] !== value) {
        frame[key] = value
        changed = true
      }
    }
    if (changed) set(model.alignment(frame, rate))
    for (let i = 0; i < x.length; i++) {
      glide()
      const a = l[i]!,
        b = r[i]!
      const L = Number.isFinite(a) ? clamp(a, -32, 32) : 0,
        R = Number.isFinite(b) ? clamp(b, -32, 32) : 0
      // One stereo timebase. A sinusoidal fractional speed error of amplitude
      // e needs a delay of e*Fs/(2*pi*f), not a fixed depth in milliseconds.
      const speed = 47.625 * p.speed
      const pack = Math.min(1, p.pack + elapsed)
      const f1 = speed / Math.sqrt(121 + 504 * pack),
        f2 = speed / Math.sqrt(625 - 504 * pack)
      elapsed += p.speed / (rate * 1800)
      takeup += f1 / rate
      supply += f2 / rate
      capstan += factor * p.motorHz * p.speed
      flutter += factor * p.flutterHz * p.speed
      slow += factor * p.driftHz
      fast += factor * 2.72
      hum += factor * p.mains
      drift += driftPole * (2 * random() - 1 - drift)
      rough += p.roughPole * (2 * random() - 1 - rough)
      const reel = p.wow * ((p.balance * Math.sin(takeup)) / f1 + ((1 - p.balance) * Math.sin(supply)) / f2)
      const cap = (p.motor * (Math.sin(capstan) + 0.29 * Math.sin(fast))) / (tau * p.motorHz * p.speed)
      const trem =
        (p.flutter * (Math.sin(flutter + 0.5 * Math.sin(fast)) + 0.22 * Math.sin(2.37 * flutter))) /
        (tau * p.flutterHz * p.speed)
      const wander = p.wander * (0.002 * Math.sin(slow) + 0.00017 * Math.sin(fast + drift))
      const wrinkle = p.wrinkle * Math.max(0, Math.cos(takeup * 3)) ** 12
      const excursion = rate * (reel + cap + trem + wander + rough * p.scrape * 0.000023 + wrinkle * 0.00045)
      // Reserve both ends of the sinc reader even under severe abuse.
      const limit = latency - magneticDelay - 26 - Math.abs(p.skew)
      const delay = excursion / (1 + (excursion / limit) ** 4) ** 0.25
      lag += 0.01 * (delay - last - lag)
      last = delay
      const draw = random()
      if (remaining <= 0 && draw < p.probability) {
        remaining = span = Math.max(2, Math.round(p.length * (0.35 + random() * 1.3)))
        side = 2 * random() - 1
      }
      const dip = remaining > 0 ? p.depth * Math.sin((pi * remaining--) / span) ** 2 : 0
      const dl = dip * (1 - p.edge * Math.max(0, side)),
        dr = dip * (1 + p.edge * Math.min(0, side))
      // The adjacent wrap grows along with the actual take-up pack.
      const turn = (tau * rate) / f1
      const l0 = left.record(L + (R - L) * p.mono * 0.5, delay, i, turn)
      const r0 = right.record(R + (L - R) * p.mono * 0.5, delay, i, turn)
      const mains = p.hum * (Math.sin(hum) + p.buzz * (Math.sin(2 * hum) + 0.39 * Math.sin(3 * hum)))
      const xl = left.play(l0 + p.bleed * (r0 - l0), Math.min(1, dl * 1.5 + wrinkle), 1 - dl, mains)
      const xr = right.play(r0 + p.bleed * (l0 - r0), Math.min(1, dr * 1.5 + wrinkle * 0.6), 1 - dr, mains)
      const index = write % latency,
        dl0 = dryL[index]!,
        dr0 = dryR[index]!
      dryL[index] = L
      dryR[index] = R
      fade += smooth * (+(mix > 0) - fade)
      if (mix <= 0 && fade < 1e-6) fade = 0
      if (mix > 0) blend += smooth * (mix - blend)
      const mono = Math.max(p.mono, p.check) * 0.5
      const wet = (insert ? blend : 1) * (1 - p.source)
      // Inserts add only the correction to the host's direct signal.
      // Blend against the aligned source and return to direct at zero.
      x[i] = fade * (dl0 + wet * (xl + mono * (xr - xl) - dl0) - (insert ? L : 0))
      y[i] = fade * (dr0 + wet * (xr + mono * (xl - xr) - dr0) - (insert ? R : 0))
      write++
    }
  }
  return {
    process,
    mastering,
    get winding() {
      return Math.min(1, p.pack + elapsed)
    },
    get lag() {
      return lag
    },
  }
}
