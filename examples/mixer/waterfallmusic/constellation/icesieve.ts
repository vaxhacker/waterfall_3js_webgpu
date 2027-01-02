import {
  fourier,
  fourierNode,
  prepareFourier,
  separate,
  workletFourier,
} from '@waterfallsim/sdk/audio/fourier'
import { audioModule } from '@waterfallsim/sdk/audio/module'
import { processorLost } from '@waterfallmusic/sdk/constellation/voices'
import type { Dial, Module, Patch, Processor } from '@waterfallmusic/sdk/constellation/types'

export const windows = [256, 512, 1024, 2048, 4096] as const
export const pins = [1, 2, 3, 4, 5] as const
export const characters = ['Cream', 'Crush', 'Fold'] as const
const dials: Dial[] = [
  { key: 'amount', label: 'Amount', min: 0, max: 100, step: 1, value: 96, unit: '%' },
  { key: 'pitch', label: 'Transpose', min: -24, max: 24, step: 1, value: 0, unit: ' st' },
  { key: 'shift', label: 'Bin shift', min: -32, max: 32, step: 1, value: 0, unit: ' bins' },
  { key: 'drive', label: 'Character', min: 0, max: 100, step: 1, value: 30, unit: '%' },
  { key: 'trim', label: 'Input', min: -18, max: 18, step: 1, value: 3, unit: ' dB' },
  { key: 'size', label: 'FFT size', min: 0, max: 4, step: 1, value: 2, hidden: true },
  { key: 'threshold', label: 'Threshold', min: -96, max: 0, step: 1, value: -56, hidden: true },
  { key: 'delta', label: 'Delta', min: 0, max: 1, step: 1, value: 0, hidden: true },
  { key: 'shape', label: 'Wave shape', min: 0, max: 2, step: 1, value: 0, hidden: true },
  { key: 'post', label: 'After gate', min: 0, max: 1, step: 1, value: 1, hidden: true },
  { key: 'seed', label: 'Texture', min: 0, max: 65535, step: 1, value: 23, hidden: true },
  { key: 'focus', label: 'Envelope', min: 0, max: 5, step: 1, value: 2, hidden: true },
  ...[0, ...pins].flatMap((i): Dial[] => [
    {
      key: 'attack' + i,
      label: 'Attack ' + i,
      min: 0,
      max: 500,
      step: 1,
      value: [14, 72, 4, 165, 12, 36][i]!,
      hidden: true,
    },
    {
      key: 'release' + i,
      label: 'Release ' + i,
      min: 0,
      max: 1500,
      step: 1,
      value: [97, 440, 214, 18, 620, 38][i]!,
      hidden: true,
    },
  ]),
  ...pins.map(i => ({
    key: 'bin' + i,
    label: 'Bin ' + i,
    min: 1,
    max: 2047,
    step: 1,
    value: [5, 10, 19, 35, 73][i - 1]!,
    hidden: true,
  })),
]

const defaults: Patch = Object.fromEntries(dials.map(d => [d.key, d.value]))

/** Preserve approximate frequencies across FFT sizes. Reserve a distinct bin for each envelope. */
export function resizeBins(p: Patch, size: number): Patch {
  const n = windows[size]!,
    last = n / 2 - 1,
    ratio = n / windows[p.size!]!
  const used = new Set<number>()
  const next: Patch = { size }
  for (const id of pins) {
    const key = 'bin' + id
    const bin = Math.max(1, Math.min(last, Math.round(p[key]! * ratio)))
    let k = bin
    for (let d = 1; used.has(k); d++) {
      if (bin + d <= last && !used.has(bin + d)) k = bin + d
      else if (bin - d >= 1) k = bin - d
    }
    used.add(k)
    next[key] = k
  }
  return next
}

export function moveBin(p: Patch, bin: number): Patch {
  if (!p.focus || !Number.isFinite(bin)) return {}
  const key = 'bin' + p.focus
  const k = Math.max(1, Math.min(windows[p.size!]! / 2 - 1, Math.round(bin)))
  const other = pins.find(i => p['bin' + i] === k)
  return other ? { [key]: k, ['bin' + other]: p[key]! } : { [key]: k }
}

/** One press makes a complete, repeatable recipe. Keep the window, trim and listening mode. */
export function randomTexture(p: Patch): Patch {
  const seed = (p.seed! * 25173 + 13849) & 65535
  let state = seed
  const pick = (length: number) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return Math.floor((state * length) / 4294967296)
  }
  const patch: Patch = {
    seed,
    shape: pick(3),
    post: pick(2),
    drive: 23 + pick(65),
    threshold: -69 + pick(24),
    pitch: [-12, -7, -5, 0, 3, 5, 7, 12][pick(8)]!,
    shift: pick(9) - 3,
    amount: 78 + pick(23),
  }
  for (const i of [0, ...pins]) {
    patch['attack' + i] = pick(i ? 310 : 54)
    patch['release' + i] = 12 + pick(i ? 1190 : 380)
  }
  return patch
}

