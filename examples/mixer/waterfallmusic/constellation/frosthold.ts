import {
  fourier,
  fourierNode,
  prepareFourier,
  separate,
  workletFourier,
} from '@waterfallsim/sdk/audio/fourier'
import { audioModule } from '@waterfallsim/sdk/audio/module'
import { type HeldSound, soundShelf } from '@waterfallsim/studio/scene/held-sound'
import { pulseQueue } from '@waterfallmusic/sdk/constellation/pulse-queue'
import type { Dial, Module, Patch, Processor } from '@waterfallmusic/sdk/constellation/types'

/** The panel shows this transfer function, never an invented input spectrum. */
export function iceField() {
  function noise(bin: number, seed: number) {
    let x = Math.imul(bin + 1, 0x9e3779b1) ^ Math.imul(seed + 1, 0x85ebca6b)
    x = Math.imul(x ^ (x >>> 16), 0x7feb352d)
    x = Math.imul(x ^ (x >>> 15), 0x846ca68b)
    return ((x ^ (x >>> 16)) >>> 0) / 4294967296
  }
  function band(k: number) {
    return Math.max(0, Math.min(7, Math.floor(Math.log2(Math.max(1, k))) - 1))
  }
  function gain(p: Patch, k: number, tick: number) {
    if (p.mute! & (1 << band(k))) return 0
    // Prefer low bins when opening holes but keep isolated partials throughout the spectrum.
    const rank = (0.6 * Math.log2(k + 1)) / 9 + 0.4 * noise(k, p.seed!)
    if (rank < p.holes! / 100) return 0
    return 1 - (p.scatter! / 100) * noise(k, p.seed! + Math.floor(tick) * 31)
  }
  function index(p: Patch, tick: number) {
    const step = Math.floor(tick / p.scan!)
    if (p.order === 0) return p.slot!
    if (p.order === 2) return Math.floor(8 * noise(step, p.seed!))
    return (p.slot! + step) % 8
  }
  return { gain, index, band }
}

const transfer = iceField()
const groups = Array.from({ length: 8 }, () => [] as number[])
for (let bin = 1; bin < 512; bin++) groups[transfer.band(bin)]!.push(bin)

/** This is a view of the gain mask, independent of the frozen audio. The
 * closed view skips the complete 511-bin pass, including the bar samples. */
export function frostDisplay(p: Patch, tick: number, gain = transfer.gain) {
  if (p.spectrum === 0) return undefined
  const bands = groups.map(group => {
    const values = group.map(bin => gain(p, bin, tick))
    const mean = values.reduce((sum, v) => sum + v, 0) / values.length
    const n = Math.min(values.length, 12)
    const bars = Array.from({ length: n }, (_, i) => values[Math.floor(((i + 0.5) * values.length) / n)]!)
    return { mean, bars }
  })
  return { bands, mean: bands.reduce((sum, band) => sum + band.mean, 0) / bands.length }
}

/** Eight exposures, and the number of the Capture request that took them. */
type Exposures = HeldSound & { take: number }
/** Automatic takes new ones all the time, and Frozen decay lets each of them die away. */
const keeps = (p: Patch) => !p.auto && !p.decay && !p.empty

/** One exposure at another sample rate. Its bins then have other frequencies, so move each
 * partial with the bins around it, as far as its own frequency moves. */
