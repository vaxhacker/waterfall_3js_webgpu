import { sectionTerms } from '@waterfallsim/sdk/audio/dynamic-eq'
import { streamOutput } from '@waterfallmusic/sdk/constellation/fourotters'
import { matchedShifter } from '@waterfallmusic/sdk/constellation/opalfall'
import type { Dial, Module, Patch, Processor } from '@waterfallmusic/sdk/constellation/types'
import { processorStopped } from '@waterfallmusic/sdk/constellation/voices'
import { type MasterSection, masterCoefficients, masterResponse } from '@waterfallsim/sdk/audio/mastering'
import { audioModule } from '@waterfallsim/sdk/audio/module'
import { peakReader } from '@waterfallsim/sdk/audio/nodes'
import { atRate, soundShelf, unroll } from '@waterfallsim/studio/scene/held-sound'

export const bands = [
  { key: 'hp', label: 'High pass', type: 'highpass', hz: 145, q: 0.71 },
  { key: 'bell', label: 'Peak', type: 'peaking', hz: 1420, q: 1.2 },
  { key: 'lp', label: 'Low pass', type: 'lowpass', hz: 9800, q: 0.71 },
] as const
const flag = (key: string, label: string, value = 1): Dial => ({
  key,
  label,
  min: 0,
  max: 1,
  step: 1,
  value,
  hidden: true,
})
export const peakDefault = 4

const dials: Dial[] = [
  { key: 'pre', label: 'Pre-delay', min: 0, max: 1000, step: 1, value: 23, unit: ' ms' },
  { key: 'size', label: 'Size', min: 0, max: 100, step: 1, value: 68, unit: '%' },
  { key: 'decay', label: 'Decay', min: 1, max: 60, step: 0.1, value: 13, unit: ' s' },
  { key: 'diffuse', label: 'Diffusion', min: 0, max: 100, step: 1, value: 66, unit: '%' },
  { key: 'pitch', label: 'Pitch', min: -12, max: 12, step: 1, value: 12, unit: ' st' },
  { key: 'mod', label: 'Motion', min: 0, max: 100, step: 1, value: 34, unit: '%' },
  { key: 'shimmer', label: 'Shimmer', min: 0, max: 100, step: 1, value: 61, unit: '%' },
  { key: 'damp', label: 'Damping', min: 0, max: 100, step: 1, value: 29, unit: '%' },
  { key: 'width', label: 'Width', min: 0, max: 200, step: 1, value: 132, unit: '%' },
  flag('freeze', 'Freeze', 0),
  flag('limit', 'Limit'),
  flag('dry', 'Dry scope'),
  flag('wet', 'Wet scope'),
  ...bands.flatMap(({ key, label, hz, q }) => [
    flag(key, label),
    { key: key + 'Hz', label: label + ' frequency', min: 20, max: 20000, step: 1, value: hz, hidden: true },
    { key: key + 'Q', label: label + ' Q', min: 0.25, max: 8, step: 0.01, value: q, hidden: true },
  ]),
  { key: 'gain', label: 'Peak gain', min: -18, max: 18, step: 0.1, value: peakDefault, hidden: true },
]
const initial: Patch = Object.fromEntries(dials.map(d => [d.key, d.value]))

function sections(p: Patch): MasterSection[] {
  return bands
    .filter(b => p[b.key])
    .map(({ key, type }) => ({
      type,
      hz: p[key + 'Hz']!,
      q: p[key + 'Q']!,
      gain: key === 'bell' ? p.gain! : 0,
    }))
}

export function response(p: Patch, rate = 48000) {
  return masterResponse(sections(p), rate, 0, false, 1, 0)
}

/** One RT60 per delay length for the static, unfiltered room. Absorption and
 * transposition trade some of that energy for a darker or moving tail. */
