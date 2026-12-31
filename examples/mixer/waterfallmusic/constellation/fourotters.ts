import { soundVersion } from '@waterfallmusic/sdk/devices/types'
import { audioModule } from '@waterfallsim/sdk/audio/module'
import type { Dial, Module, Patch, Processor } from '@waterfallmusic/sdk/constellation/types'

export const pilots = [0, 1, 2, 3] as const

// Each column holds four source bits. A row can drive several carriers,
// including itself. A silent fader still leaves the modulator connected.
export function routes(columns: readonly number[]): Patch {
  return Object.fromEntries(pilots.map(i => ['from' + i, columns[i]!]))
}

function crew(speed: number[], depth: number[], level: number[], columns: number[]): Patch {
  const p = routes(columns)
  for (const i of pilots) {
    p['speed' + i] = speed[i]!
    p['depth' + i] = depth[i]!
    p['level' + i] = level[i]!
  }
  return p
}

const initial: Patch = {
  bend: 2,
  grain: 3456,
  fade: 0.36,
  repeat: 0.17,
  dropout: 0.04,
  spread: -0.82,
  trim: 2,
  tone: 0,
  frequency: 330,
  pilot: 0,
  ...crew([1, 0.5, 1.5, 2], [0.22, 0.13, 0.38, 0.21], [0.24, 0.2, 0.16, 0.13], [2, 1, 8, 4]),
}

function dial(
  key: string,
  label: string,
  min: number,
  max: number,
  step: number,
  unit = '',
  hidden = false,
): Dial {
  return { key, label, min, max, step, value: initial[key]!, hidden, unit }
}

const dials: Dial[] = [
  // The clocked reader remains available for songs whose grains looped mid-fade.
  {
    ...dial('bend', 'Bend by', 0, 2, 1),
    legacyValue: 0,
    added: true,
    choices: ['Audio (legacy)', 'Grain audio', 'Grain phase'],
  },
  soundVersion,
  dial('grain', 'Grain size', 4, 44100, 1, ' samples'),
  dial('fade', 'Linear fade', 0, 1, 0.01),
  dial('repeat', 'Repeat chance', 0, 1, 0.01),
  dial('dropout', 'Dropout chance', 0, 1, 0.01),
  dial('spread', 'Stereo spread', -1, 1, 0.01),
  dial('trim', 'Output', -76, 18, 0.5, ' dB'),
  dial('frequency', 'Test frequency', 0, 2000, 1, ' Hz'),
  { ...dial('tone', 'Input', 0, 1, 1, '', true), choices: ['Strip', 'Internal tone'] },
  dial('pilot', 'Selected pilot', 0, 3, 1, '', true),
  ...pilots.flatMap(i => [
    dial('speed' + i, 'Speed ' + (i + 1), 0, 10, 0.01, '×', true),
    dial('depth' + i, 'FM depth ' + (i + 1), 0, 10, 0.01, '', true),
    dial('level' + i, 'Volume ' + (i + 1), 0, 0.25, 0.001, '', true),
    dial('from' + i, 'Modulators of ' + (i + 1), 0, 15, 1, '', true),
  ]),
]

/** Positive spread puts the first stream at the right, negative at the left. */
export function pan(i: number, spread: number, bend = 0) {
  if (bend && (i === 1 || i === 2)) return i === 1 ? spread / 2 : -spread / 2
  return ((3 - 2 * i) * spread) / 3
}

export function flight(p: Patch) {
  const master = 10 ** (p.trim! / 20)
  const lanes = pilots.map(i => {
    const gain = master * p['level' + i]!
    const x = pan(i, p.spread!, p.bend)
    return {
      speed: p['speed' + i]!,
      depth: p['depth' + i]!,
      from: p['from' + i]!,
      left: gain * Math.sqrt((1 - x) / 2),
      right: gain * Math.sqrt((1 + x) / 2),
    }
  })
  return {
    lanes,
    bend: p.bend ?? 0,
    size: p.grain!,
    smooth: !!p.soundVersion,
    fade: p.fade!,
    repeat: p.repeat!,
    dropout: p.dropout!,
    tone: p.tone!,
    hz: p.frequency!,
  }
}
type Flight = ReturnType<typeof flight>

/** Per-channel output for the sample kernels. An engine switch can discard
 * an open grain or a sounding oscillator. Ramp from its last sample over
 * 4 ms without adding latency to normal playback. The optional soft knee
 * is the existing Otter curve, also used on the ten-voice sum. */
