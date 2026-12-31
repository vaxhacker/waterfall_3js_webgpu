import { breakTakes } from '@waterfallmusic/sdk/devices/pad-recordings'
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
interface Loop {
  left: Float32Array
  right: Float32Array
}
const loops: Loop[] = []
export function breakLoop(index: number): Loop {
  if (loops[index]) return loops[index]!
  if (!breakTakes[index]) throw RangeError('Unknown break')
  // Stored at an eighth of full scale (13 bits), which packs a third smaller.
  const left = unpack('break-' + index, breakTakes[index]!).left.map(x => x * 8)
  const loop = { left, right: left }
  loops[index] = loop
  return loop
}