export function retune(exposure: Float32Array, from: number, to: number) {
  if (from === to) return exposure
  const last = exposure.length / 6 - 1
  const result = new Float32Array(exposure.length)
  // A quarter of a window between two frames turns a partial by this angle for each bin.
  const quarter = Math.PI / 2
  for (let k = 1; k < last; k++) {
    const near = Math.round((k * to) / from)
    if (near >= last) break
    // The frequency of the partial that is heard there, in bins. Its turn gives the part
    // that is missing from the whole bin.
    const turn = Math.atan2(exposure[6 * near + 5]!, exposure[6 * near + 4]!) - quarter * near
    const bin = near + (turn - 2 * Math.PI * Math.round(turn / (2 * Math.PI))) / quarter
    const moved = (bin * from) / to
    // Read at the same distance from the partial as before. The phases of neighbouring
    // bins differ by half a turn, which has to be out of the way for interpolation.
    const at = Math.max(0, k + bin - moved),
      low = Math.min(last - 1, Math.floor(at)),
      part = Math.min(1, at - low)
    const sign = low % 2 ? -1 : 1
    const cos = Math.cos(Math.PI * at) * sign,
      sin = Math.sin(Math.PI * at) * sign
    for (let side = 0; side < 4; side += 2) {
      const a = 6 * low + side,
        b = a + 6
      const re = (1 - part) * exposure[a]! - part * exposure[b]!
      const im = (1 - part) * exposure[a + 1]! - part * exposure[b + 1]!
      result[6 * k + side] = re * cos + im * sin
      result[6 * k + side + 1] = im * cos - re * sin
    }
    result[6 * k + 4] = Math.cos(quarter * moved)
    result[6 * k + 5] = Math.sin(quarter * moved)
  }
  return result
}

/**
 * Eight short stereo exposures. Estimate each partial's phase advance from two adjacent
 * frames. Both ears share a unit rotation obtained from their summed cross spectrum,
 * so phase differences survive a freeze even for perfectly anti-correlated signals.
 * All storage is local to one processor. This function also runs in an AudioWorklet.
 */
