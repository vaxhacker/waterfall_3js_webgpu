import { validateSettings } from './config'
import { presets, preset, type Settings } from './settings'
import { transitions, type SlideOptions, type Transition } from './slides'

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
      c.hold < 1 ||
      c.hold > 180 ||
      Math.min(c.out, c.in) < 0 ||
      Math.max(c.out, c.in) > 10
    )
      throw Error(`Check the scene, transition and timing on cue ${i + 1}.`)
    return {
      ...cue(c.scene, c.hold, c.mode, c.out, c.in),
      ...(c.settings ? { settings: validateSettings(c.settings) } : {}),
    }
  })
  return { name: data.name.trim(), loop: data.loop, cues }
}
export function cueSettings(c: Cue, display: Settings): Settings {
  const base = c.settings ?? preset(sceneIndex(c.scene), display)
  return { ...base, hdr: display.hdr, quality: display.quality, size: display.size }
}
export class TourPlayer {
  private index = 0
  constructor(readonly tour: Tour) {}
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
