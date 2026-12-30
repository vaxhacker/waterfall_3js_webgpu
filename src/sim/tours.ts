import { ConfigHive } from '@waterfallsim/studio/app/config-hive'
import { scored, sensorScores } from '@waterfallsim/studio/scene/collections/sensor-patches'
import { inOneBreath } from '@waterfallsim/studio/scene/in-one-breath'
import { readShot, shots, type ShotMove } from '@waterfallsim/studio/scene/shot'
import { readShape, transitionDuration } from '@waterfallsim/studio/scene/transition'
import { electronica } from '@waterfallsim/studio/scene/electronica'
import { environments } from '@waterfallsim/studio/scene/ambient-tour'
import { macroTour } from '@waterfallsim/studio/scene/macro-sessions'
import { routedMacros } from '@waterfallsim/studio/scene/macros'
import { musicTour } from '@waterfallsim/studio/scene/music-tour'
import { deerDay } from '@waterfallsim/studio/scene/deer-day'
import { nightTour } from '@waterfallsim/studio/scene/night-tour'
import { dubTour } from '@waterfallsim/studio/scene/dub-tour'
import { laterReels, reelsThrough119, type Reel, type ReelCue } from '@waterfallsim/studio/scene/reels'
import { tidyRoutes } from '@waterfallsim/studio/scene/shoot'
import { questScenes } from '@waterfallsim/studio/scene/quest'
import { saverScenes } from '@waterfallsim/studio/scene/saver'
import { chasingDaylight } from '@waterfallsim/studio/scene/chasing-daylight'
import { bringACoat } from '@waterfallsim/studio/scene/coat-tour'
import { eightWaysToSayNo } from '@waterfallsim/studio/scene/stone-tour'
import { stationWalk } from '@waterfallsim/studio/scene/station-walk'
import { presetIndex, presetPatch, readTourPatch, sparsePatch, validateSettings } from '@waterfallsim/studio/scene/config'
import { once } from '@waterfallsim/studio/scene/once'
import { initialClock, presets, preset, presetView, type Settings } from '@waterfallsim/studio/scene/settings'
import { readVideoTransition } from '@waterfallsim/studio/scene/switcher'
import { minHold, transitions, type SlideOptions, type Transition } from '@waterfallsim/studio/scene/slides'
import { readIntro, tourTitle, type Intro } from '@waterfallsim/studio/scene/tour-intro'

export interface Cue extends SlideOptions {
  scene: string
  shot?: ShotMove
  settings?: Settings
  wait?: boolean
  keepVolume?: boolean
}
export interface Tour {
  name: string
  loop: boolean
  /** A random tour follows, and another after that. `loop` is off then, so a
   * version that does not know this opens the tour and rests at its end. */
  after?: AfterTour | undefined
  /** Optional opening title. Built-in tours have none. */
  intro?: Intro | undefined
  /** Picture fades over the first and last holds. Audio and exit timing stay unchanged. */
  fadeIn?: number
  fadeOut?: number
  cues: Cue[]
  openMacros?: boolean
  /** Opened from someone else and not saved. Every copy made here keeps it, and saved text never has it. */
  shared?: boolean
}
export interface AfterTour {
  /** The change into it, if someone set one. */
  morph?: Morph
}
export type Morph = Omit<SlideOptions, 'hold' | 'accentWindow'>
/** What happens when a tour ends. */
export type Follow = Pick<Tour, 'loop' | 'after'>
export const followActions = ['Stop', 'Loop', 'Random'] as const
export type FollowAction = (typeof followActions)[number]
export const followAction = ({ loop, after }: Follow): FollowAction =>
  after ? 'Random' : loop ? 'Loop' : 'Stop'
export const withFollow = ({ after: old, ...tour }: Tour, { loop, after }: Follow): Tour => ({ ...tour, loop, ...(after && { after }) })
export const withIntro = ({ intro: old, cues, ...tour }: Tour, intro: Intro | undefined): Tour => ({ ...tour, ...(intro && { intro }), cues })
/** Keep the opening title in step with the name, including during a draft rename. */
export function renameTour(tour: Tour, name: string): Tour {
  return tour.intro ? { ...tour, name, intro: tourTitle(name, tour.intro) } : { ...tour, name }
}
/** A tour as it is saved or sent. */
export const plainTour = ({ shared, ...tour }: Tour): Tour => tour
export const maxAccentWindow = 5
export function tourDuration({ cues, loop }: Tour) {
  if (cues.some((c) => c.wait)) return 'Manual stops'
  const total = Math.round(
    cues.reduce(
      (sum, cue, i) => sum + cue.hold + (loop || i < cues.length - 1 ? transitionDuration(cue) : 0),
      0,
    ),
  )
  if (!Number.isFinite(total)) return 'Check timing'
  if (total < 60) return `${total} s`
  return `${Math.floor(total / 60)} min${total % 60 ? ` ${total % 60} s` : ''}`
}

export const sceneIndex = presetIndex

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
  const resolved = once(() => Object.assign(preset(index), { intro: 0 }, settings))
  return {
    ...c,
    ...(c.mode.endsWith('morph') ? { feather, warp, swirl } : {}),
    get settings() {
      return resolved()
    },
  }
}

// Include the exit in each shot's running time. Both location tours keep
// the listener's volume and let the ambience change with the site.
function locationShot(
  scene: string,
  seconds: number,
  mode: 'Cut' | 'Fade' | 'Soft morph' | 'Cascade morph',
  transition: number,
  camera: Partial<Settings>,
): Cue {
  const c = cue(scene, seconds - transition, mode, transition / 2, transition / 2)
  const cascade = mode === 'Cascade morph'
  // Assign to the shot. A spread would read its settings.
  return Object.assign(shot(c, camera, cascade ? 84 : 96, cascade ? 12 : 4), {
    ...(mode.endsWith('morph') ? { waveRate: 0.35 } : {}),
    keepVolume: true,
  })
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
  const resolved = once(() => {
    const base = preset(sceneIndex(name))
    return {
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
    }
  })
  return {
    ...cue(name, 0, swirl < 0 ? 'Soft morph' : 'Cascade morph', seconds * 0.5, seconds * 0.5),
    feather: 82,
    warp: 44,
    swirl,
    get settings() {
      return resolved()
    },
  }
}

