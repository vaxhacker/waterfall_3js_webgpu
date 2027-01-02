import { audioModule } from '@waterfallsim/sdk/audio/module'
import { pulseQueue } from '@waterfallmusic/sdk/constellation/pulse-queue'
import type { Dial, Module, Patch, Processor } from '@waterfallmusic/sdk/constellation/types'
import { processorPort, processorStopped } from '@waterfallmusic/sdk/constellation/voices'

export const species = ['Coral', 'Lime', 'Tide', 'Orchid']
export const pages = ['Roots', 'Soil', 'Grain', 'FX', 'DNA', 'Tides']
export const season = 96
const scales = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
  [0, 2, 3, 5, 7, 8, 10],
  [0, 2, 4, 5, 7, 9, 11],
  [0, 3, 5, 7, 10],
  [0, 7],
  [0],
]
const directions = ['Forward', 'Reverse', 'Alternate', 'Scatter']
const filters = ['Low pass', 'Band pass', 'High pass', 'Ladder']
const destinations = ['Memory', 'Pan', 'Pitch', 'Cutoff']
const clamp = (x: number, min: number, max: number) => Math.max(min, Math.min(x, max))

function dial(key: string, label: string, value: number, min: number, max: number, unit = ''): Dial {
  return { key, label, value, min, max, step: 1, unit, hidden: true }
}
function menu(key: string, label: string, value: number, choices: string[]): Dial {
  return { ...dial(key, label, value, 0, choices.length - 1), choices }
}
function percent(key: string, label: string, value: number) {
  return dial(key, label, value, 0, 100, '%')
}

// The same trait bounds apply to roots, inherited values and offspring.
export const traits = [
  dial('life', 'Lifespan', 20, 4, 64, ' gen'),
  percent('height', 'Height', 95),
  percent('growth', 'Growth', 60),
  percent('greed', 'Competition', 30),
  percent('fruit', 'Fertility', 68),
  percent('age', 'Maturity', 22),
  dial('size', 'Grain size', 127, 15, 360, ' ms'),
  dial('pitch', 'Transpose', 0, -24, 24, ' st'),
  menu('direction', 'Direction', 0, directions),
  percent('fade', 'Fade', 92),
  dial('peak', 'Peak', 50, 10, 90, '%'),
  percent('shape', 'Sharpness', 37),
  dial('cut', 'Cutoff', 5200, 65, 14000, ' Hz'),
  percent('res', 'Resonance', 18),
  dial('delay', 'Echo', 245, 0, 760, ' ms'),
  percent('level', 'Volume', 76),
  dial('pan', 'Pan', 0, -100, 100),
  percent('drive', 'Drive', 15),
]
const magnitudes: Patch = {
  life: 24,
  height: 19,
  growth: 27,
  greed: 12,
  fruit: 0,
  age: 0,
  size: 21,
  pitch: 0,
  direction: 0,
  fade: 10,
  peak: 9,
  shape: 0,
  cut: 13,
  res: 0,
  delay: 12,
  level: 13,
  pan: 26,
  drive: 0,
}
const founders: Patch[] = [
  { pan: -43, site: 13, left: 62, right: 38, bass: 12, lag: 0 },
  {
    pan: 21,
    site: 36,
    left: 25,
    right: 47,
    bass: 57,
    lag: 0,
    pitch: -12,
    growth: 35,
    cut: 1850,
    size: 215,
    filter: 3,
  },
  {
    pan: 55,
    site: 63,
    left: 30,
    right: 55,
    bass: 0,
    lag: 37,
    pitch: 7,
    direction: 1,
    life: 27,
    filter: 1,
    size: 168,
  },
  {
    pan: -12,
    site: 87,
    left: 52,
    right: 30,
    bass: 0,
    lag: 85,
    pitch: 12,
    direction: 2,
    growth: 83,
    size: 69,
    level: 51,
  },
]

