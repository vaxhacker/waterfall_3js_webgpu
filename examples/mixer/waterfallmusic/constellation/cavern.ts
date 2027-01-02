import { audioModule } from '@waterfallsim/sdk/audio/module'
import { streamOutput } from '@waterfallmusic/sdk/constellation/fourotters'
import { pulseQueue } from '@waterfallmusic/sdk/constellation/pulse-queue'
import type { Dial, Module, Patch, Processor } from '@waterfallmusic/sdk/constellation/types'
import { effectPort } from '@waterfallmusic/sdk/constellation/voices'

export const surfaces = ['Air', 'Oak', 'Bronze', 'Quartz']
export const sockets = ['a1', 'a2', 'b1', 'b2', 'c1', 'c2']
export const blocks = [
  'Empty',
  'Wire',
  'Bus',
  'Knock',
  'Muffle',
  'Edge',
  'Echo',
  '× ½',
  'Invert',
  '× 2',
  'Abs',
  'Drive',
]
export const intervals = [0, 4, 8, 16, 32]

function dial(key: string, label: string, min: number, max: number, value: number, unit = ''): Dial {
  return { key, label, min, max, value, unit, step: 1 }
}

function panel(key: string, label: string, max: number, value: number, min = 0): Dial {
  return { ...dial(key, label, min, max, value), hidden: true }
}

const dials: Dial[] = [
  dial('span', 'Cave width', 2, 72, 25, ' m'),
  dial('feedback', 'Feedback', 0, 100, 84, '%'),
  { ...dial('cone', 'Speaker', 0, 2, 1), choices: ['Flat', 'Cabinet', 'Horn'] },
  { ...dial('capsule', 'Microphone', 0, 2, 0), choices: ['Flat', 'Ribbon', 'Carbon'] },
  { ...dial('knocks', 'Auto knock', 0, 4, 0), choices: ['Off', '¼ note', '½ note', '1 bar', '2 bars'] },
  dial('strength', 'Auto level', 0, 100, 52, '%'),
  panel('sx', 'Speaker X', 100, 19),
  panel('sy', 'Speaker Y', 100, 65),
  panel('mx', 'Microphone X', 100, 77),
  panel('my', 'Microphone Y', 100, 34),
  panel('surface', 'Medium', surfaces.length - 1, 0),
  panel('aim', 'Pickup angle', 180, 168, -180),
  panel('tilt', 'Contact tilt', 12, 0, -12),
  panel('fresh', 'Clear on strike', 1, 0),
  panel('clear', 'Clear tail', 65535, 0),
  panel('tap', 'Knock on cone', 65535, 0),
  ...sockets.map((key, i) =>
    panel(key, 'Socket ' + key.toUpperCase(), blocks.length - 1, [2, 3, 1, 6, 1, 0][i]!),
  ),
]
const initial: Patch = Object.fromEntries(dials.map(d => [d.key, d.value]))

/** Trace the two sources through the board so a stranded knock socket
 * cannot reset a bus-only circuit in fresh-tail mode. */
export function feeds(p: Patch) {
  let mask = 1
  function through(id: number) {
    return id === 0 ? 0 : id === 2 ? 1 : id === 3 ? 2 : mask
  }
  for (let i = 0; i < sockets.length; i += 2) {
    const a = p[sockets[i]!]!,
      b = p[sockets[i + 1]!]!
    const cancel = (a === 1 && b === 8) || (b === 1 && a === 8)
    mask = cancel ? 0 : through(a) | through(b)
  }
  return { bus: !!(mask & 1), knock: !!(mask & 2) && !!p.knocks && !!p.strength }
}

/** The cross section is 2.5 times as wide as it is high. The two image
 * sources are mirror images in the ceiling and the far wall. */
export function paths(p: Patch) {
  const width = p.span!
  const x = (width * p.sx!) / 100,
    y = (width * p.sy!) / 250
  const mx = (width * p.mx!) / 100,
    my = (width * p.my!) / 250
  const angle = (p.aim! * Math.PI) / 180
  const speed = [343, 940, 2480, 3360][p.surface!]!
  function ray(dx: number, dy: number, gain: number, pan: number) {
    const metres = Math.hypot(dx, dy)
    const facing = !metres || p.surface ? 1 : (dx * Math.cos(angle) + dy * Math.sin(angle)) / metres
    const level = (gain * (0.56 + 0.44 * facing)) / (1 + metres * 0.021)
    return { metres, seconds: metres / speed, level, left: level * (1 - pan), right: level * (1 + pan) }
  }
  return [
    ray(x - mx, y - my, 0.84, (p.mx! - 50) / 190),
    ray(x - mx, -y - my, 0.28, -0.63),
    ray(2 * width - x - mx, y - my, 0.22, 0.68),
  ]
}

