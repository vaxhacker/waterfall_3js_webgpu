/**
 * The list of things that stand in a scene with buffers of their own, and what
 * the renderer does with all of them: grow, draw, shade and let go. Each one is
 * described in a file of its own, in the shape of scene-object.ts.
 */
import type { Settings } from '../../simulation/settings/settings'
import { iceConeObject } from '../water/ice/ice-cone-object'
import { iceFrontObject } from '../water/ice/ice-front-object'
import type { Look } from './looks'
import { palmGroveObject } from '../plants/palms/palm-grove-object'
import { placedRockObject } from '../land/rocks/placed-rock-object'
import { poppyObject } from '../plants/poppies/poppy-object'
import type { ObjectParts, ObjectPasses, ObjectView, SceneObject, Standing } from './scene-object'
import { treeRootObject } from '../plants/tree-roots/tree-root-object'

/** In the order in which the sun and the captures draw them. */
export const sceneObjects: readonly SceneObject[] = [
  placedRockObject,
  treeRootObject,
  iceConeObject,
  iceFrontObject,
  poppyObject,
  palmGroveObject,
]

/** The same, for the camera and its mirror. What hides most goes first, so that
 * the rest is not painted in vain. What stands far away comes later still. */
export const cameraOrder: readonly SceneObject[] = [
  placedRockObject,
  treeRootObject,
  iceConeObject,
  palmGroveObject,
  poppyObject,
  iceFrontObject,
]

/** Whether a shadow moves by itself, so that the sun has to keep up with it. */
export function objectsMove(s: Settings) {
  for (const kind of sceneObjects) if (kind.moves?.(s)) return true
  return false
}

/** Every pass of a kind, however many it has. */
export function passesOf({ passes }: SceneObject): readonly ObjectPasses[] {
  if (!passes) return []
  return 'vertex' in passes ? [passes] : passes
}

/** One kind of object, in the scene of one renderer. */
class Slot {
  readonly passes: readonly ObjectPasses[]
  /** The pass that is set for it. Of several, it sets each itself. */
  readonly only: ObjectPasses | undefined
  /** Whether the map of the sun can show it. Stone always can. */
  readonly shades: boolean
  /** What it owns, from the first frame that asks for it. */
  owned: Standing | undefined = undefined
  /** The same, if this frame draws it. */
  drawn: Standing | undefined = undefined
  /** Which shadow of it the sun has seen. Nothing if it throws none. */
  shade: number | undefined = undefined
  sunGroup: GPUBindGroup | undefined = undefined
  constructor(readonly kind: SceneObject) {
    this.passes = passesOf(kind)
    this.only = this.passes.length === 1 ? this.passes[0] : undefined
    this.shades = !this.passes.length || this.passes.some(({ sun }) => sun)
  }
}

/** The objects of one renderer. */
export class SceneObjects {
  private readonly slots = sceneObjects.map((kind) => new Slot(kind))
  private readonly cameraSlots = cameraOrder.flatMap((kind) =>
    this.slots.filter((slot) => slot.kind === kind),
  )
  private readonly nearSlots = this.cameraSlots.filter(({ kind }) => !kind.far)
  private readonly farSlots = this.cameraSlots.filter(({ kind }) => kind.far)
  private readonly clearSlots = this.cameraSlots.filter(({ kind }) => kind.drawClear)
  private ownSun: GPUBindGroup | undefined
  /** Changes whenever the shadow of any object would. */
  revision = 0

  /** `frame` is what the objects are told. The renderer fills it in again for
   * every frame and every pass, so that none of them makes a new one.
   * `sunInputs` are the first three that every shader has: its numbers, the
   * noise and how to read it. */
  constructor(
    private readonly parts: ObjectParts,
    readonly frame: ObjectView,
    private readonly sunInputs: readonly GPUBindingResource[],
  ) {}