export function frostKernel(
  rate: number,
  fft: typeof fourier,
  split: typeof separate,
  field: ReturnType<typeof iceField>,
  makeQueue: typeof pulseQueue = pulseQueue,
) {
  const size = 1024,
    hop = 256,
    half = 512
  const win = Float64Array.from({ length: size }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / size))
  const transform = fft(size)
  const re = new Float64Array(size),
    im = new Float64Array(size)
  const left = new Float32Array(size),
    right = new Float32Array(size)
  const wetL = new Float32Array(size),
    wetR = new Float32Array(size)
  // A normal worklet block spans half a hop. Keep both halves as views
  // so reading each stereo block takes two copies and no new views.
  const block = hop / 2
  const silence = new Float32Array(block)
  const halvesL = [wetL.subarray(0, block), wetL.subarray(block, hop)]
  const halvesR = [wetR.subarray(0, block), wetR.subarray(block, hop)]
  const bins = new Float32Array((half + 1) * 4),
    previous = new Float32Array(bins.length)
  const current = new Float64Array(bins.length)
  // Per bin: complex L and R followed by cosine and sine of the common phase step.
  const bank = Array.from({ length: 8 }, () => new Float32Array((half + 1) * 6))
  // The gain mask changes only with a patch or a step. Cache its product
  // with the blend amount, retaining the original f32 rounding of each gain.
  const target = new Float64Array(half)
  const pulses = makeQueue<{ time: number; step: number }>()
  let patch: Patch | undefined
  let cursor = 0,
    step = 0,
    count = 0,
    writing = -1,
    wait = 0,
    dirty = true
  let blend = 1,
    attackEnergy = 0
  let envelope = 1,
    decay = 1
  // Whether the host has a copy of these exposures.
  let told = false

  function capture() {
    writing = 0
    wait = count ? 2 : -1
    attackEnergy = 0
    told = false
  }
  function configure(p: Patch) {
    if (p.empty) {
      count = 0
      writing = -1
      current.fill(0)
    } else if (!patch || p.take !== patch.take || patch.empty) capture()
    blend = 1 - Math.exp(-hop / (rate * (0.0001 + (p.blur! / 100) ** 2 * 0.25)))
    // A nonzero duration is the time for a 60 dB drop. Hold restores the
    // captured level without changing the bank or requesting another take.
    decay = p.decay ? Math.exp((Math.log(0.001) * hop * 1000) / (rate * p.decay)) : 1
    if (!p.decay) envelope = 1
    else told = false
    if (p.auto || p.empty) told = false
    patch = p
    dirty = true
  }
  // Block copies keep the raw input history. Check samples only when
  // reading a take so one bad value cannot poison a frozen spectrum.
  function finite(value: number) {
    return Number.isFinite(value) ? value : 0
  }
  function analyze() {
    // Wait for input on a fresh deck. Capture an onset as insurance against a very
    // short hit, then prefer two complete analysis windows for steady material.
    if (wait < 0) {
      for (let i = size - hop; i < size; i++) {
        if (Math.abs(finite(left[i]!)) + Math.abs(finite(right[i]!)) > 1e-7) {
          wait = 5
          break
        }
      }
      if (wait < 0) return
    }
    // Each exposure reads the current spectrum and its direct predecessor.
    // On a fresh take this also applies to the early attack at wait === 3.
    // Other hops advance the input window without an unused analysis FFT.
    const attackPair = !count && (wait === 3 || wait === 4)
    if (wait > 1 && !attackPair) {
      wait--
      return
    }
    for (let i = 0; i < size; i++) {
      re[i] = finite(left[i]!) * win[i]!
      im[i] = finite(right[i]!) * win[i]!
    }
    transform(re, im)
    split(re, im, bins, 0, 1)
    if (!wait || (!count && wait === 3)) {
      const dest = bank[writing]!
      let energy = 0
      for (let i = 4; i < half * 4; i++) energy += bins[i]! * bins[i]!
      const keepAttack = !count && !wait && energy < attackEnergy * 0.125
      if (!keepAttack)
        for (let k = 1; k < half; k++) {
          const a = 4 * k,
            b = 6 * k
          const l = bins[a]!,
            m = bins[a + 1]!,
            r = bins[a + 2]!,
            s = bins[a + 3]!
          const u = previous[a]!,
            v = previous[a + 1]!,
            x = previous[a + 2]!,
            y = previous[a + 3]!
          const dot = l * u + m * v + r * x + s * y
          const cross = m * u - l * v + s * x - r * y
          const norm = Math.sqrt(dot * dot + cross * cross)
          dest[b] = l
          dest[b + 1] = m
          dest[b + 2] = r
          dest[b + 3] = s
          // Without a predecessor, advance a bin-centred sinusoid by a quarter window.
          dest[b + 4] = norm > 1e-16 ? dot / norm : k % 2 ? 0 : k % 4 ? -1 : 1
          dest[b + 5] = norm > 1e-16 ? cross / norm : k % 2 ? (k % 4 === 1 ? 1 : -1) : 0
        }
      if (wait) attackEnergy = energy
      else {
        if (!writing) envelope = 1
        count = Math.max(count, ++writing)
        if (writing === 8) writing = -1
        wait = patch!.spacing!
      }
    }
    if (wait > 0) wait--
    previous.set(bins)
  }
  function synthesize(p: Patch) {
    const src = bank[Math.min(count - 1, field.index(p, step))]!
    re[0] = im[0] = re[half] = im[half] = 0
    if (dirty) {
      for (let k = 1; k < half; k++) target[k] = Math.fround(field.gain(p, k, step)) * blend
      dirty = false
    }
    const keep = 1 - blend
    for (let k = 1; k < half; k++) {
      const a = 4 * k,
        b = 6 * k
      const l = src[b]!,
        m = src[b + 1]!,
        r = src[b + 2]!,
        s = src[b + 3]!
      const u = current[a]!,
        v = current[a + 1]!,
        x = current[a + 2]!,
        y = current[a + 3]!
      // Align the target to the running phase before interpolating the complex amplitudes.
      const dot = l * u + m * v + r * x + s * y
      const cross = l * v - m * u + r * y - s * x
      const norm = Math.sqrt(dot * dot + cross * cross)
      const c = norm > 1e-18 ? dot / norm : 1
      const d = norm > 1e-18 ? cross / norm : 0
      const g = target[k]!
      const lr = (l * c - m * d) * g + u * keep
      const li = (l * d + m * c) * g + v * keep
      const rr = (r * c - s * d) * g + x * keep
      const ri = (r * d + s * c) * g + y * keep
      const cos = src[b + 4]!,
        sin = src[b + 5]!
      current[a] = lr * cos - li * sin
      current[a + 1] = lr * sin + li * cos
      current[a + 2] = rr * cos - ri * sin
      current[a + 3] = rr * sin + ri * cos
      // Pack conjugate(L + iR) and its negative frequency partner for the inverse FFT.
      re[k] = lr - ri
      im[k] = -li - rr
      re[size - k] = lr + ri
      im[size - k] = li - rr
    }
    transform(re, im)
    // Four overlapping squared Hann windows sum to 1.5.
    for (let i = 0; i < size; i++) {
      const a = (win[i]! * envelope) / (size * 1.5)
      wetL[i] = wetL[i]! + re[i]! * a
      wetR[i] = wetR[i]! - im[i]! * a
    }
  }
  function frame(time: number) {
    const p = patch
    if (!p) return
    while (pulses.next && pulses.next.time <= time) {
      step = pulses.take()!.step
      if (p.auto && !p.empty && step % p.interval! === 0 && writing < 0) capture()
      dirty = true
    }
    if (writing >= 0) analyze()
    left.copyWithin(0, hop)
    right.copyWithin(0, hop)
    wetL.copyWithin(0, hop).fill(0, size - hop)
    wetR.copyWithin(0, hop).fill(0, size - hop)
    if (count && envelope) {
      synthesize(p)
      envelope *= decay
      if (envelope < 1e-6) envelope = 0
    }
  }
  function process(
    l: Float32Array | undefined,
    r: Float32Array | undefined,
    a: Float32Array,
    b: Float32Array,
    time: number,
  ) {
    // Bulk copy complete, aligned worklet blocks. The scalar path handles
    // partial inputs, other sizes and calls spanning arbitrary hop boundaries.
    if (
      (cursor === 0 || cursor === block) &&
      a.length === block &&
      b.length === block &&
      (!l || l.length === block) &&
      (!r || r.length === block)
    ) {
      const offset = size - hop + cursor
      const part = cursor === 0 ? 0 : 1
      left.set(l ?? silence, offset)
      right.set(r ?? l ?? silence, offset)
      a.set(halvesL[part]!)
      b.set(halvesR[part]!)
      cursor += block
      if (cursor === hop) {
        cursor = 0
        frame(time + block / rate)
      }
      return
    }
    for (let i = 0; i < a.length; i++) {
      left[size - hop + cursor] = l?.[i] ?? 0
      right[size - hop + cursor] = r?.[i] ?? l?.[i] ?? 0
      a[i] = wetL[cursor]!
      b[i] = wetR[cursor]!
      if (++cursor === hop) {
        cursor = 0
        frame(time + (i + 1) / rate)
      }
    }
  }
  /** All eight exposures, once for each Capture that is to stay. */
  function held() {
    const p = patch
    if (told || !p || p.auto || p.decay || p.empty || writing >= 0 || count < 8) return
    told = true
    return { take: p.take!, parts: bank.map(exposure => exposure.slice()) }
  }
  /** Go on with the exposures of an earlier processor, without a new Capture. */
  function load(parts: readonly Float32Array[]) {
    for (const [i, exposure] of bank.entries()) exposure.set(parts[i]!)
    count = 8
    writing = -1
    told = true
  }
  return {
    configure,
    held,
    load,
    process,
    pulse: (time: number, step: number) => pulses.push({ time, step }),
    cancel: pulses.cancel,
  }
}