/** Original sparse contact impulse responses. Times in milliseconds,
 * followed by signed amplitudes. The first sample is the contact itself. */
const impulses = [
  [[0, 1]],
  [
    [0, 0.62],
    [0.87, 0.19],
    [1.92, -0.21],
    [3.77, 0.18],
    [5.64, 0.12],
    [9.3, -0.087],
    [16.4, 0.041],
  ],
  [
    [0, 0.5],
    [0.42, -0.29],
    [0.84, 0.24],
    [1.26, -0.19],
    [2.52, 0.17],
    [5.04, 0.15],
    [10.08, 0.11],
    [21, 0.09],
    [38.64, 0.04],
  ],
  [
    [0, 0.56],
    [0.23, 0.27],
    [0.83, -0.21],
    [1.44, -0.18],
    [2.89, 0.18],
    [4.3, 0.1],
    [8.62, 0.08],
    [12.9, 0.06],
  ],
]

export function circuit(p: Patch, rate: number) {
  const tilt = p.surface ? p.tilt! : 0
  return {
    rays: paths(p).map(r => ({ ...r, delay: Math.max(1, r.seconds * rate) })),
    taps: impulses[p.surface!]!.map(([ms, gain]) => ({
      // Retain the original time so the field never rounds a host offset twice.
      ms: ms!,
      offset: Math.round((ms! * rate) / 1000),
      gain: gain!,
    })),
    low: 10 ** (-Math.max(0, tilt) / 20),
    high: 10 ** (Math.min(0, tilt) / 20),
    feedback: p.feedback! * 0.012,
    cone: p.cone!,
    mic: p.capsule!,
    surface: p.surface!,
    board: sockets.map(key => p[key]!),
    fresh: !!p.fresh,
    knock: p.strength! / 100,
    /** The level of a knock by hand. */
    tap: 0.7,
  }
}

type Plan = ReturnType<typeof circuit>
type Event = { plan: Plan; clear: boolean; tap: boolean } | { time: number } | { cancel: number }

/** A single sound field per instance. Keep this kernel self contained so the
 * same sample loop can run in an AudioWorklet, offline, or in a numeric test. */
