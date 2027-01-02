import { streamOutput } from '@waterfallmusic/sdk/constellation/fourotters'
import { audioModule } from '@waterfallsim/sdk/audio/module'
import type { Dial, Module, Patch, Processor } from '@waterfallmusic/sdk/constellation/types'
import { processorStopped } from '@waterfallmusic/sdk/constellation/voices'

const arch = [64, 78, 106, 120, 89, 45, 30, 51, 64]
export const ricePoints = arch.map((_, i) => 'point' + i)
const shape = (values: number[]): Patch => Object.fromEntries(ricePoints.map((k, i) => [k, values[i]!]))

const delayWindow = (n: number) => Math.min(1000, 2 * n + 1)
const waveDepth = (amount: number) => (amount / 147) ** 3 + 0.01
// A zero starting delay cannot run ahead of the writer. Above 1× plus
// the spread every random draw would hit exactly the same clamp.
export const pitchLimit = (p: Patch) => (!p.mess && !p.delayWindow ? 1 + p.jitter! : 4)
const waveRate = (n: number) => (n / 111) ** 3 + 0.01
/** The longest setting of Grain size and of Crossfade, in ms. */
const longest = 500
/** Lengths in ms that Grain size reaches in Delay. A grain holds both its fades,
 * and it ends before its voice starts again, eight grains later. */
function delaySizes(p: Patch) {
  const max = 8 * p.spacing!
  return { min: Math.min(max, 2 * p.fade!), max: Math.min(max, longest) }
}

// The dials count in controller steps. Show the values of the engine on both
// the generic panel and its accessible slider readout.
const riceReadout: Record<string, (n: number) => string> = {
  delayWindow: n => delayWindow(n) + ' ms',
  waveRate: n => Number(waveRate(n).toFixed(3)) + ' Hz',
  speed: n => n / 8 + ' gr/s',
  scan: n => Number((n / 256).toFixed(3)) + '×',
  window: n => Math.max(2, 2 * n) + ' ms',
  rate: n => Number((n / 128).toFixed(3)) + '×/grain',
  amount: n => Math.round((100 * n) / 512) + '%',
  stereo: n => Math.round((100 * n) / 512) + '%',
}

function slider(key: string, label: string, value: number, max = 512, min = 0, step = 1, unit = ''): Dial {
  const display = riceReadout[key]
  return { key, label, value, min, max, step, unit, ...(display ? { display } : {}) }
}

// Only the Delay engine reads these.
// The delay uses milliseconds between starts and 64 pitch ticks per 1×.
const delayDials = [
  slider('spacing', 'Spacing', 447, 512, 5, 1, ' ms'),
  slider('delayWindow', 'Delay window', 172),
  slider('delayPitch', 'Delay pitch', 4, 4, -4, 1 / 64, '×'),
  slider('jitter', 'Pitch spread', 118 / 128, 2, 0, 1 / 128, '×'),
  slider('waveRate', 'Wave rate', 72),
]
const dials: Dial[] = [
  { ...slider('engine', 'Engine', 1, 1), choices: ['Manual', 'Delay'] },
  ...delayDials,
  slider('speed', 'Speed', 144),
  slider('scan', 'Scan', 192),
  slider('window', 'Window', 384),
  slider('size', 'Grain size', 176, longest, 0, 1, ' ms'),
  slider('fade', 'Crossfade', 185, longest, 0, 1, ' ms'),
  slider('pitch', 'Pitch', 1, 5, -3, 0.01, '×'),
  slider('scatter', 'Random pitch', 0.08, 4, 0, 0.01),
  slider('rate', 'Mod speed', 128),
  slider('low', 'Mod min', 0, 127),
  slider('high', 'Mod max', 127, 127),
  slider('amount', 'Mod amount', 42),
  slider('stereo', 'Random stereo', 381),
  slider('wet', 'Wet grains', 0.9, 1, 0, 0.01),
  slider('dry', 'Dry grains', 0, 1, 0, 0.01),
  ...['freeze', 'mess', 'offset'].map((k, i) => ({
    ...slider(k, ['Freeze', 'Mess', 'Offset'][i]!, i === 1 ? 1 : 0, i ? 1 : 2),
    ...(i ? {} : { choices: ['Live', 'Freeze opening', 'Freeze first sound'] }),
    hidden: true,
  })),
  ...ricePoints.map((k, i) => ({ ...slider(k, 'Pitch point ' + (i + 1), arch[i]!, 127), hidden: true })),
]
const initial: Patch = Object.fromEntries(dials.map(d => [d.key, d.value]))

