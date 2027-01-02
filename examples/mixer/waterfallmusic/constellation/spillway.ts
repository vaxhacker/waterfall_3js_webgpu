import { audioModule } from '@waterfallsim/sdk/audio/module'
import { pulseQueue, pulseSpan } from '@waterfallmusic/sdk/constellation/pulse-queue'
import type { Dial, Frame, Module, Patch, Processor } from '@waterfallmusic/sdk/constellation/types'
import { effectPort } from '@waterfallmusic/sdk/constellation/voices'

export const divisions = [
  ['1/64', 0.25],
  ['1/32', 0.5],
  ['1/16 T', 2 / 3],
  ['1/16', 1],
  ['1/8 T', 4 / 3],
  ['1/16 D', 1.5],
  ['1/8', 2],
  ['1/4 T', 8 / 3],
  ['1/8 D', 3],
  ['1/4', 4],
  ['1/4 D', 6],
  ['1/2', 8],
  ['1 bar', 16],
] as const
export const spans = [
  ['1/16', 1 / 16],
  ['1/8', 1 / 8],
  ['1/6', 1 / 6],
  ['1/4', 0.25],
  ['1/3', 1 / 3],
  ['1/2', 0.5],
  ['2/3', 2 / 3],
  ['1×', 1],
  ['1½×', 1.5],
  ['2×', 2],
  ['4×', 4],
] as const
export const gates = ['Send', 'Echo'] as const
export type Lane = (typeof gates)[number]
const columns = Array.from({ length: 16 }, (_, i) => i)

function field(
  key: string,
  label: string,
  value: number,
  min = 0,
  max = 100,
  unit = '%',
  hidden = false,
): Dial {
  return { key, label, value, min, max, step: 1, unit, hidden }
}
function panel(key: string, label: string, value: number, min: number, max: number) {
  return field(key, label, value, min, max, '', true)
}

function pattern(lane: Lane, levels: number[], rises: number[], falls: number[]) {
  const p: Patch = {}
  for (const i of columns) {
    p[lane + i] = levels[i % levels.length]!
    p[lane + 'In' + i] = rises[i % rises.length]!
    p[lane + 'Out' + i] = falls[i % falls.length]!
  }
  return p
}

const opening: Patch = {
  ...pattern(
    'Send',
    [100, 46, 0, 76, 90, 0, 70, 48, 96, 36, 0, 86, 0, 56, 87, 0],
    [0, 10, 18, 44],
    [28, 90, 34, 8],
  ),
  ...pattern(
    'Echo',
    [76, 100, 38, 96, 14, 94, 62, 78, 97, 48, 92, 24, 88, 50, 0, 96],
    [18, 8, 0, 27],
    [0, 14, 78, 5],
  ),
}

const dials: Dial[] = [
  panel('delayMode', 'Delay units', 0, 0, 1),
  panel('division', 'Delay division', 8, 0, divisions.length - 1),
  panel('delayMs', 'Delay in ms', 500, 5, 4000),
  panel('spanMode', 'Window units', 0, 0, 1),
  panel('span', 'Fraction of delay', 4, 0, spans.length - 1),
  panel('windowMs', 'Window in ms', 125, 5, 2000),
  panel('direction', 'Direction', 0, 0, 2),
  panel('edit', 'Selected gate', 0, 0, 31),
  panel('prior', 'Repeat chance before hold', 0, 0, 99),
  ...gates.flatMap(lane => [
    panel(lane + 'Count', lane + ' length', 16, 1, 16),
    panel(lane + 'Time', lane + ' division', 3, 0, divisions.length - 1),
    ...columns.flatMap(i =>
      ['', 'In', 'Out'].map((part, j) => {
        const key = lane + part + i
        return panel(key, lane + ' ' + (i + 1) + ' ' + ['level', 'rise', 'fall'][j], opening[key]!, 0, 100)
      }),
    ),
  ]),
  field('repeat', 'Repeat chance', 16),
  field('feedback', 'Feedback', 45, 0, 92),
  field('lowCut', 'High-pass', 92, 10, 1800, ' Hz'),
  field('highCut', 'Low-pass', 6700, 240, 18000, ' Hz'),
  field('edge', 'Splice fade', 3, 1, 24, ' ms'),
  field('soften', 'Gate smoothing', 2, 1, 64, ' ms'),
  { ...field('duck', 'Sidechain', 1, 0, 2, ''), choices: ['Off', 'Dry ducks echo', 'Echo ducks send'] },
  field('threshold', 'Threshold', -22, -60, 0, ' dB'),
  field('ratio', 'Ratio', 4, 1, 20, '∶1'),
  field('attack', 'Attack', 8, 1, 120, ' ms'),
  field('release', 'Release', 180, 10, 1500, ' ms'),
]
const initial: Patch = Object.fromEntries(dials.map(d => [d.key, d.value]))

