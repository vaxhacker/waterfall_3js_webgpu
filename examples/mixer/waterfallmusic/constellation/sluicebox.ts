import { audioModule } from '@waterfallsim/sdk/audio/module'
import { held, loopCard, preparedSample, sampleDial } from '@waterfallmusic/sdk/constellation/legowelt'
import type { Dial, Module, Patch, Processor } from '@waterfallmusic/sdk/constellation/types'
import { processorLoad, processorPort } from '@waterfallmusic/sdk/constellation/voices'

export const lanes = ['Start', 'Size', 'Pitch', 'Drive', 'Cutoff', 'Resonance', 'Delay', 'Pan']
export const operations = ['Pass', 'Add', 'Subtract', 'Multiply', 'Divide', 'Average', 'Sine sum', 'Copy']
export const operands = ['Left', 'Right', 'Same op', 'Self', ...lanes.map((s, i) => i + 1 + ' · ' + s)]
export const scales = [
  'Continuous',
  'Chromatic',
  'Major',
  'Minor',
  'Pentatonic',
  'Fifths',
  'Just major',
  'Custom',
]
export const replay = ['Live', 'Forward', 'Reverse', 'Bounce']
export const steps = [1, 2, 4, 8]
const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x))
const mod = (a: number, n: number) => a - n * Math.floor(a / n)

function dial(
  key: string,
  label: string,
  value: number,
  min: number,
  max: number,
  unit = '',
  hidden = false,
): Dial {
  return { key, label, value, min, max, step: 1, unit, hidden }
}
function choice(key: string, label: string, value: number, choices: string[], hidden = true): Dial {
  return { ...dial(key, label, value, 0, choices.length - 1, '', hidden), choices }
}
const centSteps = [0, 204, 316, 498, 702, 813, 1018]
const seeds = [-0.36, 0.17, -0.23, 0.58, 0.19, -0.63, 0.28, 0.46]
const dials: Dial[] = [
  sampleDial(),
  dial('start', 'Start', 12, 0, 100, '%'),
  dial('size', 'Loop size', 245, 16, 1800, ' ms'),
  dial('pitch', 'Pitch', 0, -24, 24, ' st'),
  dial('drive', 'Drive', 28, 0, 100, '%'),
  dial('cut', 'Cutoff', 4200, 80, 15000, ' Hz'),
  dial('res', 'Resonance', 22, 0, 100, '%'),
  dial('delay', 'Delay', 232, 10, 950, ' ms'),
  dial('pan', 'Pan', 0, -100, 100, '%'),
  dial('motion', 'Modulation', 75, 0, 100, '%'),
  dial('fade', 'Loop fade', 14, 0, 50, '%'),
  dial('echo', 'Echo mix', 26, 0, 100, '%'),
  dial('glide', 'Delay glide', 0, 0, 400, ' ms'),
  choice('scale', 'Scale', 4, scales),
  choice('filter', 'Filter', 0, ['Low pass', 'Band pass', 'High pass', 'Notch']),
  choice('direction', 'Sample direction', 0, ['Forward', 'Reverse']),
  dial('curve', 'Fade curve', 36, 0, 100, '%', true),
  dial('feedback', 'Feedback', 31, 0, 80, '%', true),
  choice('clock', 'Calculation clock', 0, ['Sync', 'Free']),
  choice('division', 'Calculate every', 0, ['1/16', '1/8', '1/4', '1/2']),
  dial('period', 'Free frame interval', 145, 40, 1000, ' ms', true),
  dial('cycle', 'Reset every', 16, 1, 64, ' steps', true),
  dial('resetMs', 'Free reset interval', 2400, 100, 8000, ' ms', true),
  dial('origin', 'Reset step', 0, 0, 2147483647, '', true),
  dial('edit', 'Selected lane', 0, 0, 7, '', true),
  dial('page', 'Editor page', 0, 0, 3, '', true),
  dial('take', 'Falls take', 0, 0, 65535, '', true),
  dial('count', 'History length', 8, 2, 16, ' frames', true),
  choice('mode', 'History', 0, replay),
  dial('stored', 'Stored frames', 0, 0, 16, '', true),
  ...centSteps.slice(1).map((v, i) => dial('cents' + i, 'Degree ' + (i + 2), v, 1, 1199, ' ¢', true)),
  ...lanes.flatMap((name, i) => [
    { ...dial('seed' + i, name + ' seed', seeds[i]!, -1, 1, '', true), step: 0.01 },
    choice('op' + i, name + ' operation', [1, 6, 1, 7, 2, 1, 6, 2][i]!, operations),
    choice('arg' + i, name + ' operand', [1, 0, 11, 8, 2, 1, 3, 0][i]!, operands),
    dial('depth' + i, name + ' depth', [21, 20, 44, 29, 58, 24, 16, 73][i]!, -100, 100, '%', true),
  ]),
  ...Array.from({ length: 32 }, (_, i) =>
    dial('word' + i, 'History word ' + (i + 1), 0, 0, 2001 ** 4 - 1, '', true),
  ),
]
export const dialMap = new Map(dials.map(d => [d.key, d]))
const initial: Patch = Object.fromEntries(dials.map(d => [d.key, d.value]))