export function cavernKernel(
  sampleRate: number,
  makeQueue: typeof pulseQueue = pulseQueue,
  output = streamOutput,
) {
  // Keep the acoustic path on the export clock. Even one sample of rounding
  // in the contact response can turn a decaying resonance into a steady howl.
  if (!Number.isFinite(sampleRate) || sampleRate <= 0) throw RangeError('Invalid sample rate')
  const rate = 48000
  let resetHistory: (() => void) | undefined
  const line = new Float32Array(Math.ceil(rate * 0.5))
  const contact = new Float32Array(Math.ceil(rate * 0.04))
  const echo = Array.from({ length: 6 }, () => new Float32Array(Math.ceil(rate * 0.019)))
  const cutoff = (hz: number) => 1 - Math.exp((-2 * Math.PI * hz) / rate)
  const filter = new Float64Array(6)
  const delays = new Float64Array(3)
  const knocks = makeQueue<{ time: number }>()
  // The middle and the sides of what the microphone hears. Another microphone or surface
  // would crack there, and the feedback would bring the crack back.
  const middle = output(rate),
    sides = output(rate)
  const smooth = cutoff(8),
    boardTone = cutoff(850),
    split = cutoff(1300),
    dc = cutoff(28)
  const cab = cutoff(3300),
    horn = cutoff(510),
    ribbon = cutoff(2100),
    carbon = cutoff(740)
  const decay = Math.exp(-250 / rate)
  let plan: Plan | undefined
  let head = 0,
    tap = 0,
    pin = 0,
    seed = 1,
    noise = 0,
    manual = false
  let cone = 0,
    body = 0,
    capsule = 0,
    mean = 0,
    pickup = 0

  function clear() {
    resetHistory?.()
    line.fill(0)
    contact.fill(0)
    filter.fill(0)
    for (const memory of echo) memory.fill(0)
    head = tap = pin = noise = cone = body = capsule = mean = pickup = 0
  }

  function knock(direct: boolean) {
    if (plan?.fresh) clear()
    seed = 291
    manual = direct
    noise = direct ? (plan?.tap ?? 0) : (plan?.knock ?? 0)
  }

  function receive(event: Event) {
    if ('cancel' in event) return knocks.cancel(event.cancel)
    if ('time' in event) return knocks.push(event)
    const next = event.plan
    const field =
      sampleRate === rate
        ? next
        : {
            ...next,
            rays: next.rays.map(ray => ({ ...ray, delay: Math.max(1, ray.seconds * rate) })),
            taps: next.taps.map(tap => ({ ...tap, offset: Math.round((tap.ms * rate) / 1000) })),
          }
    if (!plan)
      field.rays.forEach((r, i) => {
        delays[i] = r.delay
      })
    else if (plan.mic !== field.mic || plan.surface !== field.surface) {
      middle.switchMode()
      sides.switchMode()
    }
    plan = field
    if (event.clear) clear()
    if (event.tap) knock(true)
  }

  function socket(i: number, code: number, prev: number, bus: number, strike: number) {
    const low = filter[i]! + boardTone * (prev - filter[i]!)
    filter[i] = low
    const memory = echo[i]!
    const delayed = memory[pin]!
    memory[pin] = prev
    switch (code) {
      case 1:
        return prev
      case 2:
        return bus
      case 3:
        return strike
      case 4:
        return low
      case 5:
        return prev - low
      case 6:
        return delayed * 0.67
      case 7:
        return prev * 0.5
      case 8:
        return -prev
      case 9:
        return prev * 2
      case 10:
        return Math.abs(prev)
      case 11:
        return Math.tanh(4 * prev)
      default:
        return 0
    }
  }

  function process(
    l: Float32Array | undefined,
    r: Float32Array | undefined,
    left: Float32Array,
    right: Float32Array,
    time: number,
  ) {
    if (!plan) {
      left.fill(0)
      right.fill(0)
      return
    }
    const { rays, taps, board, feedback, low, high, cone: speaker, mic } = plan
    for (let i = 0; i < left.length; i++) {
      while (knocks.next && (knocks.next.time - time) * rate <= i + 0.5) {
        knocks.take()
        knock(false)
      }
      const input = ((l?.[i] ?? 0) + (r?.[i] ?? l?.[i] ?? 0)) * 0.5
      const bus = Number.isFinite(input) ? Math.min(2, Math.max(-2, input)) : 0
      let strike = 0
      if (noise > 0.0001) {
        seed = (Math.imul(seed, 1664525) + 1013904223) | 0
        strike = (seed / 2147483648) * noise
        noise *= decay
      }
      // Each pair of sockets receives the same previous sum.
      let feed = bus
      for (let j = 0; j < board.length; j += 2) {
        const hit = manual ? 0 : strike
        feed = socket(j, board[j]!, feed, bus, hit) + socket(j + 1, board[j + 1]!, feed, bus, hit)
      }
      if (++pin === echo[0]!.length) pin = 0

      // A soft ceiling on both sides of the acoustic path bounds even a
      // close, fully coupled system. Feedback excludes the DC component.
      const drive = Math.tanh(feed + (manual ? strike : 0) + feedback * pickup)
      cone += (speaker === 1 ? cab : horn) * (drive - cone)
      line[head] = speaker === 0 ? drive : speaker === 1 ? cone : drive - 0.84 * cone
      let a = 0,
        b = 0
      for (let j = 0; j < rays.length; j++) {
        const ray = rays[j]!
        const d = delays[j]! + smooth * (ray.delay - delays[j]!)
        delays[j] = d
        const whole = Math.floor(d)
        let index = head - whole
        if (index < 0) index += line.length
        const first = line[index]!
        const second = line[index ? index - 1 : line.length - 1]!
        const sample = first + (second - first) * (d - whole)
        a += sample * ray.left
        b += sample * ray.right
      }
      if (++head === line.length) head = 0

      contact[tap] = (a + b) * 0.5
      let pressure = 0
      for (let j = 0; j < taps.length; j++) {
        const ir = taps[j]!
        pressure += contact[tap >= ir.offset ? tap - ir.offset : tap + contact.length - ir.offset]! * ir.gain
      }
      if (++tap === contact.length) tap = 0
      body += split * (pressure - body)
      const tilted = body * low + (pressure - body) * high
      capsule += (mic === 1 ? ribbon : carbon) * (tilted - capsule)
      const sound = middle.sample(mic === 0 ? tilted : mic === 1 ? capsule : tilted - 0.91 * capsule)
      mean += dc * (sound - mean)
      pickup = Math.tanh(sound - mean)
      const side = sides.sample((a - b) * 0.21)
      left[i] = 0.7 * Math.tanh(pickup + side)
      right[i] = 0.7 * Math.tanh(pickup - side)
    }
  }
  if (sampleRate === rate) return { process, receive }

  // Resample only the input and stereo output, never inside the feedback loop.
  // One bank of short windowed-sinc filters per direction. Rows are fractional
  // delays from the newest sample. No filter design or allocation per callback.
  const radius = 8
  const size = 2 * radius
  const phases = 128
  function weights(from: number, to: number) {
    const cutoff = Math.min(1, to / from)
    return Array.from({ length: phases + 1 }, (_, phase) => {
      const taps = new Float64Array(size)
      let sum = 0
      for (let i = 0; i < size; i++) {
        const x = Math.PI * (i - (radius - 1) - phase / phases)
        const c = Math.cos(x / radius)
        const tap = (0.34 + 0.5 * c + 0.16 * c * c) * (x === 0 ? cutoff : Math.sin(x * cutoff) / x)
        taps[i] = tap
        sum += tap
      }
      for (let i = 0; i < size; i++) taps[i] = taps[i]! / sum
      return taps
    })
  }
  function history(bank: Float64Array[]) {
    const samples = new Float64Array(2 * size)
    let cursor = 0
    return {
      push(value: number) {
        if (cursor === 0) cursor = size
        cursor--
        samples[cursor] = samples[cursor + size] = value
      },
      read(fraction: number) {
        const taps = bank[Math.round(fraction * phases)]!
        let value = 0
        for (let i = 0; i < size; i++) value += samples[cursor + i]! * taps[i]!
        return value
      },
      clear() {
        samples.fill(0)
      },
    }
  }
  const input = history(weights(sampleRate, rate))
  const out = weights(rate, sampleRate)
  const a = history(out),
    b = history(out)
  const mono = new Float32Array(1),
    l = new Float32Array(1),
    r = new Float32Array(1)
  resetHistory = () => {
    input.clear()
    a.clear()
    b.clear()
  }
  // Integer phase carries the next field sample across arbitrary block sizes.
  // At a host frame, phase / rate is its distance in host frames.
  let phase = 0
  const convert: typeof process = (srcL, srcR, left, right, time) => {
    if (!plan) return process(srcL, srcR, left, right, time)
    for (let i = 0; i < left.length; i++) {
      const x = srcL?.[i] ?? 0
      const bus = (x + (srcR?.[i] ?? x)) * 0.5
      input.push(Number.isFinite(bus) ? Math.min(2, Math.max(-2, bus)) : 0)
      while (phase <= 0) {
        mono[0] = input.read(-phase / rate)
        process(mono, mono, l, r, time + (i + phase / rate) / sampleRate)
        a.push(l[0]!)
        b.push(r[0]!)
        phase += sampleRate
      }
      left[i] = a.read(phase / sampleRate)
      right[i] = b.read(phase / sampleRate)
      phase -= rate
    }
  }
  return { process: convert, receive }
}