function bed(i: number) {
  const base = founders[i]!
  return [
    ...traits,
    menu('scale', 'Scale', 3, ['Chromatic', 'Minor', 'Major', 'Minor pent.', 'Fifths', 'Octaves']),
    menu('filter', 'Filter', 0, filters),
    dial('site', 'Plant at', 50, 4, 96, '%'),
    dial('seeds', 'Founders', 2, 0, 4),
    dial('reseed', 'If extinct', 2, 0, 4, ' seeds'),
    dial('sown', 'Generation planted', 0, 0, season - 1),
    dial('batch', 'Seed batch', i + 1, 1, 9999),
    percent('left', 'Left', 50),
    percent('right', 'Right', 50),
    percent('bass', 'Low pass', 0),
    percent('lag', '230 ms tap', 0),
    dial('notes', 'Note diet', 4095, 0, 4095),
    ...traits.flatMap(t => [
      percent('chance' + t.key, 'Mutate ' + t.label, 14),
      percent('span' + t.key, 'Vary ' + t.label, magnitudes[t.key]!),
    ]),
  ].map(d => ({ ...d, key: d.key + i, label: species[i] + ' ' + d.label, value: base[d.key] ?? d.value }))
}
function tide(i: number) {
  return [
    menu('to' + i, 'Target', i, destinations),
    menu('wave' + i, 'Wave', 2 - i * 2, ['Sine', 'Triangle', 'Perlin']),
    menu('cycle' + i, 'Period', 2 - i, ['1 beat', '2 beats', '4 beats', '8 beats', '16 beats', '32 beats']),
    percent('phase' + i, 'Phase', 25 * i),
    percent('amount' + i, 'Depth', 9 + i * 12),
  ]
}
const dials: Dial[] = [
  ...[
    dial('limit', 'Tree limit', 14, 1, 16),
    menu('pace', 'Generation', 2, ['1/16', '1/8', '1/4', '1/2', '1 bar']),
    dial('memory', 'Memory', 520, 50, 1400, ' ms'),
    dial('wind', 'Wind', 13, -100, 100),
  ].map(d => ({ ...d, hidden: false })),
  dial('edit', 'Species', 0, 0, 3),
  menu('page', 'Page', 0, pages),
  menu(
    'gene',
    'Trait',
    7,
    traits.map(d => d.label),
  ),
  ...species.flatMap((_, i) => bed(i)),
  ...tide(0),
  ...tide(1),
]
const defaults: Patch = Object.fromEntries(dials.map(d => [d.key, d.value]))

function random(key: number) {
  let n = Math.imul(key ^ (key >>> 16), 0x7feb352d)
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}

export type Tree = {
  id: number
  kind: number
  age: number
  x: number
  dna: Patch
  values: Patch
}

export function sprout(p: Patch, kind: number, id: number, x: number, parents?: [Tree, Tree]): Tree {
  const dna: Patch = {},
    values: Patch = {}
  let key = Math.imul(id, 83)
  for (const d of traits) {
    const k = d.key
    // Consume the same three draws even when mutation is off. Editing one
    // locus must never walk the random stream for an unrelated trait.
    const mutate = random(++key) * 100 < p['chance' + k + kind]!
    const parent = random(++key) < 0.5 ? 0 : 1
    const variation = 2 * random(++key) - 1
    dna[k] = parents && !mutate ? parents[parent].dna[k]! : variation
    const range = (d.max - d.min) * (d.choices ? 1 : 0.5)
    const delta = (dna[k]! * p['span' + k + kind]! * range) / 100
    values[k] = clamp(Math.round(p[k + kind]! + delta), d.min, d.max)
  }
  return { id, kind, age: 0, x: clamp(x, 0.033, 0.967), dna, values }
}

export function height(t: Tree) {
  return ((0.24 + 0.76 * (1 - Math.exp((-(t.age + 1) * t.values.growth!) / 290))) * t.values.height!) / 100
}

export function generation(p: Patch, tick: number) {
  return Math.floor(Math.max(0, tick) / 2 ** p.pace!) % season
}

/** Reconstruct the same season at any transport position, including a seek
 * or offline render. Population, replay cost and ancestry are all bounded. */