export function createFrostKernel(rate: number) {
  return frostKernel(rate, fourier, separate, iceField())
}

export function frostSource() {
  return `
    const kernel = ${frostKernel.toString()}
    const field = (${iceField.toString()})()
    const fft = ${fourier.toString()}
    const selectFFT = (${workletFourier.toString()})(fft)
    const split = ${separate.toString()}
    registerProcessor('wf-frosthold', class extends AudioWorkletProcessor {
      constructor(options) {
        super()
        const plan = selectFFT(options?.processorOptions?.fourierModule)
        this.running = true
        this.engine = kernel(sampleRate, plan, split, field, ${pulseQueue.toString()})
        const receive = data => {
          if (!data) this.running = false
          else if (data.patch) {
            this.engine.configure(data.patch)
            if (data.held) this.engine.load(data.held)
          }
          else if ('cancel' in data) this.engine.cancel(data.cancel)
          else this.engine.pulse(data.time, data.step)
        }
        for (const data of options?.processorOptions?.initial ?? []) receive(data)
        this.port.onmessage = ({ data }) => receive(data)
      }
      process(inputs, outputs) {
        if (!this.running) return false
        this.engine.process(inputs[0][0], inputs[0][1], outputs[0][0], outputs[0][1], currentTime)
        const held = this.engine.held()
        if (held) this.port.postMessage(held, held.parts.map(part => part.buffer))
        return true
      }
    })
  `
}
const install = audioModule(frostSource)

