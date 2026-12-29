import { peakInterpolator } from '@waterfallsim/studio/audio/true-peak'

export const pcmCurves = {
  None: 'Round only', TPDF: 'Flat TPDF',
  A: 'A · Gentle', B: 'B · Balanced', C: 'C · Deep',
  D: 'D · Low mids', E: 'E · Presence', F: 'F · Wide',
}
export type PcmCurve = keyof typeof pcmCurves
export type PcmBits = 12 | 16 | 20 | 24
export interface PcmSettings {
  bits: PcmBits
  curve: PcmCurve
  depth: number // 0–1 scales error feedback alone. Dither stays at two steps peak-to-peak.
  autoBlack: boolean
}

/** Original weighting profiles. Fit the monic FIR noise transfer that minimizes
 * weighted output power at this rate. A–C vary the strength of a broad
 * midrange sensitivity model. D–F also weight the energy collected over
 * widening auditory bands, with three different regions of interest. */
export function pcmFeedback(rate: number, curve: PcmCurve, depth: number) {
  if (curve === 'None' || curve === 'TPDF' || depth === 0) return new Float64Array()
  const profiles = {
    A: [3, .15, 3200, 1.55], B: [5, .045, 3200, 1.55], C: [7, .01, 3200, 1.55],
    D: [5, .04, 1200, 1.3], E: [5, .03, 3900, .95], F: [7, .02, 2650, 1.75],
  } as const
  const [order, floor, center, width] = profiles[curve]
  const r = new Float64Array(order + 1)
  const bins = 512
  for (let i = 0; i < bins; i++) {
    const omega = Math.PI * (i + .5) / bins
    const hz = rate * omega / (2 * Math.PI)
    const x = Math.log2(hz / center) / width
    const band = curve === 'D' || curve === 'E' || curve === 'F' ? (229 + hz) / (229 + center) : 1
    const w = floor + Math.exp(-.5 * x * x) * band / (1 + (hz / 12500) ** 6)
    for (let j = 0; j <= order; j++) r[j] = r[j]! + w * Math.cos(j * omega)
  }
  // Levinson recursion on the cosine moments. The positive floor penalizes
  // throwing too much noise into less heavily weighted regions.
  const a = new Float64Array(order + 1)
  a[0] = 1
  let power = r[0]!
  for (let i = 1; i <= order; i++) {
    let cross = 0
    for (let j = 0; j < i; j++) cross += a[j]! * r[i - j]!
    const reflection = -cross / power
    const prev = a.slice()
    for (let j = 1; j <= i; j++) a[j] = prev[j]! + reflection * prev[i - j]!
    power *= 1 - reflection * reflection
  }
  return a.slice(1).map(tap => depth * tap)
}

// Comparison depths are left-aligned in a 16/24-bit container. WAVEFORMATEXTENSIBLE
// describes the valid bits so the file still plays at its original level.
function waveHeader(rate: number, bits: PcmBits, frames: number) {
  const bytes = Math.ceil(bits / 8), size = frames * 2 * bytes
  const extended = bits !== bytes * 8
  const header = new Uint8Array(extended ? 68 : 44)
  const view = new DataView(header.buffer)
  const short = (at: number, n: number) => view.setUint16(at, n, true)
  const long = (at: number, n: number) => view.setUint32(at, n, true)
  const tag = (at: number, text: string) => {
    for (let i = 0; i < text.length; i++) header[at + i] = text.charCodeAt(i)
  }
  tag(0, 'RIFF')
  long(4, header.length - 8 + size)
  tag(8, 'WAVEfmt ')
  long(16, extended ? 40 : 16)
  short(20, extended ? 0xfffe : 1)
  short(22, 2)
  long(24, rate)
  long(28, rate * 2 * bytes)
  short(32, 2 * bytes)
  short(34, 8 * bytes)
  if (extended) {
    short(36, 22)
    short(38, bits)
    long(40, 3) // front left, front right
    header.set([1, 0, 0, 0, 0, 0, 16, 0, 128, 0, 0, 170, 0, 56, 155, 113], 44)
  }
  tag(header.length - 8, 'data')
  long(header.length - 4, size)
  return header
}

/** One stereo stream at the final sample rate. Keep the returned blocks in
 * order and prepend finish() to them. Never send these codes back to the mix. */
