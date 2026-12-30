import type { Dial, Frame, Module, Patch } from '@waterfallmusic/sdk/constellation/types'

const tau = Math.PI * 2
const clamp = (value: number, low = 0, high = 1) => Math.max(low, Math.min(high, value))
const field = (key: string, label: string, value: number, min = 0, max = 100, unit = '%'): Dial => ({
  key,
  label,
  value,
  min,
  max,
  unit,
  step: 1,
})
const hidden = (key: string, label: string, value: number, max: number): Dial => ({
  ...field(key, label, value, 0, max, ''),
  hidden: true,
})

export const sensors = ['Height', 'Pan position', 'Heading', 'Speed', 'Neighbors', 'Off']
const dials = [
  field('birds', 'Birds', 12, 1, 32, ''),
  field('sight', 'Sight radius', 38),
  field('align', 'Alignment', 64),
  field('gather', 'Cohesion', 57),
  field('separate', 'Separation', 68),
  field('flight', 'Flight speed', 54),
  field('syllable', 'Call spacing', 2, 1, 8, ' steps'),
  field('count', 'Syllables', 4, 1, 12, ''),
  field('rest', 'Rest', 3, 0, 16, ' steps'),
  field('length', 'Call length', 74, 15, 160),
  field('bend', 'Glide', 7, -18, 18, ' st'),
  field('spread', 'Pitch span', 12, 0, 24, ' st'),
  field('flutter', 'Trill', 42),
  field('color', 'Modulation', 25),
  field('fold', 'Fold', 8),
  field('space', 'Reflections', 32),
  hidden('pitch', 'Pitch source', 0, 5),
  hidden('pan', 'Pan source', 1, 5),
  hidden('accent', 'Accent source', 4, 5),
  hidden('mode', 'AM or FM', 1, 1),
  hidden('revert', 'Reset call', 0, 1),
  hidden('seed', 'Formation', 19, 999),
  hidden('homeX', 'Nest across', 52, 100),
  hidden('homeY', 'Nest height', 58, 100),
]
const initial: Patch = Object.fromEntries(dials.map(d => [d.key, d.value]))
const presets = [
  { name: 'Dawn chorus', patch: { ...initial } },
  {
    name: 'Starlings',
    patch: {
      ...initial,
      seed: 73,
      birds: 24,
      sight: 24,
      gather: 83,
      separate: 33,
      align: 88,
      flight: 86,
      syllable: 1,
      count: 3,
      rest: 8,
      length: 58,
      bend: -11,
      spread: 22,
      flutter: 74,
      color: 57,
      mode: 0,
      pitch: 2,
      accent: 3,
      space: 51,
      homeX: 38,
    },
  },
  {
    name: 'Marsh flutes',
    patch: {
      ...initial,
      seed: 405,
      birds: 5,
      sight: 60,
      flight: 19,
      syllable: 6,
      count: 2,
      rest: 0,
      length: 149,
      bend: 2,
      spread: 7,
      flutter: 18,
      color: 12,
      fold: 0,
      mode: 0,
      revert: 1,
      pitch: 4,
      pan: 2,
      space: 78,
      homeY: 35,
    },
  },
  {
    name: 'Cliff replies',
    patch: {
      ...initial,
      seed: 187,
      birds: 8,
      sight: 70,
      gather: 14,
      separate: 81,
      flight: 74,
      syllable: 3,
      count: 2,
      rest: 10,
      length: 46,
      bend: 15,
      spread: 15,
      flutter: 3,
      color: 76,
      fold: 52,
      pitch: 3,
      accent: 2,
      space: 92,
      revert: 1,
    },
  },
]

function noise(seed: number) {
  let t = Math.imul(seed ^ (seed >>> 16), 0x7feb352d)
  t = Math.imul(t ^ (t >>> 15), 0x846ca68b)
  return ((t ^ (t >>> 16)) >>> 0) / 4294967296
}

interface Bird {
  x: number
  y: number
  vx: number
  vy: number
  neighbors: number
}