// Every operation sees the same prior row. The two endpoints stay distinct
// until an operation actually overflows. A zero divisor leaves its cell alone.
export function operand(p: Patch, row: number[], i: number) {
  const arg = p['arg' + i]!
  if (arg === 0 || arg === 1) return row[mod(i + (arg ? 1 : -1), row.length)]!
  if (arg === 3) return row[i]!
  if (arg >= 4) return row[arg - 4]!
  let sum = 0,
    n = 0
  for (let k = 0; k < row.length; k++) {
    if (k !== i && p['op' + k] === p['op' + i]) {
      sum += row[k]!
      n++
    }
  }
  return n ? sum / n : row[i]!
}

export function advance(p: Patch, row: number[]) {
  return row.map((x, i) => {
    const y = operand(p, row, i)
    let v = x
    switch (p['op' + i]) {
      case 1:
        v += y
        break
      case 2:
        v -= y
        break
      case 3:
        v *= y
        break
      case 4:
        if (Math.abs(y) > 1e-6) v /= y
        break
      case 5:
        v = (x + y) / 2
        break
      case 6:
        v = Math.sin(Math.PI * (x + y))
        break
      case 7:
        v = y
        break
    }
    return Math.abs(v) <= 1 ? v : mod(v + 1, 2) - 1
  })
}

export function seedRow(p: Patch) {
  return lanes.map((_, i) => p['seed' + i]!)
}

// A frozen row takes two safe integers. It remains playable after any change
// to the live arithmetic. The representation is independent of sample rate.
export function historyRow(p: Patch, i: number) {
  return lanes.map((_, k) => {
    const word = p['word' + (2 * i + Math.floor(k / 4))]!
    return ((Math.floor(word / 2001 ** (k % 4)) % 2001) - 1000) / 1000
  })
}

export function historyIndex(p: Patch, frame: number) {
  const n = p.stored!
  if (n < 2 || !p.mode) return -1
  if (p.mode === 2) return n - 1 - mod(frame, n)
  if (p.mode === 3) return n - 1 - Math.abs(mod(frame, 2 * n - 2) - n + 1)
  return mod(frame, n)
}

export function rowAt(p: Patch, frame: number) {
  const index = historyIndex(p, frame)
  if (index >= 0) return historyRow(p, index)
  let row = seedRow(p)
  for (let j = 0; j < frame; j++) row = advance(p, row)
  return row
}

function intervals(p: Patch) {
  const run = p.clock ? p.period! / 1000 : steps[p.division!]!
  const cycle = p.mode === 3 ? 2 * (p.stored! - 1) : p.stored!
  const reset = p.mode && p.stored! >= 2 ? cycle * run : p.clock ? p.resetMs! / 1000 : p.cycle!
  return { run, reset }
}

function clockAt(p: Patch, age: number) {
  const { run, reset } = intervals(p)
  const time = Math.max(0, age) + 1e-9
  const turn = Math.floor(time / reset)
  const elapsed = time - turn * reset
  const frame = Math.floor(elapsed / run)
  const next = turn * reset + Math.min(reset, (frame + 1) * run)
  return { frame, turn, next }
}

// The clock can schedule ahead of the visible step. Ask the owning processor
// for rows whose timestamps have passed. Never share history between decks.
type Row = { frame: number; turn: number; row: number[]; index: number }
type Entry = Row & { time: number }
const readers = new EventTarget()
class Reading extends Event {
  readonly patch: Patch
  history: Entry[] = []
  constructor(p: Patch) {
    super('read')
    this.patch = p
  }
}
function liveRows(p: Patch) {
  const query = new Reading(p)
  readers.dispatchEvent(query)
  return query.history
}

