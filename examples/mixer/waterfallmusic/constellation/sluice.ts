import { audioModule } from '@waterfallsim/sdk/audio/module'
import { atRate, soundShelf } from '@waterfallsim/studio/scene/held-sound'
import { pulseQueue } from '@waterfallmusic/sdk/constellation/pulse-queue'
import type { Dial, Frame, Module, Patch, Processor } from '@waterfallmusic/sdk/constellation/types'
import { processorStopped } from '@waterfallmusic/sdk/constellation/voices'

export const lanes = ['Roll', 'Drive', 'Decay', 'Cutoff', 'Tremolo', 'Resonator', 'Level']
export const memories = ['A', 'B', 'C', 'D']
export const positions = Array.from({ length: 16 }, (_, i) => i)
export const point = (bank: number, lane: number, index: number) => `b${bank}l${lane}s${index}`

export function amount(p: Patch, lane: number, index: number) {
  const m = p.morph! / 100
  const bank = Math.min(2, Math.floor(m))
  const a = p[point(bank, lane, index)]!
  return a + (p[point(bank + 1, lane, index)]! - a) * (m - bank)
}

export function sliceAt(p: Patch, i: number) {
  return (p.pin! ? p.pin! - 1 : p[`slice${i}`]!) % p.steps!
}

export function dice(seed: number, step: number) {
  let n = Math.imul(seed + 11, 0x7feb352d) ^ Math.imul(step + 19, 0x846ca68b)
  n = Math.imul(n ^ (n >>> 16), 0xc2b2ae35)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}

function control(key: string, label: string, min: number, max: number, value: number, hidden = false): Dial {
  return { key, label, min, max, value, hidden, step: 1 }
}

// Each memory contains a complete set of independent sequences. All four share the splice grid.
function texture(bank: number, lane: number, i: number) {
  const rise = Math.round((100 * (i % 8)) / 7)
  const turn = i % 4 === 3
  const valley = 100 - rise
  const rows = [
    [turn ? 36 : 0, 8, 8, 92, 0, 12, i % 4 ? 84 : 100],
    [i % 4 === 2 ? 72 : 0, 35, rise, 35 + rise / 2, 24, 19, i % 2 ? 70 : 100],
    [turn ? 100 : 17, 48, 60, 95 - rise / 2, valley, 58, i % 4 === 1 ? 12 : 87],
    [rise, 12, valley, 55 + rise / 3, 8, 77, turn ? 48 : 94],
  ]
  return Math.round(rows[bank]![lane]!)
}

const dials: Dial[] = [
  control('steps', 'Steps', 2, 16, 16),
  { ...control('bars', 'Capture', 0, 2, 0), choices: ['1 bar', '2 bars', '4 bars'] },
  { ...control('edge', 'Splice', 1, 24, 6), unit: 'ms' },
  { ...control('divide', 'Main cuts', 0, 3, 0), choices: ['1×', '2×', '3×', '4×'] },
  { ...control('alternate', 'Alt cuts', 0, 3, 1), choices: ['1×', '2×', '3×', '4×'] },
  { ...control('chance', 'Alt chance', 0, 100, 20), unit: '%' },
  control('seed', 'Seed', 1, 999, 29),
  control('lock', 'Lock audio', 0, 1, 0, true),
  control('pin', 'Pin slice', 0, 16, 0, true),
  control('morph', 'Effect blend', 0, 300, 0, true),
  control('lane', 'Edit lane', 0, 6, 0, true),
  control('focus', 'Edit column', 0, 15, 0, true),
  ...positions.map(i =>
    control(
      `slice${i}`,
      `Slice ${i + 1}`,
      0,
      15,
      [0, 1, 0, 3, 4, 2, 5, 6, 8, 4, 9, 11, 10, 13, 6, 12][i]!,
      true,
    ),
  ),
  ...memories.flatMap((letter, b) =>
    lanes.flatMap((name, l) =>
      positions.map(i =>
        control(point(b, l, i), `${letter} ${name} ${i + 1}`, 0, 100, texture(b, l, i), true),
      ),
    ),
  ),
]
const initial: Patch = Object.fromEntries(dials.map(d => [d.key, d.value]))
const order = (pattern: number[]): Patch =>
  Object.fromEntries(positions.map(i => [`slice${i}`, pattern[i % pattern.length]!]))

export function cuts(p: Patch, tick: number) {
  return 1 + (dice(p.seed!, Math.floor(tick)) * 100 < p.chance! ? p.alternate! : p.divide!)
}

