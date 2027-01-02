import { audioModule } from '@waterfallsim/sdk/audio/module'
import type { Dial, Module, Patch, Processor } from '@waterfallmusic/sdk/constellation/types'
import { effectPort } from '@waterfallmusic/sdk/constellation/voices'

export const center = 32
export const last = 2 * center
export const quantum = 1 / 4096
export const inputAt = (index: number) => (index - center) / center
const clamp = (n: number) => Math.max(-1, Math.min(1, n))
const snap = (n: number) => Math.round(clamp(n) / quantum) * quantum
const points = Array.from({ length: last + 1 }, (_, i) => i)
const editable = points.filter(i => i !== center)
const key = (index: number) => 'y' + index

/** Zero is an anchor. Even a hand-drawn rectifier must go quiet with its source. */
export function outputAt(patch: Patch, index: number): number {
  return index === center ? 0 : (patch[key(index)] ?? inputAt(index))
}

export function curve(sample: (x: number, index: number) => number): Patch {
  return Object.fromEntries(editable.map(i => [key(i), snap(sample(inputAt(i), i))]))
}

export function table(patch: Patch) {
  return Float32Array.from(points, i => outputAt(patch, i))
}

/** Preview the interpolated transfer before DC filtering and the return trim. */
export function transfer(patch: Patch, sample: number) {
  const index = (1 + clamp(sample * 10 ** (patch.drive! / 20))) * center
  const i = Math.floor(index)
  const a = outputAt(patch, i)
  return a + (index - i) * (outputAt(patch, Math.ceil(index)) - a)
}

/** A straight stroke fills skipped columns, including on right-to-left sweeps. */
export function stroke(from: number, a: number, to: number, b: number): Patch {
  const edit: Patch = { cursor: to }
  for (let i = Math.min(from, to); i <= Math.max(from, to); i++) {
    if (i === center) continue
    const value = from === to ? b : a + ((i - from) / (to - from)) * (b - a)
    edit[key(i)] = snap(value)
  }
  return edit
}

export function mirror(patch: Patch, source: 1 | -1) {
  return curve((x, i) => (x * source > 0 ? outputAt(patch, i) : -outputAt(patch, last - i)))
}

export function smooth(patch: Patch) {
  return curve((_, i) => {
    const lo = Math.max(0, i - 1)
    const hi = Math.min(last, i + 1)
    let sum = 0
    for (let j = lo; j <= hi; j++) sum += outputAt(patch, j)
    return sum / (hi - lo + 1)
  })
}

export function randomize(patch: Patch) {
  const seed = ((patch.seed ?? 0) + 1) & 0xffff
  let state = seed + 1
  return {
    seed,
    ...curve(() => {
      state = (Math.imul(1664525, state) + 1013904223) >>> 0
      return (state / 0x80000000 - 1) * 0.25
    }),
  }
}

export function nullCurve() {
  return { drive: 0, output: 1, ...curve(x => x) }
}

const program = (drive: number, sample: (x: number) => number): Patch => ({
  drive,
  stereo: 1,
  output: 1,
  seed: 0,
  cursor: 40,
  ...curve(sample),
})
// A second knee on positive peaks keeps both mirror directions audible on first use.
const brass = program(6, x =>
  x < 0
    ? 0.83 * Math.tanh(2.6 * x)
    : 0.38 * Math.tanh(6 * x) + 0.285 * (Math.tanh(8 * (x - 0.58)) + Math.tanh(4.64)),
)

// Both the shaper and the step filter used a one-channel speaker downmix.
// Crossfade *before* processing, so a live edit never switches the signal
// abruptly or collapses a filter's stereo history.
export const stereoDial: Dial = {
  key: 'stereo',
  label: 'Channels',
  min: 0,
  max: 1,
  step: 1,
  choices: ['Mono', 'Stereo'],
  value: 1,
}

/** Start on the selected path. Subsequent changes fade with complementary gains. */
export function fadePair(context: BaseAudioContext, a: GainNode, b: GainNode, seconds = 0.008) {
  let previous: number | undefined
  return (mix: number) => {
    if (mix === previous) return
    if (previous === undefined) {
      a.gain.value = 1 - mix
      b.gain.value = mix
    } else {
      a.gain.setTargetAtTime(1 - mix, context.currentTime, seconds)
      b.gain.setTargetAtTime(mix, context.currentTime, seconds)
    }
    previous = mix
  }
}