// Keep catalog and saved cues small. Search reads through the preset's
// prototype. Only playback, editing or full JSON export needs a flat copy.
const overrides = new WeakMap<Cue, Partial<Settings>>()
// Factory stops also have their routes tidied once they are resolved.
const directedCues = new WeakSet<Cue>()
function withOverrides(cue: Cue, patch: Partial<Settings>, directed: boolean): Cue {
  const index = sceneIndex(cue.scene)
  if (index < 0) throw Error(`Missing tour scene ${cue.scene}`)
  const resolved = once(() => {
    const settings = Object.assign(preset(index), patch)
    return directed ? tidyRoutes(settings) : settings
  })
  const result = {
    ...cue,
    get settings() {
      return resolved()
    },
  }
  overrides.set(result, patch)
  if (directed) directedCues.add(result)
  return result
}

export function cueView(c: Cue) {
  const patch = overrides.get(c)
  return patch ? Object.assign(presetView(sceneIndex(c.scene)), patch) : c.settings
}

type ProgramCue = Cue & Pick<ReelCue, 'patch' | 'sensors'>
function reelTours(group: readonly Reel[]) {
  return group.filter(reel => !reel.tourRedirect).map(({ name, scenes, cues }) => ({
    name,
    loop: true,
    cues: cues ?? scenes.map(({ name, exit }) => ({
      scene: name,
      keepVolume: true,
      ...exit,
    })),
  }))
}