// An instrument-private plane, two units wide. Replay from the stored formation
// every 128 sixteenths so a seek, render or UI redraw needs no shared simulation.
export function flock(p: Patch, step: number): Bird[] {
  const cx = 0.35 + p.homeX! * 0.013
  const cy = 0.78 - p.homeY! * 0.0056
  const reach = 0.07 + p.sight! * 0.0054
  const pace = 0.006 + p.flight! * 0.00043
  let birds = Array.from({ length: Math.round(p.birds!) }, (_, i) => {
    const key = p.seed! * 131 + i * 4 + 1
    const angle = tau * noise(key)
    return {
      x: cx + (noise(key + 1) - 0.5) * 0.65,
      y: cy + (noise(key + 2) - 0.5) * 0.4,
      vx: pace * Math.cos(angle),
      vy: pace * Math.sin(angle),
      neighbors: 0,
    }
  })
  const steps = Math.max(0, Math.floor(step)) % 128
  for (let tick = 0; tick <= steps; tick++) {
    birds = birds.map((bird, index) => {
      let ax = 0,
        ay = 0,
        rx = 0,
        ry = 0,
        neighbors = 0
      for (const other of birds) {
        if (other === bird) continue
        const dx = other.x - bird.x,
          dy = other.y - bird.y
        const distance2 = dx * dx + dy * dy
        if (distance2 > reach * reach) continue
        neighbors++
        ax += dx * p.gather! * 0.00048 + (other.vx - bird.vx) * p.align! * 0.0025
        ay += dy * p.gather! * 0.00048 + (other.vy - bird.vy) * p.align! * 0.0025
        const repel = Math.max(0, 0.012 / (distance2 + 0.001) - 1) * p.separate! * 0.0017
        rx -= dx * repel
        ry -= dy * repel
      }
      if (tick === steps) return { ...bird, neighbors }
      const dx = cx - bird.x,
        dy = cy - bird.y
      const divisor = Math.max(1, neighbors)
      const turn = 0.0009 * Math.sin(0.19 * tick + index)
      const vx = bird.vx + ax / divisor + rx + dx * 0.009 - dy * 0.007 + turn
      const vy = bird.vy + ay / divisor + ry + dy * 0.018 + dx * 0.005 - turn
      const speed = Math.hypot(vx, vy) || 1e-6
      const norm = clamp(speed * 0.86 + pace * 0.14, pace * 0.5, pace * 1.6) / speed
      const x = bird.x + vx * norm,
        y = bird.y + vy * norm
      return {
        x: clamp(x, 0.04, 1.96),
        y: clamp(y, 0.05, 0.95),
        neighbors,
        vx: vx * norm * (x < 0.04 || x > 1.96 ? -1 : 1),
        vy: vy * norm * (y < 0.05 || y > 0.95 ? -1 : 1),
      }
    })
  }
  return birds
}

export function sensor(b: Bird, input: number, count: number): number {
  switch (Math.round(input)) {
    case 0:
      return 1 - b.y
    case 1:
      return b.x * 0.5
    case 2:
      return 0.5 + (0.5 * b.vy) / (Math.hypot(b.vx, b.vy) || 1)
    case 3:
      return clamp(Math.hypot(b.vx, b.vy) / 0.073)
    case 4:
      return b.neighbors / Math.max(1, count - 1)
    default:
      return 0.5
  }
}

export function callAt(p: Patch, bird: number, step: number) {
  const span = Math.round(p.syllable!) * Math.round(p.count!)
  const period = span + Math.round(p.rest!)
  const offset = bird ? Math.floor(noise(417 + p.seed! * 39 + bird) * period) : 0
  const phase = (Math.max(0, Math.floor(step)) + offset) % period
  return phase < span && phase % Math.round(p.syllable!) === 0
}