export function icePlan(p: Patch) {
  const bins = resizeBins(p, p.size!)
  return {
    size: windows[p.size!]!,
    neutral: !p.amount && !p.pitch && !p.shift && !p.delta,
    threshold: 10 ** (p.threshold! / 20),
    amount: p.amount! / 100,
    trim: 10 ** (p.trim! / 20),
    delta: !!p.delta,
    ratio: 2 ** (p.pitch! / 12),
    shift: p.shift!,
    post: !!p.post,
    shape: p.shape!,
    drive: p.drive! / 100,
    envelopes: [0, ...pins].map(i => ({
      bin: bins['bin' + i] ?? 0,
      attack: p['attack' + i]!,
      release: p['release' + i]!,
    })),
  }
}

type Plan = ReturnType<typeof icePlan>

/** Shared by the spectral preview and the processor. A soft knee spans about 12 dB. */
export function opening(amplitudeRatio: number) {
  const x = Math.min(1, Math.max(0, (amplitudeRatio - 0.5) / 1.5))
  return x * x * (3 - 2 * x)
}

/** Self-contained for audio thread serialization. Each instance owns its frame and phase history. */
export function iceKernel(
  rate: number,
  initial: Plan,
  fft: typeof fourier,
  split: typeof separate,
  knee: typeof opening,
) {
  const tau = 2 * Math.PI
  function bank(start: Plan) {
    const { size } = start
    const half = size / 2,
      hop = size / 4,
      mask = size - 1
    const window = Float64Array.from({ length: size }, (_, i) => 0.5 - 0.5 * Math.cos((tau * i) / size))
    const transform = fft(size),
      re = new Float64Array(size),
      im = new Float64Array(size)
    const left = new Float32Array(size),
      right = new Float32Array(size)
    const wetL = new Float32Array(size),
      wetR = new Float32Array(size)
    const bins = new Float32Array(4 * (half + 1)),
      last = new Float32Array(bins.length)
    const envelope = new Float64Array(half),
      turn = new Float64Array(half)
    const attack = new Float64Array(half),
      release = new Float64Array(half)
    let ptr = 0,
      remaining = 0,
      p = start,
      scale = 0
    const step = (ms: number) => (ms ? 1 - Math.exp((-1000 * hop) / (rate * ms)) : 1)
    function update(next: Plan) {
      p = next
      scale = 4 / (size * p.threshold)
      for (const e of p.envelopes) {
        if (!e.bin) {
          attack.fill(step(e.attack))
          release.fill(step(e.release))
        } else {
          attack[e.bin] = step(e.attack)
          release[e.bin] = step(e.release)
        }
      }
    }
    update(start)
    function color(x: number) {
      if (!p.drive) return x
      const u = x * (1 + 12 * p.drive)
      const y = p.shape === 0 ? Math.tanh(u) : p.shape === 1 ? Math.max(-1, Math.min(1, u)) : Math.sin(u)
      return x + p.drive * (y / (1 + 2 * p.drive) - x)
    }
    // Pack the two ears into one inverse transform. No negative or ultrasonic targets wrap.
    function add(k: number, a: number, b: number, c: number, d: number, gain: number) {
      if (k <= 0 || k >= half) return
      re[k] = re[k]! + (a - d) * gain
      im[k] = im[k]! + (b + c) * gain
      re[size - k] = re[size - k]! + (a + d) * gain
      im[size - k] = im[size - k]! + (c - b) * gain
    }
    // Estimate instantaneous frequency from the stereo phase advance, relative
    // to this bin's expected quarter-window hop. Rotate both ears together.
    function advance(k: number, a: number, b: number, c: number, d: number) {
      let offset = p.shift
      if (p.ratio !== 1) {
        const i = k * 4
        const x = last[i]!,
          y = last[i + 1]!,
          z = last[i + 2]!,
          w = last[i + 3]!
        const delta = Math.atan2(b * x - a * y + d * z - c * w, a * x + b * y + c * z + d * w)
        const residual = delta / tau - (k % 4) / 4
        offset += (k + 4 * (residual - Math.round(residual))) * (p.ratio - 1)
      }
      turn[k] = (turn[k]! + (offset * tau) / 4) % tau
      return offset
    }
    // A transform pair used to land on the same audio block. Keep all
    // analysis, gate and pitch decisions at the end of the input window.
    // The inverse only needs the finished spectrum and the write pointer.
    // Each bank owns both, including while another size is fading in.
    let pending = false
    function frame() {
      if (!remaining) {
        // The entire input window is empty. Keep the same release and pitch
        // phase as a zero spectrum, leaving earlier overlaps to play out.
        for (let k = 1; k < half; k++) {
          const old = envelope[k]!
          const target = knee(0)
          envelope[k] = old + (target - old) * (target > old ? attack[k]! : release[k]!)
          if (!p.shift && p.ratio === 1) turn[k] = 0
          else advance(k, 0, 0, 0, 0)
        }
        last.fill(0)
        return
      }
      for (let i = 0; i < size; i++) {
        const at = (ptr + i) & mask
        re[i] = left[at]! * window[i]!
        im[i] = right[at]! * window[i]!
      }
      transform(re, im)
      split(re, im, bins, 0, 1)
      re.fill(0)
      im.fill(0)
      // DC and Nyquist are their own conjugates. The adjacent bass bins need both.
      if (p.neutral) {
        re[0] = bins[0]!
        im[0] = bins[2]!
        re[half] = bins[half * 4]!
        im[half] = bins[half * 4 + 2]!
      }
      for (let k = 1; k < half; k++) {
        const i = k * 4
        const a = bins[i]!,
          b = bins[i + 1]!,
          c = bins[i + 2]!,
          d = bins[i + 3]!
        const level = Math.sqrt(Math.max(a * a + b * b, c * c + d * d))
        const target = knee(level * scale)
        const old = envelope[k]!
        const gain = old + (target - old) * (target > old ? attack[k]! : release[k]!)
        envelope[k] = gain
        const removed = (1 - gain) * p.amount
        const pass = p.delta ? removed : 1 - removed
        if (!p.shift && p.ratio === 1) {
          turn[k] = 0
          add(k, a, b, c, d, pass)
          continue
        }
        const offset = advance(k, a, b, c, d)
        const phase = turn[k]!
        const j = Math.floor(offset),
          mix = offset - j
        // Phase is measured at the centre of the Hann window. Adjacent output
        // bins have opposite signs there, so interpolation needs alternating signs.
        const sign = j & 1 ? -pass : pass
        const cos = Math.cos(phase) * sign,
          sin = Math.sin(phase) * sign
        const u = a * cos - b * sin,
          v = a * sin + b * cos
        const r = c * cos - d * sin,
          s = c * sin + d * cos
        add(k + j, u, v, r, s, 1 - mix)
        if (mix) add(k + j + 1, u, v, r, s, -mix)
      }
      last.set(bins)
      pending = true
    }
    function synthesize() {
      pending = false
      transform(im, re)
      // The four overlapping squared Hann windows sum to 3/2.
      for (let i = 0; i < size; i++) {
        const at = (ptr + i) & mask,
          weight = (window[i]! * 2) / (3 * size)
        wetL[at] = wetL[at]! + re[i]! * weight
        wetR[at] = wetR[at]! + im[i]! * weight
      }
    }
    const unit = {
      size,
      l: 0,
      r: 0,
      update,
      run(l: number, r: number) {
        // The pointer still names the first sample of the new overlap.
        // Finish before reading it, even for a hop inside a larger call.
        // With 128-frame blocks the inverse moves to the next block at
        // the normal window sizes, without another sample of latency.
        if (pending) synthesize()
        // Signed zero can change atan2 in the pitch estimator.
        if (!Object.is(l, 0) || !Object.is(r, 0)) remaining = size
        else if (remaining) remaining--
        left[ptr] = p.post ? l * p.trim : color(l * p.trim)
        right[ptr] = p.post ? r * p.trim : color(r * p.trim)
        unit.l = p.post ? color(wetL[ptr]!) : wetL[ptr]!
        unit.r = p.post ? color(wetR[ptr]!) : wetR[ptr]!
        wetL[ptr] = wetR[ptr] = 0
        ptr = (ptr + 1) & mask
        if (!(ptr % hop)) frame()
      },
    }
    return unit
  }
  let live = bank(initial),
    incoming: typeof live | undefined,
    elapsed = 0
  let started = false
  const fade = Math.max(1, Math.round(rate * 0.012))
  function update(plan: Plan) {
    if (live.size === plan.size) {
      incoming = undefined
      live.update(plan)
    } else if (!started) live = bank(plan)
    else if (incoming?.size === plan.size) incoming.update(plan)
    else {
      incoming = bank(plan)
      elapsed = 0
    }
  }
  function limit(x: number) {
    const level = Math.abs(x)
    return level <= 0.8 ? x : Math.sign(x) * (0.8 + 0.2 * Math.tanh((level - 0.8) * 5))
  }
  function process(
    l: Float32Array | undefined,
    r: Float32Array | undefined,
    outL: Float32Array,
    outR: Float32Array,
  ) {
    started = true
    for (let i = 0; i < outL.length; i++) {
      // One invalid value can otherwise persist in the envelope and
      // phase history after the offending input has left both windows.
      const inputL = l?.[i] ?? 0,
        inputR = r?.[i] ?? inputL
      const a = Number.isFinite(inputL) ? inputL : 0,
        b = Number.isFinite(inputR) ? inputR : 0
      live.run(a, b)
      let x = live.l,
        y = live.r
      if (incoming) {
        incoming.run(a, b)
        // A full frame of history first, then crossfade to the new latency.
        const mix = Math.max(0, (++elapsed - incoming.size) / fade)
        x += (incoming.l - x) * mix
        y += (incoming.r - y) * mix
        if (mix >= 1) {
          live = incoming
          incoming = undefined
        }
      }
      outL[i] = limit(x)
      outR[i] = limit(y)
    }
  }
  return { update, process }
}

