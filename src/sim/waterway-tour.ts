import { resortPrograms } from './resort-programs'
import { dissolve, shoot } from './shoot'

const stop = shoot({
  riverEnabled: true, riverLinked: true, riverWidth: 4.5, riverLength: 16, meander: 1.5,
  region: 'Open highlands', bed: 'Marble', sky: 'Sunlight', backdrop: 'Spruit sunrise',
  frameX: -0.72, frameY: 3.5, frameZ: -2.45, frameRadius: 12.5, framePitch: 3, frameYaw: 0,
  panArc: 3, tiltArc: 0.5, fov: 54, ambient: 0.65, skyPower: 0.57, exposure: -0.64,
  sunlight: 0.84, haze: 0.15, flow: 6.4, sideJets: 0, lip: 0.93, ripple: 28, mist: 29,
  waterfallShape: 'Veil', spray: 39, wind: 0.1, basin: 36, depth: 2.1, foliage: false,
  bloom: 22, audioRoom: 3, audioRoar: 72, audioSpray: 36, audioResponse: 24,
}, ['Waterway', 'Upstream', 'Architecture'])
const hotel = resortPrograms['Coral cabanas']
const rooms = {
  hallBays: 7, hallHeight: 9.3, hallPassages: 4, hallRails: 3, hallCeiling: 0.85, hallArch: 1.28,
  tileWidth: 0.15, tileHue: 177, tileTint: 0.64, tubeHue: 169, tubeTint: 0.55, tubePower: 1.34,
  hallMist: 0.26, audioRoom: 5, audioTail: 10,
}
export const scenes = [
  stop('Check In at the Weir', 'I · Coral cabanas',
    'Follow the blue mosaic from the pool to the canal above the umbrellas.', 'Falls',
    { ...hotel, waterwaySource: 'Match', waterwayEntry: 'Match', frameYaw: -18, framePitch: 9,
      frameRadius: 15.5, frameY: 2.7, sun: 52, audioField: 18 },
    dissolve(16, 2), ['Riveria', 'infinity edge']),
  stop('The Canal Goes Indoors', 'II · Tile to tile',
    'Follow the canal under a stone arch into a long, echoing hall.', 'Drones',
    { ...rooms, waterwayEntry: 'Roman arch', waterwaySource: 'Tiled canal',
      framePitch: -6, frameRadius: 13.4, skyPower: 0.34, audioPad: 18 },
    dissolve(18, 3), ['Liminal Spaces', 'Roman arch']),
  stop('Fluorescent Headwaters', 'III · Above the baths',
    'Look upstream through the arch. The last bend disappears under a row of fluorescent tubes.', 'Drones',
    { ...rooms, waterwayEntry: 'Roman arch', waterwaySource: 'Liminal corridor',
      frameY: 7.2, frameZ: -9, framePitch: 5, frameRadius: 7.4, frameYaw: 4, meander: 0.74,
      tubeHue: 41, sky: 'Moonlight', ambient: 0.86, exposure: 0.08, audioPad: 27 },
    dissolve(16, 2), ['Liminal Spaces', 'river']),
  stop('First Shift at the Baths', 'IV · The settling tank',
    'The roof lifts away. Morning finds a steel gate and passage feeding a rust-streaked tank.', 'Falls',
    { ...resortPrograms['Iron sluice'], waterwayEntry: 'Steel floodgate', waterwaySource: 'Liminal corridor',
      frameYaw: 17, framePitch: 7, frameRadius: 13.6, sun: 34, audioField: 12, audioRoom: 2 },
    dissolve(17, 3), ['Industrial basin', 'Riveria', 'floodgate']),
]
