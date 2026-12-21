import type { HoleFrame } from './blkhole-design'

/** A wet stereo feedback delay network. Both the offline tests and the
 * worklet use this function verbatim. Each of the eight delay lines has a
 * separate return time, with an orthonormal matrix redistributing its energy.
 * Hold removes the drive and sets exactly unity feedback in both bands. */
export function holeKernel(rate: number, initial: HoleFrame) {
  const size = Math.ceil(rate * 16) + 1
  const preL = new Float32Array(size), preR = new Float32Array(size)
  const scaled = (n: number) => Math.round(n * rate / 48000) | 1
  const buffers = [1381, 1601, 1867, 2161, 2477, 2797, 3121, 3517].map(n => new Float32Array(scaled(n)))
  const indices = new Int32Array(8)
  const targetLow = new Float64Array(8), targetHigh = new Float64Array(8)
  const gainLow = new Float64Array(8), gainHigh = new Float64Array(8)
  const bass = new Float64Array(8), taps = new Float64Array(8)
  const tuneL = new Float32Array(Math.ceil(rate / 30)), tuneR = new Float32Array(tuneL.length)
  // Short signed all-pass sections supply density before the first return.
  function scatter(length: number, g: number) {
    let index = 0
    const line = new Float32Array(scaled(length))
    return (x: number) => {
      const out = line[index]! - x * g
      line[index] = x + out * g
      if (++index === line.length) index = 0
      return out
    }
  }
  const la = scatter(337, .68), lb = scatter(197, -.61), lc = scatter(83, .57)
  const ra = scatter(353, -.68), rb = scatter(227, .61), rc = scatter(107, -.57)
  const slew = 1 - Math.exp(-1 / (.022 * rate))
  const attack = 1 - Math.exp(-1 / (.002 * rate))
  const dc = 1 - Math.exp(-2 * Math.PI * 28 / rate)
  const glide = 1 / (.038 * rate)
  const low = 1 - Math.exp(-2 * Math.PI * 2100 / rate)
  const noteFall = Math.exp(-1 / (.105 * rate))
  const noteAttack = 1 - Math.exp(-1 / (.0018 * rate))
  const root = (n: number) => 440 * 2 ** ((n - 69) / 12)
  const samples = (s: HoleFrame) => Math.max(0, Math.min(size - 1, Math.round(rate * s.audioHolePre / 1000)))
  let settings = initial
  let pos = 0, delay = samples(initial), to = delay, blend = 1, requested = delay
  let resonator = 0, period = rate / root(initial.audioHoleRoot), desired = period
  let drive = 0, release = 0, speed = 0, duck = 0
  let width = 1, tone = 0, baseL = 0, baseR = 0, envelope = 0, angle = 0
  let strike = 0, amp = 0, phase = 0, step = 0
  let currentDrive = 0, balance = 1
  const meter = new Float32Array(4)
  function update(s: HoleFrame) {
    settings = s
    requested = samples(s)
    desired = rate / root(s.audioHoleRoot)
    const hold = s.audioHoleHold >= .5
    // Every return loses exactly its travel time's share of the
    // requested T60. Different path lengths cannot retune the decay.
    const k = hold ? 0 : -Math.log(1000) / (rate * Math.max(1, s.audioHoleDecay))
    const brightness = 2 ** (7 * (1 - s.audioHoleLight / 100))
    let energy = 0
    for (let i = 0; i < 8; i++) {
      const base = k * buffers[i]!.length
      targetLow[i] = Math.exp(base)
      targetHigh[i] = Math.exp(brightness * base)
      energy += 1 - targetLow[i]! ** 2
    }
    drive = Math.sqrt(energy / 8) * .53
    release = 1 - Math.exp(-1000 / (rate * Math.max(40, s.audioHoleRelease)))
    speed = 2 * Math.PI * .68 * (s.audioHoleSpin / 100) ** 2 / rate
    // A linear crossfade loses power between decorrelated signals.
    // Keep the dry wire & wet gain complementary for safe summation,
    // and compensate on the wet read *before* its soft ceiling. For
    // mix m, (1−m)² + (m·balance)² = 1. Bound the boost at 6 dB near
    // dry so low sends stay controllable, and never boost feedback.
    balance = Math.sqrt(2 / Math.max(.4, s.audioHoleMix / 100) - 1)
    // Reserve deep dips for the top of the dial. At the default Duck
    // a sustained 0.1 envelope costs ~1.3 dB. Full Duck still ducks
    // a loud (0.5) foreground by >24 dB with the specified recovery.
    duck = Math.expm1(3.5 * (s.audioHoleDuck / 100) ** 2)
  }
  update(initial)
  gainLow.set(targetLow)
  gainHigh.set(targetHigh)
  currentDrive = drive
  let currentBalance = balance
  // Long T60 means a deliberately slow build. Bring the first diffuse
  // reflections up alongside the late field. Trim only the reads, never
  // the feedback or Hold, so no extra energy returns to the delay lines.
  const earlyGain = .87, lateGain = .54
  let early = drive ? earlyGain : 0, duckDepth = duck
  tone = initial.audioHoleSing / 100
  width = initial.audioHoleWidth / 100
  function excite(semitones: number, level = 1) {
    if (settings.audioHoleHold >= .5 || !Number.isFinite(semitones)) return
    const pitch = Math.min(100, Math.max(24, settings.audioHoleRoot + semitones))
    step = 2 * Math.PI * Math.min(rate / 8, root(pitch)) / rate
    // A bounded single voice. Retrigger from its current phase and level.
    strike = .36 * Math.min(1, Math.max(0, level))
  }
  function read(line: Float32Array, offset: number) {
    let at = resonator - offset
    if (at < 0) at += line.length
    const i = at | 0
    return line[i]! + (at - i) * (line[i + 1 === line.length ? 0 : i + 1]! - line[i]!)
  }
  const limit = (x: number) => {
    const excess = Math.abs(x) - .45
    return excess <= 0 ? x : Math.sign(x) * (.45 + excess / (1 + 2 * excess))
  }
  function process(left: Float32Array | undefined, right: Float32Array | undefined,
    outL: Float32Array, outR: Float32Array) {
    // One rotation per render quantum. Complex multiplication advances
    // each intervening sample without a per-frame trigonometric call.
    const da = Math.cos(speed), db = Math.sin(speed)
    const smooth = 1 - Math.exp(-outL.length / (rate * .022))
    for (let j = 0; j < 8; j++) {
      gainLow[j] = gainLow[j]! + smooth * (targetLow[j]! - gainLow[j]!)
      gainHigh[j] = gainHigh[j]! + smooth * (targetHigh[j]! - gainHigh[j]!)
    }
    let cosine = Math.cos(angle), sine = Math.sin(angle)
    let peakL = 0, peakR = 0, reduction = 0
    for (let i = 0; i < outL.length; i++) {
      const x = left?.[i] ?? 0, y = right?.[i] ?? x
      const level = Math.max(Math.abs(x), Math.abs(y))
      envelope += (level - envelope) * (level > envelope ? attack : release)
      duckDepth += slew * (duck - duckDepth)
      const attenuate = 1 / (1 + duckDepth * envelope)
      reduction = Math.max(reduction, 1 - attenuate)
      baseL += dc * (x - baseL)
      baseR += dc * (y - baseR)
      preL[pos] = drive ? x - baseL : 0
      preR[pos] = drive ? y - baseR : 0
      if (blend >= 1 && requested !== delay) {
        to = requested
        blend = 0
      }
      const a = pos >= delay ? pos - delay : pos - delay + size
      let l = preL[a]!, r = preR[a]!
      if (blend < 1) {
        const b = pos >= to ? pos - to : pos - to + size
        l += blend * (preL[b]! - l)
        r += blend * (preR[b]! - r)
        blend += glide
        if (blend >= 1) delay = to
      }
      if (++pos === size) pos = 0
      if (strike || amp) {
        amp += (strike - amp) * noteAttack
        const bell = amp * (Math.sin(phase) + .4 * Math.sin(phase * 2) + .22 * Math.sin(phase * 3))
        l += bell
        r += .86 * bell
        phase += step
        if (phase > 2 * Math.PI) phase -= 2 * Math.PI
        strike *= noteFall
        if (amp < 1e-7 && strike < 1e-7) strike = amp = 0
      }
      period += slew * (desired - period)
      tone += slew * (settings.audioHoleSing / 100 - tone)
      const rootTap = read(tuneL, period), fifth = read(tuneR, period / 1.5)
      tuneL[resonator] = .97 * rootTap + .16 * l
      tuneR[resonator] = .97 * fifth + .16 * r
      if (++resonator === tuneL.length) resonator = 0
      l = lc(lb(la(l * (1 - .78 * tone) + tone * rootTap)))
      r = rc(rb(ra(r * (1 - .78 * tone) + tone * fifth)))
      currentDrive += slew * (drive - currentDrive)
      width += slew * (settings.audioHoleWidth / 100 - width)
      for (let j = 0; j < 8; j++) {
        const sample = buffers[j]![indices[j]!]!
        const filtered = bass[j]! + low * (sample - bass[j]!)
        bass[j] = filtered
        taps[j] = sample * gainHigh[j]! + filtered * (gainLow[j]! - gainHigh[j]!)
      }
      const a0 = taps[0]! + taps[1]!, a1 = taps[0]! - taps[1]!
      const a2 = taps[2]! + taps[3]!, a3 = taps[2]! - taps[3]!
      const a4 = taps[4]! + taps[5]!, a5 = taps[4]! - taps[5]!
      const a6 = taps[6]! + taps[7]!, a7 = taps[6]! - taps[7]!
      const b0 = a0 + a2, b1 = a1 + a3, b2 = a0 - a2, b3 = a1 - a3
      const b4 = a4 + a6, b5 = a5 + a7, b6 = a4 - a6, b7 = a5 - a7
      const norm = Math.SQRT1_2 / 2
      const sendL = l * currentDrive, sendR = r * currentDrive
      taps[0] = (b0 + b4) * norm + sendL
      taps[1] = (b1 + b5) * norm + sendR
      taps[2] = (b2 + b6) * norm - sendR
      taps[3] = (b3 + b7) * norm + sendL
      taps[4] = (b0 - b4) * norm - sendL
      taps[5] = (b1 - b5) * norm - sendR
      taps[6] = (b2 - b6) * norm + sendR
      taps[7] = (b3 - b7) * norm + sendL
      for (let j = 0; j < 8; j++) {
        const line = buffers[j]!, index = indices[j]!
        const v = taps[j]!
        line[index] = Math.abs(v) < 1e-22 ? 0 : limit(v)
        indices[j] = index + 1 === line.length ? 0 : index + 1
      }
      early += slew * ((drive ? earlyGain : 0) - early)
      const mid = (b1 - b5) * lateGain + early * (l + r) * .5
      const side = (((b2 + b6) * cosine + (b3 - b7) * sine) * lateGain + early * (l - r) * .5) * width
      currentBalance += slew * (balance - currentBalance)
      const gain = currentBalance * attenuate
      const outputL = limit((mid + side) * gain)
      const outputR = limit((mid - side) * gain)
      outL[i] = outputL
      outR[i] = outputR
      peakL = Math.max(peakL, Math.abs(outputL))
      peakR = Math.max(peakR, Math.abs(outputR))
      const c = cosine
      cosine = c * da - sine * db
      sine = c * db + sine * da
    }
    angle = (angle + speed * outL.length) % (2 * Math.PI)
    meter[0] = Math.max(peakL, meter[0]! * .98)
    meter[1] = Math.max(peakR, meter[1]! * .98)
    meter[2] = reduction
    meter[3] = angle
  }
  return { process, excite, update, meter }
}