function projected(p: Patch, tick: number, tempo: number) {
  const age = (tick - (tick >= p.origin! ? p.origin! : 0)) * (p.clock ? 15 / tempo : 1)
  const { frame, turn } = clockAt(p, age)
  return { frame, turn, row: rowAt(p, frame), index: historyIndex(p, frame) }
}

export function reading(p: Patch, tick: number, tempo: number): Row {
  const latest = liveRows(p).at(-1)
  return latest && latest.index >= 0 === !!p.mode ? latest : projected(p, tick, tempo)
}

export function freeze(p: Patch, tick: number, tempo: number): Patch {
  const heard = liveRows(p)
    .filter(entry => entry.index < 0)
    .slice(-p.count!)
  const { frame, turn } = projected(p, tick, tempo)
  const { run, reset } = intervals(p)
  const length = Math.ceil(reset / run - 1e-9)
  const end = turn * length + frame
  const first = Math.max(0, end + 1 - p.count!)
  // When stopped, calculate the requested passage from the patch. On a new
  // live run, keep only frames already heard once there are at least two.
  const live = heard.length >= 2
  const edit: Patch = { stored: live ? heard.length : p.count!, mode: 1, origin: Math.ceil(tick) }
  let row = seedRow(p)
  if (!live) for (let i = 0; i < first % length; i++) row = advance(p, row)
  for (let j = 0; j < edit.stored!; j++) {
    if (live) row = heard[j]!.row
    else if (j > 0) row = (first + j) % length ? advance(p, row) : seedRow(p)
    for (let half = 0; half < 2; half++) {
      let word = 0
      for (let k = 0; k < 4; k++) word += Math.round((row[4 * half + k]! + 1) * 1000) * 2001 ** k
      edit['word' + (2 * j + half)] = word
    }
  }
  return edit
}

const degrees = [
  [],
  [],
  [0, 2, 4, 5, 7, 9, 11],
  [0, 2, 3, 5, 7, 8, 10],
  [0, 2, 4, 7, 9],
  [0, 7],
  [1, 9 / 8, 5 / 4, 4 / 3, 3 / 2, 5 / 3, 15 / 8].map(r => 12 * Math.log2(r)),
]
export function quantize(p: Patch, value: number) {
  if (!p.scale) return value
  if (p.scale === 1) return Math.round(value)
  const octave = 12 * Math.floor(value / 12)
  const notes =
    p.scale === 7 ? [0, ...Array.from({ length: 6 }, (_, i) => p['cents' + i]! / 100)] : degrees[p.scale!]!
  return notes.reduce(
    (best, n) => (Math.abs(octave + n - value) < Math.abs(best - value) ? octave + n : best),
    octave + 12,
  )
}

export function shape(p: Patch, row: number[], root: number) {
  const movement = (i: number) => (row[i]! * p['depth' + i]! * p.motion!) / 10000
  const pitch = quantize(p, clamp(p.pitch! + movement(2) * 24, -36, 36))
  return {
    start: clamp(p.start! / 100 + movement(0), 0, 1),
    size: clamp(p.size! * 2 ** (3 * movement(1)), 16, 1800) / 1000,
    speed: clamp((root / 110) * 2 ** (pitch / 12), 0.0625, 8) * (p.direction ? -1 : 1),
    pitch,
    drive: clamp(p.drive! / 100 + movement(3), 0, 1),
    cut: clamp(p.cut! * 2 ** (4 * movement(4)), 80, 15000),
    q: 0.55 + 5 * clamp(p.res! / 100 + movement(5), 0, 1) ** 2,
    delay: clamp(p.delay! + 700 * movement(6), 10, 950) / 1000,
    pan: clamp(p.pan! / 100 + movement(7), -1, 1),
    filter: p.filter!,
    feedback: p.feedback! / 100,
    echo: p.echo! / 100,
    glide: p.glide! / 1000,
    fade: p.fade! / 100,
    curve: 0.5 + p.curve! / 40,
  }
}

type Clip = ReturnType<typeof preparedSample>
type Window = ReturnType<typeof shape>
type Command = { time: number; until: number; window: Window; take: number; clip?: Clip }

