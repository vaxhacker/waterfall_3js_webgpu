import type { Dial, Module, Patch } from '@waterfallmusic/sdk/constellation/types'

export const taps = Array.from({ length: 8 }, (_, i) => i)
export const intervals = [-12, -7, 0, 7, 12]
export const spans = [1, 2, 3, 4, 6, 8]
const startPitches = [2, 3, 2, 4, 2, 1, 0, 3]

/** Tap times in sixteenths. Keep the last tap fixed and every interval positive. */
export function tapTime(patch: Patch, index: number, right: boolean) {
  const other = right && !patch.link
  const power = 2 ** ((other ? patch.rightBias! : patch.bias!) / 100)
  const bend = (other ? patch.rightBend! : patch.bend!) / 100
  const t = (index + 1) / taps.length
  const x = t ** power
  const curved = bend > 0 ? x * x * (3 - 2 * x) : 0.5 + Math.sin(Math.asin(2 * x - 1) / 3)
  const shaped = x + (curved - x) * Math.abs(bend)
  return spans[patch.span!]! * (0.25 * t + 0.75 * shaped)
}

function pattern(bits: number, pitches: number[]): Patch {
  const values: Patch = {}
  for (const i of taps) {
    values['tap' + i] = (bits >> i) & 1
    values['shift' + i] = pitches[i]!
  }
  return values
}

export function scatter(seed: number): Patch {
  let state = seed
  const draw = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
  return {
    ...pattern(
      1 | Math.floor(draw() * 256),
      taps.map(() => Math.floor(draw() * 5)),
    ),
    seed,
  }
}

const initial = pattern(0b10101101, startPitches)
const dials: Dial[] = [
  {
    key: 'span',
    label: 'Echo span',
    min: 0,
    max: 5,
    step: 1,
    value: 3,
    choices: ['1/16', '1/8', '3/16', '1/4', '3/8', '1/2'],
  },
  { key: 'repeat', label: 'Repeat at tap', min: 1, max: 8, step: 1, value: 8 },
  { key: 'feedback', label: 'Feedback', min: 0, max: 78, step: 1, value: 34, unit: '%' },
  { key: 'wobble', label: 'Wobble', min: 0, max: 100, step: 1, value: 8, unit: '%' },
  { key: 'cutoff', label: 'Low pass', min: 400, max: 18000, step: 50, value: 7200, unit: 'Hz' },
  { key: 'drive', label: 'Soft drive', min: 0, max: 12, step: 1, value: 2, unit: 'dB' },
  { key: 'seed', label: 'Scatter seed', min: 0, max: 65535, value: 741, step: 1, hidden: true },
  { key: 'link', label: 'Link timing', min: 0, max: 1, step: 1, value: 1, hidden: true },
  ...['bias', 'bend', 'rightBias', 'rightBend'].map((key, i) => ({
    key,
    label: ['Left bias', 'Left bend', 'Right bias', 'Right bend'][i]!,
    min: -100,
    max: 100,
    step: 1,
    value: [0, 30, -23, 15][i]!,
    hidden: true,
  })),
  ...taps.flatMap(i => [
    {
      key: 'tap' + i,
      label: 'Tap ' + (i + 1),
      min: 0,
      max: 1,
      step: 1,
      value: initial['tap' + i]!,
      hidden: true,
    },
    {
      key: 'shift' + i,
      label: 'Interval ' + (i + 1),
      min: 0,
      max: 4,
      step: 1,
      value: startPitches[i]!,
      hidden: true,
    },
  ]),
]

// Two windowed read heads a half cycle apart. Each time ramp wraps only while
// its corresponding window is silent. Both channels share the same modulation.
function windows(context: BaseAudioContext) {
  const buffer = context.createBuffer(4, 2048, context.sampleRate)
  for (const head of [0, 1]) {
    const ramp = buffer.getChannelData(head * 2)
    const window = buffer.getChannelData(head * 2 + 1)
    for (let i = 0; i < buffer.length; i++) {
      const phase = (i / buffer.length + head / 2) % 1
      ramp[i] = 2 * phase - 1
      window[i] = Math.sin(Math.PI * phase) ** 2
    }
  }
  return buffer
}