export function grove(p: Patch, tick: number): Tree[] {
  const gen = generation(p, tick)
  let trees: Tree[] = []
  function plant(i: number, count: number, at: number) {
    for (let j = 0; j < count && trees.length < p.limit!; j++) {
      const id = p['batch' + i]! * 10000 + 100 * at + 5 * i + j
      const x = p['site' + i]! / 100 + (j - (count - 1) / 2) * 0.091
      const tree = sprout(p, i, id, x)
      tree.age = Math.min(tree.values.life! - 1, at === 0 ? 1 + Math.floor(6 * random(id)) : 0)
      trees.push(tree)
    }
  }
  for (let i = 0; i < 4; i++) plant(i, p['seeds' + i]!, 0)
  for (let at = 1; at <= gen; at++) {
    trees = trees.filter(t => ++t.age < t.values.life! && p['sown' + t.kind] !== at)
    // Let manual plantings use their vacated space before a neighbor can.
    for (let i = 0; i < 4; i++) {
      if (p['sown' + i] === at) plant(i, p['seeds' + i]!, at)
    }
    const adults = trees.filter(t => t.age * 100 >= t.values.age! * t.values.life!)
    for (const a of adults) {
      if (!trees.includes(a) || trees.length >= p.limit!) continue
      const key = Math.imul(a.id, 157) + at * 43
      if (random(key) * 100 >= a.values.fruit!) continue
      const mates = adults.filter(b => b !== a && b.kind === a.kind && trees.includes(b))
      const b = mates[Math.floor(random(key + 1) * mates.length)] ?? a
      if (random(key + 2) * 100 >= b.values.fruit!) continue
      const x = a.x + 0.16 * (random(key + 3) * 2 - 1) + 0.0012 * p.wind!
      const child = sprout(p, a.kind, 1e8 + Math.floor(random(key + 4) * 2e9), x, [a, b])
      const near = trees.filter(t => Math.abs(t.x - child.x) < 0.018 + child.values.greed! * 0.00075)
      if (near.length && near.reduce((sum, t) => sum + t.values.greed!, 0) >= child.values.greed!) continue
      trees = trees.filter(t => !near.includes(t))
      trees.push(child)
    }
    for (let i = 0; i < 4; i++) {
      const count = p['seeds' + i]!
      if (!count || trees.some(t => t.kind === i)) continue
      plant(i, p['reseed' + i]!, at)
    }
  }
  return trees
}

/** Coherent 1D gradient noise or periodic motion locked to the host step. */
export function tideValue(p: Patch, i: number, tick: number) {
  const t = tick / (4 * 2 ** p['cycle' + i]!) + p['phase' + i]! / 100
  const n = Math.floor(t),
    f = t - n
  const a = random(n + i * 307 + 1) * 2 - 1
  const b = random(n + i * 307 + 2) * 2 - 1
  const u = f * f * f * (f * (f * 6 - 15) + 10)
  const v =
    p['wave' + i] === 0
      ? Math.sin(2 * Math.PI * f)
      : p['wave' + i] === 1
        ? 1 - 4 * Math.abs(f - 0.5)
        : 2 * (a * f * (1 - u) + b * (f - 1) * u)
  return (v * p['amount' + i]!) / 100
}

export function tune(value: number, scale: number) {
  const notes = scales[scale]!
  const k = Math.floor(value / 12) * 12
  return [...notes, 12].reduce(
    (best, n) => (Math.abs(k + n - value) < Math.abs(best - value) ? n + k : best),
    k,
  )
}

export function canopy(p: Patch, tick: number, time: number, seconds: number) {
  const trees = grove(p, tick)
  const amounts = [0, 0, 0, 0]
  for (let i = 0; i < 2; i++) {
    const to = p['to' + i]!
    amounts[to] = amounts[to]! + tideValue(p, i, tick)
  }
  const soil = species.map((_, i) => {
    const levels = ['left', 'right', 'bass', 'lag'].map(k => p[k + i]! / 100)
    const norm = Math.max(
      1,
      levels.reduce((a, b) => a + b),
    )
    return { levels: levels.map(v => v / norm), notes: p['notes' + i]! }
  })
  const grains = trees.map(t => {
    const v = t.values
    const pitch = tune(clamp(v.pitch! + amounts[2]! * 12, -24, 24), p['scale' + t.kind]!)
    const pan = ((1 + clamp(v.pan! / 100 + amounts[1]!, -1, 1)) * Math.PI) / 4
    const gain = (v.level! * 0.011) / Math.sqrt(Math.max(3, trees.length))
    const back = (clamp(1 - height(t) + amounts[0]! / 2, 0, 1) * p.memory!) / 1000
    return {
      id: t.id,
      soil: t.kind,
      back,
      pitch: 2 ** (pitch / 12),
      left: gain * Math.cos(pan),
      right: gain * Math.sin(pan),
      filter: p['filter' + t.kind]!,
      cutoff: v.cut! * 2 ** (amounts[3]! * 2),
      v,
    }
  })
  return { grains, soil, time, seconds }
}
type Canopy = ReturnType<typeof canopy>
type Message = Canopy | { cancel: number }

