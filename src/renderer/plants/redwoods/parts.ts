/**
 * What a part of the redwoods is: how it grows on a grove, and what it draws when
 * somebody looks at it. grove.ts puts the parts together.
 */
import type { Vector3 } from 'three'
import type { Settings } from '../../../simulation/settings/settings'
import type { Giant } from './floor'
import type { Land, Redwood } from './sites'

/** The camera, the pool's mirror, the sun's depth map, and the small
 * pictures all around that glass and local reflections read. */
export const redwoodViews = ['camera', 'mirror', 'sun', 'around'] as const
export type RedwoodView = (typeof redwoodViews)[number]

/** What one instance is drawn with. A grid has (columns + 1) × (rows + 1)
 * vertices, row after row. Quads have four each: vertex_index / 4 is the quad
 * and vertex_index % 4 its corner, going around. */
export type Mesh = { grid: readonly [columns: number, rows: number] } | { quads: number }

/** One render pass of a part. The names are entry points in its shader. */
export interface RedwoodPass {
  vertex: string
  fragment: string
  /** Vertex stage for the sun's depth map. Without it the pass casts no shadow. */
  sun?: string
  /** Fragment stage of that, to discard the gaps between leaves. */
  sunCut?: string
  /** Its fragment stage discards, so it is drawn after all that is solid. Taking turns between the two costs far more. */
  cut?: boolean
  /** Rows of four numbers in one instance, at @location(0) and on. */
  rows: number
  /** Blend over the finished picture and leave its depth alone. Pool and fog are down
   * by then, so the shader sees its colour through the fog with redHazed. Only the camera draws it. */
  blend?: boolean
  /** Only the grove of a scene draws it, or only a tree that a window shows on its own. A window has no
   * fallen giant, no broken trunk and no ground of a scene, and it never blends. */
  only?: 'scene' | 'window'
}
/** Textures that a part draws once with compute passes, see bake.wgsl. */
export interface RedwoodImage {
  label: string
  shader: string
  /** Texels at Low and at the other qualities. */
  size: readonly [low: readonly [number, number], high: readonly [number, number]]
  layers: number
  /** A first pass into pairs of 16-bit floats that `draw` can read back. */
  scratch?: string
  draw: string
  /** How each mip comes from the one before. bakeCut weighs colour by alpha. */
  halve: 'bakePlain' | 'bakeCut'
}

/** The wood of a scene, the same for every part. */
export interface Grove {
  s: Settings
  /** Standing trees, stumps and second tops. A row names one by its place in this list. */
  wood: readonly Redwood[]
  /** The old tree that lies on the floor. */
  giant: Giant | undefined
  sequoia: boolean
  /** Height of the bare ground at a place. */
  land: Land
  /** Radius of the ground that is drawn around the first tree, in metres. A scene has its own ground. */
  soil: number
  /** Nothing lies or grows around it: a whole tree that a window shows from afar. */
  bare: boolean
}
/** How leaves end. `soft` ones are finished with `blend`, over all that is solid.
 * A window never does that, so its leaves are `hard`. Those of a whole tree from
 * afar are `plain` as well: a sharp screen shows no finer leaves than any other. */
export type LeafEdges = 'soft' | 'hard' | 'plain'
/** One look at the grove. */
export interface Sight {
  view: RedwoodView
  eye: Vector3
  /** Pixels that a metre covers from one metre away. */
  pixels: number
  /** 0 for small previews, 1 for Low, 2 for High, 3 for Ultra. */
  level: number
  edges?: LeafEdges
  /** Whether a ball can be in the picture. */
  sees(x: number, y: number, z: number, radius: number): boolean
  /** How many times the work of an ordinary frame this look may take. */
  patience: number
  /** Say that more is to come. Otherwise nobody asks again until the view or the grove changes. */
  unfinished(): void
}
/** Draw one instance. Name the nearest first. */
export type Draw = (pass: string, mesh: Mesh, row: readonly number[]) => void
export interface GrownPart {
  /** The trees or a redwood setting changed. */
  grow(grove: Grove): void
  /** Name all that this look needs, each as finely as it shows. */
  aim(sight: Sight, draw: Draw): void
}
/** How a part is drawn. passes.ts has all of them. */
export interface RedwoodDrawing {
  shader: string
  passes: Readonly<Record<string, RedwoodPass>>
}
export interface RedwoodPart extends RedwoodDrawing {
  create(): GrownPart
}
