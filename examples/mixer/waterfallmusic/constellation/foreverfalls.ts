import { streamOutput } from '@waterfallmusic/sdk/constellation/fourotters'
import { toneNames, legoweltCycle } from '@waterfallmusic/sdk/constellation/legowelt'
import { audioModule } from '@waterfallsim/sdk/audio/module'
import type { Module, Patch, Processor } from '@waterfallmusic/sdk/constellation/types'
import { processorLoad, processorPort } from '@waterfallmusic/sdk/constellation/voices'

// The pair and the bank of ten each have an interval and a dropoff of their own.
// The pair moves in whole steps, the bank in tenths.
export function liftShape(p: Patch) {
  return {
    interval: p.voices ? p.toneInterval! : p.interval!,
    dropoff: p.voices ? p.toneDropoff! : p.dropoff!,
  }
}

// Stay below the zero of the Nyquist taper. With no pitch spread
// all ten oscillators would otherwise disappear at the same time.
export function pitchCeiling(root: number, sampleRate: number) {
  return Math.min(127, Math.ceil(45 + 12 * Math.log2((0.47 * sampleRate) / root)) - 1)
}

export const device: Module = {
  id: 'foreverfalls',
  active(key, p) {
    if (key === 'rate') return !!liftShape(p).interval
    if (key === 'interval' || key === 'dropoff') return !p.voices
    if (key === 'toneInterval' || key === 'toneDropoff') return !!p.voices
    return true
  },
  panelDial(d, p, root, sampleRate) {
    return d.key === 'pitch' && p.voices && !p.toneInterval
      ? { ...d, max: pitchCeiling(root, sampleRate) }
      : d
  },
  title: 'Falls Forever',
  kind: 'instrument',
  help: 'Voices climb or descend through the same register. Rate zero holds every pitch.',
  accent: '#ffbd68',
  tone: [
    ...(toneNames.length ? ['toneCard'] : []),
    'voices',
    'rate',
    'dropoff',
    'interval',
    'toneInterval',
    'toneDropoff',
    'gain',
  ],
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
            choices: ['Sine', ...toneNames],
          },
        ]
      : []),
    { key: 'voices', label: 'Voices', min: 0, max: 1, step: 1, value: 1, choices: ['2', '10'] },
    { key: 'rate', label: 'Rate', min: -20, max: 20, step: 0.1, value: 3, unit: ' st/s' },
    { key: 'toneDropoff', label: 'Dropoff', min: 0, max: 127, step: 0.1, value: 32 },
    { key: 'dropoff', label: 'Pair dropoff', min: 0, max: 127, step: 1, value: 32 },
    { key: 'pitch', label: 'Pitch', min: 0, max: 127, step: 1, value: 60 },
    { key: 'toneInterval', label: 'Interval', min: 0, max: 127, step: 0.1, value: 12, unit: ' st' },
    { key: 'interval', label: 'Pair interval', min: 0, max: 127, step: 1, value: 12, unit: ' st' },
    { key: 'gain', label: 'Gain', min: 0, max: 5, step: 0.01, value: 0.3 },
  ],
  presets: [
    {
      name: 'Up the Spout',
      patch: { voices: 1, rate: 6, pitch: 57, interval: 12, dropoff: 18, toneInterval: 12, toneDropoff: 18 },
    },
    {
      name: 'Down the Drain',
      patch: { voices: 1, rate: -4, pitch: 48, interval: 24, dropoff: 64, toneInterval: 24, toneDropoff: 64 },
    },
    {
      name: 'High Water',
      patch: { voices: 1, rate: 8, pitch: 55, gain: 0.85, toneInterval: 12, toneDropoff: 32 },
    },
    {
      name: 'Still Water',
      patch: { voices: 1, rate: 0, interval: 7, pitch: 62, dropoff: 10, toneInterval: 7, toneDropoff: 10 },
    },
    {
      name: 'Low Tide',
      patch: { voices: 1, rate: -2, interval: 12, gain: 0.65, toneInterval: 12, toneDropoff: 32 },
    },
    ...toneNames.slice(0, 3).map((_, i) => ({
      name: ['Taffy Pull', 'Koi Lift', 'Jet Stream'][i]!,
      patch: {
        voices: 1,
        toneCard: i + 1,
        pitch: [43, 57, 66][i]!,
        rate: [2.1, -4.5, 0.8][i]!,
        dropoff: [17, 50, 9][i]!,
        toneDropoff: [17, 50, 9][i]!,
        toneInterval: 12,
      },
    })),
    { name: 'River mist', patch: { voices: 1, rate: 2.9, pitch: 72, toneInterval: 7.2, toneDropoff: 9.1 } },
  ],
  create: createLift,
}

type Motion = {
  voices?: number | undefined
  rate: number
  dropoff: number
  pitch: number
  interval: number
  gain: number
  root: number
  toneCard?: number | undefined
  tables?: Float32Array[] | undefined
}

/** A Gaussian across the ten pitches. Taper the outer 1% at each end
 * so even a flat bank with a muted ultrasonic top wraps in silence. */
export function liftWindow(position: number, dropoff: number) {
  const x = 2 * position - 1
  return Math.exp(-x * x * dropoff) * Math.min(1, 50 * (1 - Math.abs(x)))
}

/** Each head traverses the full bank. Preserve oscillator phases on reversal.
 * Pass the same window to the worklet and the pitch display. */
