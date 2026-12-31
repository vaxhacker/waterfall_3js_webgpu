import { strikeCapacity } from '@waterfallmusic/sdk/constellation/voices'
import type { Dial, Frame, Module, Patch, Processor } from '@waterfallmusic/sdk/constellation/types'
import { held, preparedBuffer, preparedSample, sampleDial } from '@waterfallmusic/sdk/constellation/legowelt'

export const slots = [0, 1, 2, 3, 4, 5, 6, 7] as const
export const heads = ['Manual', 'Sync', 'Keys']
export const shapes = ['Gaussian', 'Blackman', 'Hann', 'Triangle'] as const

const clamp = (v: number, low: number, high: number) => Math.max(low, Math.min(high, v))
const unit = (v: number) => clamp(v, 0, 1)
const wrap = (v: number) => v - Math.floor(v)
export const cell = (tick: number) => Math.floor(wrap(tick / slots.length) * slots.length)

function dial(
  key: string,
  label: string,
  min: number,
  max: number,
  value: number,
  unit = '',
  hidden = false,
): Dial {
  return { key, label, min, max, value, unit, step: 1, hidden }
}
function pattern(notes: number[], velocities: number[]) {
  const result: Patch = {}
  for (const i of slots) {
    result['key' + i] = notes[i]!
    result['vel' + i] = velocities[i]!
  }
  return result
}
const first = pattern([36, 54, 42, 68, 47, 39, 62, 51], [119, 65, 92, 54, 105, 78, 50, 82])
const dials: Dial[] = [
  sampleDial('sourceCard', 'Recording', held(0)),
  dial('mode', 'Trig mode', 0, 1, 0, '', true),
  { ...dial('scan', 'Read head', 0, 2, 1, '', true), choices: heads },
  { ...dial('position', 'Start offset', 0, 999, 0, '', true), display: v => (v / 10).toFixed(1) + '%' },
  dial('morphX', 'Window X', 0, 100, 38, '%', true),
  dial('morphY', 'Window Y', 0, 100, 76, '%', true),
  dial('hop', 'Flux interval', 14, 250, 41, ' ms'),
  dial('beats', 'Sync sweep', 1, 32, 8, ' beats'),
  dial('scatter', 'Scatter', 0, 50, 3, '%'),
  dial('width', 'Stereo spread', 0, 100, 58, '%'),
  { ...dial('pitchA', 'Pitch A', -24, 24, -0.11, ' st'), step: 0.01 },
  { ...dial('pitchB', 'Pitch B', -24, 24, 0.13, ' st'), step: 0.01 },
  dial('sizeA', 'Length A', 12, 360, 87, ' ms'),
  dial('sizeB', 'Length B', 12, 360, 193, ' ms'),
  dial('lateA', 'Delay A', 0, 90, 0, ' ms'),
  dial('lateB', 'Delay B', 0, 90, 11, ' ms'),
  dial('cutA', 'Low-pass A', 60, 16000, 1700, ' Hz'),
  dial('cutB', 'Low-pass B', 60, 16000, 8200, ' Hz'),
  dial('seed', 'Grain seed', 0, 999, 57),
  dial('keyA', 'First key', 0, 127, 36, '', true),
  dial('keyB', 'Last key', 0, 127, 72, '', true),
  dial('edit', 'Selected step', 0, 7, 0, '', true),
  dial('tap', 'Single grain', 0, 65535, 0, '', true),
  ...slots.flatMap(i => [
    dial('key' + i, 'Step ' + (i + 1) + ' note', 0, 127, first['key' + i]!, '', true),
    dial('vel' + i, 'Step ' + (i + 1) + ' velocity', 0, 127, first['vel' + i]!, '', true),
  ]),
]

// End notes address the first and last sample respectively. Reverse the
// keyboard by swapping the two endpoints. A coincident pair parks at center.
export function address(p: Patch, tick: number, note = p['key' + cell(tick)]!) {
  const offset = p.position! / 1000
  if (p.scan === 0) return offset
  if (p.scan === 1) return wrap(offset + tick / (4 * p.beats!))
  const span = p.keyB! - p.keyA!
  const fraction = span ? unit((note - p.keyA!) / span) : 0.5
  return offset ? wrap(fraction + offset) : fraction
}

// The pad is a continuous blend of four normalized zero-ended windows.
// The same function drives the panel trace and the audio gain automation.
export function windowGain(p: Patch, phase: number) {
  if (phase <= 0 || phase >= 1) return 0
  const u = Math.abs(phase * 2 - 1)
  const edge = Math.exp(-5)
  const gaussian = (Math.exp(-5 * u * u) - edge) / (1 - edge)
  const cos = Math.cos(Math.PI * u)
  const blackman = 0.42 + 0.5 * cos + 0.08 * Math.cos(2 * Math.PI * u)
  const hann = 0.5 + 0.5 * cos
  const x = p.morphX! / 100
  const lower = hann + x * (1 - u - hann)
  const upper = gaussian + x * (blackman - gaussian)
  return unit(lower + (p.morphY! / 100) * (upper - lower))
}