export function gatePosition(p: Patch, lane: Lane, tick: number) {
  return (Math.max(0, tick) / divisions[p[lane + 'Time']!]![1]) % p[lane + 'Count']!
}

/** Longer ramps meet at a single peak. Zero rise/fall allows legato across open steps. */
export function gateShape(p: Patch, lane: Lane, i: number) {
  const rise = p[lane + 'In' + i]!,
    fall = p[lane + 'Out' + i]!
  const scale = Math.max(100, rise + fall)
  return { rise: rise / scale, fall: fall / scale, level: p[lane + i]! / 100 }
}

export function timing(p: Patch, seconds: number, frame?: Frame) {
  const steps = p.division === divisions.length - 1 ? (frame?.barSteps ?? 16) : divisions[p.division!]![1]
  // In seconds. The longest bar has 24 sixteenths, which take 12 s at 30 BPM.
  const delay = Math.min(
    12,
    p.delayMode ? p.delayMs! / 1000 : frame ? pulseSpan(frame, steps) : seconds * steps,
  )
  const width = p.spanMode ? p.windowMs! / 1000 : delay * spans[p.span!]![1]
  return { delay, width: Math.max(0.005, Math.min(2, width)) }
}

// Transport events carry only the columns reached within this sixteenth, including triplet carry.
function laneCue(p: Patch, lane: Lane, step: number) {
  const speed = 1 / divisions[p[lane + 'Time']!]![1]
  const start = gatePosition(p, lane, step)
  const phase = start - Math.floor(start)
  const cells = Array.from({ length: Math.ceil(speed + phase) + 1 }, (_, i) =>
    gateShape(p, lane, (i + Math.floor(start)) % p[lane + 'Count']!),
  )
  return { phase, speed, cells }
}

export function spillwayCue(p: Patch, frame: Frame) {
  return {
    ...timing(p, frame.seconds, frame),
    step: frame.step,
    time: frame.time,
    /** When the step began, in seconds. The effect can come in later. */
    began: frame.time - (frame.late ?? 0),
    seconds: frame.seconds,
    send: laneCue(p, 'Send', frame.step),
    echo: laneCue(p, 'Echo', frame.step),
    direction: p.direction!,
    repeat: p.repeat! / 100,
    feedback: p.feedback! / 100,
    hp: p.lowCut!,
    lp: p.highCut!,
    edge: p.edge!,
    soften: p.soften!,
    duck: p.duck!,
    threshold: 10 ** (p.threshold! / 20),
    reduction: 1 - 1 / p.ratio!,
    attack: p.attack!,
    release: p.release!,
  }
}

type Cue = ReturnType<typeof spillwayCue>
type Message = Cue | { cancel: number }

/** Self-contained so the same stereo kernel can run on a worklet, offline or in a numerical test.
 * The snapshot stores the current segment as it plays. It can loop indefinitely even after the
 * delay ring has wrapped. A reverse reader must wait until its last input sample actually exists. */