/** Mess bends pitch per grain in Manual. In Delay the drawing scales the
 * delay itself, with a new random wave frequency at each grain start. */
export function ricePlan(p: Patch) {
  const delay = !!p.engine
  const size = p.size!,
    fade = p.fade!,
    spacing = p.spacing!
  const sizeMs = delay ? Math.min(8 * spacing, Math.max(size, 2 * fade)) : size
  const depth = p.mess ? (p.offset ? p.amount! / 512 : 1) : 0
  const curve = ricePoints.map(key => {
    if (delay) return p[key]! / 127
    const level = p.low! + ((p.high! - p.low!) * p[key]!) / 127
    return ((level - 64) / 64) * depth
  })
  return {
    delay,
    frozen: !!p.freeze,
    firstSound: p.freeze === 2,
    windowMs: delay ? delayWindow(p.delayWindow!) : Math.max(2, 2 * p.window!),
    sizeMs,
    fadeMs: delay ? Math.min(sizeMs / 2, Math.max(1, fade)) : fade,
    grainsPerSecond: delay ? 1000 / spacing : p.speed! / 8,
    scan: p.scan! / 256,
    pitch: delay ? Math.min(p.delayPitch!, pitchLimit(p)) : p.pitch!,
    scatter: delay ? p.jitter! : p.scatter!,
    curve,
    cycles: delay ? waveRate(p.waveRate!) : p.rate! / 128,
    low: Math.min(p.low!, p.high!),
    high: Math.max(p.low!, p.high!),
    // The patch reverses the wave when the delay ramp slopes downward.
    waveDepth: delay && p.mess ? waveDepth(p.amount!) * (p.delayPitch! > 1 ? -1 : 1) : 0,
    offset: p.mess ? p.offset! : 1,
    stereo: p.stereo! / (delay ? 256 : 512),
    wet: p.wet!,
    dry: p.dry!,
  }
}

type Plan = ReturnType<typeof ricePlan>

/** A mono ring, two interpolating reads per voice, one renderer for live and offline.
 * Manual freezes the writer. Delay loops the entire two seconds in place
 * so its sliding taps keep moving through the frozen recording.
 * A fresh freeze takes 18 ms from the song opening or the first audible sample.
 * Playing has a lead before the song and an export has none, so nothing moves
 * until there is something to record. */
