import { copySettings } from '../sim/frames'
import { slideShape } from '../sim/rock-slide'
import type { Settings } from '../sim/settings'
import type { Terrain } from '../sim/terrain'
import { hasMangroves, hasTreeRoots, rootedPalms, treeRoots } from '../sim/tree-roots'
import type { SceneProp } from './props'
import { allocateTogether } from './resources'
import { growTrees, type TreeMesh } from './tree-roots'

/** One draw for every mangrove and palm root in a scene. It is compiled and
 * built only when a scene uses it, from that scene's own ground. */
export const treeRootProp: SceneProp = {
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

export class TreeRootDraw {
  private key: string | undefined = ''
  private place = ''
  private growth: Generator<void, TreeMesh | undefined, void> | undefined
  private buffers: { vertices: GPUBuffer; indices: GPUBuffer; count: number } | undefined
  /** Changes with the mesh, so the sun redraws its shadow. */
  revision = 0
  constructor(private readonly upload: (data: Float32Array | Uint32Array) => GPUBuffer) {}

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
        vertices: group.add(this.upload(mesh.vertices)),
        indices: group.add(this.upload(mesh.indices)),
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
  draw(pass: GPURenderPassEncoder, pipeline: () => GPURenderPipeline) {
    if (!this.buffers) return
    pass.setPipeline(pipeline())
    pass.setVertexBuffer(0, this.buffers.vertices)
    pass.setIndexBuffer(this.buffers.indices, 'uint32')
    pass.drawIndexed(this.buffers.count)
  }
  private release() {
    this.buffers?.vertices.destroy()
    this.buffers?.indices.destroy()
    this.buffers = undefined
  }
  destroy() {
    this.release()
    this.growth = undefined
    this.stale = false
    this.key = ''
  }
}