// Only send a resolved column across the audio thread boundary, including its transport timestamp.
export function column(p: Patch, f: Frame, tempo: number) {
  const i = f.step % p.steps!
  const values = lanes.map((_, l) => amount(p, l, i) / 100)
  const rolls = [1, 2, 3, 4, 6, 8][Math.round(values[0]! * 5)]!
  return {
    time: f.time,
    late: f.late ?? 0,
    seconds: f.seconds,
    root: f.root,
    slice: sliceAt(p, i),
    index: i,
    steps: p.steps!,
    window: ((15 * (f.barSteps ?? 16)) / tempo) * 2 ** p.bars!,
    repeats: cuts(p, f.step) * rolls,
    lock: !!(p.lock || p.pin),
    edge: p.edge! / 1000,
    drive: values[1]!,
    decay: values[2]!,
    cutoff: values[3]!,
    tremolo: values[4]!,
    resonator: values[5]!,
    level: values[6]!,
  }
}

type Column = ReturnType<typeof column>
/** Audio of an earlier lock, for the first column at or after `from`, in seconds. */
type Held = { held: readonly Float32Array[]; from: number }
type Cue = Column | { cancel: number } | Held

/** One stereo circular recording. Playheads only jump on timestamped transport events or sub-cuts.
 * The same kernel runs in an AudioWorklet and in the synchronous offline fallback. */
