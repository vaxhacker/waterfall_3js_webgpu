import type { BoulderShape } from './boulder-shapes'
import { writeRocks, type RockMaterial } from './placed-rocks'
import type { ReelCue } from './reels'
import type { Settings } from './settings'
import { cascade, dissolve, shoot } from './shoot'
import type { ShotMove } from './shot'

// Water as near as nobody may stand to it: under it, over it and right in front of it.
// No plants, no props. Every scene slows the water down until its shape can be read.
const near = shoot(
  {
    drift: 0.12, panArc: 5, tiltArc: 1, audioResponse: 18, audioLowCut: 180, audioDamping: 5000,
    foreground: 0, leafFall: 0, sideJets: 0, shrubs: 0, hemp: 0, grass: 0, foliage: false,
  } satisfies Partial<Settings>,
  ['Opus 5.6', 'Close-up', 'slow motion'],
)

const eye = (frameX: number, frameY: number, frameZ: number, frameRadius: number, frameYaw: number, framePitch: number) =>
  ({ frameX, frameY, frameZ, frameRadius, frameYaw, framePitch })
/** Sixty metres of white water that comes down in separate surges. */
const surges = {
  realHeight: 60, realLight: 1, realSurges: 1, surgeSize: 1.6, realPace: 0.6, timeScale: 0.5,
  region: 'Basalt needles', bed: 'Obsidian', flow: 14, glintFilter: 1, wetness: 22,
} satisfies Partial<Settings>
/** From the foot of the falls, straight up. */
const under = { ...surges, realPace: 0, surgeSize: 1.4, realGlow: 1, fov: 70, sun: 178, elevation: 42 } satisfies Partial<Settings>
/** One lamp on each side of the falls, and hardly any other light. */
const lamps = (left: number, right: number) => ({
  sky: 'Moonlight', ambient: 0.2, realAir: 2,
  keyPower: 100, keyHue: left, keyColor: 1, keyHousing: 0, keyCone: 120, keyX: -5, keyY: 4, keyZ: 0, keyAzimuth: 60, keyTilt: -10,
  rimPower: 110, rimHue: right, rimColor: 1, rimHousing: 0, rimCone: 120, rimX: 3, rimY: 5, rimZ: -1, rimAzimuth: -70, rimTilt: -20,
} satisfies Partial<Settings>)

/** Falls that break on boulders, slow enough to see each burst. */
const struck = {
  rockSpray: 1, spray: 90, mist: 14, timeScale: 0.3, region: 'Basalt needles', bed: 'Slate', fov: 34,
} satisfies Partial<Settings>
const pile = (material: RockMaterial, shapes: readonly BoulderShape[]) =>
  writeRocks(shapes.map((shape, i) => ({ shape, material, turn: i % 4 })))