const programs: (Omit<Tour, 'cues'> & { cues: ProgramCue[] })[] = [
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
  inOneBreath,
  macroTour,
  musicTour,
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
  chasingDaylight,
  {
    name: '300% Electronica',
    loop: true,
    cues: electronica.map(({ name, options }, i) => {
      // Three bars of the shot and a fourth to dissolve into the next scene.
      const bar = 240 / options.tempo
      const mode = i % 4 === 0 ? 'Cascade morph' : 'Soft morph'
      return {
        ...cue(name, bar * 3, mode, bar / 2, bar / 2),
        feather: 90,
        warp: 7,
        waveRate: 0.35,
      }
    }),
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
      // From 0.285, just outside the set, the way to the next stop flashed.
      spiral('Exit Through Europa', 0.24, 0.01, 1.64, 0.58, -28, 8),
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
    // Turn from the sun until dusk fills the sky and stop on Shift Change's own camera, so the
    // cut redraws the same building in ink. Later a red planet takes Earth's seat above the water,
    // then swings out to its own place. Each exit starts on a bar of its scene. The last one
    // closes the blinds and opens them on the sun.
    cues: [
      {
        ...cue('Four Stacks', 12.15, 'Cut'),
        patch: {
          path: 'Manual',
          intro: 0,
          frameRadius: 21,
          frameYaw: 18,
          framePitch: 2,
          frameX: 0.67,
          frameY: 6.28,
          frameZ: -4.7,
          fov: 63,
          skyYaw: 155,
        },
        shot: { ...shots['Slow push'], push: 0, yaw: -32, tilt: -4, ease: 60, start: 4, finish: 94 },
      },
      {
        ...cue('Shift Change', 8.89, 'Wipe', 1.11, 1.11),
        patch: { intro: 0 },
        shot: { ...shots['Slow push'], push: 33, yaw: -10, start: 12 },
      },
      // The wipe, the macaws and the camera all travel to the right, and the flock is back in time
      // for the iris. Keep the scene's own distance: closer, the inked water flashes on a phone.
      {
        ...cue('Trouble in Paradise', 7.78, 'Iris', 1.25, 1.25),
        patch: { intro: 0, frameX: -6 },
        shot: { target: 'Veil', strength: 100, across: 0, push: 0, yaw: 0, tilt: 0, ease: 60, start: 0, finish: 100 },
      },
      {
        ...cue('Dune Builder', 5, 'Fade', 1.25, 1.25),
        patch: { intro: 0 },
        shot: { ...shots['Pull back'], push: -22, yaw: 11, tilt: 12, ease: 60 },
      },
      {
        ...cue('Mode 13h', 7.93, 'Cut'),
        patch: { path: 'Manual', intro: 0 },
        shot: { ...shots['Slow push'], push: 0, yaw: -18, ease: 60, finish: 90 },
      },
      {
        ...cue('C Drive', 10.08, 'Wipe', 1.52, 1.52),
        wipeAngle: -90,
        wipeSlats: 8,
        wipeEdge: 40,
        patch: { path: 'Manual', intro: 0, frameRadius: 22, frameYaw: -22.7 },
        shot: { ...shots['Slow push'], push: 24, yaw: 25, ease: 60, start: 8, finish: 92 },
      },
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
      'Motor Oil Mirage',
      'Last Raster',
      // The copper bars flash if they blend into the tunnel.
    ].map((n, i) => cue(n, 6, i % 2 || n === 'Hotline 2400' ? 'Cut' : 'Cascade morph', 0.8, 0.8)),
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
      'Hidden Sanctuary',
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
        longitude: 1,
        latitude: 19,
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
        frameYaw: 16,
        framePitch: 32,
        frameZ: -3.26,
        drift: 0.16,
        riverSpeed: 1.3,
        riverShear: 0.56,
        foam: 127,
      }),
      shot(
        cue('Victoria Falls', 7, 'Soft morph', 2, 1.5),
        { path: 'Crane', framePitch: -2, drift: 0.23, crane: 12, shafts: 47, mistDrift: 0.97 },
        85,
        29,
      ),
      shot(
        cue('Multnomah Falls', 8, 'Cascade morph', 1.5, 2.5),
        { path: 'Drift', panArc: 2.4, tiltArc: 1.2, drift: 0.16, leafFall: 8 },
        79,
        15,
      ),
      shot(
        cue('Latourell Falls', 8, 'Soft morph', 1.8, 2.2),
        { path: 'Dolly', drift: 0.21, push: 0.06, frameY: 2.78, fov: 48, spray: 99, mist: 41 },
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
    // Four minutes. Cut between very different scales and dissolve where
    // adjacent compositions share a crest, waterline or plume of spray.
    cues: [
      locationShot('Niagara · Horseshoe Falls', 12, 'Cut', 0, {
        path: 'Upstream',
        framePitch: 29,
        frameYaw: 20,
        drift: 0.12,
      }),
      locationShot('Victoria Falls', 14, 'Fade', 2, {
        path: 'Drift',
        frameYaw: -27,
        panArc: 9,
        tiltArc: 1.6,
        drift: 0.12,
      }),
      locationShot('Multnomah Falls', 13, 'Soft morph', 2.4, {
        path: 'Dolly',
        push: 0.045,
        drift: 0.2,
        focusPull: 0.7,
        pullRate: 0.055,
      }),
      locationShot('Latourell Falls', 10, 'Cut', 0, {
        path: 'Crane',
        framePitch: 4,
        crane: 13,
        drift: 0.22,
      }),
      locationShot('Iguazú Falls', 12, 'Cascade morph', 2.4, {
        path: 'Drift',
        frameYaw: -18,
        panArc: 8,
        tiltArc: 2,
        drift: 0.13,
      }),
      locationShot('Angel Falls', 13, 'Soft morph', 2.8, {
        path: 'Crane',
        framePitch: -8,
        crane: 5,
        drift: 0.19,
      }),
      locationShot('Yosemite Falls', 11, 'Fade', 1.9, {
        path: 'Dolly',
        push: 0.06,
        drift: 0.21,
      }),
      locationShot('Kaieteur Falls', 11, 'Cut', 0, {
        path: 'Upstream',
        framePitch: 24,
        frameYaw: 18,
        frameZ: -2.82,
        drift: 0.15,
      }),
      locationShot('Skógafoss', 12, 'Soft morph', 2.8, {
        path: 'Drift',
        frameYaw: -4,
        panArc: 7,
        tiltArc: 1.7,
        drift: 0.13,
      }),
      locationShot('Dettifoss', 10, 'Cut', 0, {
        path: 'Crane',
        framePitch: 4,
        crane: 7,
        drift: 0.24,
      }),
      locationShot('Seljalandsfoss', 13, 'Soft morph', 2.8, {
        path: 'Drift',
        frameYaw: -22,
        panArc: 8,
        tiltArc: 1.7,
        drift: 0.12,
      }),
      locationShot('Gullfoss', 12, 'Cascade morph', 2.6, {
        path: 'Upstream',
        framePitch: 33,
        frameYaw: -37,
        drift: 0.16,
      }),
      locationShot('Plitvice Lakes', 13, 'Soft morph', 3.4, {
        path: 'Crane',
        framePitch: 7,
        crane: 13,
        drift: 0.19,
      }),
      locationShot('Havasu Falls', 13, 'Fade', 1.8, {
        path: 'Dolly',
        framePitch: 15,
        push: 0.05,
        drift: 0.2,
        focusPull: 0.8,
      }),
      locationShot('Bản Giốc–Detian Falls', 12, 'Soft morph', 2.8, {
        path: 'Drift',
        frameYaw: -11,
        panArc: 8,
        tiltArc: 1.3,
        drift: 0.13,
      }),
      locationShot('Jog Falls', 12, 'Cut', 0, {
        path: 'Dolly',
        push: 0.06,
        drift: 0.2,
      }),
      locationShot('Tugela Falls', 11, 'Soft morph', 2.6, {
        path: 'Crane',
        framePitch: -6,
        crane: 8,
        drift: 0.22,
      }),
      locationShot('Sutherland Falls', 12, 'Soft morph', 2.8, {
        path: 'Drift',
        frameYaw: 14,
        panArc: 6,
        tiltArc: 2,
        drift: 0.14,
      }),
      locationShot('Rhine Falls', 12, 'Cut', 0, {
        path: 'Crane',
        framePitch: 3,
        crane: 8,
        drift: 0.21,
      }),
      locationShot('Shoshone Falls', 12, 'Fade', 2, {
        path: 'Drift',
        frameYaw: 5,
        panArc: 8,
        tiltArc: 1.3,
        drift: 0.13,
      }),
    ],
  },
  {
    name: 'Impossible atlas',
    loop: true,
    // Two minutes. Follow the desert into night, match salt to ice, then
    // hold the final lead long enough to see the reflected aurora move.
    cues: [
      locationShot('Grand Canyon · The Lost Spillway', 15, 'Soft morph', 3, {
        path: 'Crane',
        framePitch: 2,
        crane: 12,
        drift: 0.17,
      }),
      locationShot('Sahara · The Green Return', 16, 'Fade', 2.4, {
        path: 'Drift',
        frameYaw: -10,
        panArc: 7,
        tiltArc: 1.2,
        drift: 0.1,
      }),
      locationShot('Giza · Nile Above the Stars', 17, 'Fade', 2.6, {
        path: 'Dolly',
        push: 0.055,
        drift: 0.15,
        skyDrift: 0.17,
      }),
      locationShot('Death Valley · Badwater Break', 13, 'Soft morph', 3, {
        path: 'Crane',
        framePitch: 2,
        crane: 7,
        drift: 0.2,
      }),
      locationShot('Everest · The White Stair', 16, 'Cut', 0, {
        path: 'Drift',
        frameYaw: 8,
        panArc: 7,
        tiltArc: 2,
        drift: 0.1,
      }),
      locationShot('Valles Marineris · First Rain', 14, 'Cascade morph', 2.8, {
        path: 'Drift',
        frameYaw: -27,
        panArc: 9,
        tiltArc: 2.5,
        drift: 0.12,
      }),
      locationShot('Yellowstone · Sky Vent', 13, 'Soft morph', 3.2, {
        path: 'Crane',
        framePitch: 5,
        crane: 6,
        drift: 0.2,
      }),
      locationShot('Antarctica · The Black Lead', 16, 'Fade', 3, {
        path: 'Dolly',
        push: 0.05,
        drift: 0.15,
        skyDrift: 0.28,
      }),
    ],
  },
  ...reelTours(reelsThrough119),
  deerDay,
  bringACoat,
  eightWaysToSayNo,
  stationWalk,
  environments,
  dubTour,
  nightTour,
  ...reelTours(laterReels),
]
// In a blend every number moves in both scenes at once, and the kinds of things
// stay with their scene. A scene without a planet still has a planet style, a
// striped one with rings. Beside a scene with a planet it would show that one
// too, growing out of nothing or shrinking away. So such a stop takes the style
// of its neighbor. A pattern runs on the time of its scene, and its speed is a
// number as well: where the next stop has another speed, all the seconds of the
// stop run past once more within the blend. So a stop without the pattern takes
// the speed of the one before it. Neither shows in the stop itself. Where both
// have the pattern, they turn the same way at about the same speed.
const jupiter = { planetType: 'Jupiter', rings: 0 } as const
const earth = { planetType: 'Earth', rings: 0 } as const
const mars = { planetType: 'Mars', rings: 0 } as const
const ember = { planetType: 'Ember', rings: 0 } as const
const loans: Record<string, Record<string, Partial<Settings>>> = {
  'Night Glass FM': {
    'Nothing on Channel Three': { planetType: 'Saturn', rings: .98 },
    'The Drowned Arcade': earth,
  },
  'Opening night': {
    'The Emerald Window': earth,
    'Keeper of the Coals': jupiter,
    'The Sunken Sun': jupiter,
  },
  'Macro Sessions': {
    'Twelve Places at Midnight': jupiter,
    'The Drowned Choir': jupiter,
  },
  'Music in Three Colours': { '300% Electronica': earth, 'A Vein of Glass': earth },
  'Signal orbit': {
    'Gravity Rose': { planetType: 'Ocean', rings: 0, moonType: 'Ember' },
    'Two Oceans': { rate: -0.13 },
  },
  'Chasing daylight': {
    'Solar Disc': mars,
    'Valles Marineris': { demoRate: -0.32 },
    'Firefly Garden': earth,
  },
  '300% Electronica': {
    '300% Electronica': earth,
    'Static Bloom': { rate: 0.15 },
    'Sunset in Misprint': { demoRate: -0.13, pulseRate: -0.14 },
    'Bass Fissure': earth,
    'Lunar Dub': { rate: 0.25 },
  },
  'The Bell of Briarfall': { 'Storm at the Abbey': { ...ember, pulseRate: 0.25 } },
  'Orbital drift': {
    'The Great Red Spot': { moonType: 'Ember' },
    'The River Stops': { ...earth, moonType: 'Ember' },
  },
  'After dark': {
    'Moth Light': ember,
    'Altar of Ice': { ...ember, moonType: 'Ember' },
    'Firefly Garden': { moonType: 'Ember' },
  },
  'Signal damage': { 'Wish You Were Here': { demoRate: -0.49 } },
  'Infinite mirrors': {
    'Glass Harmonica': { rate: -0.13 },
    'Mycelium Engine': { demoRate: 0.14 },
    'Exit Through Europa': { demoRate: 0.3 },
    'Solar Disc': { demoRate: 0.3 },
    'Gravity Rose': { demoRate: 0.3 },
  },
  'Beyond the glass': {
    'Velvet Meridian': jupiter,
    'The Red Sacrament': { ...jupiter, moonType: 'Ember' },
  },
  'The Orrery': {
    'Velvet Meridian': earth,
    'Solar Disc': mars,
    'Exit Through Europa': { ...jupiter, moonType: 'Ember' },
    'In the Shadow of Io': { demoRate: 0.56 },
  },
  'Hotline Broward County': {
    'Sawgrass Wiretap': { pulseRate: 0.25 },
    'The Levee Burns': { pulseRate: 0.25 },
  },
  'Divine Moment of Truth': {
    'Prism Tide': { demoRate: 0.24 },
    'Folded Halo': { demoRate: 0.12 },
  },
  'Into K-Space': { 'The Floor Drops Out': { rate: 0.38 } },
  'Disk Two': { 'First World.wrl': jupiter },
  'Worlds on a Wire': { 'Annex D': jupiter, 'Towers on 28.8': jupiter },
  Environments: {
    'A Choir of Bells': { planetType: 'Ice', rings: 0.8 },
    'The River Stops': { planetType: 'Ice', rings: 0.8 },
  },
}
function lend(source: ProgramCue, loan: Partial<Settings>): ProgramCue {
  if (!('settings' in source)) return { ...source, patch: { ...source.patch, ...loan } }
  // Taking a cue apart would read its settings.
  const resolved = once(() => Object.assign({ ...source.settings! }, loan))
  return Object.defineProperties({}, {
    ...Object.getOwnPropertyDescriptors(source),
    settings: { get: resolved, enumerable: true, configurable: true },
  }) as ProgramCue
}