export function effectInput(context: BaseAudioContext, destination: AudioNode) {
  const input = context.createGain()
  const mono = context.createGain()
  const stereo = context.createGain()
  mono.channelCount = 1
  mono.channelCountMode = 'explicit'
  input.connect(mono).connect(destination)
  input.connect(stereo).connect(destination)
  const width = fadePair(context, mono, stereo)
  return {
    input,
    update: (p: Patch) => width(p.stereo!),
    close() {
      input.disconnect()
      mono.disconnect()
      stereo.disconnect()
    },
  }
}

const dials: Dial[] = [
  { ...stereoDial },
  { key: 'output', label: 'Output', min: 0, max: 1, step: 0.01, value: 1, unit: '×' },
  { key: 'drive', label: 'Drive', min: 0, max: 24, step: 0.5, value: brass.drive!, unit: ' dB' },
  { key: 'cursor', label: 'Input point', min: 0, max: last, step: 1, value: brass.cursor!, hidden: true },
  { key: 'seed', label: 'Random seed', min: 0, max: 65535, step: 1, value: 0, hidden: true },
  ...editable.map(i => ({
    key: key(i),
    label: 'Output at ' + inputAt(i),
    min: -1,
    max: 1,
    step: quantum,
    value: brass[key(i)]!,
    hidden: true,
  })),
]

/** Bend at twice the host rate. Two symmetric 33-tap half-band filters
 * cost 16 host frames together. Filter just the change from a straight
 * stroke so unity nulls all the way to Nyquist. Also runs in a worklet. */
export function reedKernel(rate: number) {
  const taps = Float64Array.from({ length: 16 }, (_, i) => {
    const d = 2 * i - 15
    const angle = (Math.PI * d) / 16
    const window = 0.42 + 0.5 * Math.cos(angle) + 0.08 * Math.cos(2 * angle)
    return (2 * window * Math.sin((Math.PI * d) / 2)) / (Math.PI * d)
  })
  const sum = taps.reduce((a, b) => a + b)
  for (let i = 0; i < taps.length; i++) taps[i] = taps[i]! / sum
  const ramp = Math.max(1, Math.round(rate * 0.008)) // 8 ms for a new stroke
  let current: Float32Array | undefined
  let target: Float32Array | undefined
  let left = 0
  function set(values: Float32Array) {
    if (!current) current = values.slice()
    else if (target && left)
      for (let i = 0; i < current.length; i++)
        current[i] = target[i]! + (current[i]! - target[i]!) * (left / ramp)
    target = values
    left = ramp
  }
  function difference(x: number, mix: number) {
    if (!current || !target) return 0
    const position = 32 * (1 + Math.max(-1, Math.min(1, x)))
    const i = Math.min(63, Math.floor(position))
    const a = current[i]! + (target[i]! - current[i]!) * mix
    const b = current[i + 1]! + (target[i + 1]! - current[i + 1]!) * mix
    return a + (position - i) * (b - a) - x
  }
  function channel() {
    const input = new Float64Array(32)
    const odd = new Float64Array(32)
    let head = 0
    return (x: number, mix: number) => {
      input[head] = x
      // The odd sample is centred 7.5 frames back, the even one 8.
      let half = 0
      for (let i = 0; i < 16; i++) half += taps[i]! * input[(head - i) & 31]!
      odd[head] = difference(half, mix)
      const base = input[(head - 16) & 31]!
      let change = difference(base, mix)
      for (let i = 0; i < 16; i++) change += taps[i]! * odd[(head - i - 1) & 31]!
      head = (head + 1) & 31
      return base + 0.5 * change
    }
  }
  const a = channel(),
    b = channel()
  function process(
    l: Float32Array | undefined,
    r: Float32Array | undefined,
    x: Float32Array,
    y: Float32Array,
  ) {
    for (let i = 0; i < x.length; i++) {
      const mix = 1 - left / ramp
      const sample = l?.[i] ?? 0
      x[i] = a(sample, mix)
      y[i] = b(r?.[i] ?? sample, mix)
      if (left && !--left) current = target
    }
  }
  return { set, process }
}