export function spillwayKernel(rate: number, makeQueue: typeof pulseQueue = pulseQueue) {
  // The longest delay is 12 s. A window of up to 2 s that plays backwards goes further back.
  const capacity = Math.ceil(rate * 14) + 2
  const tape = new Float32Array(capacity * 2)
  const held = new Float32Array(2 * Math.ceil(2 * rate))
  const last = [0, 0],
    seam = [0, 0],
    high = [0, 0],
    low = [0, 0]
  const pulses = makeQueue<Cue>()
  let active: Cue | undefined
  let frameStart = 0,
    frameLength = 1,
    nextWidth = 1,
    distance = 1
  let smoothing = 1,
    hp = 0,
    lp = 1,
    attack = 1,
    release = 1
  let send = 0,
    echo = 0,
    compression = 1
  let head = 0,
    age = 0,
    width = 0,
    cursor = 0,
    start = 0,
    direction = 0,
    delay = 0
  let rolling = false,
    repeat = false,
    fade = 0,
    peak = 0,
    seed = 314159
  const samples = (s: number) => Math.max(1, Math.round(s * rate))
  const glide = (ms: number) => 1 - Math.exp(-1000 / (rate * ms))
  const filter = (hz: number) => 1 - Math.exp(-2 * Math.PI * Math.min(0.45, hz / rate))

  function trigger(c: Cue) {
    // Prefer the actual scheduled pair of swung timestamps. If the next beat is still outside
    // lookahead, reuse the preceding pair's swing fraction until the next timestamp arrives.
    const previousSpan = active && c.step === active.step + 1 ? (c.began - active.began) / active.seconds : 0
    nextWidth = samples(c.width)
    distance = Math.max(samples(c.delay), c.direction ? nextWidth : 1)
    frameStart = Math.round(c.began * rate)
    frameLength = samples(c.seconds * (previousSpan > 0 && previousSpan < 2 ? 2 - previousSpan : 1))
    smoothing = glide(c.soften)
    hp = filter(c.hp)
    lp = filter(c.lp)
    attack = glide(c.attack)
    release = glide(c.release)
    active = c
  }

  function gate(row: Cue['send'], position: number) {
    const x = row.phase + position * row.speed
    const i = Math.floor(x)
    const cell = row.cells[i]!
    const phase = x - i
    return (
      cell.level *
      (phase < cell.rise ? phase / cell.rise : phase > 1 - cell.fall ? (1 - phase) / cell.fall : 1)
    )
  }

  function splice(c: Cue) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    const wasRepeating = repeat
    // Asking for hold before the delay fills must not pin a silent pre-roll forever.
    repeat = peak > 1e-7 && seed / 4294967296 < c.repeat
    if (!repeat) {
      const continuous = rolling && !direction && !c.direction && !wasRepeating && delay === distance
      direction = c.direction
      width = nextWidth
      delay = distance
      start = (head + capacity - delay) % capacity
      fade =
        continuous || (!rolling && !direction) ? 0 : Math.min(samples(c.edge / 1000), Math.floor(width / 3))
      peak = 0
    } else fade = Math.min(samples(c.edge / 1000), Math.floor(width / 3))
    seam[0] = last[0]!
    seam[1] = last[1]!
    rolling = true
    cursor = 0
  }

  function process(
    left: Float32Array | undefined,
    right: Float32Array | undefined,
    a: Float32Array,
    b: Float32Array,
    time: number,
  ) {
    const block = Math.round(time * rate)
    for (let i = 0; i < a.length; ++i) {
      const now = block + i
      while (pulses.next && Math.round(pulses.next.time * rate) <= now) trigger(pulses.take()!)
      const c = active
      if (!c) {
        a[i] = b[i] = 0
        continue
      }
      const { next } = pulses
      if (next && next.step === c.step + 1 && (!i || now === frameStart)) {
        frameLength = Math.max(1, Math.round(next.time * rate) - frameStart)
      }
      const progress = Math.min(0.99999999, (now - frameStart) / frameLength)
      send += smoothing * (gate(c.send, progress) - send)
      echo += smoothing * (gate(c.echo, progress) - echo)

      const l = left?.[i] ?? 0,
        r = right?.[i] ?? l
      if (cursor >= width && (rolling || age >= distance)) splice(c)
      if (rolling) {
        const forward = 2 * ((start + cursor) % capacity)
        const backward = 2 * ((start + width - 1 - cursor) % capacity)
        const blend = cursor < fade ? 0.5 - 0.5 * Math.cos((Math.PI * cursor) / fade) : 1
        for (let ch = 0; ch < 2; ++ch) {
          const j = 2 * cursor + ch
          let x = held[j]!
          if (!repeat) {
            x =
              direction === 0
                ? tape[forward + ch]!
                : direction === 1
                  ? tape[backward + ch]!
                  : 0.5 * (tape[forward + ch]! + tape[backward + ch]!)
            held[j] = x
            peak = Math.max(peak, Math.abs(x))
          }
          last[ch] = x * blend + seam[ch]! * (1 - blend)
        }
        cursor++
      }
      // The wet-only bus cannot change a dry mixer strip. Reverse ducking compresses the
      // unprocessed send at the entrance instead. Stereo linking avoids shifting the panorama.
      const key =
        c.duck === 1
          ? Math.max(Math.abs(l), Math.abs(r))
          : echo * Math.max(Math.abs(last[0]!), Math.abs(last[1]!))
      const target = c.duck && key > c.threshold ? (c.threshold / key) ** c.reduction : 1
      compression += (target < compression ? attack : release) * (target - compression)
      const inputGain = send * (c.duck === 2 ? compression : 1)
      const wet = echo * (c.duck === 1 ? compression : 1)
      for (let ch = 0; ch < 2; ++ch) {
        const sample = ch ? r : l
        const raw = (Number.isFinite(sample) ? sample : 0) * inputGain + last[ch]! * c.feedback
        high[ch] = high[ch]! + hp * (raw - high[ch]!)
        low[ch] = low[ch]! + lp * (raw - high[ch]! - low[ch]!)
        tape[head * 2 + ch] = Math.tanh(low[ch]!)
      }
      a[i] = wet * last[0]!
      b[i] = wet * last[1]!
      if (++head === capacity) head = 0
      if (!rolling) age++
    }
  }
  function cue(message: Message) {
    if ('cancel' in message) pulses.cancel(message.cancel)
    else pulses.push(message)
  }
  return { cue, process }
}