function create(ctx: BaseAudioContext, output: AudioNode, strip?: string, address = 'frosthold'): Processor {
  const input = ctx.createGain()
  // Restored exposures go along with the settings. A block between two messages could report
  // the exposures that are heard now, and the shelf would lose the old ones.
  type Event =
    | { time: number; step: number }
    | { patch: Patch; held?: readonly Float32Array[] | undefined }
    | { cancel: number }
  const shelf = soundShelf<Exposures>(ctx, address, strip)
  let pending: Event[] = []
  let node: AudioWorkletNode | ScriptProcessorNode | undefined
  let send = (event: Event) => {
    pending.push(event)
  }
  let closed = false,
    last: Patch | undefined
  function connect(n: AudioWorkletNode | ScriptProcessorNode, post: (event: Event) => void) {
    node = n
    input.connect(n)
    n.connect(output)
    send = post
    for (const event of pending) post(event)
    pending = []
  }
  function fallback() {
    if (closed) return
    // Offline rendering can start before an asynchronous worklet installation completes.
    const dsp = createFrostKernel(ctx.sampleRate)
    const script = ctx.createScriptProcessor(1024, 2, 2)
    script.onaudioprocess = ({ inputBuffer: from, outputBuffer: to, playbackTime }) => {
      dsp.process(
        from.getChannelData(0),
        from.getChannelData(1),
        to.getChannelData(0),
        to.getChannelData(1),
        playbackTime - from.length / ctx.sampleRate,
      )
      const sound = dsp.held()
      if (sound) shelf.keep(sound)
    }
    connect(script, e => {
      if ('patch' in e) {
        dsp.configure(e.patch)
        if (e.held) dsp.load(e.held)
      } else if ('cancel' in e) dsp.cancel(e.cancel)
      else dsp.pulse(e.time, e.step)
    })
  }
  let ready: Promise<void> | undefined
  if (!ctx.audioWorklet) fallback()
  else
    ready = Promise.all([install(ctx), prepareFourier()]).then(() => {
      if (closed) return
      // Apply queued settings and cues in order before the first audio block.
      const live = fourierNode(ctx, 'wf-frosthold', {
        outputChannelCount: [2],
        processorOptions: { initial: pending.splice(0) },
      })
      live.port.onmessage = ({ data }: MessageEvent<Omit<Exposures, 'rate'>>) => shelf.keep(data)
      connect(live, event => live.port.postMessage(event))
    })
  return {
    input,
    ready,
    update(p) {
      if (closed) return
      // Undo can bring back other exposures without moving a dial.
      const restored = keeps(p) && shelf.restored()
      if (last && !restored && device.dials.every(d => d.key === 'spectrum' || p[d.key] === last?.[d.key]))
        return
      const first = !last
      last = { ...p }
      let held: readonly Float32Array[] | undefined
      if (!keeps(p)) shelf.drop()
      else if (first || restored) {
        const sound = shelf.read()
        // Another number asks for a new Capture.
        if (sound?.take === p.take) held = sound!.parts.map(part => retune(part, sound!.rate, ctx.sampleRate))
      }
      send({ patch: last, held })
    },
    pulse(_p, frame) {
      if (!closed) send({ time: frame.time, step: frame.step })
    },
    cancelPulses(from) {
      if (!closed) send({ cancel: from })
    },
    close() {
      closed = true
      pending = []
      input.disconnect()
      if (node && 'port' in node) {
        node.port.onmessage = null
        node.port.postMessage(null)
        node.port.close()
      } else if (node) node.onaudioprocess = null
      node?.disconnect()
      node = undefined
      send = () => {}
    },
  }
}