export function iceSource() {
  return `
    const make = ${iceKernel.toString()}
    const fft = ${fourier.toString()}
    const selectFFT = (${workletFourier.toString()})(fft)
    const split = ${separate.toString()}
    const knee = ${opening.toString()}
    registerProcessor('wf-icesieve', class extends AudioWorkletProcessor {
      constructor(options) {
        super()
        const { fourierModule, ...plan } = options.processorOptions
        this.dsp = make(sampleRate, plan, selectFFT(fourierModule), split, knee)
        this.port.onmessage = ({ data }) => {
          if (data) this.dsp.update(data)
          else this.dsp = null
        }
      }
      process(ins, outs) {
        if (!this.dsp) return false
        this.dsp.process(ins[0][0], ins[0][1], outs[0][0], outs[0][1])
        return true
      }
    })`
}

const install = audioModule(iceSource)

function create(ctx: BaseAudioContext, output: AudioNode): Processor {
  const input = ctx.createGain()
  let plan = icePlan(defaults),
    current = defaults
  let node: AudioWorkletNode | undefined
  let post: ((p: Plan) => void) | undefined
  let closed = false
  const ready = Promise.all([install(ctx), prepareFourier()]).then(() => {
    if (closed) return
    const worklet = fourierNode(ctx, 'wf-icesieve', {
      outputChannelCount: [2],
      processorOptions: plan,
    })
    worklet.onprocessorerror = () => processorLost(ctx, device.title, output)
    input.connect(worklet)
    worklet.connect(output)
    post = next => worklet.port.postMessage(next)
    node = worklet
  })
  return {
    input,
    ready,
    update(p) {
      if (closed || dials.every(d => p[d.key] === current[d.key])) return
      current = { ...p }
      plan = icePlan(p)
      post?.(plan)
    },
    pulse() {
      /* Continuous audio determines all envelope timing. */
    },
    close() {
      closed = true
      input.disconnect()
      if (node) {
        node.port.postMessage(null)
        node.port.close()
      }
      node?.disconnect()
      post = undefined
      node = undefined
    },
  }
}

export const device: Module = {
  id: 'icesieve',
  title: 'Ice Sieve Fizz',
  kind: 'effect',
  bufferFrames: 512,
  latency: p => windows[p.size!]!,
  accent: '#86eeff',
  dials,
  create,
  help: 'A stereo spectral gate brings ringing tones above the hiss. Delta isolates the rejected sound.',
  presets: [
    { name: 'Club soda', patch: { ...defaults } },
    {
      name: 'Peach frost',
      patch: {
        ...defaults,
        ...resizeBins(defaults, 4),
        pitch: 12,
        shift: 1,
        drive: 56,
        shape: 2,
        post: 0,
        threshold: -48,
        amount: 100,
        attack0: 46,
        release0: 310,
        focus: 3,
        attack3: 9,
        release3: 774,
        seed: 58,
      },
    },
    {
      name: 'Root float',
      patch: {
        ...defaults,
        ...resizeBins(defaults, 1),
        pitch: -7,
        shift: 2,
        drive: 68,
        shape: 1,
        post: 1,
        threshold: -63,
        amount: 87,
        attack0: 2,
        release0: 46,
        focus: 1,
        attack1: 216,
        release1: 48,
        seed: 907,
      },
    },
  ],
}