export function riceKernel(sampleRate: number, output = streamOutput) {
  const leftOut = output(sampleRate),
    rightOut = output(sampleRate)
  const ms = sampleRate / 1000
  const ring = new Float32Array(Math.round(2000 * ms))
  const warmup = Math.round(18 * ms)
  const firstSeed = 0x7c341e
  const glide = 1 - Math.exp(-1 / (4 * ms))
  const dc = 1 - Math.exp((-2 * Math.PI * 12) / sampleRate)
  let write = 0,
    filled = 0,
    cursor = 0,
    clock = 1
  let wet = 0,
    dry = 0,
    meanL = 0,
    meanR = 0
  let delay = false,
    seam = -1
  let voice = 0,
    grain = 0,
    phase = 0,
    increment = 0
  let seed = firstSeed
  // Frames of the song that have come in since the device was last on, up to 18 ms.
  let heard = 0
  let last: Plan | undefined
  // Up to 64 starts/s × 500 ms. One spare slot covers the boundary sample.
  const voices = Array.from({ length: 33 }, () => ({
    age: 0,
    plain: 0,
    pitch: 0,
    direction: 1,
    position: 0,
    size: 0,
    ramp: 0,
    phase: 0,
    rate: 0,
    left: 0,
    right: 0,
    curve: [] as number[],
  }))
  let count = 0

  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 2147483648 - 1
  }

  function wrap(age: number, length: number) {
    if (age >= length || age < 0) age -= length * Math.floor(age / length)
    // Rounding a tiny negative fraction onto the right boundary still means zero.
    return age === length ? 0 : age
  }

  function read(age: number, length: number) {
    const i = Math.floor(age)
    let a = write - 1 - i
    if (a < 0) a += ring.length
    let b = i + 1 === length ? write - 1 : a - 1
    if (b < 0) b += ring.length
    const value = ring[a]! + (ring[b]! - ring[a]!) * (age - i)
    if (delay) {
      if (seam < 0) return value
      const distance = Math.abs(a - seam)
      return value * Math.min(1, distance / ms, (ring.length - distance) / ms)
    }
    // Taper either side of the moving splice, including reverse crossings.
    return value * Math.min(1, age / ms, (length - age) / ms)
  }

  function launch(p: Plan) {
    if (!p.sizeMs || count >= (delay ? 8 : voices.length)) return
    const g = voices[count++]!
    if (delay) {
      // RouteGrain supplies a one-based voice number and a 0..128
      // counter. Only the initial delay is reduced modulo Window.
      const start = Math.floor(((voice + 1) * grain * 2000) / 128) % p.windowMs
      g.age = g.plain = start * ms
      const opposite = -((random() + 1) / 2) * p.stereo * p.wet
      g.left = voice % 2 ? opposite : 1
      g.right = voice % 2 ? 1 : opposite
      g.pitch = p.pitch + p.scatter * random()
      // Keep the slope and its wave polarity together for the whole grain.
      g.direction = g.pitch > 1 ? -1 : 1
      g.position = 0
      // Release before the same voice is reused, even with 5 ms starts.
      g.size = Math.floor(Math.min(p.sizeMs * ms, (8 * sampleRate) / p.grainsPerSecond))
      g.ramp = Math.min(g.size / 2, Math.max(ms, p.fadeMs * ms))
      const multiple = p.low + Math.floor(((random() + 1) / 2) * (p.high - p.low + 1))
      increment = (multiple * p.cycles) / sampleRate
      voice = (voice + 1) % 8
      grain = (grain + 1) % 129
      return
    }
    const pan = ((1 + p.stereo * random()) * Math.PI) / 4
    g.left = Math.cos(pan)
    g.right = Math.sin(pan)
    g.pitch = p.pitch + p.scatter * random()
    g.size = Math.round(p.sizeMs * ms)
    g.ramp = Math.min(g.size / 2, p.fadeMs * ms)
    g.position = g.phase = 0
    g.rate = p.cycles / g.size
    g.curve = p.curve
    g.age = g.plain = cursor
  }

  // One continuous wave for all eight taps, including the join between
  // the last and first point of an open drawing. Depth is dimensionless.
  function wave(p: Plan) {
    const x = phase * p.curve.length
    const k = Math.floor(x)
    const a = p.curve[k]!
    const b = p.curve[(k + 1) % p.curve.length]!
    phase = wrap(phase + increment, 1)
    return Math.abs(p.waveDepth) * (a + (b - a) * (x - k))
  }

  /** Whether the grains that sound go on at another place in the recording. */
  function moves(a: Plan, b: Plan) {
    if (!b.delay) {
      if (a.windowMs === b.windowMs) return false
      // Only a grain past the end of the shorter window jumps, or one in the last
      // millisecond before it, where `read` fades out. An LFO can turn Window on every
      // tick, and a fade each time would buzz.
      const end = ms * (Math.min(a.windowMs, b.windowMs) - 1)
      for (let i = 0; i < count; i++) {
        const { age, plain } = voices[i]!
        if (age > end || (dry > 0.00001 && plain > end)) return true
      }
      return false
    }
    // A grain keeps the sign that the depth had at its start.
    if (a.offset !== b.offset || Math.abs(a.waveDepth) !== Math.abs(b.waveDepth)) return true
    for (let i = 0; i < b.curve.length; i++) if (a.curve[i] !== b.curve[i]) return true
    return false
  }

  /** Start the grains again and fade out what sounds. */
  function restart() {
    if (filled) {
      leftOut.switchMode()
      rightOut.switchMode()
    }
    count = cursor = grain = voice = phase = increment = 0
    clock = 1
    seam = -1
  }
  /** Be as new, without the recording from before the song. */
  function renew() {
    restart()
    ring.fill(0)
    write = filled = wet = dry = meanL = meanR = 0
    seed = firstSeed
  }

  /** `wait` is how many frames after the start of this block the song arrives. It is
   * Infinity while the device is off. */
  function process(
    p: Plan,
    mono: Float32Array | undefined,
    left: Float32Array,
    right: Float32Array,
    wait = 0,
  ) {
    if (delay !== p.delay) {
      restart()
      delay = p.delay
    } else if (last && last !== p && moves(last, p)) {
      leftOut.switchMode()
      rightOut.switchMode()
    }
    last = p
    const window = Math.round(ms * p.windowMs)
    for (let i = 0; i < left.length; i++) {
      const open = i >= wait
      if (!open && !filled && (p.frozen || !mono?.[i])) {
        left[i] = right[i] = 0
        continue
      }
      if (open && p.frozen && !heard && filled) renew()
      // Older patches intentionally include a leading rest in the capture.
      // First sound arms an empty recorder until the input exceeds −100 dB.
      if (open && p.firstSound && !heard && !(Math.abs(mono?.[i] ?? 0) > 1e-5)) {
        left[i] = right[i] = 0
        continue
      }
      // Freeze first lets the opening 18 ms in. It stops at that very sample, also
      // inside a block: a page and an export render blocks of different sizes.
      const moving = !p.frozen || (open && heard < warmup) ? 1 : 0
      if (open) heard = Math.min(warmup, heard + 1)
      else if (!p.frozen) heard = 0
      if (delay && !moving) {
        if (seam < 0) seam = write
        if (++write === ring.length) write = 0
      } else if (moving) {
        seam = -1
        const input = mono?.[i] ?? 0
        ring[write] = Number.isFinite(input) ? Math.max(-4, Math.min(4, input)) : 0
        if (++write === ring.length) write = 0
        if (filled < ring.length) filled++
        if (filled === warmup) cursor = Math.min(window, filled) / 2
      }
      const length = delay ? ring.length : Math.min(window, filled)
      const ready = delay || filled >= warmup || (p.frozen && length > 1)
      if (ready) {
        if (!delay) cursor = wrap(cursor, length)
        if (!p.grainsPerSecond) clock = 1
        else {
          if (clock >= 1) {
            launch(p)
            clock -= 1
          }
          clock += p.grainsPerSecond / sampleRate
        }
        if (!delay) cursor += moving - p.scan
      }
      const factor = delay ? wave(p) : 1
      wet += (p.wet - wet) * glide
      dry += (p.dry - dry) * glide
      let l = 0,
        r = 0,
        weight = 0
      for (let j = count - 1; j >= 0; j--) {
        const g = voices[j]!
        let age: number
        if (delay) {
          // The writer moves one sample per frame. A delay slope of +5
          // thus reads at -4×, zero slope at unity, and -3 at +4×.
          age = Math.max(0, Math.min(length - 1, g.age * (p.offset + g.direction * factor)))
          g.age += 1 - g.pitch
        } else {
          const x = g.phase * (g.curve.length - 1)
          const k = Math.floor(x)
          const bend = g.curve[k]! + (g.curve[k + 1]! - g.curve[k]!) * (x - k)
          g.phase += g.rate
          if (g.phase >= 1) g.phase -= 1
          age = wrap(g.age, length)
          g.plain = wrap(g.plain, length)
          g.age = age + (moving - (g.pitch + bend))
        }
        // Dry grains use the same gates and a unity-rate tap. The return
        // never passes an unprocessed copy of the live mixer bus.
        const sample = wet * read(age, length) + (dry > 0.00001 ? dry * read(g.plain, length) : 0)
        if (!delay) g.plain += moving - 1
        const edge = Math.min(g.position, g.size - 1 - g.position)
        const t = edge < g.ramp ? edge / g.ramp : 1
        const gain = delay ? t : t * t * (3 - 2 * t)
        l += sample * g.left * gain
        r += sample * g.right * gain
        weight += gain
        if (++g.position >= g.size) {
          voices[j] = voices[--count]!
          voices[count] = g
        }
      }
      const scale = 1 / Math.max(1, weight)
      l *= scale
      r *= scale
      meanL += dc * (l - meanL)
      meanR += dc * (r - meanR)
      left[i] = leftOut.sample(Math.tanh(l - meanL))
      right[i] = rightOut.sample(Math.tanh(r - meanR))
    }
  }
  return { process }
}