export function roomPlan(p: Patch, rate: number) {
  const times = [29.7, 34.1, 38.3, 43.9, 51.1, 58.7, 63.1, 71.9]
  const lengths = times.map(ms => Math.round(rate * 0.001 * ms * (0.33 + 0.013 * p.size!)))
  function section(s: MasterSection) {
    const [g, k, direct, band, low] = sectionTerms(masterCoefficients(s, rate))
    return { g, direct, band, low, scale: 1 / (1 + g * (g + k)) }
  }
  const ratio = 2 ** (p.pitch! / 12)
  return {
    lengths,
    decay: lengths.map(n => 10 ** ((-3 * n) / (p.decay! * rate))),
    pre: Math.round(rate * 0.001 * p.pre!),
    diffuse: (0.73 * p.diffuse!) / 100,
    motion: (rate * 0.0016 * p.mod!) / 100,
    damp: 1 - 0.95 * (p.damp! / 100) ** 1.5,
    shift: (1 - ratio) / (0.06 * rate),
    send: p.pitch ? (0.87 * p.shimmer!) / 100 : 0,
    // An upward shift reads faster than real time. Roll off the top of its input first.
    guard:
      ratio > 1 ? [section({ type: 'lowpass', hz: (rate * 0.415) / ratio, q: Math.SQRT1_2, gain: 0 })] : [],
    freeze: !!p.freeze,
    limit: !!p.limit,
    width: p.width! / 100,
    bands: (p.hp ? 1 : 0) | (p.bell ? 2 : 0) | (p.lp ? 4 : 0),
    filters: sections(p).map(section),
  }
}
type Room = ReturnType<typeof roomPlan>

/** The same sample loop runs in the worklet, the offline adapter and numerical tests.
 * All rings are per processor. No allocation or clock lookup in the sample loop. */