export const reedSource = () => `
  const make = ${reedKernel.toString()}
  registerProcessor('wf-bentreed', class extends AudioWorkletProcessor {
    constructor() {
      super()
      this.unit = make(sampleRate)
      this.port.onmessage = ({ data }) => {
        if (data === 'received') this.port.postMessage(data)
        else if (data) this.unit.set(data)
        else this.unit = null
      }
    }
    process(ins, outs) {
      if (!this.unit) return false
      this.unit.process(ins[0][0], ins[0][1], outs[0][0], outs[0][1])
      return true
    }
  })`
const install = audioModule(reedSource)

function create(context: BaseAudioContext, output: AudioNode): Processor {
  const input = context.createGain()
  const channels = effectInput(context, input)
  const blockDC = context.createBiquadFilter()
  blockDC.type = 'highpass'
  blockDC.frequency.value = 14
  blockDC.Q.value = -3
  const headroom = context.createGain()
  let level: number | undefined
  // The high-pass can overshoot even a bounded transfer. Keep the
  // straight portion at unity and round only the last 5% of full scale.
  const guard = context.createWaveShaper()
  guard.curve = Float32Array.from({ length: 4001 }, (_, i) => {
    const x = (i - 2000) / 2000
    return Math.abs(x) <= 0.95 ? x : Math.sign(x) * (0.95 + 0.05 * Math.tanh((Math.abs(x) - 0.95) / 0.05))
  })
  blockDC.connect(headroom).connect(guard).connect(output)

  let node: ScriptProcessorNode | undefined
  let send: ((curve: Float32Array) => void) | undefined
  let previous: Float32Array | undefined
  let drive = -1
  let closed = false
  let port: ReturnType<typeof effectPort> | undefined
  let ready: Promise<void> | undefined
  if (context.audioWorklet) {
    ready = install(context).then(() => {
      if (closed) return
      const live = new AudioWorkletNode(context, 'wf-bentreed', { outputChannelCount: [2] })
      port = effectPort(context, live, device.title, output)
      send = port.send
      if (previous) send(previous)
      input.connect(live).connect(blockDC)
      return port.ready
    })
  } else {
    const kernel = reedKernel(context.sampleRate)
    const buffered = context.createScriptProcessor(512, 2, 2)
    buffered.onaudioprocess = ({ inputBuffer: x, outputBuffer: y }) =>
      kernel.process(x.getChannelData(0), x.getChannelData(1), y.getChannelData(0), y.getChannelData(1))
    send = kernel.set
    input.connect(buffered).connect(blockDC)
    node = buffered
  }
  return {
    input: channels.input,
    get ready() {
      return port?.ready ?? ready
    },
    update(patch) {
      channels.update(patch)
      const now = context.currentTime
      const nextLevel = patch.output!
      if (nextLevel !== level) {
        if (level === undefined) headroom.gain.value = nextLevel
        else headroom.gain.setTargetAtTime(nextLevel, now, 0.008)
        level = nextLevel
      }
      if (drive !== patch.drive) {
        drive = patch.drive!
        const gain = 10 ** (drive / 20)
        if (previous) input.gain.setTargetAtTime(gain, now, 0.008)
        else input.gain.value = gain
      }

      if (previous && editable.every(i => previous![i] === outputAt(patch, i))) return
      previous = table(patch)
      send?.(previous)
    },
    pulse() {},
    close() {
      closed = true
      channels.close()
      for (const stage of [input, blockDC, headroom, guard]) stage.disconnect()
      port?.close()
      port = undefined
      send = undefined
      if (node) node.onaudioprocess = null
      node?.disconnect()
    },
  }
}

export const device: Module = {
  id: 'bentreed',
  title: 'Bent Reed Saloon',
  kind: 'effect',
  latency: () => 16,
  bufferFrames: 512,
  accent: '#ffcb81',
  help: 'The drawn curve maps input level to output level. Zero stays silent. Drive pushes the signal into the bends.',
  dials,
  create,
  presets: [
    { name: 'Brass bend', patch: brass },
    { name: 'Soft clip', patch: program(6, x => Math.tanh(2.5 * x)) },
    { name: 'Hard clip', patch: program(6, x => clamp(2.5 * x)) },
    { name: 'Rattlesnake', patch: program(9, x => 0.74 * Math.sin(2.25 * Math.PI * x)) },
    { name: 'Half moon', patch: program(12, x => Math.max(0, Math.tanh(3 * x))) },
  ],
}