// Kept self-contained for the audio worklet and offline path. The signal is
// never mutated. A new window fades in while the previous one finishes.
export function sluiceKernel(rate: number) {
  const queue: Command[] = []
  const echoes = new Float32Array(rate)
  const blendTime = 1 / (0.006 * rate)
  const smooth = 1 - Math.exp(-1 / (0.005 * rate))
  let stock: Clip | undefined, take: Clip | undefined
  let capture = 0,
    recorded = 0,
    armed = 0
  let current: Command | undefined
  let a: ReturnType<typeof voice> | undefined, b: ReturnType<typeof voice> | undefined
  let write = 0,
    lag = 0,
    former = 0,
    cross = 1,
    join = 1
  let gain = 0,
    pan = 0,
    mix = 0,
    feedback = 0,
    mean = 0,
    tail = 0,
    spill = 0

  function voice(clip: Clip, v: Window) {
    const wave = clip.signal
    const length = Math.min(wave.length, Math.max(2, Math.round(v.size * clip.rate)))
    const start = Math.round((wave.length - length) * v.start)
    const speed = (v.speed * 2 ** ((45 - clip.root) / 12) * clip.rate) / rate
    const edge = Math.min(length / 2, Math.max(clip.rate * 0.001, v.fade * length))
    const angle = 2 * Math.PI * Math.min(0.43, v.cut / rate)
    const cos = Math.cos(angle),
      alpha = Math.sin(angle) / (2 * v.q)
    const norm = 1 / (1 + alpha)
    const a1 = -2 * cos * norm,
      a2 = (1 - alpha) * norm
    const type = v.filter
    const b0 = norm * (type === 0 ? (1 - cos) / 2 : type === 1 ? alpha : type === 2 ? (1 + cos) / 2 : 1)
    const b1 = type === 0 ? 2 * b0 : type === 1 ? 0 : type === 2 ? -2 * b0 : a1
    const b2 = type === 1 ? -b0 : b0
    const boost = 1 + v.drive * v.drive * 15
    const trim = 1 / Math.sqrt(boost)
    let pos = speed < 0 ? length - 1 : 0
    let z1 = 0,
      z2 = 0
    function read() {
      const i = Math.floor(pos)
      const x = wave[start + i]!
      const sample = x + (wave[start + Math.min(i + 1, length - 1)]! - x) * (pos - i)
      const shape = Math.min(1, pos / edge, (length - pos) / edge)
      const env = shape < 1 ? Math.sin((shape * Math.PI) / 2) ** v.curve : 1
      pos += speed
      if (pos < 0 || pos >= length) pos -= length * Math.floor(pos / length)
      const driven = sample + v.drive * (Math.tanh(boost * sample) * trim - sample)
      const y = b0 * driven + z1
      z1 = b1 * driven - a1 * y + z2
      z2 = b2 * driven - a2 * y
      return env * y
    }
    return { read, clip }
  }

  function readDelay(offset: number) {
    let pos = write - offset
    if (pos < 0) pos += echoes.length
    const i = Math.floor(pos)
    const first = echoes[i]!
    return first + (echoes[(i + 1) % echoes.length]! - first) * (pos - i)
  }

  function apply(c: Command) {
    if (c.clip) stock = c.clip
    if (c.take !== armed) {
      armed = c.take
      capture = armed ? rate : 0
      recorded = 0
      take = armed ? { signal: new Float32Array(rate), rate, root: 45 } : undefined
    }
    const clip = take && !capture ? take : stock
    const v = c.window
    if (a && clip && a.clip !== clip) {
      spill = tail
      echoes.fill(0)
    }
    const before = current?.window
    if (
      clip &&
      (!a ||
        a.clip !== clip ||
        !before ||
        before.size !== v.size ||
        before.speed !== v.speed ||
        before.start !== v.start ||
        before.fade !== v.fade ||
        before.curve !== v.curve ||
        before.filter !== v.filter ||
        before.cut !== v.cut ||
        before.q !== v.q ||
        before.drive !== v.drive)
    ) {
      b = a
      a = voice(clip, v)
      join = 0
    }
    const target = v.delay * rate
    if (!current) {
      lag = target
      pan = v.pan
    }
    if (!v.glide && lag !== target) {
      former = lag
      lag = target
      cross = 0
    }
    current = c
  }

  function process(input: Float32Array | undefined, left: Float32Array, right: Float32Array, time: number) {
    for (let i = 0; i < left.length; i++) {
      const now = time + i / rate
      while (queue.length && queue[0]!.time <= now + 0.5 / rate) apply(queue.shift()!)
      if (take && capture) {
        take.signal[recorded++] = input?.[i] ?? 0
        capture--
      }
      if (!current || !a) {
        left[i] = right[i] = 0
        continue
      }
      const v = current.window
      const source = a.read()
      let sample = source
      if (join < 1) {
        sample = source * join + (b?.read() ?? 0) * (1 - join)
        join += blendTime
        if (join >= 1) b = undefined
      }
      gain += ((now < current.until ? 1 : 0) - gain) * smooth
      sample *= gain
      if (v.glide) lag += (v.delay * rate - lag) / (v.glide * rate)
      let wet = readDelay(lag)
      // With glide off, interpolate the weights of two fixed read taps,
      // never the offset. No Doppler shift on jumps between delay times.
      if (cross < 1) {
        wet = cross * wet + (1 - cross) * readDelay(former)
        cross += blendTime
      }
      pan += (v.pan - pan) * smooth
      mix += (v.echo - mix) * smooth
      feedback += (v.feedback - feedback) * smooth
      echoes[write] = Math.tanh(sample + wet * feedback)
      if (++write === echoes.length) write = 0
      spill *= 1 - smooth
      tail = wet + spill
      const sum = sample * (1 - 0.5 * mix) + tail * mix
      mean += (sum - mean) * (120 / rate)
      const out = 0.48 * Math.tanh(1.45 * (sum - mean))
      left[i] = out * Math.sqrt(Math.max(0, 0.5 - 0.5 * pan))
      right[i] = out * Math.sqrt(Math.max(0, 0.5 + 0.5 * pan))
    }
  }
  function push(batch: Command[]) {
    // Replace only predictions from the previous pulse, preserving swings.
    const at = batch[0]!.time
    while (queue.length && queue[queue.length - 1]!.time >= at - 1e-8) queue.pop()
    for (const command of batch) queue.push(command)
  }
  return { push, process }
}

