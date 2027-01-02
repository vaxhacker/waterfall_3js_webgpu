import { audioModule } from '@waterfallsim/sdk/audio/module'
import type { Dial, Module, Patch, Processor } from '@waterfallmusic/sdk/constellation/types'
import { effectPort } from '@waterfallmusic/sdk/constellation/voices'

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
  bend: 1,
  grain: 3456,
  fade: 0.36,
  repeat: 0.17,
  dropout: 0.04,
  spread: -0.82,
  trim: 2,
  tone: 0,
  stereo: 0,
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
  // What of the other heads bends the speed of one: their sound, or only where they are in their grains.
  { ...dial('bend', 'Bend by', 0, 1, 1), choices: ['Grain audio', 'Grain phase'] },
  dial('grain', 'Grain size', 4, 44100, 1, ' samples'),
  dial('fade', 'Linear fade', 0, 1, 0.01),
  dial('repeat', 'Repeat chance', 0, 1, 0.01),
  dial('dropout', 'Dropout chance', 0, 1, 0.01),
  dial('spread', 'Stereo spread', -1, 1, 0.01),
  dial('trim', 'Output', -76, 18, 0.5, ' dB'),
  dial('frequency', 'Test frequency', 0, 2000, 1, ' Hz'),
  { ...dial('stereo', 'Strip input', 0, 1, 1), choices: ['Mono blend', 'Stereo pairs'] },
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
export function pan(i: number, spread: number) {
  return spread * [1, 0.5, -0.5, -1][i]!
}