export function sluiceKernel(rate: number, makeQueue: typeof pulseQueue = pulseQueue) {
  const capacity = Math.ceil(33 * rate)
  const ring = new Float32Array(2 * capacity)
  const comb = new Float32Array(2 * Math.ceil(rate / 25))
  const filtered = [0, 0]
  const pulses = makeQueue<Column>()
  let head = 0,
    recorded = 0,
    locked = 0,
    resonatorIndex = 0,
    delay = 1
  let warming = false
  // A lock that the host has not had a copy of.
  let fresh = false
  let waiting: Held | undefined
  let source = 0,
    read = 0,
    previous = 0,
    cross = 0,
    fade = 0,
    active = false
  let clock = 0,
    duration = 1,
    count = 1,
    within = 0,
    width = 1,
    roll = 0
  let drive = 0,
    decay = 0,
    cutoff = 1,
    depth = 0,
    resonance = 0,
    level = 0
  let gain = 0,
    formerGain = 0

  function splice() {
    previous = read
    read = source
    formerGain = gain
    cross = active ? fade : 0
    active = true
  }

  function trigger(c: Column) {
    const wanted = Math.max(1, Math.min(capacity - 1, Math.round(c.window * rate)))
    duration = Math.max(1, Math.round(c.seconds * rate))
    count = c.repeats
    // Columns without a lock can still be ahead of the one that brings it back.
    if (waiting && c.time >= waiting.from) {
      if (c.lock) load(waiting.held)
      waiting = undefined
    }
    // A lock requested at startup first collects a complete window. A performance lock captures
    // the available history as soon as there is at least one whole step.
    if (!c.lock) {
      locked = 0
      warming = false
    } else if (!locked) {
      if (recorded === 0) warming = true
      if (recorded >= (warming ? wanted : Math.min(duration, wanted))) {
        locked = Math.min(wanted, recorded)
        fresh = true
      }
    }
    const span = (locked || wanted) / c.steps
    // A step can last one sample longer than its slice. Do not loop back for that.
    width = Math.max(1, Math.ceil(span) + 1)
    if (locked) {
      source = (head + capacity - locked + Math.floor(c.slice * span)) % capacity
    } else {
      // Ordered cells read the current input. Earlier columns recall older slices. While filling
      // the tape, substitute the most recent complete slice for history that doesn't yet exist.
      const back = Math.round(((c.index - c.slice + c.steps) % c.steps) * span)
      const age = back <= recorded ? back : Math.min(recorded, width)
      source = (head + capacity - age) % capacity
    }
    fade = Math.max(
      1,
      Math.min(Math.round(c.edge * rate), Math.floor(duration / count / 2), Math.floor(width / 2)),
    )
    drive = c.drive * 7
    decay = c.decay
    cutoff = 1 - Math.exp((-2 * Math.PI * Math.min(rate * 0.45, 120 * 150 ** c.cutoff)) / rate)
    depth = c.tremolo
    delay = Math.max(1, Math.min(comb.length / 2, Math.round(rate / Math.max(c.root, 25))))
    resonance = c.resonator
    level = c.level
    // Coming in later, be in the cut that the step has reached. Without a recording
    // of its start, that cut begins with the audio of now.
    clock = Math.round(c.late * rate)
    const cut = duration / count
    roll = Math.min(count - 1, Math.floor(clock / cut))
    within = Math.floor(clock - roll * cut) % width
    if (!locked && clock <= recorded) source = (source + capacity - clock) % capacity
    splice()
    if (locked) {
      // Go round at the end of the recording, as playing does.
      const oldest = (head + capacity - locked) % capacity
      const place = ((source + capacity - oldest) % capacity) + within
      read = (oldest + (place % locked)) % capacity
    } else if (clock <= recorded) read = (source + within) % capacity
  }

  function process(
    l: Float32Array | undefined,
    r: Float32Array | undefined,
    a: Float32Array,
    b: Float32Array,
    time: number,
  ) {
    for (let i = 0; i < a.length; ++i) {
      while (pulses.next && (pulses.next.time - time) * rate <= i + 0.5) trigger(pulses.take()!)
      if (!locked) {
        ring[2 * head] = l?.[i] ?? 0
        ring[2 * head + 1] = r?.[i] ?? l?.[i] ?? 0
        if (++head === capacity) head = 0
        if (recorded < capacity) recorded++
      }
      if (!active) {
        a[i] = b[i] = 0
        continue
      }
      // Play on until the next step arrives. It can be a sample late, or later with swing.
      const phase = (clock * count) / duration
      const turn = Math.min(count - 1, Math.floor(phase))
      if (turn !== roll || (within >= width && (locked || clock < duration))) {
        roll = turn
        within = 0
        splice()
      }
      // Locked audio ends at the write head. Go round there, not into older audio.
      if (locked && read === head) read = (head + capacity - locked) % capacity
      if (locked && previous === head) previous = (head + capacity - locked) % capacity
      const progress = Math.min(1, phase - roll)
      const envelope = 1 - decay * progress
      const weight = cross / fade
      const next = level * envelope * (1 - depth * (0.5 - 0.5 * Math.cos(4 * Math.PI * progress)))
      // The splice also carries the old gain into the new one.
      gain = next + (formerGain - next) * weight
      const tap = (resonatorIndex + comb.length - 2 * delay) % comb.length
      for (let ch = 0; ch < 2; ++ch) {
        const raw = ring[2 * read + ch]!
        const x = raw + (ring[2 * previous + ch]! - raw) * weight
        const shaped = drive ? (x * (1 + drive)) / (1 + drive * Math.abs(x)) : x
        const f = filtered[ch]! + cutoff * (shaped - filtered[ch]!)
        filtered[ch] = f
        const echo = comb[tap + ch]!
        const feedback = resonance * 0.86
        const ringing = f * (1 - feedback) + echo * feedback
        comb[resonatorIndex + ch] = ringing
        const output = gain * (f + (ringing - f) * resonance)
        if (ch) b[i] = output
        else a[i] = output
      }
      if (++read === capacity) read = 0
      if (++previous === capacity) previous = 0
      if (cross > 0) cross--
      resonatorIndex += 2
      if (resonatorIndex === comb.length) resonatorIndex = 0
      within++
      clock++
    }
  }
  /** The two channels of the locked audio, once for each lock. */
  function held() {
    if (!fresh) return
    fresh = false
    const left = new Float32Array(locked),
      right = new Float32Array(locked)
    let at = (head + capacity - locked) % capacity
    for (let i = 0; i < locked; i++) {
      left[i] = ring[2 * at]!
      right[i] = ring[2 * at + 1]!
      if (++at === capacity) at = 0
    }
    return [left, right]
  }
  /** Go on with the audio of an earlier lock. It goes after the write head, so the splice
   * can still fade out what played until now. */
  function load([left, right]: readonly Float32Array[]) {
    const length = Math.min(left!.length, capacity - 1)
    for (let i = 0; i < length; i++) {
      ring[2 * head] = left![i]!
      ring[2 * head + 1] = right![i]!
      if (++head === capacity) head = 0
    }
    recorded = locked = length
    fresh = false
  }
  function cue(c: Cue) {
    if ('cancel' in c) pulses.cancel(c.cancel)
    else if ('held' in c) waiting = c
    else pulses.push(c)
  }
  return { process, held, cue }
}

