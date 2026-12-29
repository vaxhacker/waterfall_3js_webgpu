import { fourier } from '@waterfallsim/sdk/audio/fourier'

export type IrState = { live: boolean; hold: boolean; freeze: boolean }
type Pair = [Float32Array, Float32Array]
declare const sampleRate: number
declare class AudioWorkletProcessor { readonly port: MessagePort }
declare function registerProcessor(name: string, processor: new () => AudioWorkletProcessor): void

// Input zero is the wet output. Input one is the local feed into both
// convolvers. Neither the dry bus nor another strip is a capture source.
function register(makeFFT: typeof fourier) {
  const size = 2048, hop = size / 2, mask = size - 1
  const fft = makeFFT(size)
  const window = Float64Array.from({ length: size }, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * i / size))
  const history = Math.round(sampleRate * .5)
  const pair = (n: number): Pair => [new Float32Array(n), new Float32Array(n)]
  class Processor extends AudioWorkletProcessor {
    private open = true
    private state: IrState = { live: false, hold: false, freeze: false }
    private input = pair(history)
    private cursor = 0
    private captured = false
    private wet = pair(size)
    private out = pair(size)
    private re = new Float64Array(size)
    private im = new Float64Array(size)
    private a = new Float64Array(size)
    private b = new Float64Array(size)
    private pos = 0
    private locked = false
    private mix = 0
    private seed = 3421

    constructor(options?: { processorOptions?: IrState }) {
      super()
      if (options?.processorOptions) this.state = options.processorOptions
      this.port.onmessage = ({ data }: MessageEvent<IrState | 'close'>) => {
        if (data === 'close') { this.open = false; return }
        if (!data.live || !this.state.live) {
          this.cursor = 0
          this.captured = false
        }
        this.state = data
      }
    }
    private capture() {
      const [l, r] = this.input
      let power = 0
      for (let i = 0; i < history; i++) power += l[i]! ** 2 + r[i]! ** 2
      // A pause leaves the previous response in place.
      if (power < 1e-9 * history) return
      this.captured = true
      this.port.postMessage(this.input)
    }

    private frame() {
      const { re, im, a, b, pos, out } = this
      if (!this.state.freeze && this.mix < .0001) {
        this.locked = false
        return
      }
      if (!this.locked) {
        let power = 0
        for (let i = 0; i < size; i++) {
          const j = (pos + i) & mask
          re[i] = this.wet[0][j]!
          im[i] = this.wet[1][j]!
          power += re[i]! ** 2 + im[i]! ** 2
        }
        if (power < 1e-12 * size) return
        fft(re, im)
        this.locked = true
        out[0].fill(0)
        out[1].fill(0)
      }
      // Both ears share a complex transform. Conjugate phase shifts for
      // opposite bins preserve the stereo relationship and bin magnitudes.
      re[0] = im[0] = re[hop] = im[hop] = 0
      for (let k = 1; k < hop; k++) {
        this.seed = Math.imul(this.seed, 1664525) + 1013904223 | 0
        const angle = this.seed * (1.2 / 2147483648)
        const sign = k & 1 ? -1 : 1
        const c = sign * Math.cos(angle), s = sign * Math.sin(angle)
        const j = size - k
        const x = re[k]!, y = re[j]!
        re[k] = c * x - s * im[k]!
        im[k] = c * im[k]! + s * x
        re[j] = c * y + s * im[j]!
        im[j] = c * im[j]! - s * y
      }
      a.set(re)
      b.set(im)
      fft(b, a)
      for (let i = 0; i < size; i++) {
        const j = (pos + i) & mask
        out[0][j] = out[0][j]! + a[i]! * window[i]! / size
        out[1][j] = out[1][j]! + b[i]! * window[i]! / size
      }
    }

    process(inputs: Float32Array[][], [output]: [Pair]) {
      if (!this.open) return false
      const { wet, out, input, state } = this
      for (let i = 0; i < output[0].length; i++) {
        if (state.live && (!state.hold || !this.captured)) {
          const l = inputs[1]?.[0]?.[i] ?? 0, r = inputs[1]?.[1]?.[i] ?? l
          input[0][this.cursor] = Number.isFinite(l) ? l : 0
          input[1][this.cursor] = Number.isFinite(r) ? r : 0
          if (++this.cursor === history) { this.capture(); this.cursor = 0 }
        }
        const j = this.pos
        if (!(j % hop)) this.frame()
        this.mix += (Number(this.locked && state.freeze) - this.mix) * .0018
        for (let ch = 0; ch < 2; ch++) {
          const sample = inputs[0]?.[ch]?.[i] ?? 0
          const x = Number.isFinite(sample) ? sample : 0
          wet[ch]![j] = x
          output[ch]![i] = x + this.mix * (out[ch]![j]! - x)
          out[ch]![j] = 0
        }
        this.pos = (j + 1) & mask
      }
      return true
    }
  }
  registerProcessor('cascade-ir-lab', Processor)
}
export const irSource = () => `(${register.toString()})(${fourier.toString()})`
