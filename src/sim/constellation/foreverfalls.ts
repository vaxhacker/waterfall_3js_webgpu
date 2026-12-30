import { audioModule } from '@waterfallsim/sdk/audio/module'
import type { Module, Patch, Processor, RackSample } from '@waterfallsim/studio/scene/constellation/types'

export const reels = [
  'Sine',
  'Punch kick',
  'Punch snare',
  'Punch hat',
  'Mutant kick',
  'Mutant snare',
  'Mutant hat',
]
export const device: Module = {
  id: 'foreverfalls',
  title: 'Falls Forever',
  kind: 'instrument',
  help: 'Two fading voices climb or descend through the same register. The zero position holds both pitches.',
  accent: '#ffbd68',
  tone: ['reel', 'rate', 'dropoff', 'interval', 'gain'],
  dials: [
    { key: 'rate', label: 'Rate', min: -20, max: 20, step: 0.1, value: 3, unit: ' st/s' },
    { key: 'dropoff', label: 'Dropoff', min: 0, max: 127, step: 1, value: 32 },
    { key: 'pitch', label: 'Pitch', min: 0, max: 127, step: 1, value: 60 },
    { key: 'interval', label: 'Interval', min: 0, max: 127, step: 1, value: 12, unit: ' st' },
    { key: 'gain', label: 'Gain', min: 0, max: 5, step: 0.01, value: 0.8 },
    { key: 'reel', label: 'Reel', min: 0, max: 6, step: 1, value: 0, choices: reels },
    {
      key: 'pad',
      label: 'Sampler',
      min: 0,
      max: 16,
      step: 1,
      value: 0,
      choices: ['Use reel', ...Array.from({ length: 16 }, (_, i) => 'Pad ' + (i + 1))],
    },
  ],
  presets: [
    { name: 'Up the Spout', patch: { rate: 6, pitch: 57, interval: 12, dropoff: 18 } },
    { name: 'Down the Drain', patch: { rate: -4, pitch: 48, interval: 24, dropoff: 64 } },
    { name: 'Infinite Hat', patch: { rate: 8, reel: 6, pitch: 55, gain: 2.2 } },
    { name: 'Still Water', patch: { rate: 0, interval: 7, pitch: 62, dropoff: 10 } },
    { name: 'Kick Lift', patch: { rate: -2, reel: 1, interval: 12, gain: 1.7 } },
  ],
  create: createLift,
}

type Loop = { pcm: Float32Array; hz: number; sampleRate: number }
type Motion = { rate: number; dropoff: number; pitch: number; interval: number; gain: number; root: number }

/** Mono, private copy. Blend the tail into the start, then loop from the
 * end of the blend. Only the selected cut of the shared kit is read. */
export function liftLoop({ buffer, root, start = 0, duration = buffer.duration }: RackSample): Loop {
  const rate = buffer.sampleRate
  const from = Math.max(0, Math.round(start * rate))
  const length = Math.min(buffer.length - from, Math.round(duration * rate))
  if (length < 1 || !Number.isFinite(length) || !Number.isFinite(root)) throw RangeError('Empty sample')
  const fade = Math.min(Math.floor(length / 4), Math.round(rate * 0.012))
  const pcm = new Float32Array(length - fade)
  for (let c = 0; c < buffer.numberOfChannels; c++) {
    const data = buffer.getChannelData(c)
    for (let i = 0; i < pcm.length; i++) {
      const x = data[from + i + fade]!
      const overlap = i + fade - pcm.length
      const v = overlap < 0 ? x : x + (data[from + overlap]! - x) * ((overlap + 1) / (fade + 1))
      pcm[i] = pcm[i]! + v / buffer.numberOfChannels
    }
  }
  return { pcm, sampleRate: rate, hz: 440 * 2 ** ((root - 69) / 12) }
}

/** Self-contained for both the worklet and offline probes. Each head
 * traverses twice the interval. Its gain reaches zero at its own wrap.
 * Reversing rate preserves both phase accumulators and both read heads. */