// Master level is the listener's choice across the entire factory library.
// An imported or user-authored cue can still specify its own volume.
export const tours: Tour[] = programs.map((tour) => ({
  ...tour,
  cues: tour.cues.map((written) => {
    const loan = loans[tour.name]?.[written.scene]
    const source = loan ? lend(written, loan) : written
    // Taking a cue apart would read its settings.
    source.keepVolume = true
    if (!('patch' in source)) return source
    const { patch, sensors, ...c } = source
    if (!patch) return c
    // Only a factory stop can supply a default connection. A tour edit
    // always owns its routing tables, including an explicit disconnect.
    const score = sensors ?? sensorScores[c.scene]
    if (!score) return withOverrides(c, patch, true)
    const base = presets[sceneIndex(c.scene)]!.options
    return withOverrides(c, scored({
      routes: base.routes ?? {}, chainLanes: base.chainLanes ?? {}, routeAmounts: base.routeAmounts ?? {}, ...patch,
    }, score), true)
  }),
}))

export const tourConfig = new ConfigHive('tour', tours, readTourEntry)
export function parseTour(source: string): Tour {
  return tourConfig.read(JSON.parse(source))
}

const validTransition = (c: Morph, cue = false) =>
  (cue && c.mode === 'Video transition'
    ? c.video !== undefined
    : typeof c.mode === 'string' && Object.hasOwn(transitions, c.mode) && c.video === undefined) &&
  [c.out, c.in].every((seconds) => Number.isFinite(seconds) && seconds >= 0 && seconds <= 10)
