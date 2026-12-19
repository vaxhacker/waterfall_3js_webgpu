import { readShape, transitionDuration } from './transition'
import { places, worldCircuit, impossiblePlaces } from './places'
import { electronica } from './electronica'
import { reels } from './reels'
import { questScenes } from './quest'
import { saverScenes } from './saver'
import { showcase, highlights } from './show'
import { validateSettings } from './config'
import { initialClock, motionDefaults, presets, preset, type Settings } from './settings'
import { minHold, transitions, type SlideOptions, type Transition } from './slides'

export interface Cue extends SlideOptions {
  scene: string
  settings?: Settings
  wait?: boolean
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

// Preserve each scene's lighting, audio and modulation while directing its camera and exit.
function shot(c: Cue, settings: Partial<Settings>, feather = 80, warp = 18, swirl = 0): Cue {
  const index = sceneIndex(c.scene)
  if (index < 0) throw Error(`Missing tour scene ${c.scene}`)
  return {
    ...c,
    ...(c.mode.endsWith('morph') ? { feather, warp, swirl } : {}),
    settings: { ...preset(index), intro: 0, ...settings },
  }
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
  highlights(false),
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
  {
    name: 'Beyond the glass',
    loop: true,
    cues: [
      'The Late Train',
      'Three Winters',
      'Velvet Meridian',
      'In the Shadow of Io',
      'The Red Sacrament',
      'Cathedral of Ash',
      'The Glass Observatory',
      'Soft Reset',
    ].map((scene) => cue(scene, 10, 'Cascade morph', 2, 3)),
  },
  {
    name: 'Life below the falls',
    loop: true,
    cues: [
      'The Manta Garden',
      'The Gilded Shoal',
      'Liberty After Rain',
      'Cubensis Cathedral',
      'Symbiotic Sea',
      'A Choir of Bells',
    ].map((scene) => cue(scene, 11, 'Soft morph', 2, 2)),
  },
  {
    name: 'The Orrery',
    loop: true,
    // Keep the first two planets in the same part of the sky. Trade the spinning
    // disc for a tunnel through the ice, then bring back the stars underwater.
    cues: [
      shot(
        cue('Velvet Meridian', 8, 'Soft morph', 2, 2),
        { path: 'Drift', panArc: 5, tiltArc: 1, drift: 0.14, skyDrift: 0.46, nebula: 0.27 },
        92,
        6,
      ),
      shot(cue('Lunar Falls', 7, 'Cascade morph', 1.2, 1.8), {
        path: 'Dolly',
        push: 0.04,
        drift: 0.23,
        longitude: 14,
        latitude: 14,
        planet: 9,
        rotation: 2.2,
      }),
      shot(
        cue('Valles Marineris', 6, 'Soft morph', 1, 1.5),
        { path: 'Drift', panArc: 3, tiltArc: 0.4, drift: 0.18, longitude: 16, latitude: 15, rotation: 3 },
        70,
        25,
        12,
      ),
      shot(
        cue('Solar Disc', 3.5, 'Cascade morph', 1, 1),
        { demoRate: 0.48, demoScale: 1.35, bloom: 37 },
        58,
        54,
        48,
      ),
      shot(
        cue('Exit Through Europa', 4, 'Soft morph', 0.8, 1.2),
        { demoRate: 0.56, frost: 88, bloom: 31, timeScale: 0.8 },
        68,
        51,
        -36,
      ),
      shot(
        cue('In the Shadow of Io', 7, 'Cascade morph', 1.5, 1.5),
        { path: 'Drift', drift: 0.12, panArc: 4, tiltArc: 1.4, orbitSpeed: 0.44, rotation: 1.7 },
        82,
        22,
        -12,
      ),
      shot(
        cue('The Glass Observatory', 9, 'Soft morph', 1.5, 2.5),
        { path: 'Crane', crane: 9, drift: 0.22, seaGlow: 1.36, swimSpeed: 0.63, ringTilt: 19 },
        91,
        12,
      ),
      shot(
        cue('A Choir of Bells', 8, 'Soft morph', 2, 2.5),
        { path: 'Dolly', push: 0.08, drift: 0.17, jellies: 16, seaHue: 222, seaGlow: 1.72 },
        96,
        9,
      ),
    ],
  },
  {
    name: 'From ice to ocean',
    loop: true,
    // The river picks up speed above the brink. Cut on the drop, linger in
    // the mist, then move down to the surface and follow the rays.
    cues: [
      shot(
        cue('The Melt Line', 10, 'Soft morph', 2.2, 2.8),
        { path: 'Dolly', drift: 0.2, push: 0.055, focusPull: 1.3, freeze: 37, flow: 5.4 },
        94,
        8,
      ),
      shot(cue('Upland Switchback', 8, 'Cascade morph', 1.5, 2), {
        path: 'Upstream',
        drift: 0.18,
        riverSpeed: 1.1,
        riverRiffles: 0.73,
      }),
      shot(cue('Niagara · Horseshoe Falls', 9, 'Cut', 0, 0), {
        path: 'Upstream',
        drift: 0.2,
        riverSpeed: 1.3,
        riverShear: 0.56,
        foam: 127,
      }),
      shot(
        cue('Victoria Falls', 7, 'Soft morph', 2, 1.5),
        { path: 'Crane', drift: 0.25, crane: 10, shafts: 58, mistDrift: 0.97 },
        85,
        29,
      ),
      shot(
        cue('Multnomah Falls', 8, 'Cascade morph', 1.5, 2.5),
        { path: 'Drift', panArc: 4, tiltArc: 2.7, drift: 0.18, leafFall: 8 },
        79,
        15,
      ),
      shot(
        cue('Latourell Falls', 8, 'Soft morph', 1.8, 2.2),
        { path: 'Dolly', drift: 0.21, push: 0.09, spray: 99, mist: 54 },
        90,
        11,
      ),
      shot(
        cue('The Manta Garden', 12, 'Soft morph', 2, 3),
        { path: 'Crane', drift: 0.16, crane: 14, swimSpeed: 0.65, caustics: 1.33, rays: 3 },
        94,
        12,
      ),
    ],
  },
  {
    name: 'Midnight desktop',
    loop: true,
    cues: saverScenes.map(({ name }, i) => ({
      scene: name,
      ...(
        [
          { mode: 'Bitshift', hold: 12, out: 0.7, in: 1, bitRows: 48, bitShift: 76, bitLoss: 5 },
          { mode: 'Soft morph', hold: 10, out: 1.1, in: 1.4, feather: 84, waveRate: 0.45 },
          { mode: 'Cascade morph', hold: 13, out: 0.7, in: 1, waveScale: 1.6, stagger: 48, swirl: 21 },
          { mode: 'Iris', hold: 9, out: 1.1, in: 1.4, irisEdge: 18, irisY: 43 },
          { mode: 'Ring mod', hold: 10, out: 0.7, in: 1, ringCount: 9, ringBend: 13, ringCycles: -2 },
          { mode: 'Soft morph', hold: 12, out: 1.1, in: 1.4, feather: 91, bias: 26, warp: 23 },
        ] satisfies SlideOptions[]
      )[i]!,
    })),
  },
  {
    name: 'Twenty falls',
    loop: true,
    cues: [...places, ...worldCircuit].map(({ name }, i) =>
      cue(name, 9, i % 5 === 0 ? 'Iris' : i % 3 === 1 ? 'Soft morph' : 'Cascade morph', 1.4, 1.8),
    ),
  },
  {
    name: 'Impossible atlas',
    loop: true,
    cues: impossiblePlaces.map(({ name }, i) =>
      cue(name, 10, i % 2 ? 'Soft morph' : 'Cascade morph', 1.3, 2.7),
    ),
  },
  ...reels.map(({ name, scenes }) => ({
    name,
    loop: true,
    cues: scenes.map(({ name, exit }) => ({ scene: name, ...exit })),
  })),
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
      (c.wait !== undefined && typeof c.wait !== 'boolean') ||
      !Object.hasOwn(transitions, c.mode) ||
      ![c.hold, c.out, c.in].every(Number.isFinite) ||
      c.hold < minHold(c) ||
      c.hold > 180 ||
      Math.min(c.out, c.in) < 0 ||
      Math.max(c.out, c.in) > 10
    )
      throw Error(`Check the scene, transition and timing on cue ${i + 1}.`)
    return {
      ...cue(c.scene, c.hold, c.mode, c.out, c.in),
      ...(c.wait !== undefined ? { wait: c.wait } : {}),
      ...readShape(c),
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
  private elapsed = 0
  private waiting: boolean
  private leaving = false
  constructor(
    readonly tour: Tour,
    public manual = false,
  ) {
    this.waiting = !!this.current.wait
  }
  get position() {
    return this.index
  }
  get current() {
    return this.tour.cues[this.index]!
  }
  get next() {
    return this.tour.cues[this.index + 1] ?? (this.tour.loop ? this.tour.cues[0] : undefined)
  }
  get held() {
    return this.manual || this.waiting
  }
  get departing() {
    return this.leaving
  }
  get remaining() {
    const c = this.current
    return Math.max(0, c.hold + (this.next ? transitionDuration(c) : 0) - this.elapsed)
  }
  get progress() {
    const total = this.elapsed + this.remaining
    return total ? this.elapsed / total : 1
  }
  toggleHold() {
    this.manual = !this.held
    this.waiting = false
  }
  seek(index: number) {
    if (!Number.isInteger(index) || !this.tour.cues[index]) return false
    this.index = index
    this.elapsed = 0
    this.leaving = false
    this.waiting = !!this.current.wait
    return true
  }
  advance() {
    if (this.next) this.seek((this.index + 1) % this.tour.cues.length)
  }
  depart() {
    if (this.leaving || !this.next) return
    this.leaving = true
    this.waiting = false
    this.elapsed = this.current.hold
  }
  // Own the dwell clock here. Only the time beyond the hold goes to SlideTrack.
  // A hold requested during a transition takes effect on the arriving scene.
  tick(dt: number): number | undefined {
    if (!this.leaving && this.held) return
    this.elapsed += dt
    if (this.leaving) return dt
    if (this.elapsed < this.current.hold) return
    this.leaving = true
    return Math.min(dt, this.elapsed - this.current.hold)
  }
}
