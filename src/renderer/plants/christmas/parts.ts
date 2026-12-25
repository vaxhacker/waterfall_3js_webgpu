/**
 * What a part of a Christmas tree is: how it grows on a tree, and what it draws
 * when somebody looks at it. trees.ts puts the parts together.
 */
import type { Settings } from '../../../simulation/settings/settings'
import type { ChristmasTree } from './shape'

/** The camera, the pool's mirror, the sun's depth map, and the small pictures
 * all around that glass and local reflections read. */
export const xmasViews = ['camera', 'mirror', 'sun', 'around'] as const
export type XmasView = (typeof xmasViews)[number]

/** What one instance is drawn with. A grid has (columns + 1) × (rows + 1)
 * vertices, row after row. Quads have four each: vertex_index / 4 is the quad
 * and vertex_index % 4 its corner, going around. */
export type Mesh = { grid: readonly [columns: number, rows: number] } | { quads: number }

/** One render pass of a part. The names are entry points in its shader. */
export interface XmasPass {
  vertex: string
  fragment: string
  /** Vertex stage for the sun's depth map. Without it the pass casts no shadow. */
  sun?: string
  /** Fragment stage of that, to discard gaps. */
  sunCut?: string
  /** Its fragment stage discards, so it is drawn after all that is solid. */
  cut?: boolean
  /** Rows of four numbers in one instance, at @location(0) and on. */
  rows: number
  /** Drawn after everything solid and the sky, testing depth without writing it.
   * 'over' blends by alpha, 'glow' adds light. */
  blend?: 'over' | 'glow'
}
/** One look at one tree. */
export interface Sight {
  view: XmasView
  /** Pixels that a meter covers at the nearest side of this tree, in steps of a
   * fifth, so that it changes seldom. */
  pixels: number
  /** 0 for small previews, 1 for Low, 2 for High, 3 for Ultra. */
  level: number
}
/** Draw one instance. */
export type Draw = (pass: string, mesh: Mesh, row: readonly number[]) => void
export interface GrownPart {
  /** Called once on each one: what changes later grows on a new one beside it.
   * Only settings of the Christmas trees are in `s`. */
  grow(trees: readonly ChristmasTree[], s: Settings): void
  /** Name all that this look needs of one tree. `at` is its slot, for the shader. */
  aim(tree: ChristmasTree, at: number, sight: Sight, draw: Draw): void
}
/** Every wave in the shaders goes at a speed of at most three decimals, so after
 * this many seconds all of them are back where they began. A clock that starts
 * again there never jumps, and stays exact after weeks. */
export const waveRound = 2000 * Math.PI
/** Every part has this many rows of four numbers of its own in the uniform block. */
export const ownRows = 8
/** How a part is drawn. passes.ts has all of them. */
export interface XmasDrawing {
  shader: string
  passes: Readonly<Record<string, XmasPass>>
}
export interface XmasPart extends XmasDrawing {
  /** The settings that grow() reads, or a function of them when only a part of a
   * setting matters. The shader gets everything that can move without growing from `look`. */
  grows: readonly (keyof Settings | ((s: Settings) => unknown))[]
  /** It asks where the ground is, so it grows again when the tree moves. The
   * others keep the tree they grew on, and only its x, y and z are out of date. */
  grounded?: true
  /** How fast the part's own clock runs, in its seconds per second. Its hand moves
   * on in small steps, so nothing jumps while the rate is dragged. */
  rate?(s: Settings): number
  /** Up to 32 numbers for xmasOwn(part, row) in the shader, for every frame.
   * `beat` is the part's own clock. */
  look?(s: Settings, time: number, beat: number): readonly number[]
  create(): GrownPart
}