const defaults = {
  interval: 8,
  scan: 1,
  spacing: 2,
  holes: 12,
  scatter: 27,
  blur: 36,
  seed: 17,
  auto: 1,
  order: 1,
  slot: 0,
  take: 0,
  empty: 0,
  mute: 0,
  spectrum: 1,
  decay: 0,
}
function dial(
  key: keyof typeof defaults,
  label: string,
  min: number,
  max: number,
  unit = '',
  hidden = false,
): Dial {
  return { key, label, min, max, step: 1, value: defaults[key], unit, hidden }
}
export const device: Module = {
  id: 'frosthold',
  title: 'Frosthold',
  kind: 'effect',
  bufferFrames: 1024,
  accent: '#ff63b3',
  help: 'Capture freezes eight spectra. Frozen decay sets the time to fall by 60 dB after each capture. At zero, Hold sustains the sound while playback runs. Hide spectrum skips drawing the gain mask.',
  dials: [
    dial('interval', 'Capture every', 1, 32, ' steps'),
    dial('scan', 'Read every', 1, 16, ' steps'),
    dial('spacing', 'Slice spacing', 1, 6, ' hops'),
    dial('holes', 'Thin lows', 0, 100, '%'),
    dial('scatter', 'Scatter', 0, 100, '%'),
    dial('blur', 'Blur', 0, 100, '%'),
    dial('seed', 'Scatter seed', 0, 255),
    dial('auto', 'Automatic', 0, 1, '', true),
    dial('order', 'Slice order', 0, 2, '', true),
    dial('slot', 'First slice', 0, 7, '', true),
    dial('take', 'Capture request', 0, 255, '', true),
    dial('empty', 'Clear memory', 0, 1, '', true),
    dial('mute', 'Muted bands', 0, 255, '', true),
    dial('spectrum', 'Spectral display', 0, 1, '', true),
    {
      ...dial('decay', 'Frozen decay', 0, 10000, ' ms'),
      step: 100,
      display: value => (value ? value + ' ms' : 'Hold'),
    },
  ],
  presets: [
    { name: 'Pink ice', patch: defaults },
    {
      name: 'Long winter',
      patch: { ...defaults, order: 0, interval: 32, spacing: 4, blur: 83, scatter: 6, holes: 0 },
    },
    {
      name: 'Crystal dust',
      patch: { ...defaults, interval: 4, order: 2, seed: 102, spacing: 1, holes: 31, scatter: 84, blur: 15 },
    },
    {
      name: 'Blue shelf',
      patch: { ...defaults, scan: 3, interval: 24, spacing: 5, mute: 195, holes: 0, blur: 61 },
    },
  ],
  create,
}