export const cavernSource = () => `
const makeField = ${cavernKernel.toString()}
registerProcessor('wf-cavern', class extends AudioWorkletProcessor {
  constructor() {
    super()
    this.field = makeField(sampleRate, ${pulseQueue.toString()}, ${streamOutput.toString()})
    this.open = true
    this.port.onmessage = ({data}) => {
      if (data === 'received') this.port.postMessage(data)
      else if (data) this.field.receive(data)
      else this.open = false
    }
  }
  process(inputs, outputs) {
    if (!this.open) return false
    this.field.process(inputs[0][0], inputs[0][1], outputs[0][0], outputs[0][1], currentTime)
    return true
  }
})
`
const load = audioModule(cavernSource)

function create(ctx: BaseAudioContext, output: AudioNode): Processor {
  const input = ctx.createGain()
  const pending: Event[] = []
  let send = (event: Event) => {
    pending.push(event)
  }
  let previous: Patch | undefined
  let closed = false
  let passing = false
  let script: ScriptProcessorNode | undefined

  function attach(node: AudioNode, sink: typeof send) {
    send = sink
    for (const event of pending) send(event)
    pending.length = 0
    input.connect(node)
    node.connect(output)
  }

  function offline() {
    if (closed) return
    const kernel = cavernKernel(ctx.sampleRate)
    script = ctx.createScriptProcessor(512, 2, 2)
    script.onaudioprocess = ({ inputBuffer: src, outputBuffer: dest, playbackTime }) =>
      kernel.process(
        src.getChannelData(0),
        src.getChannelData(1),
        dest.getChannelData(0),
        dest.getChannelData(1),
        playbackTime - src.duration,
      )
    attach(script, kernel.receive)
  }

  let port: ReturnType<typeof effectPort> | undefined
  let ready: Promise<void> | undefined
  if (!ctx.audioWorklet) offline()
  else
    ready = load(ctx).then(() => {
      if (closed) return
      const node = new AudioWorkletNode(ctx, 'wf-cavern', { outputChannelCount: [2] })
      port = effectPort(ctx, node, device.title, output)
      attach(node, port.send)
      return port.ready
    })
  return {
    input,
    get ready() {
      return port?.ready ?? ready
    },
    update(p) {
      if (closed || (previous && dials.every(d => previous![d.key] === p[d.key]))) return
      const plan = circuit(p, ctx.sampleRate)
      send({
        // A silent knock still clears the room if Fresh is on.
        plan: passing ? { ...plan, knock: 0, tap: 0 } : plan,
        clear: !!previous && p.clear !== previous.clear,
        // A program, an undo or another scene restores its saved counter silently.
        tap:
          !!previous &&
          p.tap! > previous.tap! &&
          dials.every(d => !d.hidden || d.key === 'tap' || p[d.key] === previous![d.key]),
      })
      previous = { ...p }
    },
    pulse(p, frame) {
      const interval = intervals[p.knocks!]!
      // A knock falls on the start of its step. Coming in later, it is over.
      if (!closed && !frame.late && interval && frame.step % interval === 0 && feeds(p).knock)
        send({ time: frame.time })
    },
    cancelPulses(from) {
      if (!closed) send({ cancel: from })
    },
    passOnly() {
      passing = true
    },
    close() {
      closed = true
      input.disconnect()
      pending.length = 0
      port?.close()
      port = undefined
      if (script) {
        script.onaudioprocess = null
        script.disconnect()
      }
    },
  }
}