export function riceSource() {
  return `
const makeCooker = ${riceKernel.toString()}
registerProcessor('wf-wildrice', class extends AudioWorkletProcessor {
  constructor(options) {
    super()
    this.dsp = makeCooker(sampleRate, ${streamOutput.toString()})
    this.plan = options.processorOptions
    // When the song arrives, in seconds of the audio clock.
    this.from = this.plan.from ?? 0
    this.port.onmessage = ({ data }) => {
      if (typeof data === 'number') this.from = data
      else this.plan = data
    }
  }
  process(inputs, outputs) {
    if (!this.plan) return false
    const wait = Math.round((this.from - currentTime) * sampleRate)
    this.dsp.process(this.plan, inputs[0][0], outputs[0][0], outputs[0][1], wait)
    return true
  }
})`
}
const install = audioModule(riceSource)

function create(ctx: BaseAudioContext, output: AudioNode): Processor {
  const input = ctx.createGain()
  input.channelCount = 1
  input.channelCountMode = 'explicit'
  let last = initial,
    plan = ricePlan(last)
  let live: AudioWorkletNode | undefined
  let script: ScriptProcessorNode | undefined
  let closed = false
  let from = 0
  function offline() {
    if (closed) return
    const dsp = riceKernel(ctx.sampleRate)
    script = ctx.createScriptProcessor(512, 1, 2)
    script.onaudioprocess = ({ inputBuffer: x, outputBuffer: y, playbackTime }) => {
      const wait = Math.round((from - (playbackTime - x.duration)) * ctx.sampleRate)
      dsp.process(plan, x.getChannelData(0), y.getChannelData(0), y.getChannelData(1), wait)
    }
    input.connect(script)
    script.connect(output)
  }
  let ready: Promise<void> | undefined
  if (!ctx.audioWorklet) offline()
  else
    ready = install(ctx).then(() => {
      if (closed) return
      const node = new AudioWorkletNode(ctx, 'wf-wildrice', {
        outputChannelCount: [2],
        processorOptions: { ...plan, from },
      })
      input.connect(node)
      node.connect(output)
      node.onprocessorerror = () => processorStopped(ctx, device.title, output)
      live = node
    })
  return {
    input,
    ready,
    update(p) {
      if (closed || dials.every(d => last[d.key] === p[d.key])) return
      last = { ...p }
      plan = ricePlan(p)
      live?.port.postMessage(plan)
    },
    hear(time) {
      from = time
      if (!closed) live?.port.postMessage(from)
    },
    pulse() {
      /* The sample clock drives continuous capture, even between host pulses. */
    },
    close() {
      if (closed) return
      closed = true
      input.disconnect()
      if (live) {
        live.port.postMessage(null)
        live.port.close()
        live.disconnect()
      }
      if (script) {
        script.onaudioprocess = null
        script.disconnect()
      }
    },
  }
}

