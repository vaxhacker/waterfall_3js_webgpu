import { rockForms, rockShapes, type RockShape } from './rock-shapes'
import { beds } from './setting-options'
import type { Settings } from './settings'

/** The stones a rock can be cut from. The first eleven are the stream beds of
 * the same names and bounce as they do. Rubber is new. */
export const rockMaterials = {
  Slate: { color: '#5f7480', bounce: .51 },
  'Mossy basalt': { color: '#55694a', bounce: .39 },
  Sandstone: { color: '#c59a68', bounce: .39 },
  Marble: { color: '#d9dedb', bounce: .62 },
  Obsidian: { color: '#3a414c', bounce: .56 },
  'Glacial ice': { color: '#a9d6e6', bounce: .68 },
  Copper: { color: '#b56c45', bounce: .6 },
  'Brushed steel': { color: '#9fabb3', bounce: .72 },
  Clay: { color: '#a5674b', bounce: .14 },
  Jade: { color: '#4c9a77', bounce: .54 },
  'Lava rock': { color: '#5a4743', bounce: .29 },
  Rubber: { color: '#cf3e2c', bounce: .85 },
} as const
export type RockMaterial = keyof typeof rockMaterials
export const rockMaterialNames = Object.keys(rockMaterials) as RockMaterial[]
/** The number the stone shader knows a material by. Rubber has no stream bed. */
export const rockBed = (material: RockMaterial) =>
  material === 'Rubber' ? 99 : beds.indexOf(material)

/** Sounds the scene already has: the forge's bell, the beat's drum and the
 * steel pan. New ones go at the end, up to sixteen. */
export const rockSounds = ['Off', 'Bell', 'Drum', 'Steel pan'] as const
export type RockSound = (typeof rockSounds)[number]

/** Meters, from the front: across follows the scene, height is above the
 * pool, size runs from the center to an edge. The falls decide how far out
 * a rock stands, so it is always under them. */
export interface Rock {
  shape: RockShape
  material: RockMaterial
  x: number
  y: number
  size: number
  tilt: number
  /** 0 picks a note from the size. */
  note: number
  /** What plays when water strikes it. */
  sound: RockSound
}
export const rockLimit = 8
type Dial = 'x' | 'y' | 'size' | 'tilt'
/** Low, high and step of each value, as wide as the saved form can hold and
 * the falls can reach. */
export const rockRanges: Record<Dial, readonly [low: number, high: number, step: number]> = {
  x: [-3.6, 2.6, .05], y: [0, 5.6, .05], size: [.2, 1.5, .05], tilt: [-80, 80, 5],
}
export function fitRock(rock: Rock): Rock {
  const fit = (key: Dial) => {
    const [low, high, step] = rockRanges[key]
    return Number(Math.min(high, Math.max(low, Math.round(rock[key] / step) * step)).toFixed(2))
  }
  return { ...rock, x: fit('x'), y: fit('y'), size: fit('size'), tilt: fit('tilt') }
}

// Seven letters a rock: 3 bits of shape, 5 of material, 8 of across, 7 of
// height, 5 of size, 6 of tilt, 4 of note and 4 of sound.
const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
const parts = [[3, 0, 1], [5, 0, 1], [8, -6.4, .05], [7, 0, .05], [5, .2, .05], [6, -80, 5], [4, 0, 1], [4, 0, 1]] as const
const letters = 7

export function writeRocks(rocks: readonly Rock[]) {
  if (!rocks.length) return ''
  if (rocks.length > rockLimit) throw Error('Too many rocks')
  return '1' + rocks.map(rock => {
    const values = [rockShapes.indexOf(rock.shape), rockMaterialNames.indexOf(rock.material), rock.x, rock.y, rock.size, rock.tilt, rock.note, rockSounds.indexOf(rock.sound)]
    let bits = 0n
    parts.forEach(([width, low, step], i) => {
      const n = Math.max(0, Math.min(2 ** width - 1, Math.round((values[i]! - low) / step)))
      bits = bits << BigInt(width) | BigInt(n)
    })
    return Array.from({ length: letters }, (_, i) => alphabet[Number(bits >> BigInt(6 * (letters - 1 - i)) & 63n)]).join('')
  }).join('')
}

function readRock(text: string): Rock {
  let bits = 0n
  for (const letter of text) {
    const n = alphabet.indexOf(letter)
    if (n < 0) throw Error('Invalid rocks')
    bits = bits << 6n | BigInt(n)
  }
  const values: number[] = []
  for (let i = parts.length - 1; i >= 0; i--) {
    const [width, low, step] = parts[i]!
    values[i] = Number((low + step * Number(bits & (1n << BigInt(width)) - 1n)).toFixed(2))
    bits >>= BigInt(width)
  }
  const [shapeAt, materialAt, x, y, size, tilt, note, soundAt] = values as [number, number, number, number, number, number, number, number]
  const shape = rockShapes[shapeAt], material = rockMaterialNames[materialAt], sound = rockSounds[soundAt]
  if (!shape || !material || !sound) throw Error('Invalid rocks')
  return { shape, material, x, y, size, tilt, note, sound }
}