export const device: Module = {
  tone: ['span', 'feedback', 'cone', 'capsule', 'knocks', 'strength'],
  id: 'cavern',
  title: 'Cavern Clubhouse',
  kind: 'effect',
  playsAlone: true,
  bufferFrames: 512,
  patterns: true,
  accent: '#7de3cc',
  help: 'Drag the speaker and hanging mic or use the arrow keys. Aim in air or tilt the tone on a surface. Each pair of sockets sends its sum to the right. Knock tests the cone directly.',
  dials,
  create,
  presets: [
    { name: 'Test cavern 6', patch: { ...initial } },
    {
      name: 'Oak landing',
      patch: {
        ...initial,
        surface: 1,
        span: 48,
        tilt: -5,
        capsule: 1,
        feedback: 73,
        sx: 75,
        sy: 29,
        mx: 40,
        my: 69,
        b1: 5,
        c2: 7,
        fresh: 1,
        knocks: 1,
      },
    },
    {
      name: 'Bell foundry',
      patch: {
        ...initial,
        surface: 2,
        span: 11,
        tilt: 5,
        capsule: 2,
        cone: 2,
        feedback: 94,
        sx: 44,
        sy: 48,
        mx: 65,
        my: 47,
        b1: 11,
        b2: 0,
        c1: 7,
        knocks: 3,
      },
    },
    {
      name: 'Deep shaft',
      patch: {
        ...initial,
        span: 66,
        feedback: 100,
        cone: 0,
        sx: 28,
        sy: 14,
        mx: 69,
        my: 79,
        aim: -147,
        a2: 0,
        b1: 4,
        c2: 6,
        knocks: 0,
      },
    },
  ],
}