export const device: Module = {
  tone: [
    'engine',
    'spacing',
    'delayWindow',
    'delayPitch',
    'jitter',
    'freeze',
    'window',
    'size',
    'fade',
    'scatter',
    'stereo',
    'wet',
    'dry',
  ],
  id: 'wildrice',
  active(key, p) {
    if (['waveRate', 'rate', 'amount', 'low', 'high', 'offset', ...ricePoints].includes(key) && !p.mess)
      return false
    if (key === 'amount') return !!(p.engine || p.offset)
    if (key === 'size' && p.engine) {
      const { min, max } = delaySizes(p)
      return min < max
    }
    if (['spacing', 'delayWindow', 'delayPitch', 'jitter', 'waveRate'].includes(key)) return !!p.engine
    if (['speed', 'scan', 'window', 'pitch', 'scatter', 'rate'].includes(key)) return !p.engine
    return true
  },
  panelDial(d, p) {
    if (p.engine) {
      if (d.key === 'delayPitch') return { ...d, max: pitchLimit(p) }
      if (d.key === 'size') return { ...d, ...delaySizes(p) }
      if (d.key === 'amount') return { ...d, display: n => `${Number(waveDepth(n).toFixed(4))}×` }
      if (d.key === 'stereo') return { ...d, display: n => `${Math.round((100 * n) / 256)}%` }
    }
    return d
  },
  title: 'Wild Rice Cooker',
  kind: 'effect',
  bufferFrames: 512,
  patterns: true,
  accent: '#ffbb75',
  help: 'Freeze holds the recording. Manual bends each grain separately. Delay alternates eight taps across the stereo field and shares one wave between them.',
  dials,
  create,
  presets: [
    { name: 'Ginger steam', patch: { ...initial } },
    {
      name: 'Puffed rice',
      patch: {
        ...initial,
        spacing: 42,
        delayWindow: 100,
        delayPitch: 1.59375,
        jitter: 0.671875,
        waveRate: 47,
        amount: 30,
        speed: 336,
        scan: 288,
        window: 100,
        size: 38,
        fade: 9,
        pitch: 1.6,
        scatter: 0.67,
        stereo: 512,
        rate: 206,
        ...shape([116, 98, 75, 57, 35, 23, 15, 8, 0]),
      },
    },
    {
      name: 'Black sesame',
      patch: {
        ...initial,
        spacing: 471,
        delayWindow: 512,
        delayPitch: -0.671875,
        jitter: 0.0234375,
        waveRate: 64,
        offset: 1,
        speed: 56,
        scan: 46,
        window: 512,
        size: 420,
        fade: 161,
        pitch: -0.67,
        scatter: 0.02,
        stereo: 231,
        amount: 36,
        rate: 64,
        dry: 0.2,
        ...shape([48, 22, 16, 7, 27, 60, 100, 112, 84]),
      },
    },
    {
      name: 'Sticky rice',
      patch: {
        ...initial,
        spacing: 115,
        delayWindow: 135,
        delayPitch: 1,
        jitter: 0,
        mess: 0,
        speed: 87,
        scan: 0,
        window: 135,
        size: 120,
        fade: 24,
        pitch: 1,
        scatter: 0,
        dry: 0.28,
        stereo: 114,
        offset: 0,
        low: 52,
        high: 101,
        rate: 256,
        ...shape([60, 60, 32, 32, 94, 94, 20, 20, 60]),
      },
    },
  ],
}