export function streamOutput(sampleRate: number) {
  const size = Math.round(sampleRate * 0.004)
  let last = 0,
    start = 0,
    remaining = 0
  return {
    switchMode() {
      start = last
      remaining = size
    },
    sample(value: number, limit = false, trim = 1) {
      if (limit) {
        const over = Math.abs(value) - 0.7
        if (over > 0) value = Math.sign(value) * (0.7 + 0.3 * Math.tanh(over / 0.3))
      }
      value *= trim
      last = remaining ? value + (start - value) * (remaining-- / size) : value
      return last
    },
  }
}

/** The history holds a full grain while the next one records, even at 44,100 samples.
 * Clocked repeats store the rendered waveform. A one-pass reader keeps
 * the raw capture, even if a slow head outlives the circular history. */
export function otterEngine(sampleRate: number, output = streamOutput) {
  const leftOut = output(sampleRate),
    rightOut = output(sampleRate)
  const ring = new Float32Array(131072)
  const mask = ring.length - 1
  const readers = Array.from({ length: 4 }, () => ({
    saved: new Float32Array(44100),
    age: 0,
    length: 0,
    origin: 0,
    head: 0,
    peak: 0,
    replay: false,
    quiet: false,
    moving: 1,
    last: 0,
    left: 0,
    right: 0,
  }))
  const previous = new Float32Array(4)
  const wave = new Float32Array(4)
  const slew = 1 - Math.exp(-1 / (sampleRate * 0.004))
  let position = 0,
    phase = 0,
    seed = 0x71672f
  let plan: Flight | undefined

  function random() {
    seed ^= seed << 13
    seed ^= seed >>> 17
    seed ^= seed << 5
    return (seed >>> 0) / 4294967296
  }

  function set(next: Flight) {
    if (plan && (plan.bend !== next.bend || plan.tone !== next.tone) && position) {
      leftOut.switchMode()
      rightOut.switchMode()
    }
    if (!plan || !position || plan.tone !== next.tone || plan.bend !== next.bend) {
      // Wait for fresh history when switching sources, including on infinite repeat.
      position = phase = 0
      previous.fill(0)
      for (let i = 0; i < 4; i++) {
        const r = readers[i]!
        r.length = r.age = r.head = r.peak = 0
        r.moving = 1
        r.last = 0
        r.left = next.lanes[i]!.left
        r.right = next.lanes[i]!.right
      }
    }
    plan = next
  }

  // Copy at capture time. Repeated grains can change speed without resampling
  // an already bent waveform. An empty capture may always be replaced.
  function capture(r: (typeof readers)[number]) {
    for (let k = 0; k < r.length; k++) {
      const x = ring[(r.origin + k) & mask]!
      r.saved[k] = x
      r.peak = Math.max(r.peak, Math.abs(x))
    }
  }

  // One repeat and dropout decision per traversal, even when several
  // boundaries fall between consecutive samples of the input.
  function begin(r: (typeof readers)[number], p: Flight) {
    r.replay = r.length === p.size && r.peak > 0 && random() < p.repeat
    r.quiet = random() < p.dropout
    if (!p.bend || r.length !== p.size) r.head = 0
    r.length = p.size
    r.origin = position - r.length
    r.age = 0
    if (!r.replay) {
      r.peak = 0
      if (p.bend) capture(r)
    }
  }

  const fadeStep = 1 / Math.round(sampleRate * 0.004)
  function process(input: Float32Array | undefined, left: Float32Array, right: Float32Array) {
    const p = plan
    if (!p) {
      left.fill(0)
      right.fill(0)
      return
    }
    for (let n = 0; n < left.length; n++, position++) {
      let sample = input?.[n] ?? 0
      if (p.tone) {
        sample = p.hz ? Math.sin(2 * Math.PI * phase) * 0.36 : 0
        phase += p.hz / sampleRate
        if (phase >= 1) phase -= 1
      }
      ring[position & mask] = Number.isFinite(sample) ? Math.max(-1, Math.min(1, sample)) : 0
      let a = 0,
        b = 0
      for (let i = 0; i < 4; i++) {
        const r = readers[i]!,
          lane = p.lanes[i]!
        r.left += slew * (lane.left - r.left)
        r.right += slew * (lane.right - r.right)
        if (r.age === r.length) {
          // Only the old clock staggers its first captures by a quarter grain.
          if (position < p.size + (r.length || p.bend ? 0 : Math.floor((p.size * i) / 4))) {
            wave[i] = 0
            continue
          }
          begin(r, p)
        }

        // Every crosspoint reads the previous sample, including feedback.
        let mod = 0
        for (let j = 0; j < 4; j++) {
          if (lane.from & (1 << j)) mod += previous[j]!
        }
        const length = r.length
        const phaseBend = p.bend === 2
        const rate =
          p.bend && !lane.speed
            ? 0
            : phaseBend
              ? lane.speed * Math.abs(1 + lane.depth * mod)
              : Math.max(-10, Math.min(10, lane.speed + lane.depth * mod))
        const age = p.bend ? r.head : r.age++
        const end = p.bend ? length : length - 1
        const edge = p.bend
          ? Math.min(end / 2, Math.max(sampleRate * 0.001, p.fade * end * 0.5))
          : p.fade * end * 0.5
        let y = 0
        if (p.bend) {
          // Fade from the last audible sample, even if a whole-grain
          // advance parked on a zero of the envelope. Keep the position.
          if (!rate) {
            const level = Math.max(0, r.moving - fadeStep)
            y = r.moving ? (r.last * level) / r.moving : 0
            r.moving = level
          } else {
            r.moving = Math.min(1, r.moving + fadeStep)
            const distance = Math.abs(rate)
            // At two samples per grain or less, sample the envelope inside
            // the traversal too. Four taps per turn resolve even tiny grains.
            const fast = distance * 2 >= length
            const taps = Math.max(1, Math.min(10, Math.ceil(distance)), Math.ceil((4 * distance) / length))
            let turn = 0
            for (let k = 0; k < taps; k++) {
              const here = age + (rate * (fast ? k + 0.5 : k)) / taps
              if (fast && Math.floor(here / length) !== turn) {
                // Start a resized grain with the next input sample. The
                // substeps of this sample still use the old length.
                if (p.size !== length) {
                  r.age = length
                  break
                }
                turn = Math.floor(here / length)
                begin(r, p)
              }
              if (r.quiet) continue
              const head = here - turn * length
              const pos = Math.max(0, Math.min(length - 1, head))
              const index = Math.floor(pos)
              const x = r.saved[index]!
              const sample = x + (r.saved[Math.min(length - 1, index + 1)]! - x) * (pos - index)
              y += fast ? sample * Math.min(1, head / edge, (length - head) / edge) : sample
            }
            y = (y / taps) * r.moving
            if (!fast) y *= Math.min(1, age / edge, (end - age) / edge)
            r.head = age + rate - turn * length
            // A crossing after the last tap captures with the next input sample.
            if (r.head >= length || r.head < 0) {
              r.head -= length * Math.floor(r.head / length)
              if (r.head === length) r.head = 0
              r.age = length
            }
          }
          r.last = y
        } else if (r.replay) y = r.saved[age]!
        else {
          // Average interpolated substeps at higher speeds to tame aliasing.
          const taps = Math.max(1, Math.ceil(Math.abs(rate)))
          const hop = rate / taps
          const seam = p.smooth ? Math.min(length / 2, sampleRate * 0.0015) : 0
          y = 0
          for (let k = 0; k < taps; k++) {
            const index = Math.floor(r.head)
            const x = ring[(r.origin + index) & mask]!
            const z = ring[(r.origin + (index + 1 === length ? 0 : index + 1)) & mask]!
            const part = r.head - index
            let value = x + (z - x) * part
            // Fade into the history immediately preceding the grain, in either direction.
            if (r.head > length - seam) {
              const before = r.origin + index - length
              const at = before < 0 ? r.origin : before
              const prior = ring[at & mask]!
              const next = prior + (ring[(at + 1) & mask]! - prior) * part
              const u = (length - r.head) / seam
              value = next + (value - next) * u * u * (3 - 2 * u)
            }
            y += value
            r.head += hop
            if (r.head >= length) r.head -= length
            else if (r.head < 0) r.head += length
          }
          r.saved[age] = y / taps
          y = r.saved[age]!
          r.peak = Math.max(r.peak, Math.abs(y))
        }
        const envelope = edge ? Math.min(1, age / edge, (end - age) / edge) : 1
        const signal = p.bend ? y : r.quiet ? 0 : y * envelope
        wave[i] = phaseBend ? Math.cos((2 * Math.PI * age) / length) : signal
        a += signal * r.left
        b += signal * r.right
      }
      previous.set(wave)
      left[n] = leftOut.sample(a, true)
      right[n] = rightOut.sample(b, true)
    }
  }
  return { set, process }
}