function sing(p: Patch, frame: Frame, buffer: AudioBuffer, birds: Bird[], index: number) {
  const bird = birds[index]!
  const degree = sensor(bird, p.pitch!, birds.length) - 0.5
  const pan = sensor(bird, p.pan!, birds.length)
  const strength = sensor(bird, p.accent!, birds.length)
  const voice = noise(53 * p.seed! + index + 173)
  const frequency = frame.root * 2 ** (1 + (Math.round(degree * p.spread!) + voice * 0.16) / 12)
  const layers = Math.max(1, birds.length / p.syllable!) * Math.max(0.5, p.length! / 68)
  const gain = (0.065 + 0.063 * strength) / Math.sqrt(layers)
  const gl = gain * Math.cos(pan * Math.PI * 0.5),
    gr = gain * Math.sin(pan * Math.PI * 0.5)
  const left = buffer.getChannelData(0),
    right = buffer.getChannelData(1)
  const ratio = tau / buffer.sampleRate
  const trill = p.flutter! * 0.01,
    amount = p.color! * 0.01
  const fm = p.mode! >= 0.5
  const offset = Math.floor(voice * Math.min(frame.seconds * 0.18, 0.028) * buffer.sampleRate)
  const n = Math.min(
    Math.floor(1.56 * buffer.sampleRate),
    Math.ceil(frame.seconds * p.syllable! * p.length! * 0.01 * buffer.sampleRate),
  )
  const startPhase = tau * (voice + (p.revert! > 0.5 ? 0 : frame.step * (0.07 + voice * 0.13)))
  let phase = startPhase
  const bend = 2 ** (p.bend! / 12) - 1
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1)
    const breath = Math.sin(Math.PI * u)
    const wobble = Math.sin(startPhase + u * tau * (2 + voice * 6))
    const glide = 1 + bend * u * (2 - u)
    phase += ratio * Math.min(buffer.sampleRate * 0.19, frequency * glide * (1 + trill * wobble * 0.054))
    const mod = Math.sin(phase * (1.5 + voice * 0.6))
    const carrier = fm
      ? Math.sin(phase + mod * amount * breath * 2.1)
      : Math.sin(phase) * (1 - amount * 0.5 * (1 - mod))
    const sample = Math.sin(carrier * (1.2 + p.fold! * 0.033)) * breath * (1 - trill * 0.34 * (1 - wobble))
    left[i + offset] = left[i + offset]! + sample * gl
    right[i + offset] = right[i + offset]! + sample * gr
  }
}

export const device: Module = {
  id: 'murmur',
  title: 'Murmuration',
  kind: 'instrument',
  accent: '#ff9e75',
  tone: ['length', 'flutter', 'color', 'fold', 'space'],
  help: 'A flock of synthetic birds shapes calls with its shifting position, speed and spacing.',
  dials,
  presets,
  create(context, output) {
    const active = new Set<AudioBufferSourceNode>()
    return {
      update() {
        /* Every new syllable samples the host patch and pitch. */
      },
      pulse(p, frame) {
        const calling = Array.from({ length: Math.round(p.birds!) }, (_, i) => i).filter(i =>
          callAt(p, i, frame.step),
        )
        if (!calling.length) return
        const birds = flock(p, frame.step)
        const seconds = Math.min(1.6, frame.seconds * p.syllable! * p.length! * 0.01 + 0.029)
        const size = Math.ceil(seconds * context.sampleRate)
        const room = Math.floor(context.sampleRate * 0.107)
        const buffer = context.createBuffer(2, size + room, context.sampleRate)
        for (const i of calling) sing(p, frame, buffer, birds, i)
        const left = buffer.getChannelData(0),
          right = buffer.getChannelData(1)
        // Two crossed reflection taps, processed backwards to exclude recirculation.
        const near = Math.floor(room * 0.59),
          level = p.space! * 0.004
        for (let i = size - 1; i >= 0; --i) {
          const l = left[i]!,
            r = right[i]!
          left[i + near] = left[i + near]! + level * r
          right[i + near] = right[i + near]! + level * l
          left[i + room] = left[i + room]! - level * l * 0.55
          right[i + room] = right[i + room]! - level * r * 0.55
        }
        const source = context.createBufferSource()
        source.buffer = buffer
        source.connect(output)
        active.add(source)
        source.onended = () => {
          active.delete(source)
          source.disconnect()
        }
        source.start(frame.time)
      },
      close() {
        for (const source of active) {
          source.onended = null
          source.stop()
          source.disconnect()
        }
        active.clear()
      },
    }
  },
}
