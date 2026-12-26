/**
 * The shape of a thing that stands in a scene with buffers of its own, such as
 * poppy-object.ts. The list of them and the work they share are in
 * scene-objects.ts. A thing that only needs a mesh is a prop, see props.ts.
 */
import type { Matrix4, Vector3 } from 'three'
import type { Settings } from '../../simulation/settings/settings'
import type { Terrain } from '../../simulation/land/terrain/terrain'
import type { Variant } from '../picture/coverage'
import type { Look } from './looks'
import type { Pipelines } from './pipelines'
import type { Placement } from '../land/rocks/placed-rocks'

/** Shaders that draw the same buffers for a camera and for the sun. */
export interface ObjectPasses {
  /** What the browser calls it in an error. */
  label: string
  /** Its shader files, behind the ones that every shader has. An object with
   * files binds its own numbers as group 1. Without them its shaders are part
   * of the landscape, and it has no group of its own. */
  files?: readonly string[]
  vertex: string
  fragment: string
  /** The vertex shader for the map of the sun. Without one it throws no shadow. */
  sun?: string
  /** What is behind shows through, as with mist. It is drawn after the sky. */
  clear?: boolean
  buffers: GPUVertexBufferLayout[]
}

/** What an object can use to make its buffers. */
export interface ObjectParts {
  device: GPUDevice
  p: Pipelines
  upload: (data: Float32Array | Uint32Array) => GPUBuffer
}

/** What a frame grows its objects on. */
export interface Ground {
  s: Settings
  /** The name of the landscape. Another name is other ground. */
  area: string
  /** The land by itself, with the rock of a slide on it, and with the rocks on
   * top of both that someone placed. */
  land: Terrain
  bedrock: Terrain
  terrain: Terrain
  rocks: Placement | undefined
  /** How far the pool stands above its normal height. */
  level: number
  /** Where the sun stands, and the time of the picture in seconds. */
  sun: Vector3
  time: number
  /** The gravity-adjusted clock that moves drops on the ice. */
  fallTime: number
  /** Where the palms of a scene always stood, four numbers for each. */
  palms: Float32Array
  /** 0 for Low, 1 for High, 2 for Ultra */
  detail: number
  /** A small picture, such as a preview. */
  miniature: boolean
  /** A photo shows the finished thing, however long it takes. */
  finish: boolean
}

/** One look at the objects. A capture is the scene around a drop or a sheet
 * of water, seen from the middle of it. */
export interface ObjectView extends Ground {
  p: Pipelines
  from: 'camera' | 'mirror' | 'capture'
  vp: Matrix4
  eye: Vector3
  /** Pixels that a meter covers at a distance of one meter. */
  close: number // mask of rocks with extra geometry at this distance
  perMeter: number
  /** The kind of pass to use, for a picture with masks. */
  variant: Variant
  /** Stone is wet up to the flood, and the falls break on the placed rocks. */
  flooded: boolean
  parted: boolean
}

/** What an object owns while it stands in a scene. */
export interface Standing {
  /** Changes whenever its shadow would. */
  readonly revision: number
  /** More frames are needed to show the current settings. */
  readonly growing?: boolean
  /** Reset transient motion even when the mesh is kept between scenes. */
  restart?(): void
  destroy(): void
}

/** Everything the renderer has to know about one thing that stands in a scene.
 * Add it to scene-objects.ts. Making it, letting it go, compiling, shadows,
 * reflections and masks all follow. The methods get what `create` made. */
export interface SceneObject<T extends Standing = Standing> {
  id: string
  /** The shaders that it is drawn with. A single one is set before `draw`. Of
   * several, `draw` sets each itself, and all of them compile together. A thing
   * without any is stone. It sets the passes of the scanned rocks, and throws its
   * shadow with them. */
  passes?: ObjectPasses | readonly ObjectPasses[]
  /** For passes that take long to compile. A live scene keeps its old picture until then. */
  look?: Look
  /** It stands behind everything else, so a camera draws it last, right before the sky. */
  far?: boolean
  /** The prop that it stands in for. The props leave out one a frame, so only
   * one object of a scene can do this. */
  replaces?: string

  /** Whether these settings ask for it. */
  grows(s: Settings): boolean
  /** Whether it waits in memory while they don't, since an LFO will bring it back. */
  keeps?(s: Settings): boolean
  /** Whether it throws any shade. It does unless this says no. */
  casts?(s: Settings): boolean
  /** Whether its shadow moves by itself. */
  moves?(s: Settings): boolean

  create(parts: ObjectParts): T
  /** Bring it up to date. False if there is nothing to draw. It grows from the
   * first frame that asks for it, also while its passes still compile. */
  plant(object: T, ground: Ground): boolean
  /** Group 0 of the scene is set, and its pass if it has only one. */
  draw(object: T, pass: GPURenderPassEncoder, view: ObjectView): void
  /** Its clear passes, over the sky. A capture leaves them out. */
  drawClear?(object: T, pass: GPURenderPassEncoder, view: ObjectView): void
  /** Only an object with a pass for the sun needs this. */
  drawSun?(object: T, pass: GPURenderPassEncoder, p: Pipelines): void
}