export const otterSource = () => `
const engine = ${otterEngine.toString()}
registerProcessor('wf-fourotters', class extends AudioWorkletProcessor {
  constructor(options) {
    super()
    this.dsp = engine(sampleRate, ${streamOutput.toString()})
    this.dsp.set(options.processorOptions)
    this.active = true
    this.port.onmessage = ({ data }) => {
      if (data) this.dsp.set(data)
      else this.active = false
    }
  }
  process(inputs, outputs) {
    if (!this.active) return false
    this.dsp.process(inputs[0][0], outputs[0][0], outputs[0][1])
    return true
  }
})
`
const install = audioModule(otterSource)

function create(ctx: BaseAudioContext, output: AudioNode): Processor {
  const input = ctx.createGain()
  input.channelCount = 1
  input.channelCountMode = 'explicit'
  let closed = false
  let current: Patch = { ...initial }
  let node: AudioWorkletNode | ScriptProcessorNode | undefined
  let send: ((next: Flight) => void) | undefined

  function offline() {
    if (closed) return
    const processor = ctx.createScriptProcessor(512, 1, 2)
    const engine = otterEngine(ctx.sampleRate)
    engine.set(flight(current))
    send = engine.set
    processor.onaudioprocess = ({ inputBuffer: src, outputBuffer: out }) =>
      engine.process(src.getChannelData(0), out.getChannelData(0), out.getChannelData(1))
    node = processor
    input.connect(processor).connect(output)
  }

  if ('startRendering' in ctx || !ctx.audioWorklet) offline()
  else
    void install(ctx)
      .then(() => {
        if (closed) return
        const processor = new AudioWorkletNode(ctx, 'wf-fourotters', {
          outputChannelCount: [2],
          processorOptions: flight(current),
        })
        send = next => processor.port.postMessage(next)
        node = processor
        input.connect(processor).connect(output)
      })
      .catch(offline)

  return {
    input,
    update(p) {
      if (closed || dials.every(d => current[d.key] === p[d.key])) return
      current = { ...p }
      send?.(flight(current))
    },
    pulse() {
      /* Grain lengths follow the input sample clock. */
    },
    close() {
      if (closed) return
      closed = true
      input.disconnect()
      if (node && 'port' in node) {
        node.port.postMessage(null)
        node.port.close()
      } else if (node) node.onaudioprocess = null
      node?.disconnect()
      node = undefined
      send = undefined
    },
  }
}

