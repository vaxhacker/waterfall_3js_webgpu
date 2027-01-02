import { fourier, fourierNode, prepareFourier, workletFourier } from '@waterfallsim/sdk/audio/fourier'
import { audioModule } from '@waterfallsim/sdk/audio/module'
import { held, preparedSample, sampleDial } from '@waterfallmusic/sdk/constellation/legowelt'
import type { Dial, Module, Patch, Processor } from '@waterfallmusic/sdk/constellation/types'
import { processorLoad, processorPort } from '@waterfallmusic/sdk/constellation/voices'

export const colors = ['White', 'Pink', 'Brown']
const dials: Dial[] = [
  sampleDial('sourceCard', 'Source', held(0)),
  { key: 'sample', label: 'Sample share', min: 0, max: 100, step: 1, value: 42, unit: '%' },
  { key: 'filter', label: 'Filter', min: 80, max: 5000, step: 1, value: 1850, unit: ' Hz' },
  { key: 'dust', label: 'Dust', min: 0, max: 100, step: 1, value: 38, unit: '%' },
  { key: 'shift', label: 'Shift', min: -24, max: 24, step: 1, value: 7, unit: ' st' },
  { key: 'stasis', label: 'Stasis', min: 10, max: 1000, step: 1, value: 320, unit: ' ms' },
  { key: 'space', label: 'Space', min: 0, max: 100, step: 1, value: 81, unit: '%' },
  { key: 'size', label: 'Size', min: 0, max: 100, step: 1, value: 67, unit: '%' },
  { key: 'blend', label: 'Blend', min: 0, max: 100, step: 1, value: 57, unit: '%' },
  { key: 'gain', label: 'Gain', min: 0, max: 2, step: 0.01, value: 1, unit: '×' },
  { key: 'color', label: 'Noise color', min: 0, max: 2, step: 1, value: 1, hidden: true, choices: colors },
  { key: 'seed', label: 'Noise seed', min: 1, max: 999, step: 1, value: 53, hidden: true },
]

export const device: Module = {
  id: 'fogparlor',
  title: 'Fog Parlor',
  kind: 'instrument',
  accent: '#81e3d4',
  help: 'A filtered noise and sample drone feeds a second, pitch-shifted layer through a stereo room.',
  patterns: true,
  tone: dials.filter(d => !d.hidden).map(d => d.key),
  dials,
  presets: [
    { name: 'Milk glass', patch: {} },
    {
      name: 'Railway arch',
      patch: {
        sourceCard: held(4),
        sample: 72,
        filter: 950,
        dust: 20,
        shift: -12,
        stasis: 780,
        space: 95,
        size: 92,
        blend: 72,
        color: 2,
        seed: 317,
      },
    },
    {
      name: 'Mica rain',
      patch: {
        sourceCard: held(2),
        sample: 15,
        filter: 4030,
        dust: 90,
        shift: 16,
        stasis: 38,
        space: 90,
        size: 29,
        blend: 85,
        color: 0,
        gain: 1.2,
        seed: 171,
      },
    },
    {
      name: 'Low cloud',
      patch: {
        sourceCard: held(6),
        sample: 0,
        filter: 650,
        dust: 6,
        shift: -5,
        stasis: 960,
        space: 72,
        size: 85,
        blend: 35,
        color: 1,
        seed: 802,
      },
    },
  ],
  create: createFog,
}

type Card = { signal: Float32Array; rate: number; root?: number }
type Settings = { patch: Patch; root: number; tempo: number; card?: Card }

/** Identical DSP for the audio thread and the offline host. The transform and
 * sample table are supplied by the caller so each rack has its own history. */