declare const sampleRate: number
declare class AudioWorkletProcessor { readonly port: MessagePort }
type Options = { processorOptions: HoleFrame }
declare function registerProcessor(name: string, processor: new (options: Options) => AudioWorkletProcessor): void
function register(kernel: typeof holeKernel, name: string) {
  class Horizon extends AudioWorkletProcessor {
    private readonly dsp: ReturnType<typeof kernel>
    static get parameterDescriptors() {
      return [
        { name: 'strike', defaultValue: 0, automationRate: 'k-rate' },
        { name: 'level', defaultValue: 1, automationRate: 'k-rate', minValue: 0, maxValue: 1 },
      ]
    }
    private active = true
    private lastStrike = 0
    constructor({ processorOptions }: Options) {
      super()
      this.dsp = kernel(sampleRate, processorOptions)
      this.port.onmessage = (e: MessageEvent<'close' | 'read' | HoleFrame>) => {
        if (e.data === 'close') this.active = false
        else if (e.data === 'read') this.port.postMessage(this.dsp.meter)
        else this.dsp.update(e.data)
      }
    }
    process(input: Float32Array[][], output: [[Float32Array, Float32Array]], parameters: { strike: Float32Array; level: Float32Array }) {
      if (!this.active) return false
      const code = parameters.strike[0]!
      if (code && code !== this.lastStrike) {
        this.lastStrike = code
        this.dsp.excite(code % 32 - 1, parameters.level[0])
      }
      this.dsp.process(input[0]?.[0], input[0]?.[1], output[0][0], output[0][1])
      return true
    }
  }
  registerProcessor(name, Horizon)
}
export const holeProcessor = 'cascade-blkh0le'
export const holeSource = () => `(${register.toString()})(${holeKernel.toString()}, '${holeProcessor}')`