export const scenes = [
  near(
    'Here It Comes',
    'Straight up · A torn sheet against the sun',
    'Lie down under sixty meters of falling water. The view is free and very short.',
    'High tides',
    {
      ...under,
      ...eye(-0.7, 4.4, -2.4, 2.8, 14, -31),
      theme: 'Aero glass',
      surgeKind: 'Tears',
      sky: 'Sunlight',
      exposure: -0.8,
      audioRoar: 46,
      audioField: 24,
      audioSpray: 27,
      audioDrops: 10,
    },
    cascade(15, 4),
    ['from below', 'torn water', 'sunlight', 'blue sky'],
  ),
  near(
    'Nothing Is Holding It Up',
    'Straight up · Ropes of water under northern lights',
    'It let go of the edge a while ago and has not noticed yet.',
    'Ambient drift',
    {
      ...under,
      ...eye(-0.7, 4.2, -2.2, 3.8, 10, -31),
      theme: 'Polar',
      surgeKind: 'Rockets',
      surgeBetween: 0.1,
      sky: 'Moonlight',
      backdrop: 'Aurora',
      sheetBeam: 2,
      rimPower: 110,
      rimHue: 160,
      rimHousing: 0,
      rimX: -0.7,
      rimY: 9,
      rimZ: -5,
      rimTilt: -50,
      audioRoar: 24,
      audioField: 16,
      audioWf2080: 56,
      audioWf2080Sound: 1,
    },
    dissolve(16, 5),
    ['from below', 'aurora', 'night', 'strings'],
  ),
  near(
    'Worth Its Weight',
    'Close up · Threads of water in a low sun',
    'The sun goes through every thread on its way down. The river does not charge for the gold.',
    'Rain glass',
    {
      ...surges,
      ...eye(-0.7, 3.2, -2.3, 2.2, 26, -4),
      theme: 'Amber',
      surgeKind: 'Beads',
      surgeBetween: 0.1,
      wetness: 40,
      sky: 'Sunset',
      sun: 150,
      elevation: 12,
      exposure: -1,
      fov: 40,
      audioBells: 0,
      audioDrops: 40,
      audioSankyoku: 60,
      audioSankyokuKotoPulses: 3,
      audioSankyokuKotoMix: 100,
      audioSankyokuShamisenPulses: 0,
      audioSankyokuFlutePulses: 0,
    },
    dissolve(15, 4),
    ['threads', 'gold', 'sunset', 'koto'],
  ),
  near(
    'Hot Tap, Cold Tap',
    'Close up · Falling water in orange and blue light',
    'Cold is on the left, hot is on the right. The plumber has been told.',
    'Deep current',
    {
      ...surges,
      ...lamps(186, 24),
      ...eye(-0.7, 3.4, -2.4, 3.6, -10, 0),
      theme: 'Lagoon',
      surgeKind: 'Rockets',
      surgeBetween: 0.1,
      fov: 50,
    },
    cascade(14, 4),
    ['ropes of water', 'lamps', 'orange', 'blue'],
  ),
  near(
    'Full of Holes',
    'Close up · A sheet of water tears in pink and turquoise light',
    'It left the edge in one piece. That was the last time.',
    'IDM',
    {
      ...surges,
      ...lamps(190, 330),
      ...eye(-0.7, 3, -2.2, 2.6, -14, 0),
      theme: 'Orchid',
      surgeKind: 'Tears',
      surgeBetween: 0,
      fov: 50,
    },
    cascade(13, 3),
    ['torn water', 'lamps', 'pink', 'turquoise'],
  ),
  near(
    'The Curtain Is Still Coming Down',
    'Close up · Heavy folds of water in red and gold light',
    'The play ended an hour ago. The curtain has a long way to go.',
    'Drones',
    {
      ...surges,
      ...lamps(352, 42),
      ...eye(-0.7, 3.4, -2.4, 3.4, -10, 0),
      theme: 'Volcanic glass',
      surgeKind: 'Rolls',
      surgeBetween: 0.3,
      fov: 50,
      audioChoir: 46,
      audioVowel: 12,
      audioRoar: 26,
      audioField: 14,
    },
    dissolve(16, 5),
    ['folds', 'lamps', 'red', 'gold', 'choir'],
  ),
  near(
    'The Stone Says No',
    'Basalt needles · One black stone in the falls',
    'The river has been asking since the last ice age. The answer has not changed.',
    'Falls',
    {
      ...struck,
      ...eye(-1.3, 1.2, -1.5, 4, 40, 0),
      theme: 'Graphite',
      rocks: pile('Obsidian', ['Round']),
      sky: 'Sunset',
      sun: 150,
      elevation: 16,
      exposure: -1.3,
      realGlow: 1,
    },
    dissolve(15, 4),
    ['boulder', 'rock spray', 'splash', 'sunset', 'drums'],
  ),
  near(
    'A Penny for the River',
    'Basalt needles · Eight copper boulders under the falls',
    'Eight pennies, one wish. The river is still counting them.',
    'Falls',
    {
      ...struck,
      ...eye(-0.9, 1.3, -1.3, 4.4, 34, 0),
      theme: 'Amber',
      rocks: pile('Copper', ['Round', 'Dome', 'Wedge', 'Round', 'Tooth', 'Block', 'Wedge', 'Round']),
      sky: 'Sunset',
      sun: 70,
      elevation: 14,
      exposure: -1.1,
      audioSteel: 50,
    },
    cascade(15, 4),
    ['boulders', 'copper', 'rock spray', 'splash', 'steel pan'],
  ),
  near(
    'Still Polishing',
    'Cedar ravine · Jade boulders in white water',
    'The river started on these nine thousand years ago. It is still not happy with the one on the left.',
    'Falls',
    {
      ...struck,
      ...eye(-0.9, 1.1, -1.3, 3.6, -30, 0),
      theme: 'Canopy',
      region: 'Cedar ravine',
      bed: 'Mossy basalt',
      rocks: pile('Jade', ['Round', 'Dome', 'Round', 'Dome', 'Round', 'Dome', 'Dome', 'Round']),
      sky: 'Sunlight',
      sun: 120,
      elevation: 34,
      exposure: -0.6,
    },
    dissolve(15, 4),
    ['boulders', 'jade', 'green', 'rock spray', 'foam'],
  ),
  near(
    'Soft Landing',
    'Close up · Liquid metal touches down',
    'Every drop of metal puts one foot down first, to check that the pool is there.',
    'Ice memory',
    {
      ...eye(-0.9, 0.3, -1.4, 2.4, 24, 6),
      theme: 'Volcanic glass',
      liquid: 'Liquid metal',
      metalCords: 7,
      metalNeck: 1.4,
      metalRise: 0.12,
      metalSpread: 2,
      metalWake: 2,
      region: 'Basalt needles',
      bed: 'Obsidian',
      sky: 'Sunset',
      backdrop: 'Red eclipse',
      exposure: -0.4,
      fov: 28,
      aperture: 10,
      focus: 2.4,
      timeScale: 0.3,
    },
    cascade(15, 4),
    ['liquid metal', 'drops', 'red', 'reflections', 'bells'],
  ),
  near(
    'Do Not Look Up',
    'Straight up · Lava comes over the edge',
    'You looked.',
    'Drones',
    {
      ...under,
      ...eye(-0.7, 4.2, -2.3, 3, 10, -31),
      theme: 'Volcanic glass',
      liquid: 'Magma',
      surgeKind: 'Rockets',
      surgeBetween: 0.1,
      sky: 'Moonlight',
      backdrop: 'Milky Way',
      ambient: 0.3,
      exposure: -0.4,
      audioFlame: 36,
      audioEmbers: 40,
      audioTimber: 0,
    },
    cascade(13, 4),
    ['lava', 'from below', 'night', 'fire'],
  ),
  near(
    'Step Back, Please',
    'Straight down · The pool from the top of the falls',
    'The railing was going to be put in on Monday.',
    'Sounding',
    {
      ...surges,
      ...eye(-0.8, 1, -1, 5.6, -16, 66),
      theme: 'Lagoon',
      realHeight: 90,
      surgeSize: 1.4,
      surgeKind: 'Tears',
      sky: 'Sunlight',
      sun: 120,
      elevation: 46,
      exposure: -0.6,
      fov: 60,
    },
    dissolve(16, 4),
    ['from above', 'vertigo', 'torn water', 'pool'],
  ),
]