export const readTransition = (c: Morph): Morph => ({ mode: c.mode, out: c.out, in: c.in, ...readShape(c) })
function readAfter(data: unknown): AfterTour {
  const { morph } = Object(data) as AfterTour
  if (!data || typeof data !== 'object' || (morph !== undefined && (!morph || !validTransition(morph))))
    throw Error('Check the follow action of the tour.')
  return morph ? { morph: readTransition(morph) } : {}
}
/** Any stored or received follow action. Version 1.5 could name the tour that
 * follows. Such a tour stops at its end. */
export function readFollow({ loop, after }: { loop?: unknown; after?: unknown }): Follow {
  if (after === undefined) return { loop: loop === true }
  const read = readAfter(after)
  return { loop: false, ...(!Object.hasOwn(after as object, 'tour') && { after: read }) }
}

function readFades(data: object) {
  const fades: Pick<Tour, 'fadeIn' | 'fadeOut'> = {}
  for (const key of ['fadeIn', 'fadeOut'] as const) {
    const seconds = (data as Tour)[key]
    if (seconds === undefined) continue
    if (!Number.isFinite(seconds) || seconds < 0 || seconds > 10) throw Error('Use 0 to 10 seconds for a tour fade.')
    if (seconds) fades[key] = seconds
  }
  return fades
}

/** A short, single-stop show still reaches the full picture between its fades.
 * Continued shows never close. The timeline draws these same intervals. */
export function fadeTimes(tour: Tour, index: number, opening = true, continued = false) {
  const hold = tour.cues[index]?.hold
  if (!hold) return
  const start = opening && index === 0 ? tour.fadeIn ?? 0 : 0
  const end = !continued && !tour.loop && !tour.after && index === tour.cues.length - 1 ? tour.fadeOut ?? 0 : 0
  if (!start && !end) return
  const fit = Math.min(1, hold / (start + end))
  return { start: fit * start, end: fit * end, hold }
}

/** The opacity of black over the finished picture, independent of the audio mix. */
export function tourBlackout(tour: Tour, index: number, seconds: number, opening = true, continued = false) {
  const fades = fadeTimes(tour, index, opening, continued)
  if (!fades) return 0
  const { start, end, hold } = fades
  const fraction = Math.max(start ? 1 - seconds / start : 0, end ? 1 - (hold - seconds) / end : 0)
  const t = Math.min(1, Math.max(0, fraction))
  return t * t * (3 - 2 * t)
}