export function liftKernel(sampleRate: number) {
  let cycle = 0.25,
    amp = 0
  let target = 0,
    exponent = 1,
    span = 0,
    step = 0,
    center = 0
  let loop: Loop | null | undefined
  const phase = [0, 0]
  const slew = -Math.expm1(-1 / (0.006 * sampleRate))
  function update(p: Motion) {
    target = 0.13 * p.gain
    exponent = 0.75 + p.dropoff / 32
    span = (p.interval * 2) / 12
    step = p.interval ? p.rate / (2 * p.interval * sampleRate) : 0
    center = p.root * 2 ** ((p.pitch - 45) / 12)
  }
  function read(head: number, position: number) {
    const hz = center * 2 ** (span * (position - 0.5))
    const t = phase[head]!
    if (loop) {
      const data = loop.pcm
      const at = t * data.length
      const i = Math.floor(at)
      const a = data[i]!
      const b = data[(i + 1) % data.length]!
      const speed = (hz * loop.sampleRate) / (loop.hz * sampleRate)
      const next = t + Math.min(8, speed) / data.length
      phase[head] = next - Math.floor(next)
      return (a + (b - a) * (at - i)) * Math.min(1, 1 / speed)
    }
    const next = t + Math.min(0.49, hz / sampleRate)
    phase[head] = next - Math.floor(next)
    const roll = Math.max(0, Math.min(1, (sampleRate * 0.47 - hz) / (sampleRate * 0.07)))
    return loop === null ? 0 : Math.sin(2 * Math.PI * t) * roll
  }
  function process(out: Float32Array) {
    for (let i = 0; i < out.length; i++) {
      const b = cycle < 0.5 ? cycle + 0.5 : cycle - 0.5
      const u = Math.sin(Math.PI * cycle) ** exponent
      const v = Math.sin(Math.PI * b) ** exponent
      amp += slew * (target - amp)
      out[i] = (amp * (read(0, cycle) * u + read(1, b) * v)) / Math.sqrt(u * u + v * v)
      cycle += step
      cycle -= Math.floor(cycle)
    }
  }
  return {
    update,
    process,
    position: () => cycle,
    source(value: Loop | null | undefined) {
      loop = value
    },
  }
}

export const liftSource = () => `
const lift = ${liftKernel.toString()}
registerProcessor('wf-forever-falls', class extends AudioWorkletProcessor {
  constructor() {
    super()
    this.engine = lift(sampleRate)
    this.live = true
    this.port.onmessage = ({data}) => {
      if (!data) this.live = false
      else if ('source' in data) this.engine.source(data.source)
      else this.engine.update(data)
    }
  }
  process(inputs, outputs) {
    if (!this.live) return false
    this.engine.process(outputs[0][0])
    return true
  }
})
`
const install = audioModule(liftSource)

export function createLift(ctx: BaseAudioContext, output: AudioNode): Processor {
  let closed = false
  let processor: AudioWorkletNode | undefined, fallback: ScriptProcessorNode | undefined
  let kernel: ReturnType<typeof liftKernel> | undefined
  let motion: Motion | undefined, material: Loop | null | undefined
  let selected: RackSample | undefined,
    reel = NaN
  let pending: Promise<void> | undefined
  function send() {
    if (processor) processor.port.postMessage({ source: material })
    else kernel?.source(material)
  }
  function tune() {
    if (!motion) return
    if (processor) processor.port.postMessage(motion)
    else kernel?.update(motion)
  }
  function offline() {
    if (closed) return
    kernel = liftKernel(ctx.sampleRate)
    fallback = ctx.createScriptProcessor(512, 0, 1)
    fallback.onaudioprocess = e => kernel!.process(e.outputBuffer.getChannelData(0))
    send()
    tune()
    fallback.connect(output)
  }
  if ('startRendering' in ctx || !ctx.audioWorklet) offline()
  else
    void install(ctx)
      .then(() => {
        if (closed) return
        processor = new AudioWorkletNode(ctx, 'wf-forever-falls', {
          numberOfInputs: 0,
          outputChannelCount: [1],
        })
        send()
        tune()
        processor.connect(output)
      })
      .catch(offline)

  return {
    get ready() {
      return pending
    },
    pulse() {},
    update(p: Patch, root, _tempo, sources) {
      if (closed) return
      const { rate, pitch, dropoff, interval, gain } = p
      if (
        !motion ||
        motion.root !== root ||
        motion.rate !== rate ||
        motion.pitch !== pitch ||
        motion.dropoff !== dropoff ||
        motion.interval !== interval ||
        motion.gain !== gain
      ) {
        motion = { rate: rate!, pitch: pitch!, dropoff: dropoff!, interval: interval!, gain: gain!, root }
        tune()
      }
      const choice = p.pad ? -p.pad : p.reel!
      const pad = p.pad ? sources?.pad?.(p.pad) : undefined
      if (reel === choice && pad === selected) return
      selected = pad
      reel = choice
      pending = undefined
      // A missing pad is silent, so an unlinked project never plays a substitute.
      material = pad ? liftLoop(pad) : choice === 0 ? undefined : null
      send()
      if (choice > 0 && sources?.rivet) {
        const task = sources.rivet(choice).then(sample => {
          if (closed || pending !== task || !sample) return
          material = liftLoop(sample)
          send()
        })
        pending = task
      }
    },
    close() {
      closed = true
      processor?.port.postMessage(null)
      processor?.port.close()
      processor?.disconnect()
      if (fallback) fallback.onaudioprocess = null
      fallback?.disconnect()
      material = selected = undefined
    },
  }
}
