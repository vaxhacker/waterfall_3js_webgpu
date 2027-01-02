import { breakTakes, loopTakes } from '@waterfallmusic/sdk/devices/pad-recordings'
import { unpack } from '@waterfallmusic/sdk/devices/tape'

// Sixteen drum breaks from Legowelt's Yamaha PSS-795 pack, each exactly one
// bar from its first stroke. Break Deck has them as its third set of reels, and
// the Constellation loop players list them after the drum kits. Songs store the
// place in this list, so new breaks go at the end.
export const breakNames = [
  'Shoulder Pads',
  'Jack Swing',
  'Robot Picnic',
  'Cold Chrome',
  'Parachute Pants',
  'Warehouse Key',
  'Island Ferry',
  'Power Cable',
  'Slow Elevator',
  'Funky Drawer',
  'Funky Rabbit',
  'Neon Perm',
  'Nasty Weather',
  'Wet Pavement',
  'Corner Boom',
  'Soca Bus',
]
export const breakRate = 24000
/** Sequences and arpeggios that repeat without a seam, for the Constellation
 * loop players. They come after the breaks in the same menus. */
export const loopNames = [
  'Magic JD',
  'East Bloc',
  'Digi Bass',
  'Capital',
  'Dogon Acid',
  'Acid Line',
  'News Flash',
  'Rowing Beat',
  'Karate 64',
  'Marimba',
  'Squelch',
  'Sun Blocks',
]
interface Loop {
  left: Float32Array
  right: Float32Array
}
const loops: Loop[] = []
/** A break, or from 16 on a sequence. */
export function breakLoop(index: number): Loop {
  if (loops[index]) return loops[index]!
  // A worker can receive the break bank after its first synth job.
  const take = index < breakNames.length ? breakTakes[index] : loopTakes[index - breakNames.length]
  if (!take) throw RangeError('Unknown break')
  // Stored at an eighth of full scale (13 bits), which packs a third smaller.
  const left = unpack('break-' + index, take).left.map(x => x * 8)
  const loop = { left, right: left }
  loops[index] = loop
  return loop
}