const create: NonNullable<Module['create']> = (context, output) => {
  const nodes: AudioNode[] = []
  const keep = <T extends AudioNode>(node: T): T => {
    nodes.push(node)
    return node
  }
  const gain = (level = 1) => {
    const node = keep(context.createGain())
    node.gain.value = level
    return node
  }
  const previous = new Map<AudioParam, number>()
  function set(control: AudioParam, value: number) {
    if (previous.get(control) === value) return
    if (!previous.has(control)) control.value = value
    else control.setTargetAtTime(value, context.currentTime, 0.012)
    previous.set(control, value)
  }

  const input = gain()
  input.channelCount = 2
  input.channelCountMode = 'explicit'
  const curve = Float32Array.from({ length: 2049 }, (_, i) => Math.tanh((i - 1024) / 1024))
  const drive = keep(context.createWaveShaper())
  drive.curve = curve
  const split = keep(context.createChannelSplitter(2))
  input.connect(drive).connect(split)

  const wobble = keep(context.createOscillator())
  const depth = gain(0)
  wobble.connect(depth)
  wobble.start()
  const sum = gain()
  const shapes = windows(context)
  const width = 0.036
  const voices = taps.map(i => {
    const stereo = keep(context.createChannelMerger(2))
    const times = [0, 1].map(channel => {
      const line = keep(context.createDelay(6))
      split.connect(line, channel)
      depth.connect(line.delayTime)
      line.connect(stereo, 0, channel)
      return line.delayTime
    })
    const level = gain(0)
    level.connect(sum)
    const cycle = keep(context.createBufferSource())
    cycle.buffer = shapes
    cycle.loop = true
    const lanes = keep(context.createChannelSplitter(4))
    cycle.connect(lanes)
    const ramps = [0, 1].map(head => {
      const line = keep(context.createDelay(0.05))
      line.delayTime.value = width / 2
      const amount = gain(0)
      const window = gain(0)
      lanes.connect(amount, head * 2)
      amount.connect(line.delayTime)
      lanes.connect(window.gain, head * 2 + 1)
      stereo.connect(line).connect(window).connect(level)
      return { amount: amount.gain, center: line.delayTime }
    })
    cycle.start()
    return {
      cycle,
      update(p: Patch, seconds: number, amplitude: number) {
        const ratio = 2 ** (intervals[p['shift' + i]!]! / 12)
        // d(delay)/dt = 1 - ratio. Zero depth gives unison.
        set(cycle.playbackRate, ratio === 1 ? 1 : (Math.abs(1 - ratio) * shapes.duration) / width)
        // At unison both read heads are stationary. Remove their fixed
        // offset so the first taps of a short phrase stay distinct.
        const center = ratio === 1 ? 0 : width / 2
        for (const head of ramps) {
          set(head.center, center)
          set(head.amount, Math.sign(1 - ratio) * center)
        }
        for (const side of [0, 1]) {
          const time = seconds * tapTime(p, i, side === 1)
          set(times[side]!, Math.max(0.004, Math.min(6, time - center)))
        }
        set(level.gain, p['tap' + i] ? amplitude : 0)
      },
    }
  })

  // Only the completed phrase recirculates. The feedback stage adds no further pitch shift.
  const repeat = keep(context.createDelay(6))
  const returnLevel = gain(0)
  const tone = keep(context.createBiquadFilter())
  tone.type = 'lowpass'
  tone.Q.value = -3
  const guard = keep(context.createWaveShaper())
  guard.curve = curve
  sum.connect(repeat).connect(returnLevel).connect(sum)
  sum.connect(tone).connect(guard).connect(output)
  return {
    input,
    update(p, _root, tempo) {
      const seconds = 15 / Math.max(20, tempo)
      const count = taps.reduce((n, i) => n + p['tap' + i]!, 0)
      const amplitude = 0.87 / Math.sqrt(Math.max(1, count))
      for (const voice of voices) voice.update(p, seconds, amplitude)
      const span = tapTime(p, p.repeat! - 1, false) + tapTime(p, p.repeat! - 1, true)
      set(repeat.delayTime, Math.max(0.004, Math.min(6, (seconds * span) / 2)))
      set(returnLevel.gain, p.feedback! / 100)
      set(input.gain, 10 ** (p.drive! / 20))
      set(tone.frequency, Math.min(p.cutoff!, context.sampleRate * 0.48))
      set(wobble.frequency, tempo / 480)
      set(depth.gain, p.wobble! * 0.00003)
    },
    pulse() {},
    close() {
      wobble.stop()
      for (const voice of voices) voice.cycle.stop()
      for (const node of nodes) node.disconnect()
    },
  }
}

export const device: Module = {
  id: 'bloomtap',
  title: 'Bloomtap',
  kind: 'effect',
  accent: '#ff896e',
  patterns: true,
  tone: ['feedback', 'wobble', 'cutoff', 'drive'],
  help: 'Eight stereo echoes bend in time and shift in pitch by fifths and octaves.',
  dials,
  presets: [
    { name: 'Coral steps', patch: { ...initial, span: 3, bend: 30, feedback: 34 } },
    {
      name: 'Glass wings',
      patch: {
        ...pattern(0b01010011, [3, 4, 2, 0, 4, 2, 3, 2]),
        link: 0,
        span: 5,
        bias: -38,
        rightBias: 41,
        rightBend: 60,
        repeat: 6,
        wobble: 54,
        feedback: 48,
        cutoff: 12500,
      },
    },
    {
      name: 'Low lanterns',
      patch: {
        ...pattern(0b11001001, [0, 1, 2, 1, 3, 2, 2, 0]),
        span: 2,
        bias: 65,
        bend: -68,
        repeat: 7,
        feedback: 25,
        drive: 8,
        cutoff: 2500,
        wobble: 23,
      },
    },
  ],
  create,
}