  /** Make, grow and let go, until all stand as these settings ask. `shows`
   * says whether the passes of a look are there. */
  plant(shows: (look: Look, on: boolean, kind: string) => boolean) {
    const { frame, parts } = this
    const { s } = frame
    for (const slot of this.slots) {
      const { kind } = slot
      const asked = kind.grows(s)
      if (asked) slot.owned ??= kind.create(parts)
      else if (slot.owned && !kind.keeps?.(s)) {
        slot.owned.destroy()
        slot.owned = undefined
      }
      const object = asked ? slot.owned : undefined
      const grown = !!object && kind.plant(object, frame)
      const seen = kind.look ? shows(kind.look, grown, slot.shades ? `${s.shadows}` : '') : grown
      slot.drawn = seen ? object : undefined
      const shade =
        !slot.drawn || !slot.shades || kind.casts?.(s) === false ? undefined : slot.drawn.revision
      if (shade !== slot.shade) {
        slot.shade = shade
        this.revision++
      }
    }
  }

  /** Something needs more frames to catch up with the settings. */
  get growing() {
    for (const { owned } of this.slots) if (owned?.growing) return true
    return false
  }

  /** The prop that an object stands in for in this frame. */
  get replaced() {
    for (const { drawn, kind } of this.slots) if (drawn && kind.replaces) return kind.replaces
    return undefined
  }

  /** What one of them owns, if this frame draws it. */
  drawn<T extends Standing>(kind: SceneObject<T>) {
    for (const slot of this.slots) if (slot.kind === kind) return slot.drawn as T | undefined
    return undefined
  }

  /** The stone, for the camera that `frame` describes. */
  drawStone(pass: GPURenderPassEncoder) {
    const { frame } = this
    for (const { drawn, kind, passes } of this.slots)
      if (drawn && !passes.length) kind.draw(drawn, pass, frame)
  }
  /** All that has passes of its own, for the same camera. A capture gets the
   * far ones along with the rest. */
  draw(pass: GPURenderPassEncoder) {
    this.drawSlots(pass, this.frame.from === 'capture' ? this.slots : this.nearSlots)
  }
  /** What stands behind all of the scene, right before the sky. */
  drawFar(pass: GPURenderPassEncoder) {
    this.drawSlots(pass, this.farSlots)
  }
  /** What the sky shows through. */
  drawClear(pass: GPURenderPassEncoder) {
    for (const { drawn, kind } of this.clearSlots)
      if (drawn) kind.drawClear?.(drawn, pass, this.frame)
  }
  private drawSlots(pass: GPURenderPassEncoder, slots: readonly Slot[]) {
    const { frame } = this
    for (const { drawn, kind, passes, only } of slots) {
      if (!drawn || !passes.length) continue
      if (only) pass.setPipeline(frame.variant(frame.p.object(only)))
      kind.draw(drawn, pass, frame)
    }
  }

  /** The shadows of all that has passes of its own. */
  drawSun(pass: GPURenderPassEncoder) {
    const { p } = this.parts
    for (const slot of this.slots) {
      const { drawn, kind, passes, shade, only } = slot
      const first = passes[0]
      if (!drawn || !first || shade === undefined) continue
      slot.sunGroup ??= this.sunGroup(first)
      if (only) pass.setPipeline(p.objectSun(only))
      pass.setBindGroup(0, slot.sunGroup)
      kind.drawSun?.(drawn, pass, p)
    }
  }
  /** The shadows of the stone, with group 0 of the scanned rocks. The renderer
   * keeps them while nothing but plants move. */
  drawStoneSun(pass: GPURenderPassEncoder) {
    for (const { drawn, kind, passes } of this.slots)
      if (drawn && !passes.length) kind.drawSun?.(drawn, pass, this.parts.p)
  }
  private sunGroup(passes: ObjectPasses) {
    // The shaders of the landscape read nothing but the numbers.
    if (passes.files) return this.sunView
    return this.group(
      this.parts.p.objectSun(passes).getBindGroupLayout(0),
      this.sunInputs.slice(0, 1),
    )
  }
  /** What the sun gives to all shaders that are not part of the landscape. */
  get sunView() {
    this.ownSun ??= this.group(this.parts.p.sunFrame, this.sunInputs)
    return this.ownSun
  }
  private group(layout: GPUBindGroupLayout, resources: readonly GPUBindingResource[]) {
    const entries = resources.map((resource, binding) => ({ resource, binding }))
    return this.parts.device.createBindGroup({ layout, entries })
  }

  restart() {
    for (const { owned } of this.slots) owned?.restart?.()
  }

  destroy() {
    for (const { owned } of this.slots) owned?.destroy()
  }
}