export function mistKernel(rate: number, shifter = matchedShifter, inOrder = unroll, output = streamOutput) {
  const leftOut = output(rate),
    rightOut = output(rate)
  const frames = (ms: number) => Math.round((rate * ms) / 1000)
  const stereo = (ms: number) => [new Float32Array(frames(ms) + 2), new Float32Array(frames(ms) + 2)] as const
  const pre = stereo(1000)
  const room = Array.from({ length: 8 }, () => new Float32Array(frames(125)))
  const delay = new Float64Array(8),
    tail = new Float64Array(8),
    taps = new Float64Array(8)
  const heads = stereo(62)
  const readers = heads.map(() => shifter(rate, frames(60)))
  const glide = 1 - Math.exp(-1 / (rate * 0.009))
  const release = 1 - Math.exp(-1 / (rate * 0.095))
  let write = 0,
    entry = 0,
    grain = 0,
    lfo = 0,
    pressure = 1
  let gap = 0,
    motion = 0,
    width = 1,
    send = 0,
    gate = 1
  let plan: Room | undefined
  // A fresh engine has no room history. Only a frozen first patch arms a
  // capture. Switching from Live to Freeze still closes input immediately.
  let capture = 0
  // Whether the host has a copy of this frozen room.
  let told = false

  let scatter = 1,
    drain = 0
  function diffuser(short: number, middle: number, long: number) {
    // Uneven pairs fill the gaps between early reflections. Split after
    // rounding so zero diffusion still gives the same delay at every rate.
    function pair(ms: number, fraction: number) {
      const n = frames(ms),
        first = Math.round(n * fraction)
      return [first, n - first].map(length => ({ ring: new Float32Array(length), pos: 0 }))
    }
    const stages = [...pair(short, 0.21), ...pair(middle, 0.35), ...pair(long, 0.42)]
    // At zero diffusion every sample traverses all six delays.
    drain = Math.max(
      drain,
      stages.reduce((n, stage) => n + stage.ring.length, 0),
    )
    return (x: number, g: number) => {
      for (let i = 0; i < stages.length; i++) {
        const stage = stages[i]!
        // Orthogonal scattering keeps stored energy intact as diffusion moves.
        const delayed = stage.ring[stage.pos]!
        const y = delayed * scatter + x * g
        stage.ring[stage.pos] = x * scatter - delayed * g
        if (++stage.pos === stage.ring.length) stage.pos = 0
        x = y
        g = -g
      }
      return x
    }
  }
  const spreadL = diffuser(2.91, 4.73, 8.29),
    spreadR = diffuser(3.17, 5.09, 7.61)

  function equalizer() {
    const z = new Float64Array(6)
    return (x: number, filters: Room['filters']) => {
      for (let i = 0; i < filters.length; i++) {
        const c = filters[i]!,
          j = i * 2
        // Integrator states stay meaningful across cutoff changes, even
        // when a live drag moves a pole from 12 kHz to 20 Hz in one block.
        const a = z[j]!,
          b = z[j + 1]!
        const band = (a + c.g * (x - b)) * c.scale
        const low = b + c.g * band
        z[j] = 2 * band - a
        z[j + 1] = 2 * low - b
        x = c.direct * x + c.band * band + c.low * low
      }
      return x
    }
  }
  const guardL = equalizer(),
    guardR = equalizer()
  let eqL = equalizer(),
    eqR = equalizer()
  function update(next: Room) {
    if (!plan) {
      delay.set(next.lengths)
      gap = next.pre
      width = next.width
      capture = next.freeze ? -1 : 0
      gate = next.freeze ? 0 : 1
      motion = gate * next.motion
      send = gate * next.send
    } else if (plan.bands !== next.bands) {
      // The other filters start from silence, in the middle of a wave.
      eqL = equalizer()
      eqR = equalizer()
      leftOut.switchMode()
      rightOut.switchMode()
    }
    if (!next.freeze) {
      capture = 0
      told = false
    }
    scatter = Math.sqrt(1 - next.diffuse ** 2)
    plan = next
  }

  function read(line: Float32Array, pos: number) {
    if (pos < 0) pos += line.length
    const j = Math.floor(pos),
      a = line[j]!
    return a + (line[j + 1 === line.length ? 0 : j + 1]! - a) * (pos - j)
  }
  function smooth(a: number, b: number) {
    return Math.abs(b - a) < 0.00001 ? b : a + glide * (b - a)
  }

  function process(
    l: Float32Array | undefined,
    r: Float32Array | undefined,
    left: Float32Array,
    right: Float32Array,
  ) {
    const p = plan
    if (!p) {
      left.fill(0)
      right.fill(0)
      return
    }
    for (let n = 0; n < left.length; n++) {
      const a = l?.[n] ?? 0,
        b = r?.[n] ?? a
      if (capture < 0 && (Math.abs(a) > 1e-5 || Math.abs(b) > 1e-5)) {
        // Hold the tap until the first hit clears the pre-delay and diffusers.
        gap = p.pre
        capture = frames(50) + gap + drain
      }
      // Allow the first 50 ms of sound through the pre-delay before sealing
      // the room. The locked network then keeps its own tail as usual.
      gate = p.freeze ? Number(capture > 0) : smooth(gate, 1)
      if (capture <= 0) gap = smooth(gap, p.pre)
      const writing = capture > 0 ? Number(capture-- > gap + drain) : gate
      width = smooth(width, p.width)
      motion = smooth(motion, p.freeze ? 0 : p.motion)
      send = smooth(send, p.freeze ? 0 : p.send)
      pre[0][entry] = writing * (Number.isFinite(a) ? Math.max(-4, Math.min(4, a)) : 0)
      pre[1][entry] = writing * (Number.isFinite(b) ? Math.max(-4, Math.min(4, b)) : 0)
      const x = gate * spreadL(read(pre[0], entry - gap), p.diffuse)
      const y = gate * spreadR(read(pre[1], entry - gap), p.diffuse)
      if (++entry === pre[0].length) entry = 0

      // Delay lengths settle on whole samples. Freeze locks the lossless
      // network and bypasses absorption, modulation and pitch injection.
      const wobble = Math.sin(lfo) * motion
      lfo += (2 * Math.PI * 0.37) / rate
      if (lfo > 2 * Math.PI) lfo -= 2 * Math.PI
      for (let i = 0; i < 8; i++) {
        const target = p.freeze ? Math.round(delay[i]!) : p.lengths[i]!
        delay[i] = smooth(delay[i]!, target)
        const offset = i === 0 ? wobble : i === 6 ? -wobble : 0
        const s = read(room[i]!, write - delay[i]! - offset)
        tail[i] = p.freeze ? s : tail[i]! + p.damp * (s - tail[i]!)
        taps[i] = tail[i]! * (p.freeze ? 1 : p.decay[i]!)
      }
      // Keep disjoint taps and reduce the strongest mono modes on both sides.
      const outL = 0.43 * (tail[1]! + tail[3]! - tail[6]! - tail[7]!)
      const outR = 0.43 * (tail[0]! - tail[2]! - tail[4]! + tail[5]!)

      // Orthonormal eight-way scattering. Two outputs return through a pitch
      // shifter each, which joins its grains where the waveforms match.
      for (let stride = 1; stride < 8; stride *= 2) {
        for (let j = 0; j < 8; j += stride * 2) {
          for (let i = j; i < j + stride; i++) {
            const u = taps[i]!,
              v = taps[i + stride]!
            taps[i] = u + v
            taps[i + stride] = u - v
          }
        }
      }
      for (let i = 0; i < 8; i++) {
        let v = taps[i]! * Math.SQRT1_2 * 0.5
        if (i === 3 || i === 4) {
          const ring = heads[i === 3 ? 0 : 1]
          ring[grain] = i === 3 ? guardL(v, p.guard) : guardR(v, p.guard)
          if (send) {
            const shifted = readers[i - 3]!.tick(ring, grain, p.shift * 0.06 * rate)
            v += send * (shifted - v)
          }
        }
        v += 0.23 * (i & 1 ? y : x) * (i === 2 || i === 5 ? -1 : 1)
        room[i]![write] = Math.max(-2, Math.min(2, v))
      }
      if (++grain === heads[0].length) grain = 0
      if (++write === room[0]!.length) write = 0

      const u = eqL(outL, p.filters),
        v = eqR(outR, p.filters)
      const mid = (u + v) * 0.5,
        side = (u - v) * 0.5 * width
      const peak = Math.max(Math.abs(mid + side), Math.abs(mid - side))
      pressure = Math.min(pressure + release * (1 - pressure), 0.94 / Math.max(peak, 0.94))
      left[n] = leftOut.sample((mid + side) * (p.limit ? pressure : 1))
      right[n] = rightOut.sample((mid - side) * (p.limit ? pressure : 1))
    }
  }
  /** What goes round in the frozen room, once for each freeze: the last delay length of
   * each line. From the moment all lengths are whole nothing of it gets lost. */
  function held() {
    if (told || !plan?.freeze || capture || motion || send || !delay.every(Number.isInteger)) return
    told = true
    return room.map((line, i) => inOrder(line, (write - delay[i]! + line.length) % line.length, delay[i]!))
  }
  /** Go on with the frozen room of an earlier processor. */
  function load(parts: readonly Float32Array[]) {
    write = 0
    room.forEach((line, i) => {
      const length = Math.min(parts[i]!.length, line.length - 2)
      line.fill(0)
      line.set(parts[i]!.subarray(0, length), line.length - length)
      delay[i] = length
    })
    capture = gate = motion = send = 0
    told = true
  }
  return { update, process, held, load }
}

