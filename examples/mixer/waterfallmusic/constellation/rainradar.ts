import type {
  Pulse,
  DeviceDial as Dial,
  PulsePattern as Module,
  DevicePatch as Patch,
} from '@waterfallmusic/sdk/constellation/parameters'

// Rate is the number of strikes per sixteenth at full density. Phase locates
// the unwarped strike within each of that drum's evenly divided intervals.
export const lanes = [
  { key: 'line0', label: 'Kick', note: 36, rate: 0.5, phase: 0 },
  { key: 'line1', label: 'Snare', note: 38, rate: 0.25, phase: 0.5 },
  { key: 'line2', label: 'Hat', note: 42, rate: 1, phase: 0 },
  { key: 'line3', label: 'Rim', note: 37, rate: 0.25, phase: 0.375 },
] as const

type RadarPatch = Record<
  | (typeof lanes)[number]['key']
  | 'texture'
  | 'angle'
  | 'span'
  | 'density'
  | 'warp'
  | 'light'
  | 'flow'
  | 'foam',
  number
>

const initial: RadarPatch = {
  texture: 17,
  angle: 12,
  span: 96,
  density: 50,
  warp: 65,
  light: 78,
  flow: 36,
  foam: 55,
  line0: 18,
  line1: 39,
  line2: 61,
  line3: 82,
}

function percent(key: keyof RadarPatch, label: string, min = 0): Dial {
  return { key, label, min, max: 100, step: 1, unit: '%', value: initial[key] }
}

const dials: Dial[] = [
  { key: 'texture', label: 'Texture', value: initial.texture, min: 1, max: 99, step: 1 },
  { key: 'angle', label: 'Angle', value: initial.angle, min: -60, max: 60, step: 1, unit: '°' },
  percent('span', 'Span', 20),
  percent('density', 'Density'),
  percent('warp', 'Warp'),
  percent('light', 'Brightness'),
  percent('flow', 'Flow'),
  percent('foam', 'Foam'),
  ...lanes.map(({ key, label }) => ({ ...percent(key, label + ' scan'), hidden: true })),
]

const unit = (value: number) => Math.min(1, Math.max(0, value))
const wave = (radians: number) => 0.5 + 0.5 * Math.sin(radians)

/** Instrument-local field in normalized display coordinates. The panel and
 * sequencer sample the same continuous field, independent of frame rate,
 * display resolution and the simulator's water. */
export function texture(p: Patch, x: number, y: number) {
  const seed = p.texture ?? initial.texture
  const bend = 0.036 * Math.sin(6 * y + seed) + 0.017 * Math.sin(13 * y + 9 * x - seed)
  const u = x + bend * (0.3 + y)
  const sheet = wave((29 + 3 * (seed % 9)) * u + seed * 2.1 + Math.sin(14 * u + seed))
  const thread = wave(163 * u + Math.sin(17 * y + seed) + seed * 0.7)
  const flow = 0.48 * sheet + 0.32 * wave(7 * y + 19 * u + seed) + 0.2 * y

  // The strands break up at a rippled waterline, leaving denser foam below.
  const froth = wave(105 * u + 43 * y + 2 * Math.sin(91 * y - seed))
  const pool = unit((y - 0.62 + 0.055 * Math.sin(24 * u + seed)) * 5)
  const foam = (0.2 + 0.8 * froth) * (0.24 + 0.26 * thread + 0.5 * pool)
  const light = 0.04 + 0.5 * sheet + 0.19 * thread + 0.27 * foam
  return { light, flow, foam }
}

/** Rotate around the midpoint, limiting vertical reach at the two edges. */
export function scan(p: Patch, lane: number, phase: number) {
  const key = lanes[lane]!.key
  const center = (p[key] ?? initial[key]) / 100
  const radians = ((p.angle ?? initial.angle) * Math.PI) / 180
  const span = (p.span ?? initial.span) / 100
  const rise = Math.sin(radians) * span
  const limit = 2 * Math.min(center, 1 - center)
  return {
    x: 0.5 + (phase - 0.5) * Math.cos(radians) * span,
    y: center + (phase - 0.5) * Math.max(-limit, Math.min(limit, rise)),
  }
}

export function generate(p: Patch, length: number, _input?: readonly Pulse[]): Pulse[] {
  const hits: Pulse[] = []
  const patch = { ...initial, ...p }
  if (!Number.isSafeInteger(length) || length < 1 || !patch.density) return hits

  const warp = patch.warp / 100
  for (const [index, lane] of lanes.entries()) {
    const count = Math.max(index === 0 ? 1 : 0, Math.round((length * lane.rate * patch.density) / 100))
    if (!count) continue
    const read = (step: number) => {
      const point = scan(patch, index, step / length)
      return texture(patch, point.x, point.y)
    }

    // Each interval contributes one strike. Warp pulls it toward a strong
    // brightness edge without duplicating or stealing its neighbor's strike.
    let previous = read(length - 1)
    for (let i = 0; i < count; i++) {
      const start = Math.floor((i * length) / count)
      const end = Math.floor(((i + 1) * length) / count)
      const anchor = start + Math.floor(lane.phase * (end - start))
      let best = -Infinity
      let tick = start
      let pixel = previous
      for (let step = start; step < end; step++) {
        const here = read(step)
        const edge = Math.abs(here.light - previous.light)
        const distance = Math.abs(step - anchor) / (end - start)
        const score = warp * edge - (1 - warp) * distance
        if (score > best) {
          best = score
          tick = step
          pixel = here
        }
        previous = here
      }

      // Keep the displaced attack, its ratchets and their releases inside
      // this sixteenth. The transport applies its swing to the whole group.
      const delay = (0.28 * pixel.flow * patch.flow) / 100
      const velocity = 92 + ((100 * pixel.light - 66) * patch.light) / 100
      const foam = (pixel.foam * patch.foam) / 100
      const strikes = foam >= 0.66 ? 3 : foam >= 0.29 ? 2 : 1
      for (let j = 0; j < strikes; j++) {
        hits.push({
          at: tick + delay + (j * 0.66) / strikes,
          length: 0.52 / strikes,
          note: lane.note,
          velocity: Math.round(velocity * 0.73 ** j),
        })
      }
    }
  }
  return hits.sort((a, b) => a.at - b.at || a.note - b.note)
}

function program(name: string, values: Partial<RadarPatch>) {
  return { name, patch: { ...initial, ...values } }
}

export const device: Module = {
  id: 'rainradarbox',
  title: 'Rain Radar Mini',
  kind: 'instrument',
  accent: '#38d8bc',
  patterns: false,
  help: 'Four drums scan a synthetic waterfall. Warp pulls strikes to bright edges. Brightness shapes velocity, Flow delays hits and Foam adds rolls.',
  dials,
  routable: lanes.map(lane => lane.key),
  presets: [
    program('Silver curtain', {}),
    program('Glass steps', { texture: 31, angle: 0, density: 38, warp: 0, light: 96, flow: 0, foam: 0 }),
    program('Whitewater', {
      texture: 62,
      angle: -27,
      span: 72,
      density: 68,
      warp: 84,
      light: 92,
      flow: 49,
      foam: 94,
      line0: 9,
      line1: 56,
      line2: 85,
      line3: 73,
    }),
    program('Under the ledge', {
      texture: 5,
      angle: 47,
      span: 42,
      density: 26,
      warp: 100,
      light: 56,
      flow: 95,
      foam: 67,
      line0: 35,
      line1: 76,
      line2: 53,
      line3: 21,
    }),
  ],
}