const move = (change: Partial<ShotMove>): ShotMove =>
  ({ target: 'View', strength: 0, across: 0, push: 0, yaw: 0, tilt: 0, ease: 100, start: 0, finish: 100, ...change })
const shots: Partial<Record<string, ShotMove>> = {
  'Here It Comes': move({ push: 10, yaw: -6 }),
  'Nothing Is Holding It Up': move({ push: 8, yaw: -10 }),
  'Worth Its Weight': move({ push: 14, yaw: -10 }),
  'Hot Tap, Cold Tap': move({ push: 10, yaw: 12 }),
  'Full of Holes': move({ push: 12, yaw: 12 }),
  'The Curtain Is Still Coming Down': move({ push: 8, yaw: 10 }),
  'The Stone Says No': move({ push: 16, yaw: -12 }),
  'A Penny for the River': move({ push: 12, yaw: -14 }),
  'Still Polishing': move({ push: 12, yaw: 12 }),
  'Soft Landing': move({ push: 12, yaw: -10 }),
  'Do Not Look Up': move({ push: 8, yaw: 8 }),
  'Step Back, Please': move({ push: 12, yaw: 14 }),
}

export const cues: ReelCue[] = scenes.map(({ name, exit }) => {
  const shot = shots[name]
  return { scene: name, ...exit, ...shot && { shot } }
})