/** One self-contained kernel for the audio thread, offline rendering and PCM probes. */
export function estuary(rate: number, makeQueue: typeof pulseQueue = pulseQueue) {
  type Grain = Canopy['grains'][number]
  type Voice = ReturnType<typeof start>
  const size = Math.ceil(rate * 3.4)
  const tap = new Float32Array(Math.ceil(rate * 0.23))
  const echoL = new Float32Array(Math.ceil(rate * 0.8)),
    echoR = new Float32Array(echoL.length)
  const analysis = Math.ceil(rate * 0.06)
  const beds = Array.from({ length: 4 }, () => ({
    audio: new Float32Array(size),
    raw: new Float32Array(analysis),
    gate: 0,
    note: -1,
  }))
  const pulses = makeQueue<Canopy>()
  let active: Canopy | undefined
  const voices: Voice[] = []
  let write = 0,
    echo = 0,
    lag = 0,
    low = 0,
    untilTest = 0
  const stride = Math.max(1, Math.floor(rate / 5500))
  const count = Math.ceil(rate / stride / 50)
  const difference = new Float64Array(count + 1)
  // A first deep dip in the normalized difference curve gives the fundamental.
  // Restrict the diet to reasonably periodic signals and refine the lag to a
  // fraction of a sample before mapping it to the nearest MIDI pitch class.
  function detect(data: Float32Array) {
    if (write < 2 * count * stride) return -1
    let total = 0
    let previous = 1
    const end = (write % analysis) + analysis - 1
    for (let offset = 1; offset <= count; offset++) {
      let sum = 0
      for (let j = end; j > end - count * stride; j -= stride) {
        const d = data[j % analysis]! - data[(j - offset * stride) % analysis]!
        sum += d * d
      }
      total += sum
      difference[offset] = total < 1e-8 ? 1 : (sum * offset) / total
      if (offset > 5 && previous < 0.18 && difference[offset]! > previous) {
        const a = difference[offset - 2]!,
          b = difference[offset]!
        const delta = (a - b) / (2 * (a + b - 2 * previous))
        const frequency = rate / (stride * (offset - 1 + delta))
        return Math.round(69 + 12 * Math.log2(frequency / 440)) % 12
      }
      previous = difference[offset]!
    }
    return -1
  }
  function start(g: Grain, iteration: number) {
    const v = g.v
    const n = Math.round((v.size! * rate) / 1000)
    const reverse =
      v.direction === 1 ||
      (v.direction === 2 && iteration % 2 === 1) ||
      (v.direction === 3 && Math.sin(g.id + iteration * 7853) > 0)
    const speed = reverse ? -g.pitch : g.pitch
    const behind = Math.ceil(g.back * rate + Math.max(0, (speed - 1) * n)) + 2
    const read = (write - behind + size) % size
    const angle = Math.PI * Math.min(0.4, g.cutoff / rate)
    const alpha = Math.sin(2 * angle) / (1.4 + v.res! * 0.092)
    const cos = Math.cos(2 * angle),
      scale = 1 / (1 + alpha)
    const b0 = g.filter === 0 ? (1 - cos) / 2 : g.filter === 1 ? alpha : (1 + cos) / 2
    const pole = Math.tan(angle) / (1 + Math.tan(angle))
    return {
      g,
      n,
      read,
      speed,
      iteration,
      pos: 0,
      peak: v.peak! * 0.01,
      fade: 1 / Math.max(0.035, v.fade! / 100),
      power: 0.5 + 0.045 * v.shape!,
      drive: 1 + v.drive! * 0.075,
      delay: Math.round((v.delay! * rate) / 1000),
      b0: b0 * scale,
      b1: g.filter === 1 ? 0 : (g.filter === 0 ? 2 : -2) * b0 * scale,
      b2: (g.filter === 1 ? -b0 : b0) * scale,
      a1: -2 * cos * scale,
      a2: (1 - alpha) * scale,
      pole,
      fb: 0.033 * v.res!,
      z1: 0,
      z2: 0,
      z3: 0,
      z4: 0,
    }
  }
  function filter(t: Voice, x: number) {
    if (t.g.filter !== 3) {
      const y = t.b0 * x + t.z1
      t.z1 = t.b1 * x + t.z2 - t.a1 * y
      t.z2 = t.b2 * x - t.a2 * y
      return y
    }
    // Solve the feedback around four trapezoidal integrators before advancing
    // any stage. The denominator accounts for this sample's feedthrough.
    const g = t.pole
    const sum = (1 - g) * (t.z4 + g * (t.z3 + g * (t.z2 + g * t.z1)))
    const input = ((1 + t.fb) * x - t.fb * sum) / (1 + t.fb * g * g * g * g)
    const a = t.z1 + g * (input - t.z1)
    const b = t.z2 + g * (a - t.z2)
    const c = t.z3 + g * (b - t.z3)
    const d = t.z4 + g * (c - t.z4)
    t.z1 = 2 * a - t.z1
    t.z2 = 2 * b - t.z2
    t.z3 = 2 * c - t.z3
    t.z4 = 2 * d - t.z4
    return d
  }
  function process(
    l: Float32Array | undefined,
    r: Float32Array | undefined,
    outL: Float32Array,
    outR: Float32Array,
    time: number,
  ) {
    for (let i = 0; i < outL.length; i++) {
      const now = time + i / rate
      while (pulses.next && pulses.next.time <= now) {
        active = pulses.take()!
        const next = active
        // Adopt new traits at the next zero of each window. Removed trees
        // complete the current grain but never launch another one.
        for (const g of next.grains) {
          if (!voices.some(t => t.g.id === g.id) && voices.length < 32) voices.push(start(g, 0))
        }
      }
      if (active && now > active.time + 2 * active.seconds) active = undefined
      const left = l?.[i] ?? 0,
        right = r?.[i] ?? left
      const mid = (left + right) * 0.5
      low += (mid - low) * Math.min(1, 2200 / rate)
      for (let j = 0; j < 4; j++) {
        const s = active?.soil[j],
          bed = beds[j]!,
          a = s?.levels
        const sample = a ? a[0]! * left + a[1]! * right + a[2]! * low + a[3]! * tap[lag]! : 0
        bed.raw[write % analysis] = sample
        const mask = s?.notes ?? 0
        if (mask !== 4095 && mask && untilTest === 0) bed.note = detect(bed.raw)
        const allow = bed.note >= 0 && (mask & (1 << bed.note)) !== 0
        bed.gate += ((allow ? 1 : 0) - bed.gate) * Math.min(1, 420 / rate)
        // Gate the material as it enters memory. Align the sample with the
        // middle of the pitch estimate so old grains retain their contents.
        const offset = (write + analysis - count * stride) % analysis
        bed.audio[write % size] = mask === 4095 ? sample : mask ? bed.raw[offset]! * bed.gate : 0
      }
      if (--untilTest < 0) untilTest = Math.floor(rate / 50)
      tap[lag] = mid
      lag = (lag + 1) % tap.length
      let wetL = echoL[echo]!,
        wetR = echoR[echo]!
      echoL[echo] = echoR[echo] = 0
      for (let j = voices.length - 1; j >= 0; j--) {
        let t = voices[j]!
        if (t.pos >= t.n) {
          const id = t.g.id
          const next = active?.grains.find(g => g.id === id)
          if (!next) {
            voices.splice(j, 1)
            continue
          }
          t = start(next, t.iteration + 1)
          voices[j] = t
        }
        const bed = beds[t.g.soil]!
        const index = Math.floor(t.read)
        const x = bed.audio[index]!,
          y = bed.audio[(index + 1) % size]!
        const sample = x + (y - x) * (t.read - index)
        t.read += t.speed
        if (t.read >= size) t.read -= size
        if (t.read < 0) t.read += size
        const phase = t.pos++ / (t.n - 1)
        const u = phase < t.peak ? phase / t.peak : (1 - phase) / (1 - t.peak)
        const envelope = Math.sin((Math.min(1, u * t.fade) * Math.PI) / 2) ** t.power
        const signal = filter(t, Math.tanh(sample * t.drive) / Math.sqrt(t.drive)) * envelope
        const a = signal * t.g.left,
          b = signal * t.g.right
        wetL += a
        wetR += b
        if (t.delay) {
          const to = (echo + t.delay) % echoL.length
          echoL[to] = echoL[to]! + a * 0.42
          echoR[to] = echoR[to]! + b * 0.42
        }
      }
      outL[i] = Math.tanh(wetL)
      outR[i] = Math.tanh(wetR)
      echo = (echo + 1) % echoL.length
      write++
    }
  }
  function receive(message: Message) {
    if ('cancel' in message) pulses.cancel(message.cancel)
    else pulses.push(message)
  }
  return { process, receive }
}