export function liftKernel(
  sampleRate: number,
  window = liftWindow,
  output = streamOutput,
  ceiling = pitchCeiling,
) {
  const channel = output(sampleRate)
  let cycle = 0.25,
    amp = 0
  let target = 0,
    exponent = 1,
    span = 0,
    step = 0,
    center = 0
  let tables: Float32Array[] | undefined
  const phase = new Float64Array(10)
  // Store the frequencies and levels actually heard, so an edit partway
  // through a 50 ms glide starts the next one at the current values.
  const frequency = new Float64Array(10)
  const level = new Float64Array(10)
  const glide = Math.round(sampleRate * 0.05)
  let remaining = 0
  let ten = false,
    dropoff = 0
  const slew = -Math.expm1(-1 / (0.006 * sampleRate))
  function update(p: Motion) {
    tables = p.tables
    if (amp && ten !== !!p.voices) channel.switchMode()
    remaining = ten && p.voices && amp ? glide : 0
    ten = !!p.voices
    // Ten voices sum at 0.4 before the limiter and -1.5 dB output trim.
    // The lower starting Gain keeps the opening level close to the pair.
    target = (ten ? 0.4 : 0.13) * p.gain
    dropoff = p.dropoff
    exponent = 0.75 + dropoff / 32
    const semitones = (ten ? 10 : 2) * p.interval
    span = semitones / 12
    step = semitones ? p.rate / (semitones * sampleRate) : 0
    const pitch = ten && !span ? Math.min(p.pitch, ceiling(p.root, sampleRate)) : p.pitch
    center = p.root * 2 ** ((pitch - 45) / 12)
  }
  function move(values: Float64Array, head: number, target: number) {
    const from = values[head] ?? target
    const value = remaining ? from + (target - from) / remaining : target
    values[head] = value
    return value
  }
  function read(head: number, position: number) {
    let hz = center * 2 ** (span * (position - 0.5))
    if (ten) hz = move(frequency, head, Math.min(hz, 0.49 * sampleRate))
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
  const trim = 10 ** (-1.5 / 20)
  function bank() {
    let sum = 0
    for (let head = 0; head < 10; head++) {
      const pos = cycle + head / 10
      const t = pos >= 1 ? pos - 1 : pos
      sum += read(head, t) * move(level, head, window(t, dropoff))
    }
    if (remaining) remaining--
    return channel.sample(amp * sum, true, trim)
  }
  function process(out: Float32Array) {
    for (let i = 0; i < out.length; i++) {
      amp += slew * (target - amp)
      if (ten) out[i] = bank()
      else {
        const b = cycle < 0.5 ? cycle + 0.5 : cycle - 0.5
        const u = Math.sin(Math.PI * cycle) ** exponent
        const v = Math.sin(Math.PI * b) ** exponent
        out[i] = channel.sample((amp * (read(0, cycle) * u + read(1, b) * v)) / Math.sqrt(u * u + v * v))
      }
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
    this.engine = lift(sampleRate, ${liftWindow.toString()}, ${streamOutput.toString()}, ${pitchCeiling.toString()})
    this.live = true
    this.port.onmessage = ({data}) => {
      if (!data) this.live = false
      else if (data === 'received') this.port.postMessage(data)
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
  let processor: ReturnType<typeof processorPort> | undefined, fallback: ScriptProcessorNode | undefined
  let kernel: ReturnType<typeof liftKernel> | undefined
  let motion: Motion | undefined
  function tune() {
    if (!motion) return
    if (processor) processor.send(motion)
    else kernel?.update(motion)
  }
  function buffered() {
    if (closed) return
    kernel = liftKernel(ctx.sampleRate)
    fallback = ctx.createScriptProcessor(512, 0, 1)
    fallback.onaudioprocess = e => kernel!.process(e.outputBuffer.getChannelData(0))
    tune()
    fallback.connect(output)
  }
  // A script processor sounds up to two of its buffers late, which is 21 ms. An export
  // would differ from playback by that, so there only the worklet will do.
  let loading: ReturnType<typeof processorLoad> | undefined
  if (!ctx.audioWorklet && !('startRendering' in ctx)) buffered()
  else {
    const installed = install(ctx).then(() => {
      if (closed || ctx.state === 'closed') return
      const node = new AudioWorkletNode(ctx, 'wf-forever-falls', {
        numberOfInputs: 0,
        outputChannelCount: [1],
      })
      processor = processorPort(ctx, node, 'Falls Forever')
      tune()
      node.connect(output)
    })
    loading = processorLoad(ctx, 'Falls Forever', installed, buffered)
  }

  return {
    get ready() {
      return processor ? processor.ready : loading?.ready
    },
    pulse() {},
    update(p: Patch, root) {
      if (closed) return
      const { rate, pitch, gain, toneCard } = p
      const { dropoff, interval } = liftShape(p)
      if (
        !motion ||
        motion.root !== root ||
        motion.voices !== p.voices ||
        motion.rate !== rate ||
        motion.pitch !== pitch ||
        motion.dropoff !== dropoff ||
        motion.interval !== interval ||
        motion.toneCard !== toneCard ||
        motion.gain !== gain
      ) {
        motion = {
          voices: p.voices,
          rate: rate!,
          pitch: pitch!,
          dropoff,
          interval,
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
      loading?.close()
      processor?.close()
      if (fallback) fallback.onaudioprocess = null
      fallback?.disconnect()
    },
  }
}
