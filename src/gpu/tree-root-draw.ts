import { copySettings } from '@waterfallsim/studio/scene/frames'
import { slideShape } from '@waterfallsim/studio/scene/rock-slide'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Terrain } from '@waterfallsim/studio/scene/terrain'
import { hasMangroves, hasTreeRoots, rootedPalms, treeRoots } from '@waterfallsim/studio/scene/tree-roots'
import type { Variant } from '@waterfallsim/studio/graphics/coverage'
import type { CoatPlant } from '@waterfallsim/studio/graphics/moss-coat'
import type { ScenePipelines } from '@waterfallsim/studio/graphics/pipelines'
import type { SceneProp } from '@waterfallsim/studio/graphics/props'
import { allocateTogether } from '@waterfallsim/studio/graphics/resources'
import { type BindingContext, bindGroup } from '@waterfallsim/studio/graphics/scene-bindings'
import { growTrees, type TreeMesh } from '@waterfallsim/studio/graphics/tree-roots'

/** One draw for every mangrove and palm root in a scene. It is compiled and
 * built only when a scene uses it, from that scene's own ground. */
const surface: SceneProp = {
  id: 'tree-roots',
  module: 'landscape',
  vertex: 'treeVS',
  fragment: 'treeFS',
  instances: s => +hasTreeRoots(s),
  geometry: {
    generate: () => {
      throw Error('Tree roots need a landscape.')
    },
  },
}

const passes = { surface, shadow: 'treeShadow' } as const

/** Hints and drawing use the same passes. Asking about a scene builds no mesh. */
export function treeRootPasses(s: Settings) {
  return hasTreeRoots(s) ? passes : undefined
}

interface RootMesh {
  vertices: GPUBuffer
  indices: GPUBuffer
  count: number
}

function drawMesh(pass: GPURenderPassEncoder, pipeline: GPURenderPipeline, mesh: RootMesh) {
  pass.setPipeline(pipeline)
  pass.setVertexBuffer(0, mesh.vertices)
  pass.setIndexBuffer(mesh.indices, 'uint32')
  pass.drawIndexed(mesh.count)
}

export class TreeRootDraw {
  private sun: GPUBindGroup | undefined
  private key: string | undefined = ''
  private place = ''
  private growth: Generator<void, TreeMesh | undefined, void> | undefined
  private buffers: RootMesh | undefined
  /** Changes with the mesh, so the sun redraws its shadow. */
  revision = 0
  constructor(
    private readonly upload: (data: Float32Array | Uint32Array, usage: GPUBufferUsageFlags) => GPUBuffer,
  ) {}

  /** A new scene grows its trees before its first frame. While a setting
   * moves, the old trees stay up and the new ones grow one per frame. A
   * saved picture asks for the current trees at once. */
  update(s: Settings, terrain: Terrain, area: string, palms: Float32Array, level: number, finish = false) {
    const on = hasTreeRoots(s)
    const place = on ? area + '/' + level : ''
    const key = on
      ? [
          place,
          slideShape(s),
          hasMangroves(s),
          rootedPalms(s),
          s.palmGirth,
          s.palmTaper,
          s.palmLean,
          s.palmCurve,
          s.palmHeight,
          ...Object.keys(treeRoots.defaults).map(k => s[k as keyof typeof treeRoots.defaults]),
        ].join('/')
      : ''
    const live = !finish && !!this.buffers && place === this.place
    // Finish the trees under way before starting on a newer setting, so a
    // long drag still shows its progress.
    if (key !== this.key && !(live && this.growth)) {
      this.key = key
      this.place = place
      this.growth = key ? growTrees(copySettings(s), terrain, palms.slice(), level) : undefined
      if (!key) this.replace(undefined)
    }
    if (!this.growth) {
      // A drag can return to the mesh we just finished before the next frame.
      this.stale = false
      return
    }
    let step = this.growth.next()
    while (!live && !step.done) step = this.growth.next()
    if (!step.done) return
    this.growth = undefined
    try {
      this.replace(step.value)
    } catch (error) {
      // The generator is exhausted but the old mesh is still on screen.
      // Rebuild for the next requested key, even if roots are switched off.
      this.key = undefined
      this.stale = true
      throw error
    }
    // The setting may have moved on meanwhile. Another frame picks it up.
    this.stale = key !== this.key
  }
  private stale = false
  /** More frames are needed to show the current settings. */
  get growing() {
    return !!this.growth || this.stale
  }
  private replace(mesh: TreeMesh | undefined) {
    const next =
      mesh &&
      allocateTogether(group => ({
        vertices: group.add(this.upload(mesh.vertices, GPUBufferUsage.STORAGE | GPUBufferUsage.VERTEX)),
        indices: group.add(this.upload(mesh.indices, GPUBufferUsage.STORAGE | GPUBufferUsage.INDEX)),
        count: mesh.indices.length,
      }))
    this.release()
    this.buffers = next
    this.revision++
    this.stale = false
  }
  /** The mesh, for what grows on it. */
  get mesh() {
    return this.buffers
  }
  get active() {
    return !!this.buffers
  }
  /** The camera and mirror can request coverage. A probe uses the plain surface. */
  draw(pass: GPURenderPassEncoder, p: ScenePipelines, variant: Variant) {
    if (this.buffers) drawMesh(pass, variant(p.prop(surface)), this.buffers)
  }
  drawCoat(pass: GPURenderPassEncoder, p: ScenePipelines, plant: CoatPlant, variant: Variant) {
    if (this.buffers) drawMesh(pass, variant(p.coat(plant, 'Root')), this.buffers)
  }
  drawShadow(pass: GPURenderPassEncoder, context: Pick<BindingContext, 'device' | 'p' | 'uniforms'>) {
    if (!this.buffers) return
    const pipeline = context.p[passes.shadow]
    this.sun ??= bindGroup(context.device, pipeline.getBindGroupLayout(0), [{ buffer: context.uniforms[0] }])
    pass.setBindGroup(0, this.sun)
    drawMesh(pass, pipeline, this.buffers)
  }
  private release() {
    this.buffers?.vertices.destroy()
    this.buffers?.indices.destroy()
    this.buffers = undefined
  }
  destroy() {
    this.release()
    this.sun = undefined
    this.growth = undefined
    this.stale = false
    this.key = ''
  }
}