export function mangroveSource() {
  return `
  const nursery = ${estuary.toString()}
  registerProcessor('wf-mangrove', class extends AudioWorkletProcessor {
    constructor() {
      super()
      this.live = true
      this.dsp = nursery(sampleRate, ${pulseQueue.toString()})
      this.port.onmessage = ({ data }) => {
        if (data === 'received') this.port.postMessage(data)
        else if (data) this.dsp.receive(data)
        else this.live = false
      }
    }
    process(ins, outs) {
      if (!this.live) return false
      this.dsp.process(ins[0][0], ins[0][1], outs[0][0], outs[0][1], currentTime)
      return true
    }
  })`
}
const install = audioModule(mangroveSource)

function create(ctx: BaseAudioContext, output: AudioNode): Processor {
  const input = ctx.createGain()
  const pending: Message[] = []
  let node: AudioWorkletNode | ScriptProcessorNode | undefined
  let send = (message: Message) => {
    pending.push(message)
  }
  let closed = false
  function attach(n: AudioWorkletNode | ScriptProcessorNode, push: (message: Message) => void) {
    node = n
    input.connect(n)
    n.connect(output)
    send = push
    for (const message of pending) send(message)
    pending.length = 0
  }
  function offline() {
    if (closed) return
    const dsp = estuary(ctx.sampleRate)
    const script = ctx.createScriptProcessor(512, 2, 2)
    script.onaudioprocess = ({ inputBuffer: x, outputBuffer: y, playbackTime }) => {
      dsp.process(
        x.getChannelData(0),
        x.getChannelData(1),
        y.getChannelData(0),
        y.getChannelData(1),
        playbackTime - x.duration,
      )
    }
    attach(script, dsp.receive)
  }
  let ready: Promise<void> | undefined
  let rendering: ReturnType<typeof processorPort> | undefined
  if (!ctx.audioWorklet) offline()
  else
    ready = install(ctx).then(() => {
      if (closed) return
      const processor = new AudioWorkletNode(ctx, 'wf-mangrove', { outputChannelCount: [2] })
      if ('startRendering' in ctx) {
        // A short export can finish before even the first pulse reaches
        // the worklet. Confirm queued pulses and later edits in order.
        rendering = processorPort(ctx, processor, device.title)
        attach(processor, rendering.send)
        return rendering.ready
      }
      processor.onprocessorerror = () => processorStopped(ctx, device.title, output)
      attach(processor, message => processor.port.postMessage(message))
    })
  return {
    input,
    get ready() {
      return rendering?.ready ?? ready
    },
    update() {
      /* The grain schedule and soil mixes are sampled at each host pulse. */
    },
    pulse(p, f) {
      if (!closed) send(canopy(p, f.step, f.time, f.seconds))
    },
    cancelPulses(from) {
      if (!closed) send({ cancel: from })
    },
    close() {
      closed = true
      input.disconnect()
      if (rendering) {
        rendering.close()
        rendering = undefined
      } else if (node) {
        if ('port' in node) {
          node.port.postMessage(null)
          node.port.close()
        } else node.onaudioprocess = null
        node.disconnect()
      }
      pending.length = 0
      node = undefined
      send = () => {}
    },
  }
}