function validateTour(data: unknown, compact = false): Tour {
  if (
    !data ||
    typeof data !== 'object' ||
    !('name' in data) ||
    typeof data.name !== 'string' ||
    !data.name.trim() ||
    !('loop' in data) ||
    typeof data.loop !== 'boolean' ||
    ('openMacros' in data && typeof data.openMacros !== 'boolean') ||
    !('cues' in data) ||
    !Array.isArray(data.cues) ||
    !data.cues.length
  )
    throw Error('A tour needs a name, a loop setting and at least one scene.')
  const cues = data.cues.map((item: unknown, i): Cue => {
    const c = item as Cue
    if (
      !c ||
      typeof c !== 'object' ||
      (compact ? 'settings' in c : 'patch' in c) ||
      sceneIndex(c.scene) < 0 ||
      !validTransition(c, true) ||
      (c.wait !== undefined && typeof c.wait !== 'boolean') ||
      (c.keepVolume !== undefined && typeof c.keepVolume !== 'boolean') ||
      !Number.isFinite(c.hold) ||
      (c.accentWindow !== undefined &&
        (!Number.isFinite(c.accentWindow) || c.accentWindow < 0 || c.accentWindow > maxAccentWindow)) ||
      c.hold < minHold(c) ||
      c.hold > 180
    )
      throw Error(`Check the scene, transition and timing on cue ${i + 1}.`)
    const stop: Cue = {
      ...cue(presets[sceneIndex(c.scene)]!.name, c.hold, c.mode, c.out, c.in),
      ...(c.shot !== undefined ? { shot: readShot(c.shot) } : {}),
      ...(c.accentWindow !== undefined ? { accentWindow: c.accentWindow } : {}),
      ...(c.wait !== undefined ? { wait: c.wait } : {}),
      ...(c.keepVolume !== undefined ? { keepVolume: c.keepVolume } : {}),
      ...readShape(c),
      ...(c.mode === 'Video transition' && { video: readVideoTransition(c.video) }),
      ...(c.settings !== undefined ? { settings: validateSettings(c.settings, c.scene) } : {}),
    }
    return compact && 'patch' in c ? withOverrides(stop, readTourPatch(c.patch, c.scene), false) : stop
  })
  const intro = 'intro' in data ? readIntro(data.intro) : undefined
  return { name: data.name.trim(), ...readFollow(data), ...readFades(data), ...(intro && { intro }), cues, ...('openMacros' in data && data.openMacros ? {openMacros:true} : {}) }
}
// Compare the normalized player form. The authoring objects and a
// round-tripped copy can have different property insertion order.
export function sameTour(a: Tour, b: Tour) {
  if (a === b) return true
  const frame = (tour: Tour) => JSON.stringify([readFollow(tour), readIntro(tour.intro), readFades(tour)])
  if (a.name !== b.name || a.cues.length !== b.cues.length || frame(a) !== frame(b)) return false
  if (a.cues === b.cues && !!a.openMacros === !!b.openMacros) return true
  if (!!a.openMacros !== !!b.openMacros) return false
  // One stop at a time and compact, so that a long tour never writes out all
  // of its settings. Only a stop that was authored by hand needs reading.
  const others = compactTour(b).cues
  const normalized = (stop: unknown) =>
    JSON.stringify(compactTour(readTourEntry({ name: a.name, loop: a.loop, format: 2, shots: [stop] })).cues)
  return compactTour(a).cues.every((stop, i) =>
    JSON.stringify(stop) === JSON.stringify(others[i]) || normalized(stop) === normalized(others[i]))
}

/** The same tour, whatever its title and follow action. */
export const sameStops = (a: Tour, b: Tour) => sameTour(withIntro(withFollow(a, b), b.intro), b)

// Taking a stop apart would build all of its settings.
const withoutSettings = (stop: Cue) =>
  Object.fromEntries((Object.keys(stop) as (keyof Cue)[]).filter(key => key !== 'settings').map(key => [key, stop[key]])) as unknown as Cue

// A captured stop can carry scene folders of its own. Inspect the stored
// edits directly so opening Share never expands an entire saved tour.
const hasFolders = (stop: Cue) => !!(overrides.get(stop) ?? stop.settings)?.explorerFolders?.length
export const tourHasFolders = (tour: Tour) => tour.cues.some(hasFolders)
export function withoutTourFolders(tour: Tour): Tour {
  if (!tourHasFolders(tour)) return tour
  return { ...tour, cues: tour.cues.map(stop => {
    if (!hasFolders(stop)) return stop
    const patch = overrides.get(stop)
    return patch
      ? withOverrides(withoutSettings(stop), { ...patch, explorerFolders: [] }, directedCues.has(stop))
      : { ...stop, settings: { ...stop.settings!, explorerFolders: [] } }
  }) }
}

export function compactTour({ cues, ...tour }: Tour) {
  // Building a preset is slow, and a long tour returns to the same few.
  const originals = new Map<number, Settings>()
  const original = (index: number) => {
    const known = originals.get(index) ?? preset(index)
    originals.set(index, known)
    return known
  }
  return {
    ...tour,
    cues: cues.map(stop => {
      const index = sceneIndex(stop.scene)
      const edits = directedCues.has(stop) ? undefined : overrides.get(stop)
      if (edits) return { ...withoutSettings(stop), patch: sparsePatch(index, edits) }
      const { settings, ...cue } = stop
      return settings ? { ...cue, patch: presetPatch(index, settings, original(index)) } : cue
    }),
  }
}

// Use a distinct field for compact stops. An older app will preserve the
// unknown record instead of opening it as a tour with its overrides stripped.
export function readTourEntry(entry: unknown) {
  if (entry && typeof entry === 'object' && 'shots' in entry) {
    if (!('format' in entry) || entry.format !== 2 || 'cues' in entry) throw Error('Unknown saved tour')
    return validateTour({ ...entry, cues: entry.shots }, true)
  }
  return validateTour(entry)
}

/** The same tour in the least text: stops keep only what differs from their
 * scene. Browser saves, gists and packs all use it. */
export function tourEntry(source: Tour) {
  const tour = plainTour(source)
  if (!tour.cues.some(cue => 'settings' in cue)) return tour
  const { cues, ...header } = compactTour(tour)
  return { ...header, format: 2, shots: cues }
}

// Preserve entries from other versions, even when one of their scenes
// no longer exists. Never overwrite a damaged collection with an empty one.
function shelfEntries(source: string | null): unknown[] {
  const entries: unknown = JSON.parse(source ?? '[]')
  if (!Array.isArray(entries))
    throw Error('Saved tours could not be read. Copy the tour JSON to keep this edit.')
  return entries
}

/** Whether this is a tour of that name that can be read. */
function holds(entry: unknown, name: string): entry is Tour {
  if (!entry || typeof entry !== 'object' || !('name' in entry) ||
      typeof entry.name !== 'string' || entry.name.trim() !== name) return false
  try {
    readTourEntry(entry)
    return true
  } catch {
    return false
  }
}
// Leave unrelated saves byte-for-byte equivalent, including older full
// snapshots that should not begin tracking a changed preset on upgrade.
export function saveTour(source: string | null, tour: Tour) {
  return JSON.stringify([tourEntry(tour), ...shelfEntries(source).filter(entry => !holds(entry, tour.name))])
}
/** Change only the follow action of a saved tour, in its place on the shelf. */
export function saveFollow(source: string | null, tour: Tour) {
  return JSON.stringify(shelfEntries(source).map(entry => holds(entry, tour.name) ? withFollow(entry, tour) : entry))
}

