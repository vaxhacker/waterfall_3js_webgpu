import { audioModule } from '@waterfallsim/sdk/audio/module'
import type { Dial, Module, Patch, Processor } from '@waterfallmusic/sdk/constellation/types'

const arch = [64, 78, 106, 120, 89, 45, 30, 51, 64]
export const ricePoints = arch.map((_, i) => 'point' + i)
const shape = (values: number[]): Patch => Object.fromEntries(ricePoints.map((k, i) => [k, values[i]!]))

// Keep the stored controller domains. Display the engine values on both
// the generic panel and its accessible slider readout.
const riceReadout: Record<string, (n: number) => string> = {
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

const dials: Dial[] = [
  slider('speed', 'Speed', 144),
  slider('scan', 'Scan', 192),
  slider('window', 'Window', 384),
  slider('size', 'Grain size', 174, 500, 0, 1, ' ms'),
  slider('fade', 'Crossfade', 68, 500, 0, 1, ' ms'),
  slider('pitch', 'Pitch', 1, 5, -3, 0.01, '×'),
  slider('scatter', 'Random pitch', 0.08, 4, 0, 0.01),
  slider('rate', 'Mod speed', 128),
  slider('low', 'Mod min', 20, 127),
  slider('high', 'Mod max', 112, 127),
  slider('amount', 'Mod amount', 220),
  slider('stereo', 'Random stereo', 394),
  slider('wet', 'Wet grains', 0.9, 1, 0, 0.01),
  slider('dry', 'Dry grains', 0, 1, 0, 0.01),
  ...['freeze', 'mess', 'offset'].map((k, i) => ({
    ...slider(k, ['Freeze', 'Mess', 'Offset'][i]!, i ? 1 : 0, 1),
    ...(i ? {} : { choices: ['Live', 'Frozen'] }),
    hidden: true,
  })),
  ...ricePoints.map((k, i) => ({ ...slider(k, 'Pitch point ' + (i + 1), arch[i]!, 127), hidden: true })),
]
const initial: Patch = Object.fromEntries(dials.map(d => [d.key, d.value]))

/** The panel and DSP share these conversions. Mess alone uses full depth.
 * Offset inserts the amount control. Crossing the endpoints inverts the contour. */
export function ricePlan(p: Patch) {
  const depth = p.mess ? (p.offset ? p.amount! / 512 : 1) : 0
  const curve = ricePoints.map(key => {
    const level = p.low! + ((p.high! - p.low!) * p[key]!) / 127
    return ((level - 64) / 64) * depth
  })
  return {
    frozen: !!p.freeze,
    windowMs: Math.max(2, 2 * p.window!),
    sizeMs: p.size!,
    fadeMs: p.fade!,
    grainsPerSecond: p.speed! / 8,
    scan: p.scan! / 256,
    pitch: p.pitch!,
    scatter: p.scatter!,
    curve,
    cycles: p.rate! / 128,
    stereo: p.stereo! / 512,
    wet: p.wet!,
    dry: p.dry!,
  }
}

type Plan = ReturnType<typeof ricePlan>

/** A mono ring, two interpolating reads per voice, one renderer for live and offline.
 * Read cursors measure age behind the newest sample. Freezing stops the writer
 * and the corresponding advance of every age, without interrupting a grain. */
export function riceKernel(sampleRate: number) {
  const ms = sampleRate / 1000
  const ring = new Float32Array(Math.round(1024 * ms))
  const warmup = Math.round(18 * ms)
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
  let seed = 0x7c341e
  // Up to 64 starts/s × 500 ms. One spare slot covers the boundary sample.
  const voices = Array.from({ length: 33 }, () => ({
    age: 0,
    plain: 0,
    pitch: 0,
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
    // Taper either side of the moving splice, including reverse crossings.
    return value * Math.min(1, age / ms, (length - age) / ms)
  }

  function launch(p: Plan) {
    if (!p.sizeMs || count === voices.length) return
    const g = voices[count++]!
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

  function process(p: Plan, mono: Float32Array | undefined, left: Float32Array, right: Float32Array) {
    const window = Math.round(ms * p.windowMs)
    const moving = !p.frozen || filled < warmup ? 1 : 0
    for (let i = 0; i < left.length; i++) {
      if (moving) {
        const input = mono?.[i] ?? 0
        ring[write] = Number.isFinite(input) ? Math.max(-4, Math.min(4, input)) : 0
        if (++write === ring.length) write = 0
        if (filled < ring.length) filled++
        if (filled === warmup) cursor = Math.min(window, filled) / 2
      }
      const length = Math.min(window, filled)
      const ready = filled >= warmup || (p.frozen && length > 1)
      if (ready) {
        cursor = wrap(cursor, length)
        if (!p.grainsPerSecond) clock = 1
        else {
          if (clock >= 1) {
            launch(p)
            clock -= 1
          }
          clock += p.grainsPerSecond / sampleRate
        }
        cursor += moving - p.scan
      }
      wet += (p.wet - wet) * glide
      dry += (p.dry - dry) * glide
      let l = 0,
        r = 0,
        weight = 0
      for (let j = count - 1; j >= 0; j--) {
        const g = voices[j]!
        const x = g.phase * (g.curve.length - 1)
        const k = Math.floor(x)
        const bend = g.curve[k]! + (g.curve[k + 1]! - g.curve[k]!) * (x - k)
        g.phase += g.rate
        if (g.phase >= 1) g.phase -= 1
        g.age = wrap(g.age, length)
        g.plain = wrap(g.plain, length)
        // The dry layer follows the same granular gates and scan at unity rate.
        // Neither layer passes a copy of the live mixer bus to the return.
        const sample = wet * read(g.age, length) + (dry > 0.00001 ? dry * read(g.plain, length) : 0)
        g.age += moving - (g.pitch + bend)
        g.plain += moving - 1
        const edge = Math.min(g.position, g.size - 1 - g.position)
        const t = edge < g.ramp ? edge / g.ramp : 1
        const gain = t * t * (3 - 2 * t)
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
      left[i] = Math.tanh(l - meanL)
      right[i] = Math.tanh(r - meanR)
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
    this.dsp = makeCooker(sampleRate)
    this.plan = options.processorOptions
    this.port.onmessage = ({ data }) => { this.plan = data }
  }
  process(inputs, outputs) {
    if (!this.plan) return false
    this.dsp.process(this.plan, inputs[0][0], outputs[0][0], outputs[0][1])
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
  function offline() {
    if (closed) return
    const dsp = riceKernel(ctx.sampleRate)
    script = ctx.createScriptProcessor(512, 1, 2)
    script.onaudioprocess = ({ inputBuffer: x, outputBuffer: y }) =>
      dsp.process(plan, x.getChannelData(0), y.getChannelData(0), y.getChannelData(1))
    input.connect(script)
    script.connect(output)
  }
  if ('startRendering' in ctx || !ctx.audioWorklet) offline()
  else
    void install(ctx)
      .then(() => {
        if (closed) return
        const node = new AudioWorkletNode(ctx, 'wf-wildrice', {
          outputChannelCount: [2],
          processorOptions: plan,
        })
        input.connect(node)
        node.connect(output)
        live = node
      })
      .catch(offline)

  return {
    input,
    update(p) {
      if (closed || dials.every(d => last[d.key] === p[d.key])) return
      last = { ...p }
      plan = ricePlan(p)
      live?.port.postMessage(plan)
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
  tone: ['freeze', 'window', 'size', 'fade', 'scatter', 'stereo', 'wet', 'dry'],
  id: 'wildrice',
  title: 'Wild Rice Cooker',
  kind: 'effect',
  patterns: true,
  accent: '#ffbb75',
  help: 'Tap the cooker to freeze the last window. Draw a pitch curve for each grain. Mess enables the curve and Offset scales it by Mod amount. Dry grains replay the capture at normal pitch.',
  dials,
  create,
  presets: [
    { name: 'Ginger steam', patch: { ...initial } },
    {
      name: 'Puffed rice',
      patch: {
        ...initial,
        speed: 336,
        scan: 288,
        window: 100,
        size: 38,
        fade: 9,
        pitch: 1.6,
        scatter: 0.67,
        stereo: 512,
        amount: 316,
        rate: 206,
        ...shape([116, 98, 75, 57, 35, 23, 15, 8, 0]),
      },
    },
    {
      name: 'Black sesame',
      patch: {
        ...initial,
        speed: 56,
        scan: 46,
        window: 512,
        size: 420,
        fade: 161,
        pitch: -0.67,
        scatter: 0.02,
        stereo: 231,
        amount: 172,
        rate: 64,
        dry: 0.2,
        ...shape([48, 22, 16, 7, 27, 60, 100, 112, 84]),
      },
    },
    {
      name: 'Sticky rice',
      patch: {
        ...initial,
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