export const mistSource = () => `
const makeRoom = ${mistKernel.toString()}
registerProcessor('wf-highmist', class extends AudioWorkletProcessor {
  constructor() {
    super()
    this.room = makeRoom(sampleRate, ${matchedShifter.toString()}, ${unroll.toString()}, ${streamOutput.toString()})
    this.open = true
    this.port.onmessage = ({data}) => {
      if (!data) return void (this.open = false)
      this.generation = data.generation
      this.room.update(data.room)
      if (data.held) this.room.load(data.held)
    }
  }
  process(inputs, outputs) {
    if (!this.open) return false
    this.room.process(inputs[0][0], inputs[0][1], outputs[0][0], outputs[0][1])
    const held = this.room.held()
    if (held) this.port.postMessage({generation: this.generation, parts: held}, held.map(line => line.buffer))
    return true
  }
})
`
const load = audioModule(mistSource)

// Synchronous read requests only. Audio and FFT history stay in the processor.
// A modulated patch is a copy, so suppress ambiguous matches across decks.
type Meter = () => { dry: Float32Array; wet: Float32Array; rate: number }
const requests = new EventTarget()
class Reading extends Event {
  readonly patch: Patch
  readonly direct: Meter[] = []
  readonly copies: Meter[] = []
  constructor(patch: Patch) {
    super('mist')
    this.patch = patch
  }
}
export function spectra(patch: Patch) {
  const request = new Reading(patch)
  requests.dispatchEvent(request)
  const choices = request.direct.length ? request.direct : request.copies
  return choices.length === 1 ? choices[0]!() : undefined
}