export const sluiceSource = () => `
const makeKernel = ${sluiceKernel.toString()}
registerProcessor('wf-sluice', class extends AudioWorkletProcessor {
  constructor() {
    super()
    this.engine = makeKernel(sampleRate, ${pulseQueue.toString()})
    this.open = true
    this.port.onmessage = ({data}) => {
      if (data) this.engine.cue(data)
      else this.open = false
    }
  }
  process(inputs, outputs) {
    if (!this.open) return false
    this.engine.process(inputs[0][0], inputs[0][1], outputs[0][0], outputs[0][1], currentTime)
    const held = this.engine.held()
    if (held) this.port.postMessage(held, held.map(part => part.buffer))
    return true
  }
})
`
const install = audioModule(sluiceSource)

function create(ctx: BaseAudioContext, output: AudioNode, strip?: string, address = 'sluice'): Processor {
  const input = ctx.createGain()
  let live: AudioWorkletNode | undefined
  let offline: ScriptProcessorNode | undefined
  let closed = false
  let tempo = 0
  let first = true
  const shelf = soundShelf(ctx, address, strip)
  const waiting: Cue[] = []
  let cue = (c: Cue) => {
    waiting.push(c)
  }

  function fallback() {
    if (closed) return
    const kernel = sluiceKernel(ctx.sampleRate)
    cue = kernel.cue
    for (const c of waiting.splice(0)) cue(c)
    offline = ctx.createScriptProcessor(512, 2, 2)
    offline.onaudioprocess = e => {
      const src = e.inputBuffer,
        dest = e.outputBuffer
      kernel.process(
        src.getChannelData(0),
        src.getChannelData(1),
        dest.getChannelData(0),
        dest.getChannelData(1),
        e.playbackTime - src.length / ctx.sampleRate,
      )
      const parts = kernel.held()
      if (parts) shelf.keep({ parts })
    }
    input.connect(offline)
    offline.connect(output)
  }
  let ready: Promise<void> | undefined
  if (!ctx.audioWorklet) fallback()
  else
    ready = install(ctx).then(() => {
      if (closed) return
      const node = new AudioWorkletNode(ctx, 'wf-sluice', { outputChannelCount: [2] })
      node.onprocessorerror = () => processorStopped(ctx, device.title, output)
      live = node
      node.port.onmessage = ({ data: parts }: MessageEvent<Float32Array[]>) => shelf.keep({ parts })
      cue = c => node.port.postMessage(c)
      for (const c of waiting.splice(0)) cue(c)
      input.connect(node)
      node.connect(output)
    })
  return {
    input,
    ready,
    update(_patch, _root, bpm) {
      tempo = bpm
    },
    pulse(p, frame) {
      if (closed) return
      // Pausing, powering off and another output close the processor. The lock goes on
      // with the audio of the last one. Undo can also bring back an earlier lock.
      const sound = (p.lock || p.pin) && (first || shelf.restored()) ? shelf.read() : undefined
      if (sound) cue({ held: atRate(sound, ctx.sampleRate), from: frame.time })
      if (!p.lock && !p.pin) shelf.drop()
      first = false
      cue(column(p, frame, tempo || 15 / frame.seconds))
    },
    cancelPulses(from) {
      if (!closed) cue({ cancel: from })
    },
    close() {
      closed = true
      input.disconnect()
      if (live) {
        live.port.onmessage = null
        live.port.postMessage(null)
        live.port.close()
        live.disconnect()
      }
      if (offline) {
        offline.onaudioprocess = null
        offline.disconnect()
      }
      waiting.length = 0
      cue = () => {}
    },
  }
}

export const device: Module = {
  id: 'sluice',
  title: 'Sluice',
  kind: 'effect',
  bufferFrames: 512,
  accent: '#49c9ff',
  patterns: true,
  tone: ['edge', 'morph'],
  help: 'A rolling audio buffer feeds a slice sequencer and seven lanes of effects.',
  dials,
  create,
  // A step can bring back any slice of the last one, two or four bars.
  longestEcho: (p, tempo) => Math.min(33, ((15 * 24) / tempo) * 2 ** p.bars!),
  presets: [
    { name: 'Broken ladder', patch: { ...initial } },
    {
      name: 'Half-light',
      patch: {
        ...initial,
        steps: 8,
        bars: 1,
        chance: 0,
        morph: 112,
        lane: 3,
        ...order([0, 0, 2, 1, 4, 1, 3, 5]),
      },
    },
    {
      name: 'Ringing rail',
      patch: {
        ...initial,
        steps: 12,
        chance: 48,
        divide: 0,
        alternate: 2,
        edge: 3,
        morph: 263,
        lane: 5,
        ...order([0, 1, 0, 1, 4, 5, 2, 7, 6, 4, 8, 3]),
      },
    },
  ],
}