export function flight(p: Patch) {
  const master = 10 ** (p.trim! / 20)
  const lanes = pilots.map(i => {
    const gain = master * p['level' + i]!
    const x = pan(i, p.spread!)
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
    bend: p.bend!,
    size: p.grain!,
    fade: p.fade!,
    repeat: p.repeat!,
    dropout: p.dropout!,
    tone: p.tone!,
    hz: p.frequency!,
    stereo: !p.tone && !!p.stereo,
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
    reset() {
      last = start = remaining = 0
    },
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
 * Each reader keeps its raw capture, even if a slow head outlives the circular history. */
export function otterEngine(sampleRate: number, output = streamOutput) {
  const leftOut = output(sampleRate),
    rightOut = output(sampleRate)
  const ring = new Float32Array(131072)
  const other = new Float32Array(ring.length)
  const mask = ring.length - 1
  // A grain ends just before the current sample. Keep the most recent
  // nonzero position per channel so an empty grain never wins a repeat.
  let lastLeft = -1,
    lastRight = -1
  const readers = Array.from({ length: 4 }, (_, i) => ({
    history: i < 2 ? ring : other,
    samples: i < 2 ? ring : other,
    saved: new Float32Array(44100),
    copied: 0,
    ended: true,
    length: 0,
    origin: 0,
    head: 0,
    audible: false,
    quiet: false,
    moving: 1,
    last: 0,
    left: 0,
    right: 0,
  }))
  const cycle = new Float64Array(4)
  const previous = new Float32Array(4)
  const wave = new Float32Array(4)
  const slew = 1 - Math.exp(-1 / (sampleRate * 0.004))
  let position = 0,
    phase = 0,
    seed = 0x71672f
  let plan: Flight | undefined

  function nextSeed(x: number) {
    x ^= x << 13
    x ^= x >>> 17
    return x ^ (x << 5)
  }

  function random() {
    seed = nextSeed(seed)
    return (seed >>> 0) / 4294967296
  }

  function set(next: Flight) {
    const reset = !plan || plan.bend !== next.bend || plan.tone !== next.tone || plan.stereo !== next.stereo
    if (plan && reset && position) {
      leftOut.switchMode()
      rightOut.switchMode()
    }
    if (reset || !position) {
      // Wait for fresh history when switching sources, including on infinite repeat.
      position = phase = 0
      lastLeft = lastRight = -1
      previous.fill(0)
      for (let i = 0; i < 4; i++) {
        const r = readers[i]!
        r.length = r.head = 0
        r.audible = false
        r.ended = true
        r.moving = 1
        r.last = 0
        r.left = next.lanes[i]!.left
        r.right = next.lanes[i]!.right
      }
    }
    plan = next
  }

  // One repeat and dropout decision per traversal, even when several
  // boundaries fall between consecutive samples of the input.
  function begin(r: (typeof readers)[number], p: Flight) {
    const replay = r.length === p.size && r.audible && random() < p.repeat
    r.quiet = random() < p.dropout
    if (r.length !== p.size) r.head = 0
    r.length = p.size
    r.ended = false
    if (!replay) {
      r.origin = position - r.length
      r.samples = r.history
      r.copied = 0
      r.audible = (r.history === ring ? lastLeft : lastRight) >= r.origin
    }
  }

  const fadeStep = 1 / Math.round(sampleRate * 0.004)
  function process(
    input: Float32Array | undefined,
    left: Float32Array,
    right: Float32Array,
    second?: Float32Array,
  ) {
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
      // A mono strip feeds all four readers. Stereo pairs keep opposite
      // channels independent, including equal and opposite waveforms.
      const bIn = p.tone ? sample : (second?.[n] ?? sample)
      if (!p.stereo) sample = (sample + bIn) * 0.5
      const first = Number.isFinite(sample) ? Math.max(-1, Math.min(1, sample)) : 0
      ring[position & mask] = first
      other[position & mask] = p.stereo ? (Number.isFinite(bIn) ? Math.max(-1, Math.min(1, bIn)) : 0) : first
      // Readers with identical inputs can share a sum for this frame only.
      let lastChannel = -1,
        lastRate = 0,
        lastAge = 0,
        lastTap = -1,
        lastSum = 0,
        lastTurn = 0,
        lastValue = 0
      let a = 0,
        b = 0
      for (let i = 0; i < 4; i++) {
        const r = readers[i]!,
          lane = p.lanes[i]!
        r.left += slew * (lane.left - r.left)
        r.right += slew * (lane.right - r.right)
        if (r.ended) {
          if (position < p.size) {
            wave[i] = 0
            continue
          }
          begin(r, p)
        }

        // Read in place until a parked, slow or repeating grain risks
        // being overwritten. Save one sample per frame, finishing just
        // before the ring wraps over the first sample of the grain.
        if (r.samples !== r.saved && position - r.origin >= ring.length - r.length) {
          r.saved[r.copied] = r.history[(r.origin + r.copied) & mask]!
          if (++r.copied === r.length) {
            r.samples = r.saved
            r.origin = 0
          }
        }

        // Every crosspoint reads the previous sample, including feedback.
        let mod = 0
        for (let j = 0; j < 4; j++) {
          if (lane.from & (1 << j)) mod += previous[j]!
        }
        const length = r.length
        const rate = !lane.speed
          ? 0
          : p.bend
            ? lane.speed * Math.abs(1 + lane.depth * mod)
            : Math.max(-10, Math.min(10, lane.speed + lane.depth * mod))
        const age = r.head
        const edge = Math.min(length / 2, Math.max(sampleRate * 0.001, p.fade * length * 0.5))
        let y = 0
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
                r.ended = true
                break
              }
              // The fresh capture is all zero. Every redraw for the rest
              // of this frame sees the same history and cannot repeat.
              if (rate > 0 && !r.audible && r.origin === position - length && r.samples === r.history) {
                const end = Math.floor((age + (rate * (taps - 0.5)) / taps) / length)
                let state = seed
                for (; turn < end; turn++) state = nextSeed(state)
                seed = state
                r.quiet = (state >>> 0) / 4294967296 < p.dropout
                break
              }
              // With exact quarter turns a full traversal visits four
              // points. Once we've captured this frame's history, even
              // a redraw has those same values. Preserve each random
              // decision and the exact order of the unmuted additions.
              if (
                turn >= 1 &&
                !r.quiet &&
                r.samples === r.history &&
                r.origin === position - length &&
                rate * 4 === length * taps &&
                Number.isInteger(age * 8)
              ) {
                const more = Math.ceil((taps - k) / 4)
                turn += more
                let state = seed
                const a0 = cycle[k & 3]!,
                  a1 = cycle[(k + 1) & 3]!,
                  a2 = cycle[(k + 2) & 3]!,
                  a3 = cycle[(k + 3) & 3]!
                let j = k
                const threshold = p.dropout * 4294967296
                for (; j < taps; j += 4) {
                  if (r.audible) state = nextSeed(state)
                  state = nextSeed(state)
                  r.quiet = state >>> 0 < threshold
                  if (j + 4 > taps) break
                  if (!r.quiet) y = y + a0 + a1 + a2 + a3
                }
                seed = state
                if (!r.quiet) for (; j < taps; j++) y += cycle[j & 3]!
                break
              }
              // Uneven speeds still need every tap. After a fresh capture
              // this frame, both a repeat and a redraw read the same span.
              // Keep the dropout decisions and advance the same random
              // stream even when another reader already computed the sum.
              if (turn >= 1 && taps - k >= 12 && r.samples === r.history && r.origin === position - length) {
                const history = r.history
                const origin = r.origin
                let state = seed
                const channel = p.stereo && history === other ? 1 : 0
                if (
                  channel === lastChannel &&
                  !p.dropout &&
                  rate === lastRate &&
                  age === lastAge &&
                  k === lastTap &&
                  y === lastSum
                ) {
                  const draws = (lastTurn - turn) * (r.audible ? 2 : 1)
                  for (let d = 0; d < draws; d++) state = nextSeed(state)
                  turn = lastTurn
                  y = lastValue
                } else {
                  lastChannel = channel
                  lastRate = rate
                  lastAge = age
                  lastTap = k
                  lastSum = y
                  const threshold = p.dropout * 4294967296
                  // A step crosses at most one boundary. Compute each tap
                  // from its index so rounding cannot drift across turns.
                  // Keep the four-point work out of longer grain loops.
                  if (length === 4 && edge === 2) {
                    const s0 = history[origin & mask]!
                    const s1 = history[(origin + 1) & mask]!
                    const s2 = history[(origin + 2) & mask]!
                    const s3 = history[(origin + 3) & mask]!
                    const d0 = s1 - s0,
                      d1 = s2 - s1,
                      d2 = s3 - s2
                    let boundary = (turn + 1) * 4
                    for (let j = k; j < taps; j++) {
                      const point = age + (rate * (j + 0.5)) / taps
                      if (point >= boundary) {
                        turn++
                        boundary += 4
                        if (r.audible) state = nextSeed(state)
                        state = nextSeed(state)
                        r.quiet = state >>> 0 < threshold
                        // A four-sample traversal often hits each interpolation
                        // interval once. Check the actual phases, since a rounded
                        // crossing can leave a short turn or a fifth tap.
                        if (j + 3 < taps) {
                          const start = turn * 4
                          const u = point - start
                          const v = age + (rate * (j + 1.5)) / taps - start
                          const w = age + (rate * (j + 2.5)) / taps - start
                          const z = age + (rate * (j + 3.5)) / taps - start
                          if (u < 1 && v >= 1 && v < 2 && w >= 2 && w < 3 && z >= 3 && z < 4) {
                            if (!r.quiet) {
                              y += (s0 + d0 * u) * (u * 0.5)
                              y += (s1 + d1 * (v - 1)) * (v * 0.5)
                              y += (s2 + d2 * (w - 2)) * ((4 - w) * 0.5)
                              y += s3 * ((4 - z) * 0.5)
                            }
                            j += 3
                            continue
                          }
                        }
                      }
                      if (r.quiet) continue
                      const phase = point - turn * 4
                      const pos = Math.min(3, phase)
                      const index = Math.floor(pos)
                      const x = history[(origin + index) & mask]!
                      const value = x + (history[(origin + index + 1) & mask]! - x) * (pos - index)
                      y += value * (Math.min(phase, 4 - phase) * 0.5)
                    }
                  } else {
                    let boundary = (turn + 1) * length
                    for (let j = k; j < taps; j++) {
                      const point = age + (rate * (j + 0.5)) / taps
                      if (point >= boundary) {
                        turn++
                        boundary += length
                        if (r.audible) state = nextSeed(state)
                        state = nextSeed(state)
                        r.quiet = state >>> 0 < threshold
                      }
                      if (r.quiet) continue
                      const phase = point - turn * length
                      const pos = Math.min(length - 1, phase)
                      const index = Math.floor(pos)
                      const x = history[(origin + index) & mask]!
                      const value = x + (history[(origin + index + 1) & mask]! - x) * (pos - index)
                      y += value * Math.min(1, Math.min(phase, length - phase) / edge)
                    }
                  }
                  lastTurn = turn
                  lastValue = y
                }
                seed = state
                break
              }
              turn = Math.floor(here / length)
              begin(r, p)
            }
            if (r.quiet) continue
            const head = here - turn * length
            const pos = Math.max(0, Math.min(length - 1, head))
            const index = Math.floor(pos)
            const x = r.samples[(r.origin + index) & mask]!
            let sample = x
            if (pos !== index && index + 1 < length)
              sample += (r.samples[(r.origin + index + 1) & mask]! - x) * (pos - index)
            if (fast) {
              sample *= Math.min(1, head / edge, (length - head) / edge)
              if (turn >= 1) cycle[k & 3] = sample
            }
            y += sample
          }
          y = (y / taps) * r.moving
          if (!fast) y *= Math.min(1, age / edge, (length - age) / edge)
          r.head = age + rate - turn * length
          // A crossing after the last tap captures with the next input sample.
          if (r.head >= length || r.head < 0) {
            r.head -= length * Math.floor(r.head / length)
            if (r.head === length) r.head = 0
            r.ended = true
          }
        }
        r.last = y
        wave[i] = p.bend ? Math.cos((2 * Math.PI * age) / length) : y
        a += y * r.left
        b += y * r.right
      }
      if (ring[position & mask]) lastLeft = position
      if (other[position & mask]) lastRight = position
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
      if (data === 'received') this.port.postMessage(data)
      else if (data) this.dsp.set(data)
      else this.active = false
    }
  }
  process(inputs, outputs) {
    if (!this.active) return false
    this.dsp.process(inputs[0][0], outputs[0][0], outputs[0][1], inputs[0][1])
    return true
  }
})
`
const install = audioModule(otterSource)

function create(ctx: BaseAudioContext, output: AudioNode): Processor {
  const input = ctx.createGain()
  input.channelCount = 2
  input.channelCountMode = 'explicit'
  let closed = false
  let passing = false
  let current: Patch = { ...initial }
  let node: ScriptProcessorNode | undefined
  let port: ReturnType<typeof effectPort> | undefined
  let send: ((next: Flight) => void) | undefined
  // The internal tone takes the place of the input. At 0 Hz it is silent.
  const heading = () => ({ ...flight(current), ...(passing && { hz: 0 }) })

  function offline() {
    if (closed) return
    const processor = ctx.createScriptProcessor(512, 2, 2)
    const engine = otterEngine(ctx.sampleRate)
    engine.set(heading())
    send = engine.set
    processor.onaudioprocess = ({ inputBuffer: src, outputBuffer: out }) =>
      engine.process(
        src.getChannelData(0),
        out.getChannelData(0),
        out.getChannelData(1),
        src.numberOfChannels > 1 ? src.getChannelData(1) : undefined,
      )
    node = processor
    input.connect(processor).connect(output)
  }

  let ready: Promise<void> | undefined
  if (!ctx.audioWorklet) offline()
  else
    ready = install(ctx).then(() => {
      if (closed) return
      const processor = new AudioWorkletNode(ctx, 'wf-fourotters', {
        outputChannelCount: [2],
        processorOptions: heading(),
      })
      port = effectPort(ctx, processor, device.title, output)
      send = port.send
      input.connect(processor).connect(output)
    })
  return {
    input,
    get ready() {
      return port?.ready ?? ready
    },
    update(p) {
      if (closed || dials.every(d => current[d.key] === p[d.key])) return
      current = { ...p }
      send?.(heading())
    },
    passOnly() {
      passing = true
      send?.(heading())
    },
    pulse() {
      /* Grain lengths follow the input sample clock. */
    },
    close() {
      if (closed) return
      closed = true
      input.disconnect()
      port?.close()
      port = undefined
      if (node) node.onaudioprocess = null
      node?.disconnect()
      node = undefined
      send = undefined
    },
  }
}

export const device: Module = {
  tone: ['tone', 'stereo', 'frequency', 'bend', 'grain', 'fade', 'spread', 'trim'],
  id: 'fourotters',
  active: (key, p) => (key === 'stereo' ? !p.tone : key !== 'frequency' || !!p.tone),
  kind: 'effect',
  playsAlone: true,
  bufferFrames: 512,
  patterns: true,
  title: 'Otter Space',
  accent: '#80f6df',
  help: 'Stereo pairs send left to pilots 1–2 and right to 3–4. Pick a pilot to edit its grain stream. Light a socket to let the row pilot bend the column pilot’s speed. A muted pilot can still send FM.',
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