export function fogKernel(rate: number, fft: typeof fourier) {
  const n = rate > 64000 ? 2048 : 1024
  const half = n / 2,
    hop = n / 4
  const tau = 2 * Math.PI
  const transform = fft(n)
  const win = Float64Array.from({ length: n }, (_, i) => 0.5 - 0.5 * Math.cos((tau * i) / n))
  const input = new Float32Array(n),
    overlap = new Float32Array(n)
  const re = new Float64Array(n),
    im = new Float64Array(n)
  const prev = new Float64Array(half),
    phase = new Float64Array(half)
  // Bins shifted above Nyquist still need their previous phase if the
  // player later pitches down. Keep the raw pair there (real in prev)
  // and pay for atan2 only once those bins come back into range.
  const skippedImag = new Float64Array(half)
  let previousLimit = half,
    limit = half
  const envelope = new Float64Array(half + 1),
    power = new Float64Array(half)
  const weighted = new Float64Array(half),
    average = new Float64Array(half)
  const smooth = -Math.expm1(-1 / (rate * 0.009))
  let shift = 1,
    blur = 1,
    cursor = 0

  const radius = Math.max(3, Math.round((260 * n) / rate))
  const level = (i: number) => {
    const lo = Math.max(1, i - radius),
      hi = Math.min(half, i + radius + 1)
    return (envelope[hi]! - envelope[lo]!) / (hi - lo)
  }

  // Move each partial by its instantaneous frequency. Estimate the broad
  // spectral envelope at both ends to keep the fine peaks moving inside it.
  function spectrum() {
    for (let i = 0; i < n; i++) re[i] = input[i]! * win[i]!
    im.fill(0)
    transform(re, im)
    power.fill(0)
    weighted.fill(0)
    for (let i = 1; i < half; i++) {
      envelope[i + 1] = envelope[i]! + re[i]! ** 2 + im[i]! ** 2
    }
    for (let i = previousLimit; i < limit; i++) prev[i] = Math.atan2(skippedImag[i]!, prev[i]!)
    for (let i = limit; i < half; i++) {
      prev[i] = re[i]!
      skippedImag[i] = im[i]!
    }
    previousLimit = limit
    for (let i = 1; i < limit; i++) {
      const now = Math.atan2(im[i]!, re[i]!)
      const turns = (now - prev[i]!) / tau - i / 4
      prev[i] = now
      const bin = shift * (i + 4 * (turns - Math.round(turns)))
      if (bin <= 0 || bin >= half - 1) continue
      const position = Math.max(1, bin)
      const first = Math.floor(position)
      const correction = (level(first) + 1e-8) / (level(i) + 1e-8)
      const energy = (re[i]! ** 2 + im[i]! ** 2) * Math.max(0.09, Math.min(9, correction))
      // Position is at least one. Its fractional part is an exact
      // multiple of 2^-52, so this split has the same two rounded
      // weights as measuring the distance from each bin separately.
      const fraction = position - first
      const lower = energy * (1 - fraction)
      const upper = energy * fraction
      power[first] = power[first]! + lower
      weighted[first] = weighted[first]! + lower * bin
      power[first + 1] = power[first + 1]! + upper
      weighted[first + 1] = weighted[first + 1]! + upper * bin
    }
    re[0] = im[0] = re[half] = im[half] = 0
    for (let k = 1; k < half; k++) {
      const energy = power[k]!
      const bin = energy > 1e-12 ? weighted[k]! / energy : k
      const turns = phase[k]! + bin / 4
      phase[k] = turns - Math.floor(turns)
      average[k] = average[k]! + (energy - average[k]!) * blur
      const mag = Math.sqrt(average[k]!)
      re[k] = re[n - k] = mag * Math.cos(tau * phase[k]!)
      // Conjugate the synthesis frame to use the forward FFT for inversion.
      im[k] = -mag * Math.sin(tau * phase[k]!)
      im[n - k] = -im[k]!
    }
    transform(re, im)
    for (let i = 0; i < n; i++) {
      overlap[i] = overlap[i]! + (re[i]! * win[i]!) / (1.5 * n)
    }
  }

  // Four trapezoidal one-poles. Solve the instantaneous feedback term before
  // updating the integrators, so the two paths split at exactly the same sample.
  const pole = new Float64Array(4)
  let cutoff = 0,
    targetCutoff = 0,
    dc = 0
  const dcStep = -Math.expm1((-tau * 16) / rate)
  // The denominator stays fixed once smoothing has settled. Retain the
  // original power operation on every actual change, including automation.
  let lastCutoff = 0,
    denominator = 1
  function ladder(value: number) {
    cutoff += (targetCutoff - cutoff) * smooth
    const g = cutoff
    if (g !== lastCutoff) {
      lastCutoff = g
      denominator = 1 + 0.8 * g ** 4
    }
    const memory = (1 - g) * (pole[3]! + g * (pole[2]! + g * (pole[1]! + g * pole[0]!)))
    let x = (1.8 * value - 0.8 * memory) / denominator
    for (let j = 0; j < 4; j++) {
      const delta = g * (x - pole[j]!)
      x = pole[j]! + delta
      pole[j] = x + delta
    }
    dc += dcStep * (x - dc)
    return x - dc
  }

  // Overlap the two ends of a card. Switching cards fades through the old
  // head rather than moving a running read pointer to an unrelated waveform.
  function head(card: Card) {
    const data = card.signal
    const length = data.length
    const frequency = card.root === undefined ? 110 : 440 * 2 ** ((card.root - 69) / 12)
    const increment = (card.rate / rate) * (110 / frequency)
    const edge = Math.min(Math.floor(length / 4), Math.round(0.022 * card.rate))
    let at = 0
    const read = (x: number) => {
      const i = Math.floor(x)
      const a = data[i]!
      return a + (data[(i + 1) % length]! - a) * (x - i)
    }
    return (speed: number) => {
      const fade = at - (length - edge)
      let value = read(at)
      if (fade >= 0 && edge) value += ((read(fade) - value) * fade) / edge
      at += speed * increment
      if (at >= length) at = edge + ((at - length) % (length - edge))
      return value
    }
  }
  let current: ReturnType<typeof head> | undefined, old: ReturnType<typeof head> | undefined
  let fade = 1,
    speed = 1,
    targetSpeed = 1
  let share = 0,
    targetShare = 0,
    color = 1,
    targetColor = 1
  let random = 1,
    seed = 0,
    pinkA = 0,
    pinkB = 0,
    brown = 0
  const slow = -Math.expm1((-tau * 45) / rate)
  const medium = -Math.expm1((-tau * 410) / rate)
  const fast = -Math.expm1((-tau * 3400) / rate)
  const noiseScale = Math.sqrt(rate / 48000)
  function draw() {
    random = (Math.imul(random, 1664525) + 1013904223) >>> 0
    return random / 4294967296
  }
  function source() {
    const white = draw() * 2 - 1
    pinkA += medium * (white - pinkA)
    pinkB += fast * (white - pinkB)
    brown += slow * (white - brown)
    const pink = (0.12 * white + 0.43 * pinkB + 1.25 * pinkA + 5.1 * brown) * noiseScale
    color += (targetColor - color) * smooth
    const noise =
      color <= 1 ? white + color * (pink - white) : pink + (color - 1) * (brown * 11 * noiseScale - pink)
    speed += smooth * (targetSpeed - speed)
    share += smooth * (targetShare - share)
    let sample = current?.(speed) ?? 0
    if (old) {
      sample = sample * fade + old(speed) * (1 - fade)
      fade += 1 / (rate * 0.02)
      if (fade >= 1) old = undefined
    }
    return ladder(0.43 * noise * (1 - share) + sample * share)
  }

  // Four unequal delay lines and an orthogonal reflection matrix. The feedback
  // is strictly below unity, and only delayed samples reach the stereo return.
  const lines = [0.0297, 0.0371, 0.0437, 0.0531].map(t => new Float32Array(Math.ceil(t * rate) + 2))
  const heads = new Uint32Array(4),
    damped = new Float64Array(4)
  let size = 0,
    targetSize = 0,
    send = 0,
    targetSend = 0
  let wetL = 0,
    wetR = 0
  function room(value: number) {
    size += (targetSize - size) * smooth
    send += (targetSend - send) * smooth
    const reflection = 0.42 + 0.505 * size
    const damping = 0.68 - 0.26 * size
    let sum = 0
    for (let j = 0; j < 4; j++) {
      const line = lines[j]!
      const offset = heads[j]! + line.length - (line.length - 2) * (0.35 + 0.65 * size)
      const i = Math.floor(offset)
      const x = line[i % line.length]!
      const sample = x + (line[(i + 1) % line.length]! - x) * (offset - i)
      const y = damped[j]! + damping * (sample - damped[j]!)
      damped[j] = y
      sum += y
    }
    for (let j = 0; j < 4; j++) {
      const line = lines[j]!
      const echo = reflection * (damped[j]! - sum * 0.5)
      const x = value * send * (j === 2 ? -1 : 1) + echo
      line[heads[j]!] = Math.abs(x) < 1e-10 ? 0 : x
      heads[j] = (heads[j]! + 1) % line.length
    }
    // Each side has one line of its own and shares the other two.
    wetL = 0.55 * (damped[1]! + damped[2]! + damped[3]!)
    wetR = 0.55 * (damped[0]! + damped[2]! + damped[3]!)
  }

  let probability = 0,
    dust = 0,
    blend = 0,
    targetBlend = 0,
    gain = 0,
    targetGain = 0
  let started = false
  function update({ patch: p, root, tempo, card }: Settings) {
    if (card) {
      old = current
      current = head(card)
      fade = 0
    }
    if (seed !== p.seed) {
      seed = p.seed!
      random = seed
    }
    targetSpeed = Math.max(0.125, Math.min(4, root / 110))
    targetShare = p.sample! / 100
    targetColor = p.color!
    const g = Math.tan(Math.PI * Math.min(0.4, p.filter! / rate))
    targetCutoff = g / (1 + g)
    dust = p.dust! / 100
    probability = ((1 + 30 * dust) * tempo) / (60 * rate)
    shift = 2 ** (p.shift! / 12)
    // Rounding the phase residual can lower the estimate by at most two
    // bins. Keep one extra bin at the boundary for floating-point ties.
    limit = shift > 1 ? Math.min(half, 3 + Math.ceil((half - 1) / shift)) : half
    blur = -Math.expm1((-1000 * hop) / (rate * p.stasis!))
    targetSize = p.size! / 100
    targetSend = p.space! / 100
    targetBlend = p.blend! / 100
    targetGain = p.gain!
    if (!started) {
      started = true
      size = targetSize
      send = targetSend
      blend = targetBlend
      cutoff = targetCutoff
      share = targetShare
      speed = targetSpeed
      color = targetColor
    }
  }
  // Keep the 0–2× trim linear even on a dense, resonant return.
  function output(value: number) {
    const x = 0.24 * value
    const excess = Math.abs(x) - 0.35
    return gain * (excess > 0 ? Math.sign(x) * (0.35 + 0.13 * Math.tanh(excess / 0.13)) : x)
  }
  function process(left: Float32Array, right: Float32Array) {
    if (!started) {
      left.fill(0)
      right.fill(0)
      return
    }
    for (let i = 0; i < left.length; i++) {
      const direct = source()
      blend += smooth * (targetBlend - blend)
      gain += smooth * (targetGain - gain)
      const particle = draw()
      const click = particle < probability ? (particle < probability / 2 ? -1 : 1) * dust * blend : 0
      input[n - hop + cursor] = direct + click
      room(overlap[cursor]!)
      if (++cursor === hop) {
        cursor = 0
        overlap.copyWithin(0, hop).fill(0, n - hop)
        spectrum()
        input.copyWithin(0, hop)
      }
      const dry = direct * (1 - blend)
      left[i] = output(dry + blend * wetL)
      right[i] = output(dry + blend * wetR)
    }
  }
  return { update, process }
}