// Addressed draws let a transport seek start the same scatter pattern
// without consuming random state from another instance or from the display.
function draw(index: number) {
  let v = Math.imul(index ^ 0x1a7a4, 0x45d9f3b)
  v = Math.imul(v ^ (v >>> 16), 0x45d9f3b)
  return ((v ^ (v >>> 16)) >>> 0) / 4294967296
}
export function grain(p: Patch, tick: number, ordinal: number, note: number, velocity: number) {
  const index = Math.imul(p.seed!, 65537) + Math.imul(Math.floor(tick), 521) + ordinal * 8
  const between = (key: string, n: number) => {
    const a = p[key + 'A']!,
      b = p[key + 'B']!
    return a + (b - a) * draw(index + n)
  }
  const offset = ((2 * draw(index) - 1) * p.scatter!) / 100
  const point = address(p, tick, note) + offset
  return {
    position: point >= 0 && point <= 1 ? point : wrap(point),
    semitones: between('pitch', 1),
    duration: between('size', 2) / 1000,
    delay: between('late', 3) / 1000,
    cutoff: p.cutA! * (p.cutB! / p.cutA!) ** draw(index + 4),
    pan: ((2 * draw(index + 5) - 1) * p.width!) / 100,
    level: unit(velocity / 127),
  }
}

// Cache the immutable overview with its source, outside individual clock ticks.
const profiles = new WeakMap<Float32Array, readonly number[]>()
export function waveform(index: number) {
  const { signal, rate } = preparedSample(index)
  let peaks = profiles.get(signal)
  if (!peaks) {
    const bins = new Array<number>(112).fill(0)
    let maximum = 0
    for (let i = 0; i < signal.length; i++) {
      const bin = Math.floor((i * bins.length) / signal.length)
      const level = Math.abs(signal[i]!)
      if (level > bins[bin]!) bins[bin] = level
      maximum = Math.max(maximum, level)
    }
    peaks = Object.freeze(bins.map(level => level / (maximum || 1)))
    profiles.set(signal, peaks)
  }
  return { peaks, seconds: signal.length / rate }
}

// A short recording can run out in the middle of a grain. Reflect at its
// ends so a held window never jumps directly from the last sample to zero.
function reflect(ctx: BaseAudioContext, original: AudioBuffer) {
  const n = original.length
  const reflected = ctx.createBuffer(1, 2 * n, original.sampleRate)
  const data = reflected.getChannelData(0)
  data.set(original.getChannelData(0))
  for (let i = 0; i < n; i++) data[n + i] = data[n - 1 - i]!
  return reflected
}

type Mill = Processor & {
  trigger(p: Patch, frame: Frame, note: number, velocity: number): void
}

