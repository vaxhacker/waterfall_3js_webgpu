import { toneNames, legoweltCycle } from '@waterfallmusic/sdk/constellation/legowelt'
import { audioModule } from '@waterfallsim/sdk/audio/module'
import type { Module, Patch, Processor } from '@waterfallmusic/sdk/constellation/types'

export const device: Module = {
  id: 'foreverfalls',
  title: 'Falls Forever',
  kind: 'instrument',
  help: 'Two fading voices climb or descend through the same register. The zero position holds both pitches.',
  accent: '#ffbd68',
  tone: [...(toneNames.length ? ['toneCard'] : []), 'rate', 'dropoff', 'interval', 'gain'],
  dials: [
    ...(toneNames.length
      ? [
          {
            key: 'toneCard',
            sourceMenu: true,
            label: 'Voice',
            min: 0,
            max: toneNames.length,
            step: 1,
            value: 0,
            legacyValue: 0,
            choices: ['Sine', ...toneNames],
          },
        ]
      : []),
    { key: 'rate', label: 'Rate', min: -20, max: 20, step: 0.1, value: 3, unit: ' st/s' },
    { key: 'dropoff', label: 'Dropoff', min: 0, max: 127, step: 1, value: 32 },
    { key: 'pitch', label: 'Pitch', min: 0, max: 127, step: 1, value: 60 },
    { key: 'interval', label: 'Interval', min: 0, max: 127, step: 1, value: 12, unit: ' st' },
    { key: 'gain', label: 'Gain', min: 0, max: 5, step: 0.01, value: 0.8 },
  ],
  presets: [
    { name: 'Up the Spout', patch: { rate: 6, pitch: 57, interval: 12, dropoff: 18 } },
    { name: 'Down the Drain', patch: { rate: -4, pitch: 48, interval: 24, dropoff: 64 } },
    { name: 'High Water', patch: { rate: 8, pitch: 55, gain: 2.2 } },
    { name: 'Still Water', patch: { rate: 0, interval: 7, pitch: 62, dropoff: 10 } },
    { name: 'Low Tide', patch: { rate: -2, interval: 12, gain: 1.7 } },
    ...toneNames.slice(0, 3).map((_, i) => ({
      name: ['Taffy Pull', 'Koi Lift', 'Jet Stream'][i]!,
      patch: {
        toneCard: i + 1,
        pitch: [43, 57, 66][i]!,
        rate: [2.1, -4.5, 0.8][i]!,
        dropoff: [17, 50, 9][i]!,
      },
    })),
  ],
  create: createLift,
}

type Motion = {
  rate: number
  dropoff: number
  pitch: number
  interval: number
  gain: number
  root: number
  toneCard?: number | undefined
  tables?: Float32Array[] | undefined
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
  let tables: Float32Array[] | undefined
  const phase = [0, 0]
  const slew = -Math.expm1(-1 / (0.006 * sampleRate))
  function update(p: Motion) {
    tables = p.tables
    target = 0.13 * p.gain
    exponent = 0.75 + p.dropoff / 32
    span = (p.interval * 2) / 12
    step = p.interval ? p.rate / (2 * p.interval * sampleRate) : 0
    center = p.root * 2 ** ((p.pitch - 45) / 12)
  }
  function read(head: number, position: number) {
    const hz = center * 2 ** (span * (position - 0.5))
    const t = phase[head]!
    const next = t + Math.min(0.49, hz / sampleRate)
    phase[head] = next - Math.floor(next)
    const roll = Math.max(0, Math.min(1, (sampleRate * 0.47 - hz) / (sampleRate * 0.07)))
    if (!tables) return Math.sin(2 * Math.PI * t) * roll
    const count = Math.min(48, Math.floor((0.46 * sampleRate) / hz))
    const table =
      tables[count >= 48 ? 0 : count >= 24 ? 1 : count >= 12 ? 2 : count >= 6 ? 3 : count >= 3 ? 4 : 5]!
    const pos = t * table.length,
      i = Math.floor(pos)
    return (table[i]! + (table[(i + 1) % table.length]! - table[i]!) * (pos - i)) * roll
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
const voices = toneNames.map((_, i) => [48, 24, 12, 6, 3, 1].map(n => legoweltCycle(i, 512, n)))

export function createLift(ctx: BaseAudioContext, output: AudioNode): Processor {
  let closed = false
  let processor: AudioWorkletNode | undefined, fallback: ScriptProcessorNode | undefined
  let kernel: ReturnType<typeof liftKernel> | undefined
  let motion: Motion | undefined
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
        tune()
        processor.connect(output)
      })
      .catch(offline)

  return {
    pulse() {},
    update(p: Patch, root) {
      if (closed) return
      const { rate, pitch, dropoff, interval, gain, toneCard } = p
      if (
        !motion ||
        motion.root !== root ||
        motion.rate !== rate ||
        motion.pitch !== pitch ||
        motion.dropoff !== dropoff ||
        motion.interval !== interval ||
        motion.toneCard !== toneCard ||
        motion.gain !== gain
      ) {
        motion = {
          rate: rate!,
          pitch: pitch!,
          dropoff: dropoff!,
          interval: interval!,
          gain: gain!,
          root,
          toneCard,
          tables: toneCard ? voices[toneCard - 1] : undefined,
        }
        tune()
      }
    },
    close() {
      closed = true
      processor?.port.postMessage(null)
      processor?.port.close()
      processor?.disconnect()
      if (fallback) fallback.onaudioprocess = null
      fallback?.disconnect()
    },
  }
}