const load = audioModule(
  () => `
  const create = ${sluiceKernel.toString()}
  registerProcessor('wf-sluicebox', class extends AudioWorkletProcessor {
    constructor() {
      super()
      this.machine = create(sampleRate)
      this.port.onmessage = ({ data }) => {
        if (!data) this.machine = null
        else if (data === 'received') this.port.postMessage(data)
        else this.machine.push(data)
      }
    }
    process(inputs, outputs) {
      if (!this.machine) return false
      this.machine.process(inputs[0][0], outputs[0][0], outputs[0][1], currentTime)
      return true
    }
  })
`,
)

export function createSluicebox(ctx: BaseAudioContext, output: AudioNode): Processor {
  const input = ctx.createGain()
  input.channelCount = 1
  input.channelCountMode = 'explicit'
  const pending: Command[][] = []
  const history: Entry[] = []
  let owner: Patch | undefined
  function inspect(event: Event) {
    if (event instanceof Reading && owner === event.patch) {
      event.history = history.filter(entry => entry.time <= ctx.currentTime)
    }
  }
  readers.addEventListener('read', inspect)
  let send = (batch: Command[]) => {
    pending.push(batch)
  }
  let script: ScriptProcessorNode | undefined
  let worklet: ReturnType<typeof processorPort> | undefined
  let closed = false,
    lastCard = -1,
    origin = 0,
    previous = -1,
    base = 0,
    previousClock = -1
  function attach(node: AudioNode, push: (batch: Command[]) => void) {
    input.connect(node)
    node.connect(output)
    send = push
    for (const batch of pending) send(batch)
    pending.length = 0
  }
  function buffered() {
    if (closed) return
    const kernel = sluiceKernel(ctx.sampleRate)
    script = ctx.createScriptProcessor(512, 1, 2)
    let frame = Math.round(ctx.currentTime * ctx.sampleRate)
    script.onaudioprocess = ({ inputBuffer: x, outputBuffer: y }) => {
      kernel.process(x.getChannelData(0), y.getChannelData(0), y.getChannelData(1), frame / ctx.sampleRate)
      frame += y.length
    }
    attach(script, kernel.push)
  }
  // A script processor sounds up to two of its buffers late, which is 21 ms. An export
  // would play these slices behind the drums, so there only the worklet will do.
  let loading: ReturnType<typeof processorLoad> | undefined
  if (!ctx.audioWorklet && !('startRendering' in ctx)) buffered()
  else {
    const installed = load(ctx).then(() => {
      if (closed || ctx.state === 'closed') return
      const node = new AudioWorkletNode(ctx, 'wf-sluicebox', { outputChannelCount: [2] })
      worklet = processorPort(ctx, node, 'Sluicebox Arithmetic')
      attach(node, worklet.send)
    })
    loading = processorLoad(ctx, 'Sluicebox Arithmetic', installed, buffered)
  }
  return {
    input,
    get ready() {
      return worklet ? worklet.ready : loading?.ready
    },
    update(p, _root, _tempo, original = p) {
      if (!closed) owner = original
    },
    pulse(p, frame) {
      if (closed) return
      const { step, seconds, time, root } = frame
      if (step < previous) history.length = 0
      const anchor = step >= p.origin! ? p.origin! : 0
      if (step !== previous + 1 || anchor !== origin || previousClock !== p.clock) {
        origin = anchor
        base = time - (step - origin) * seconds
      }
      previousClock = p.clock!
      previous = step
      const age = p.clock ? time - base : step - origin
      const until = time + 2 * seconds
      const batch: Command[] = []
      while (history.length && history.at(-1)!.time >= time - 1e-8) history.pop()
      let t = age
      do {
        const { frame: n, turn, next } = clockAt(p, t)
        const row = rowAt(p, n)
        const window = shape(p, row, root)
        const command: Command = { time: time + t - age, until, window, take: p.take! }
        const index = historyIndex(p, n)
        const last = history.at(-1)
        if (
          !last ||
          last.frame !== n ||
          last.turn !== turn ||
          last.index !== index ||
          last.row.some((value, i) => value !== row[i])
        ) {
          history.push({ time: command.time, frame: n, turn, row, index })
          if (history.length > 64) history.shift()
        }
        if (lastCard !== p.sourceCard) {
          lastCard = p.sourceCard!
          command.clip = preparedSample(lastCard)
        }
        batch.push(command)
        t = next
      } while (p.clock && t < age + 2 * seconds - 1e-8)
      send(batch)
    },
    close() {
      closed = true
      pending.length = 0
      readers.removeEventListener('read', inspect)
      history.length = 0
      owner = undefined
      input.disconnect()
      loading?.close()
      worklet?.close()
      if (script) script.onaudioprocess = null
      script?.disconnect()
      send = () => {}
    },
  }
}