export const spillwaySource = () => `
const reel = ${spillwayKernel.toString()}
registerProcessor('wf-spillway', class extends AudioWorkletProcessor {
  constructor() {
    super()
    this.running = true
    this.reel = reel(sampleRate, ${pulseQueue.toString()})
    this.port.onmessage = ({data}) => {
      if (data === 'received') this.port.postMessage(data)
      else if (data === null) this.running = false
      else this.reel.cue(data)
    }
  }
  process(input, output) {
    if (!this.running) return false
    this.reel.process(input[0][0], input[0][1], output[0][0], output[0][1], currentTime)
    return true
  }
})
`
const install = audioModule(spillwaySource)

function create(context: BaseAudioContext, output: AudioNode): Processor {
  const input = context.createGain()
  const pending: Message[] = []
  let enqueue: (message: Message) => void = message => pending.push(message)
  let closed = false
  let stop = () => {}
  function attach(node: AudioNode, send: (message: Message) => void) {
    input.connect(node)
    node.connect(output)
    enqueue = send
    for (const message of pending) send(message)
    pending.length = 0
  }

  function fallback() {
    if (closed) return
    const reel = spillwayKernel(context.sampleRate)
    const node = context.createScriptProcessor(512, 2, 2)
    node.onaudioprocess = e => {
      const source = e.inputBuffer,
        dest = e.outputBuffer
      reel.process(
        source.getChannelData(0),
        source.getChannelData(1),
        dest.getChannelData(0),
        dest.getChannelData(1),
        e.playbackTime - source.duration,
      )
    }
    attach(node, reel.cue)
    stop = () => {
      node.onaudioprocess = null
      node.disconnect()
    }
  }

  let port: ReturnType<typeof effectPort> | undefined
  let ready: Promise<void> | undefined
  if (!context.audioWorklet) fallback()
  else
    ready = install(context).then(() => {
      if (closed) return
      const node = new AudioWorkletNode(context, 'wf-spillway', { outputChannelCount: [2] })
      port = effectPort(context, node, device.title, output)
      attach(node, port.send)
      stop = port.close
      return port.ready
    })
  return {
    input,
    get ready() {
      return port?.ready ?? ready
    },
    update() {}, // All changes are latched on the timestamped host pulse.
    pulse(p, frame) {
      if (!closed) enqueue(spillwayCue(p, frame))
    },
    cancelPulses(from) {
      if (!closed) enqueue({ cancel: from })
    },
    close() {
      if (closed) return
      closed = true
      input.disconnect()
      stop()
      port = undefined
      pending.length = 0
      stop = () => {}
      enqueue = () => {}
    },
  }
}