export const device: Module = {
  tone: ['tone', 'frequency', 'bend', 'grain', 'fade', 'spread', 'trim'],
  id: 'fourotters',
  active: (key, p) => (key === '$input' ? !p.tone : key !== 'frequency' || !!p.tone),
  kind: 'effect',
  patterns: true,
  title: 'Otter Space',
  accent: '#80f6df',
  help: 'Pick a pilot to edit its grain stream. Light a socket to let the row pilot bend the column pilot’s speed. A muted pilot can still send FM.',
  dials,
  create,
  presets: [
    { name: 'Moon pool', patch: { ...initial } },
    {
      name: 'Soda stars',
      patch: {
        ...initial,
        grain: 855,
        fade: 0.68,
        repeat: 0.45,
        dropout: 0.26,
        spread: 1,
        trim: 4,
        ...crew([2, 3.01, 4.5, 0.75], [1.25, 0.48, 0.62, 0.37], [0.2, 0.15, 0.12, 0.22], [8, 1, 2, 4]),
      },
    },
    {
      name: 'Deep orbit',
      patch: {
        ...initial,
        grain: 9800,
        fade: 0.9,
        repeat: 0.62,
        dropout: 0.12,
        spread: -0.48,
        trim: 6,
        ...crew([0.25, 0.37, 0.5, 1], [0.05, 0.1, 0.07, 0.4], [0.25, 0.2, 0.18, 0.08], [3, 4, 2, 5]),
      },
    },
    {
      name: 'Radio test',
      patch: {
        ...initial,
        tone: 1,
        frequency: 241,
        grain: 4100,
        fade: 0.52,
        repeat: 0.2,
        dropout: 0,
        trim: 0,
        ...crew([1, 1.01, 0.49, 1.5], [2.4, 0.7, 0.14, 0.13], [0.25, 0, 0.14, 0], [10, 4, 1, 1]),
      },
    },
  ],
}