export const device: Module = {
  tone: ['memory', 'wind'],
  id: 'mangrove',
  kind: 'effect',
  bufferFrames: 512,
  patterns: true,
  title: 'Mangrove Jamboree',
  accent: '#71f3c4',
  help: 'Pick a species and tap the lagoon to plant it. Each tree loops a grain of the incoming sound. Taller trees hear fresher audio.',
  dials,
  create,
  presets: [
    { name: 'Firefly ferry', patch: { ...defaults } },
    {
      name: 'Blue tide',
      patch: {
        ...defaults,
        edit: 2,
        page: 2,
        pace: 3,
        memory: 1250,
        seeds0: 0,
        pitch1: -7,
        direction1: 1,
        size1: 355,
        direction2: 1,
        size2: 304,
        pitch2: -5,
        spanpitch2: 32,
        scale2: 1,
        direction3: 1,
        pitch3: 0,
        delay2: 640,
        amount0: 28,
        amount1: 49,
      },
    },
    {
      name: 'Crab parade',
      patch: {
        ...defaults,
        edit: 1,
        page: 3,
        pace: 0,
        limit: 11,
        memory: 193,
        size0: 42,
        size1: 58,
        size2: 35,
        size3: 24,
        filter0: 2,
        cut0: 725,
        res0: 32,
        filter1: 3,
        cut1: 3800,
        res1: 60,
        age1: 5,
        fruit1: 94,
        delay0: 71,
        delay1: 147,
        delay2: 228,
        delay3: 107,
        wind: -63,
        spansize0: 29,
        spanpitch1: 44,
        chancepitch1: 77,
        amount0: 0,
      },
    },
  ],
}