function program(name: string, patch: Patch) {
  return { name, patch: { ...initial, ...patch } }
}

export const device: Module = {
  id: 'sluicebox',
  title: 'Sluicebox Arithmetic',
  kind: 'instrument',
  patterns: true,
  tone: ['sourceCard', 'pitch', 'motion', 'cut', 'drive', 'echo', 'fade'],
  accent: '#79f4c4',
  help: 'Pick a lane to set its seed, operation and operand. Freeze saves the latest calculated frames. Same op averages the other lanes using that operation. A one-second Falls take repeats until you choose Use source. Restarting with Falls selected records a new take.',
  dials,
  create: createSluicebox,
  capture: p => !!p.take,
  presets: [
    program('Coin counter', {}),
    program('Token booth', { sourceCard: loopCard(6) }),
    program('Tidal ledger', {
      sourceCard: held(3),
      division: 1,
      pitch: -7,
      start: 5,
      size: 652,
      fade: 23,
      curve: 12,
      scale: 6,
      motion: 44,
      cut: 2730,
      delay: 397,
      glide: 82,
      echo: 42,
      feedback: 49,
      op2: 7,
      arg2: 0,
    }),
    program('Dividend', {
      sourceCard: held(1),
      clock: 1,
      period: 90,
      resetMs: 1170,
      direction: 1,
      size: 137,
      pitch: 7,
      filter: 1,
      cut: 1450,
      res: 49,
      motion: 89,
      drive: 49,
      echo: 37,
      delay: 152,
      scale: 3,
      op5: 6,
    }),
    program('Long division', {
      sourceCard: held(6),
      division: 2,
      cycle: 32,
      pitch: -12,
      scale: 5,
      size: 1010,
      fade: 38,
      motion: 63,
      drive: 19,
      cut: 1800,
      echo: 52,
      feedback: 61,
      delay: 490,
      glide: 240,
      op1: 5,
      op4: 6,
    }),
  ],
}
