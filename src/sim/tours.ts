import { electronica } from './electronica'
import { questScenes } from './quest'
import { showcase } from './show'
import { validateSettings } from './config'
import { initialClock, motionDefaults, presets, preset, type Settings } from './settings'
import { minHold, transitions, type SlideOptions, type Transition } from './slides'

export interface Cue extends SlideOptions {
  scene: string
  settings?: Settings
}
export interface Tour {
  name: string
  loop: boolean
  cues: Cue[]
}
export const sceneIndex = (name: string) => presets.findIndex((p) => p.name === name)

export function cue(
  scene: string,
  hold = 10,
  mode: Transition = 'Soft morph',
  out = 1.2,
  incoming = 1.5,
): Cue {
  return { scene, hold, mode, out, in: incoming }
}
// The current cue controls the exit. These six variations share a clock
// with the simulation, so pausing freezes the fractal and its modulation.
function spiral(
  name: string,
  x: number,
  y: number,
  zoom: number,
  strength: number,
  swirl: number,
  seconds: number,
): Cue {
  const base = preset(sceneIndex(name))
  return {
    ...cue(name, 0, swirl < 0 ? 'Soft morph' : 'Cascade morph', seconds * 0.5, seconds * 0.5),
    feather: 82,
    warp: 44,
    swirl,
    settings: {
      ...base,
      detailGain: 0.8,
      detailLayers: 6,
      detailDrift: 0.11,
      julia: strength,
      juliaX: x,
      juliaY: y,
      juliaZoom: zoom,
      rateB: 0.037,
      depthB: 2,
      routes: { ...base.routes, juliaZoom: 2 },
    },
  }
}
export const tours: Tour[] = [
  {
    name: 'Opening night',
    loop: true,
    cues: [
      cue('The Emerald Window', 9, 'Cascade morph'),
      cue('Scarlet in Profile', 11, 'Cut'),
      cue('Keeper of the Coals', 10, 'Soft morph', 1.8, 2.1),
      cue('The Great Red Spot', 11, 'Cascade morph', 2, 2),
      cue('The Sunken Sun', 9),
      cue('The Dreaming Reef', 12),
    ],
  },
  {
    name: 'Signal orbit',
    loop: true,
    cues: [
      cue('Periapsis', 7, 'Bitshift', 0.4, 0.6),
      cue('Memory Card Sea', 6, 'Bitshift', 0.4, 0.6),
      cue('Tunnel Vision', 5, 'Ring mod', 0.8, 1.2),
      cue('Exit Through Europa', 5, 'Ring mod', 1, 1),
      cue('Gravity Rose', 6, 'Soft morph', 1.2, 1.8),
      cue('Two Oceans', 8, 'Soft morph', 1, 1),
    ],
  },
  showcase,
  {
    name: '100% Electronica',
    loop: true,
    cues: electronica.map(({ name }, i) =>
      cue(
        name,
        i === 8 ? 8 : 6,
        (['Cascade morph', 'Bitshift', 'Ring mod', 'Soft morph'] as const)[i % 4]!,
        i % 4 === 0 ? 1.3 : 0.65,
        i % 4 === 0 ? 1.7 : 0.85,
      ),
    ),
  },
  {
    name: 'The Bell of Briarfall',
    loop: true,
    cues: questScenes.map(({ name, exit }) => ({ scene: name, ...exit })),
  },
  {
    name: 'Fractal Fever',
    loop: true,
    cues: [
      spiral('Glass Harmonica', -0.745, 0.113, 1.2, 0.48, 24, 7),
      spiral('Mycelium Engine', -0.8, 0.156, 0.85, 0.78, -43, 8),
      spiral('Infinite Fold', -0.4, 0.6, 1.38, 0.88, 33, 6),
      spiral('Exit Through Europa', 0.285, 0.01, 1.64, 0.58, -28, 8),
      spiral('Motor Oil Mirage', -0.70176, -0.3842, 1.3, 0.76, 52, 6),
      spiral('Solar Disc', -0.835, -0.2321, 1, 0.61, -22, 7),
    ],
  },
  {
    name: 'Water study',
    loop: true,
    cues: [
      'Rainforest A.M.',
      'Before the Plunge',
      'Flood Stage',
      'Inside the Plume',
      'At Grass Height',
      'Steam in the Cedars',
    ].map((n) => cue(n, 14, 'Soft morph', 2, 2.6)),
  },
  {
    name: 'Orbital drift',
    loop: true,
    cues: ['Lunar Falls', 'Valles Marineris', 'The Great Red Spot', 'Two Oceans', 'The River Stops'].map(
      (n) => cue(n, 13, 'Cascade morph', 2, 2.5),
    ),
  },
  {
    name: 'Night shift',
    loop: true,
    cues: [
      cue('Four Stacks', 10, 'Cut'),
      cue('Shift Change', 8, 'Wipe'),
      cue('Trouble in Paradise', 7, 'Iris'),
      cue('Dune Builder', 7, 'Fade'),
      cue('Mode 13h', 8, 'Cut'),
      cue('C Drive', 6, 'Wipe'),
    ],
  },
  {
    name: 'After dark',
    loop: true,
    cues: ['The Belfry', 'Moth Light', 'Black Mass', 'Altar of Ice', 'Blood Moon', 'Firefly Garden'].map(
      (n) => cue(n, 11, 'Soft morph'),
    ),
  },
  {
    name: 'Signal damage',
    loop: true,
    cues: [
      'Wish You Were Here',
      'Missing Macaws',
      'Hotline 2400',
      'Tunnel Vision',
      'The Mirror Gives Way',
      'Motor Oil Mirage',
      'Last Raster',
    ].map((n, i) => cue(n, 6, i % 2 ? 'Cut' : 'Cascade morph', 0.8, 0.8)),
  },
  {
    name: 'Infinite mirrors',
    loop: true,
    cues: ['Glass Harmonica', 'Mycelium Engine', 'Exit Through Europa', 'Solar Disc', 'Gravity Rose'].map(
      (n) => cue(n, 9, 'Soft morph', 1.8, 2),
    ),
  },
]
export function parseTour(source: string): Tour {
  const data: unknown = JSON.parse(source)
  if (
    !data ||
    typeof data !== 'object' ||
    !('name' in data) ||
    typeof data.name !== 'string' ||
    !data.name.trim() ||
    !('loop' in data) ||
    typeof data.loop !== 'boolean' ||
    !('cues' in data) ||
    !Array.isArray(data.cues) ||
    !data.cues.length
  )
    throw Error('A tour needs a name, a loop setting and at least one scene.')
  const cues = data.cues.map((item: unknown, i): Cue => {
    const c = item as Cue
    if (
      !c ||
      sceneIndex(c.scene) < 0 ||
      typeof c.mode !== 'string' ||
      !Object.hasOwn(transitions, c.mode) ||
      ![c.hold, c.out, c.in].every(Number.isFinite) ||
      c.hold < minHold(c) ||
      [c.feather, c.warp].some((v) => v !== undefined && (!Number.isFinite(v) || v < 0 || v > 100)) ||
      (c.swirl !== undefined && (!Number.isFinite(c.swirl) || Math.abs(c.swirl) > 100)) ||
      c.hold > 180 ||
      Math.min(c.out, c.in) < 0 ||
      Math.max(c.out, c.in) > 10
    )
      throw Error(`Check the scene, transition and timing on cue ${i + 1}.`)
    return {
      ...cue(c.scene, c.hold, c.mode, c.out, c.in),
      ...(c.feather !== undefined ? { feather: c.feather } : {}),
      ...(c.warp !== undefined ? { warp: c.warp } : {}),
      ...(c.swirl !== undefined ? { swirl: c.swirl } : {}),
      ...(c.settings ? { settings: validateSettings({ ...motionDefaults, ...c.settings }) } : {}),
    }
  })
  return { name: data.name.trim(), loop: data.loop, cues }
}
export function cueSettings(c: Cue, display: Settings): Settings {
  const base = c.settings ?? preset(sceneIndex(c.scene), display)
  return { ...base, lfoClock: initialClock, hdr: display.hdr, quality: display.quality, size: display.size }
}
export class TourPlayer {
  private index = 0
  constructor(readonly tour: Tour) {}
  get position() {
    return this.index
  }
  get current() {
    return this.tour.cues[this.index]!
  }
  get next() {
    return this.tour.cues[this.index + 1] ?? (this.tour.loop ? this.tour.cues[0] : undefined)
  }
  advance() {
    this.index = (this.index + 1) % this.tour.cues.length
  }
}