/** Add tours from someone else. Unlike saveTour, a name already on the shelf
 * is never replaced: the newcomer gets a number, and an exact copy is skipped. */
export function addTours(source: string | null, incoming: readonly Tour[]) {
  const entries = shelfEntries(source)
  const taken = new Set(entries.map(entry =>
    entry && typeof entry === 'object' && 'name' in entry && typeof entry.name === 'string' ? entry.name.trim() : ''))
  // Tours match when their names and their stops do. Reading a tour in full is
  // slow, so do it once each, and only when its name is on both sides.
  const numbers = new Map<string, number>()
  // Compare a title derived from the name without a possible copy number.
  // Older, separately authored titles still distinguish different tours.
  const followsName = ({ name, intro }: Tour) => intro && intro.text === tourTitle(name).text
  const contents = (tour: Tour) => {
    const clean = readTourEntry(tourEntry(tour))
    const text = JSON.stringify({ ...tourEntry(followsName(clean) ? renameTour(clean, '') : clean), name: '' })
    const number = numbers.get(text) ?? numbers.size
    numbers.set(text, number)
    return number
  }
  const names = new Set(incoming.map(tour => tour.name))
  const base = (name: string) => name.replace(/ \(\d+\)$/, '')
  const known = new Map<string, Set<number>>()
  const learn = (name: string, number: number) => known.set(name, (known.get(name) ?? new Set()).add(number))
  for (const own of tourShelf(source).tours)
    if (names.has(own.name) || names.has(base(own.name))) learn(own.name, contents(own))
  const added: Tour[] = []
  for (const tour of incoming) {
    const number = contents(tour)
    let { name } = tour
    let copy = known.get(name)?.has(number)
    for (let n = 2; !copy && taken.has(name); n++) {
      name = `${tour.name} (${n})`
      copy = known.get(name)?.has(number)
    }
    if (copy) continue
    taken.add(name)
    learn(name, number)
    added.push(name === tour.name ? tour : followsName(tour) ? renameTour(tour, name) : { ...tour, name })
  }
  return { added, text: JSON.stringify([...added.map(tourEntry), ...entries]) }
}

export function tourShelf(source: string | null) {
  const tours: Tour[] = []
  const unavailable: unknown[] = []
  for (const entry of shelfEntries(source)) {
    try {
      tours.push(readTourEntry(entry))
    } catch {
      unavailable.push(entry)
    }
  }
  return { tours, unavailable }
}