export const device: Module = {
  patterns: true,
  tone: [
    'feedback',
    'lowCut',
    'highCut',
    'edge',
    'soften',
    'duck',
    'threshold',
    'ratio',
    'attack',
    'release',
  ],
  id: 'spillway',
  title: 'Spillway Drive-In',
  accent: '#ffba70',
  kind: 'effect',
  bufferFrames: 512,
  help: 'Draw what enters the delay on Send and what plays back on Echo. Select a gate to shape its edges. At 100% repeat the current slice loops. Echo can duck the send without changing the source strip.',
  dials,
  create,
  // Played backwards, the start of a window comes at its end, and the delay is no shorter
  // than the window.
  longestEcho(p, tempo) {
    const seconds = 15 / tempo
    const { delay, width } = timing(p, seconds, { step: 0, time: 0, seconds, root: 0, barSteps: 24 })
    return Math.max(delay, width) + width
  },
  presets: [
    { name: 'Double feature', patch: initial },
    {
      name: 'Rewind alley',
      patch: {
        ...initial,
        delayMode: 1,
        spanMode: 1,
        direction: 1,
        repeat: 0,
        feedback: 23,
        lowCut: 145,
        highCut: 9200,
        duck: 0,
        SendCount: 8,
        EchoTime: 6,
        ...pattern('Send', [95, 88, 100, 66, 92, 64, 84, 28], [4], [18, 40]),
        ...pattern('Echo', [100, 68, 68, 85], [0, 40], [10, 70]),
      },
    },
    {
      name: 'Midnight matinee',
      patch: {
        ...initial,
        division: 9,
        span: 2,
        direction: 2,
        repeat: 47,
        feedback: 67,
        duck: 2,
        threshold: -30,
        highCut: 3430,
        lowCut: 200,
        edge: 12,
        soften: 7,
        SendCount: 7,
        SendTime: 6,
        EchoCount: 12,
        EchoTime: 4,
        ...pattern('Send', [100, 88, 0, 51, 96, 0, 80], [28, 6, 48], [64, 0]),
        ...pattern('Echo', [100, 0, 84, 0, 48, 91], [21, 2], [70, 7, 45]),
      },
    },
    {
      name: 'Newsreel',
      patch: {
        ...initial,
        division: 5,
        spanMode: 1,
        windowMs: 38,
        repeat: 71,
        feedback: 31,
        lowCut: 580,
        highCut: 2950,
        ratio: 7,
        attack: 4,
        release: 72,
        SendTime: 1,
        EchoTime: 5,
        ...pattern('Send', [100, 0, 90, 60], [0], [32, 0]),
        ...pattern('Echo', [85, 100, 0, 64], [8, 25], [40, 12]),
      },
    },
  ],
}