export function create(
  ctx: BaseAudioContext,
  output: AudioNode,
  strip?: string,
  address = 'highmist',
): Processor {
  const input = ctx.createGain(),
    wet = ctx.createGain()
  wet.connect(output)
  let original: ReturnType<typeof peakReader> | undefined
  let treated: ReturnType<typeof peakReader> | undefined
  const dryBins = new Float32Array(128),
    wetBins = new Float32Array(128)
  let current: Patch | undefined, previous: Patch | undefined
  let closed = false
  let unavailable = false
  let node: AudioWorkletNode | undefined, fallback: ScriptProcessorNode | undefined
  let generation = 0
  type Message = { generation: number; room: Room; held: readonly Float32Array[] | undefined }
  let send: ((message: Message) => void) | undefined
  const shelf = soundShelf(ctx, address, strip)
  /** The settings, and with `recall` also the frozen room, which outlives the processor that
   * it began in. Both go in one message. A block between two of them could report the room
   * that is heard now, and the shelf would lose the old one. */
  function message(p: Patch, recall: boolean): Message {
    const sound = recall && p.freeze ? shelf.read() : undefined
    return {
      generation,
      room: roomPlan(p, ctx.sampleRate),
      held: sound && atRate(sound, ctx.sampleRate),
    }
  }

  function measure() {
    if (current?.dry) {
      original ??= peakReader(ctx, input)
      original.spectrum(dryBins)
    }
    if (current?.wet) {
      treated ??= peakReader(ctx, wet)
      treated.spectrum(wetBins)
    }
    return { dry: dryBins, wet: wetBins, rate: ctx.sampleRate }
  }
  function inspect(request: Event) {
    if (!(request instanceof Reading) || !current) return
    if (request.patch === current) request.direct.push(measure)
    else if (dials.every(d => !d.hidden || current?.[d.key] === request.patch[d.key]))
      request.copies.push(measure)
  }
  requests.addEventListener('mist', inspect)
  function attach(unit: AudioNode, post: (message: Message) => void) {
    send = post
    if (current) send(message(current, true))
    input.connect(unit)
    unit.connect(wet)
  }
  function offline() {
    if (closed) return
    const kernel = mistKernel(ctx.sampleRate)
    fallback = ctx.createScriptProcessor(512, 2, 2)
    fallback.onaudioprocess = ({ inputBuffer: src, outputBuffer: dest }) => {
      try {
        kernel.process(
          src.getChannelData(0),
          src.getChannelData(1),
          dest.getChannelData(0),
          dest.getChannelData(1),
        )
        const parts = kernel.held()
        if (parts) shelf.keep({ parts })
      } catch (error) {
        unavailable = true
        throw error
      }
    }
    attach(fallback, ({ room, held }) => {
      kernel.update(room)
      if (held) kernel.load(held)
    })
  }
  let ready: Promise<void> | undefined
  if (!ctx.audioWorklet) offline()
  else
    ready = load(ctx).then(() => {
      if (closed) return
      const live = new AudioWorkletNode(ctx, 'wf-highmist', { outputChannelCount: [2] })
      node = live
      live.onprocessorerror = () => {
        unavailable = true
        processorStopped(ctx, device.title, output)
      }
      type Capture = { generation: number; parts: Float32Array[] }
      live.port.onmessage = ({ data }: MessageEvent<Capture>) => {
        if (!closed && current?.freeze && data.generation === generation && !shelf.restored()) {
          shelf.keep({ parts: data.parts })
        }
      }
      attach(live, message => live.port.postMessage(message))
    })
  return {
    input,
    ready,
    get unavailable() {
      return unavailable
    },
    pulse() {},
    update(p) {
      if (closed) return
      current = p
      // Undo can bring back another room without moving a dial.
      const restored = !!p.freeze && shelf.restored()
      if (previous && !restored && dials.every(d => previous![d.key] === p[d.key])) return
      // A queued capture survives a dial edit, but expires on thaw or Undo.
      if (restored || !!p.freeze !== !!previous?.freeze) generation++
      if (!p.dry) {
        original?.disconnect()
        original = undefined
      }
      if (!p.wet) {
        treated?.disconnect()
        treated = undefined
      }
      send?.(message(p, !previous || restored))
      if (!p.freeze) shelf.drop()
      previous = { ...p }
    },
    close() {
      if (closed) return
      closed = true
      requests.removeEventListener('mist', inspect)
      original?.disconnect()
      treated?.disconnect()
      input.disconnect()
      wet.disconnect()
      if (node) {
        node.onprocessorerror = null
        node.port.onmessage = null
        node.port.postMessage(null)
        node.port.close()
        node.disconnect()
      }
      if (fallback) {
        fallback.onaudioprocess = null
        fallback.disconnect()
      }
    },
  }
}