export const fogSource = () => `
const kernel = ${fogKernel.toString()}
const fft = ${fourier.toString()}
const selectFFT = (${workletFourier.toString()})(fft)
registerProcessor('wf-fog-parlor', class extends AudioWorkletProcessor {
  constructor(options) {
    super()
    const plan = selectFFT(options?.processorOptions?.fourierModule)
    this.engine = kernel(sampleRate, plan)
    this.active = true
    this.port.onmessage = ({ data }) => {
      if (data === 'received') this.port.postMessage(data)
      else if (data) this.engine.update(data)
      else this.active = false
    }
  }
  process(inputs, outputs) {
    if (!this.active) return false
    this.engine.process(outputs[0][0], outputs[0][1])
    return true
  }
})
`
const install = audioModule(fogSource)

export function createFog(ctx: BaseAudioContext, output: AudioNode): Processor {
  let script: ScriptProcessorNode | undefined
  let processor: ReturnType<typeof processorPort> | undefined
  let kernel: ReturnType<typeof fogKernel> | undefined
  let closed = false,
    last: Settings | undefined
  let card = -1
  function send() {
    if (closed || !(processor ?? kernel) || !last) return
    const index = last.patch.sourceCard!
    const data = index === card ? last : { ...last, card: preparedSample(index) }
    card = index
    if (processor) processor.send(data)
    else kernel?.update(data)
  }
  function buffered() {
    if (closed) return
    const engine = fogKernel(ctx.sampleRate, fourier)
    kernel = engine
    script = ctx.createScriptProcessor(512, 0, 2)
    script.onaudioprocess = ({ outputBuffer: b }) => engine.process(b.getChannelData(0), b.getChannelData(1))
    send()
    script.connect(output)
  }
  // A script processor sounds up to two of its buffers late, which is 21 ms. An export
  // would differ from playback by that, so there only the worklet will do.
  let loading: ReturnType<typeof processorLoad> | undefined
  if (!ctx.audioWorklet && !('startRendering' in ctx)) buffered()
  else {
    const installed = Promise.all([install(ctx), prepareFourier()]).then(() => {
      if (closed || ctx.state === 'closed') return
      const node = fourierNode(ctx, 'wf-fog-parlor', { numberOfInputs: 0, outputChannelCount: [2] })
      processor = processorPort(ctx, node, 'Fog Parlor')
      send()
      node.connect(output)
    })
    loading = processorLoad(ctx, 'Fog Parlor', installed, buffered)
  }
  return {
    get ready() {
      return processor ? processor.ready : loading?.ready
    },
    update(patch, root, tempo) {
      if (
        closed ||
        (last &&
          root === last.root &&
          tempo === last.tempo &&
          dials.every(d => patch[d.key] === last?.patch[d.key]))
      )
        return
      last = { patch: { ...patch }, root, tempo }
      send()
    },
    pulse() {},
    close() {
      closed = true
      loading?.close()
      processor?.close()
      if (script) script.onaudioprocess = null
      script?.disconnect()
      processor = undefined
      kernel = undefined
      last = undefined
    },
  }
}