export function createMill(ctx: BaseAudioContext, output: AudioNode): Mill {
  const sum = ctx.createWaveShaper()
  sum.curve = Float32Array.from({ length: 1025 }, (_, i) => 0.72 * Math.tanh((i - 512) / 380))
  sum.connect(output)
  const active = new Map<AudioBufferSourceNode, () => void>()
  const capacity = strikeCapacity(ctx, 72)
  let mirror: { source: AudioBuffer; buffer: AudioBuffer } | undefined
  let last: Patch | undefined
  let previous = -1,
    carry = 0,
    lastHop = 0,
    closed = false
  let lastX = -1,
    lastY = -1
  const curve = new Float32Array(97)

  function launch(p: Patch, f: Frame, offset: number, ordinal: number, note: number, velocity: number) {
    if (closed || !Number.isFinite(velocity) || !Number.isFinite(note) || velocity <= 0) return
    const tick = f.step + (f.seconds > 0 ? offset / f.seconds : 0)
    const g = grain(p, tick, ordinal, note, velocity)
    const when = Math.max(ctx.currentTime, f.time + offset + g.delay)
    if (!capacity.take(f.time + offset, when, when + g.duration)) return
    const card = preparedBuffer(ctx, p.sourceCard!)
    const start = (g.position * (card.length - 1)) / card.sampleRate
    const originalHz = 440 * 2 ** ((preparedSample(p.sourceCard!).root - 69) / 12)
    const speed = clamp((f.root / originalHz) * 2 ** (g.semitones / 12), 1 / 32, 16)
    const reader = ctx.createBufferSource()
    if (start + speed * g.duration >= card.duration) {
      if (mirror?.source !== card) mirror = { source: card, buffer: reflect(ctx, card) }
      reader.buffer = mirror.buffer
      reader.loop = true
    } else reader.buffer = card
    reader.playbackRate.value = speed
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = Math.min(g.cutoff, ctx.sampleRate * 0.45)
    filter.Q.value = -3
    const pan = ctx.createStereoPanner()
    pan.pan.value = g.pan
    const shapeGain = ctx.createGain()
    if (lastX !== p.morphX || lastY !== p.morphY) {
      lastX = p.morphX!
      lastY = p.morphY!
      for (let i = 0; i < curve.length; i++) curve[i] = windowGain(p, i / (curve.length - 1))
    }
    // The automation copies the curve. A window already in flight keeps its shape.
    shapeGain.gain.value = 0
    shapeGain.gain.setValueCurveAtTime(curve, when, g.duration)
    const level = ctx.createGain()
    const overlap = p.mode ? 1 : Math.max(1, (g.duration * 1000) / p.hop!)
    level.gain.value = (0.65 * g.level) / Math.sqrt(overlap)
    reader.connect(filter).connect(shapeGain).connect(level).connect(pan).connect(sum)
    function release() {
      reader.onended = null
      reader.disconnect()
      filter.disconnect()
      shapeGain.disconnect()
      level.disconnect()
      pan.disconnect()
      active.delete(reader)
    }
    active.set(reader, release)
    reader.onended = release
    reader.start(when, start)
    reader.stop(when + g.duration)
  }

  function trigger(p: Patch, f: Frame, note: number, velocity: number) {
    launch(p, f, 0, 0, note, velocity)
  }
  return {
    recall: capacity.recall,
    trigger,
    update(p, root, tempo) {
      if (closed) return
      if (last && p.tap === (last.tap! % 65535) + 1 && panel.every(key => p[key] === last?.[key])) {
        const i = p.edit!
        trigger(
          p,
          { time: ctx.currentTime, step: Math.max(0, previous), seconds: 15 / tempo, root },
          p['key' + i]!,
          p['vel' + i]!,
        )
      }
      last = { ...p }
    },
    pulse(p, f) {
      if (closed || !Number.isFinite(f.seconds) || f.seconds <= 0) return
      const i = cell(f.step)
      const note = p['key' + i]!
      const velocity = p['vel' + i]!
      if (f.step !== previous + 1 || p.mode) carry = 0
      else if (lastHop > 0 && lastHop !== p.hop) carry *= p.hop! / lastHop
      previous = f.step
      lastHop = p.hop!
      if (p.mode) {
        trigger(p, f, note, velocity)
        return
      }
      const hop = p.hop! / 1000
      for (let j = 0; carry < f.seconds - 1e-9 && j < 64; j++) {
        launch(p, f, carry, j, note, p.scan === 2 ? velocity : 108)
        carry += hop
      }
      carry = Math.max(0, carry - f.seconds)
    },
    close() {
      closed = true
      for (const [source, release] of active) {
        source.stop()
        release()
      }
      mirror = undefined
      sum.disconnect()
    },
  }
}

// A press leaves these alone. A program, an undo or another scene does not. Skip
// the dials that a route can move, so a press still counts while one is moving.
const panel = dials
  .filter(
    d => d.key !== 'tap' && (d.choices || (d.hidden && !['position', 'morphX', 'morphY'].includes(d.key))),
  )
  .map(d => d.key)
const initial: Patch = Object.fromEntries(dials.map(d => [d.key, d.value]))
export const device: Module = {
  id: 'gritmill',
  title: 'Grit Mill Deluxe',
  kind: 'instrument',
  accent: '#ffb54d',
  patterns: true,
  tone: [
    'sourceCard',
    'position',
    'scatter',
    'width',
    'morphX',
    'morphY',
    'pitchA',
    'pitchB',
    'sizeA',
    'sizeB',
    'cutA',
    'cutB',
  ],
  help: 'Flux streams grains. Trig plays one per active step. Drag the waveform to set the start, or choose Keys to place cuts by note. Each A and B pair brackets a random range.',
  dials,
  presets: [
    { name: 'Golden flour', patch: initial },
    {
      name: 'Soda crackers',
      patch: {
        ...initial,
        sourceCard: held(3),
        mode: 1,
        scan: 2,
        pitchA: 12,
        pitchB: 12,
        lateA: 0,
        lateB: 0,
        sizeA: 52,
        sizeB: 137,
        scatter: 0,
        width: 77,
        morphX: 100,
        morphY: 0,
        ...pattern([36, 48, 38, 54, 41, 36, 45, 60], [122, 0, 72, 111, 0, 92, 65, 0]),
      },
    },
    {
      name: 'Soft sift',
      patch: {
        ...initial,
        sourceCard: held(5),
        scan: 0,
        position: 74,
        scatter: 6,
        hop: 32,
        seed: 20,
        pitchA: -12.04,
        pitchB: -11.94,
        sizeA: 234,
        sizeB: 335,
        cutA: 520,
        cutB: 1440,
        lateB: 23,
        width: 84,
        morphX: 0,
        morphY: 100,
      },
    },
    {
      name: 'Salt shaker',
      patch: {
        ...initial,
        sourceCard: held(7),
        scan: 1,
        beats: 2,
        hop: 84,
        sizeA: 41,
        sizeB: 94,
        pitchA: 3,
        pitchB: 19,
        cutA: 2300,
        cutB: 10360,
        lateB: 32,
        scatter: 19,
        seed: 94,
        morphX: 100,
        morphY: 100,
        width: 92,
      },
    },
  ],
  create: createMill,
}