export const device: Module = {
  id: 'highmist',
  title: 'High Mist Inn',
  kind: 'effect',
  bufferFrames: 512,
  accent: '#f5adfc',
  help: 'Shimmer sends pitched echoes back into the room. Freeze sustains the tail and blocks new input.',
  dials,
  create,
  presets: [
    { name: 'Neon summit', patch: { ...initial } },
    {
      name: 'Sublevel',
      patch: {
        ...initial,
        pitch: -12,
        pre: 85,
        size: 93,
        decay: 32,
        diffuse: 87,
        mod: 51,
        shimmer: 47,
        damp: 67,
        width: 169,
        hpHz: 57,
        bellHz: 410,
        gain: -5.5,
        lpHz: 4750,
      },
    },
    {
      name: 'Linen closet',
      patch: {
        ...initial,
        pitch: 0,
        pre: 4,
        size: 8,
        decay: 1.6,
        diffuse: 34,
        mod: 7,
        shimmer: 0,
        damp: 44,
        width: 62,
        hpHz: 210,
        bellHz: 720,
        gain: -2,
        lpHz: 6180,
      },
    },
    {
      name: 'Sky bridge',
      patch: {
        ...initial,
        pitch: 7,
        pre: 40,
        size: 51,
        decay: 6.2,
        diffuse: 53,
        mod: 31,
        shimmer: 72,
        damp: 12,
        width: 146,
        hpHz: 310,
        bellHz: 2180,
        gain: 3.3,
        lpHz: 13500,
      },
    },
  ],
}