/** Refuses anything this app would not have written. */
export function readRocks(text: unknown): Rock[] {
  if (text === '') return []
  if (typeof text !== 'string' || text[0] !== '1' || text.length < 1 + letters ||
    (text.length - 1) % letters || text.length > 1 + letters * rockLimit) throw Error('Invalid rocks')
  return Array.from({ length: (text.length - 1) / letters }, (_, i) => readRock(text.slice(1 + letters * i, 1 + letters * (i + 1))))
}

export const placedDefaults = { rocks: '' }
export const placedAdvice = {
  rocks: 'Rocks of your own in the falls, up to eight. The water breaks on them when Rock spray is on.',
}

const shapes = ['Horseshoe', 'Victoria', 'Multnomah', 'Latourell']
/** Why the main falls can't break on rock here, or nothing when they can.
 * The same conditions as canStrikeRock, which also needs Rock spray. */
export function rockBlocked(s: Settings) {
  if (s.space !== 'Gorge' || s.pattern !== 'None') return 'This world has no rocky gorge, so there is nowhere to put a rock.'
  if (s.region === 'Power station') return 'The power station’s intake takes the place of the falls, so a rock can’t stand under them.'
  if (s.riverEnabled) return 'The upstream river is on. Its falls don’t break on rocks yet.'
  if (s.hardFloor) return 'The hard floor is on. The falls don’t break on rocks above it yet.'
  if (s.fallDirection <= 0) return 'The water isn’t falling, so it can’t strike a rock.'
  if (shapes.includes(s.waterfallShape)) return `${s.waterfallShape} falls follow a path of their own that doesn’t break on rocks yet.`
  return ''
}

/** Rocks that no water could strike would only be decoration, so scenes
 * that can't use them keep them saved and leave them out. */
export const rocksPlaced = (s: Settings) => s.rocks !== '' && !rockBlocked(s)

const bins = 16
/** A rock as it stands: its outline from the front in sixteen columns. */
export interface PlacedRock extends Rock {
  z: number
  left: number
  right: number
  top: number
  /** Half its depth. */
  deep: number
  crown: Float32Array
  under: Float32Array
}
export type RockPose = Rock & { z: number }
export function rockReach(pose: RockPose, points: ArrayLike<number>, faces: ArrayLike<number>): PlacedRock {
  let left = Infinity, right = -Infinity, near = -Infinity, far = Infinity, top = -Infinity
  for (let i = 0; i < points.length; i += 3) {
    left = Math.min(left, points[i]!)
    right = Math.max(right, points[i]!)
    top = Math.max(top, points[i + 1]!)
    near = Math.max(near, points[i + 2]!)
    far = Math.min(far, points[i + 2]!)
  }
  const crown = new Float32Array(bins).fill(-Infinity), under = new Float32Array(bins).fill(Infinity)
  const column = (right - left) / (bins - 1)
  // Sides of the faces, not only their corners. A flat rock has columns that
  // hold no corner at all.
  for (let i = 0; i < faces.length; i++) {
    const a = 3 * faces[i]!, b = 3 * faces[i % 3 === 2 ? i - 2 : i + 1]!
    const ax = (points[a]! - left) / column, bx = (points[b]! - left) / column, ay = points[a + 1]!, by = points[b + 1]!
    for (let bin = Math.ceil(Math.min(ax, bx) - 1e-3); bin <= Math.max(ax, bx) + 1e-3; bin++) {
      const f = ax === bx ? 0 : Math.min(1, Math.max(0, (bin - ax) / (bx - ax))), y = ay + (by - ay) * f
      crown[bin] = Math.max(crown[bin]!, y)
      under[bin] = Math.min(under[bin]!, y)
    }
  }
  return { ...pose, left, right, top, deep: (near - far) / 2, crown, under }
}
/** The height of an edge of the outline at x. */
export function edgeAt(rock: PlacedRock, edge: Float32Array, x: number) {
  const u = Math.min(bins - 1, Math.max(0, (x - rock.left) / (rock.right - rock.left) * (bins - 1)))
  const i = Math.min(bins - 2, Math.floor(u)), f = u - i
  return edge[i]! * (1 - f) + edge[i + 1]! * f
}
export const halfHeight = (rock: Rock) => rock.size * rockForms[rock.shape][1]