export function cueSettings(c: Cue, display: Settings): Settings {
  const base = c.settings ?? preset(sceneIndex(c.scene), display)
  return {
    ...base,
    macroMap: routedMacros(base),
    lfoClock: initialClock,
    px24: base.px24 ? { ...base.px24, start: 0, offset: 0 } : null,
    audioLevel: c.keepVolume ? display.audioLevel : base.audioLevel,
    hdr: display.hdr,
    quality: display.quality,
    size: display.size,
  }
}
/** The tour that waits for the one on screen to end. */
export interface NextTour {
  readonly tour: Tour
  readonly exit: SlideOptions
  /** Called when it takes over. */
  readonly begin?: () => void
}
export class TourPlayer {
  /** Minus one while the tour flows in, before its first scene. */
  private index = 0
  private entrance: SlideOptions | undefined
  private elapsed = 0
  private waiting: boolean
  private leaving = false
  private forced = false
  private opening = true
  /** Stay on the last black frame with Stop and Replay available. */
  ended = false
  /** The elapsed hold alone cannot distinguish a loop wrap from the opening,
   * or the final black frame from an ordinary presenter hold. */
  get fadeState() {
    if (this.ended) return 'ended'
    if (this.tour.fadeIn && !this.opening && this.position === 0) return 'opened'
    return undefined
  }
  restoreFadeState(state: unknown) {
    if (state === 'opened') this.opening = false
    if (state === 'ended' && !this.next && !this.holdRemaining && this.blackout === 1) this.ended = true
  }
  get blackout() {
    // A presenter who waits on the first cue needs to see it.
    if (this.entering || this.cued || (this.held && !this.elapsed)) return 0
    return tourBlackout(this.tour, this.position, this.elapsed, this.opening, !!this.follow)
  }
  /** On the way back from the last scene to the first. */
  wrapping = false
  private lastAttack: number | undefined
  /** Another one each time a tour starts at its beginning, for its title. */
  start: object | undefined = {}
  /** Picked in the Tours window and not started yet. */
  cued = false
  /** Another one led to this at random. */
  atRandom = false
  /** What comes after the last scene, even if this tour loops. */
  follow: NextTour | undefined
  /** The tour whose follow action was looked up. */
  followed: Tour | undefined
  /** The tour whose scene is on screen. On the way in, that is the one before. */
  staged: Tour | undefined
  /** Discard events that arrived while a dialog owned the clock. */
  disarm() {
    this.lastAttack = undefined
  }
  get listening() {
    return !this.held && !this.departing && !!this.next && this.holdRemaining > 0 &&
      this.holdRemaining <= (this.current.accentWindow ?? 0)
  }
  constructor(
    public tour: Tour,
    public manual = false,
  ) {
    this.waiting = !!this.current.wait
  }
  setFollow(follow: Follow) {
    this.tour = withFollow(this.tour, follow)
  }
  // Checkpoints move the playhead often. Edits, Follow changes and queued
  // tours replace the tour, so only those need to compact the stops again.
  private saved?: { source: Tour; entry: ReturnType<typeof tourEntry> }
  get sessionEntry() {
    const { tour } = this
    if (this.saved?.source !== tour) this.saved = { source: tour, entry: tourEntry(tour) }
    return { ...this.saved.entry, shared: tour.shared }
  }
  get position() {
    return Math.max(0, this.index)
  }
  /** The stop that the next transition leads to. */
  get coming() {
    return (this.index + 1) % this.tour.cues.length
  }
  /** On the way in, before its first scene is there. */
  get entering() {
    return this.index < 0
  }
  get current() {
    return this.tour.cues[this.position]!
  }
  /** The tour that waits, once the last scene before it is on. */
  private get onward() {
    return this.index === this.tour.cues.length - 1 && !this.wrapping ? this.follow : undefined
  }
  /** The transition to the next scene. */
  get exit(): SlideOptions {
    return this.entrance ?? this.onward?.exit ?? this.current
  }
  private get dwell() {
    return this.entrance ? 0 : this.current.hold
  }
  /** The cue a number of steps from here. A tour that ends has none past its
   * last. Steps into the tour that waits stop at its first scene. */
  later(steps: number): Cue | undefined {
    const { cues, loop } = this.tour
    const place = this.index + steps - (this.wrapping ? cues.length : 0)
    if (this.follow && place >= cues.length) return place === cues.length ? this.follow.tour.cues[0] : undefined
    return cues[loop ? place % cues.length : place]
  }
  get next() {
    return this.later(1)
  }
  get held() {
    return this.ended || this.manual || this.waiting
  }
  get departing() {
    return this.leaving
  }
  get holdRemaining() {
    return Math.max(0, this.dwell - this.elapsed)
  }
  get remaining() {
    return Math.max(0, this.dwell + (this.next ? transitionDuration(this.exit) : 0) - this.elapsed)
  }
  get progress() {
    const total = this.elapsed + this.remaining
    return total ? this.elapsed / total : 1
  }
  toggleHold() {
    this.disarm()
    this.cued = false
    this.manual = !this.held
    this.waiting = false
  }
  get elapsedHold() {
    return Math.min(this.elapsed, this.dwell)
  }
  seek(index: number, elapsed = 0) {
    if (!Number.isInteger(index) || !this.tour.cues[index]) return false
    this.disarm()
    this.index = index
    this.ended = false
    this.opening = index === 0
    this.entrance = undefined
    this.staged = this.tour
    // Only settled cues can be restored. Old snapshots start at zero.
    this.elapsed = Number.isFinite(elapsed) ? Math.min(this.current.hold, Math.max(0, elapsed)) : 0
    this.wrapping = this.leaving = this.forced = false
    this.waiting = !!this.current.wait
    return true
  }
  /** Start the draft at a ruler coordinate, including the part inside a
   * transition. The first tick hands the entire exit offset to SlideTrack,
   * then resumes normal frame deltas. A jump releases this cue's wait only. */
  playAt(index: number, offset: number) {
    if (!Number.isFinite(offset) || !this.seek(index)) return false
    this.manual = this.waiting = false
    const end = this.current.hold + (this.next ? transitionDuration(this.current) : 0)
    this.elapsed = Math.min(end, Math.max(0, offset))
    return true
  }
  advance() {
    if (!this.next) return
    // When an exit ends between frames, the remainder already belongs to
    // the next cue. Explicit jumps and held scenes still start at zero.
    const carry = this.forced
      ? 0
      : Math.max(0, this.elapsed - this.dwell - transitionDuration(this.exit))
    const opening = this.entering && !this.atRandom
    this.seek(this.coming)
    this.opening = opening
    if (!this.held) this.elapsed = carry
  }
  depart() {
    if (this.leaving || !this.next) return
    this.forced = true
    this.waiting = this.cued = false
    this.elapsed = this.current.hold
    this.leave()
  }
  /** Flow into the first scene from whatever is on screen. */
  enter(entrance: SlideOptions, elapsed = 0) {
    this.start = {}
    this.ended = false
    this.entrance = entrance
    this.index = -1
    this.elapsed = elapsed
    this.waiting = false
    this.leaving = true
  }
  private leave(rest = 0) {
    const { onward } = this
    if (onward) {
      // The way out belongs to the tour that ends. Read it before the change.
      const { tour, exit, begin } = onward
      this.tour = tour
      this.atRandom = true
      this.follow = undefined
      this.enter(exit, rest)
      begin?.()
      return
    }
    // The way back to the first scene owns both ends. It finishes, whatever
    // Loop is set to or comes to wait meanwhile.
    this.wrapping = this.index === this.tour.cues.length - 1 && this.tour.loop
    this.leaving = true
  }
  // Own the dwell clock here. Only the time beyond the hold goes to SlideTrack.
  // A hold requested during a transition takes effect on the arriving scene.
  tick(dt: number, attack?: number, seekingExit = false): number | undefined {
    // A seek into the exit can wait for both cameras. A hold restored during
    // that wait belongs to the arriving scene, just as it does mid-transition.
    if (!this.leaving && this.held && !seekingExit) return
    // The detector publishes a serial, never a latched level. Only accept
    // a change observed inside this cue. An attack advances the edit,
    // silence cannot add even one frame to the scheduled cut.
    const early = attack !== undefined && this.lastAttack !== undefined &&
      this.lastAttack !== attack && this.listening
    this.lastAttack = attack
    this.elapsed += dt
    if (this.leaving) return dt
    if (early) this.elapsed = Math.max(this.current.hold, this.elapsed)
    if (this.elapsed + 1e-10 < this.current.hold) return
    const rest = Math.max(0, this.elapsed - this.current.hold)
    if (!this.next && fadeTimes(this.tour, this.position, false, !!this.follow)?.end) {
      this.ended = true
      this.elapsed = this.dwell
    } else this.leave(rest)
    return rest
  }
}