export function createPcmMaster(rate: number, settings: PcmSettings, seed = 0x4752574d) {
  const { bits, curve, depth, autoBlack } = settings
  if (!Number.isInteger(rate) || rate < 8000 || rate > 384000 || ![12, 16, 20, 24].includes(bits) ||
      !Object.hasOwn(pcmCurves, curve) || !(depth >= 0 && depth <= 1)) throw RangeError('Invalid PCM format')
  const scale = 2 ** (bits - 1), bytes = Math.ceil(bits / 8), padding = bytes * 8 - bits
  const taps = pcmFeedback(rate, curve, depth)
  const bank = peakInterpolator(), readL = bank.channel(), readR = bank.channel()
  const meter = { frames: 0, clipped: 0, invalid: 0, peak: 0, truePeak: 0 }
  const hang = Math.round(rate * .02)
  let done = false
  function channel(salt: number) {
    const history = new Float64Array(taps.length)
    let idle = hang, state = (seed ^ salt) || 1
    function draw() {
      state ^= state << 13
      state ^= state >>> 17
      state ^= state << 5
      return (state >>> 0) / 4294967296
    }
    return (x: number) => {
      if (!Number.isFinite(x)) {
        meter.invalid++
        history.fill(0)
        return 0
      }
      // Preserve crossings and quiet tails. Gate only sustained digital zero.
      if (autoBlack) {
        if (x !== 0) idle = 0
        else if (idle >= hang) return 0
        else if (++idle === hang) {
          history.fill(0)
          return 0
        }
      }
      let target = x * scale
      for (let j = 0; j < taps.length; j++) target += taps[j]! * history[j]!
      const code = Math.round(target + (curve === 'None' ? 0 : draw() - draw()))
      if (code < -scale || code >= scale) {
        meter.clipped++
        history.fill(0) // never feed overload error into the next sample
        return code < 0 ? -scale : scale - 1
      }
      if (taps.length) {
        for (let j = taps.length - 1; j > 0; j--) history[j] = history[j - 1]!
        history[0] = code - target
      }
      return code
    }
  }
  const quantL = channel(0x13579bdf), quantR = channel(0x2468ace0)
  function measure(l: number, r: number) {
    meter.peak = Math.max(meter.peak, Math.abs(l), Math.abs(r))
    meter.truePeak = Math.max(meter.truePeak, readL(l), readR(r))
  }
  function write(left: Float32Array, right = left) {
    if (done || left.length !== right.length || (meter.frames + left.length) * 2 * bytes > 0xffffffff - 60)
      throw RangeError('Invalid WAV block')
    const block = new Uint8Array(left.length * 2 * bytes)
    let pos = 0
    function store(value: number) {
      const word = value << padding
      block[pos++] = word
      block[pos++] = word >> 8
      if (bytes === 3) block[pos++] = word >> 16
    }
    for (let i = 0; i < left.length; i++) {
      const l = quantL(left[i]!), r = quantR(right[i]!)
      measure(l / scale, r / scale)
      store(l)
      store(r)
    }
    meter.frames += left.length
    return block
  }
  function finish() {
    if (!done) for (let i = 0; i < bank.taps; i++) measure(0, 0)
    done = true
    return waveHeader(rate, bits, meter.frames)
  }
  return { meter, write, finish }
}

export const pcmTapName = 'cascade-master-pcm'

// A zero-output tap only copies samples. Transfer a bounded number of chunks
// to the host for quantization, so the real-time graph never waits on a file.
export function pcmTapSource() {
  return `
    registerProcessor('${pcmTapName}', class extends AudioWorkletProcessor {
      constructor({processorOptions}) {
        super()
        this.remaining = processorOptions.frames
        this.size = 4096
        this.at = 0
        this.left = new Float32Array(this.size)
        this.right = new Float32Array(this.size)
        this.port.onmessage = ({data}) => {
          if (data === 'stop' && this.remaining) this.flush(true)
          if (data === 'close') this.remaining = 0
        }
      }
      flush(done) {
        const {left, right, at} = this
        this.port.postMessage({left, right, at, done}, [left.buffer, right.buffer])
        if (done) this.remaining = 0
        else {
          this.at = 0
          this.left = new Float32Array(this.size)
          this.right = new Float32Array(this.size)
        }
      }
      process([input]) {
        if (!this.remaining) return false
        const left = input?.[0], right = input?.[1] ?? left
        if (!left && this.lastFrame === undefined) return true
        const count = Math.min(this.remaining, left?.length ?? (currentFrame - this.lastFrame))
        this.lastFrame = currentFrame
        for (let i = 0; i < count; i++) {
          this.left[this.at] = left?.[i] ?? 0
          this.right[this.at++] = right?.[i] ?? 0
          this.remaining--
          if (this.at === this.size || !this.remaining) this.flush(!this.remaining)
        }
        return this.remaining > 0
      }
    })`
}
