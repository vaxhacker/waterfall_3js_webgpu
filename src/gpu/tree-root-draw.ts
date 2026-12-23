import type { Settings } from '../sim/settings'
import type { Terrain } from '../sim/terrain'
import { hasMangroves, hasTreeRoots, treeRoots } from '../sim/tree-roots'
import type { SceneProp } from './props'
import { treeRootMesh } from './tree-roots'

/** One draw for every mangrove and palm root in a scene. It is compiled and
 * built only when a scene uses it, from that scene's own ground. */
export const treeRootProp: SceneProp = {
  id: 'tree-roots',
  module: 'landscape',
  vertex: 'treeVS',
  fragment: 'treeFS',
  instances: (s) => +hasTreeRoots(s),
  geometry: { generate: () => { throw Error('Tree roots need a landscape.') } },
}

export class TreeRootDraw {
  private key = ''
  private buffers: { vertices: GPUBuffer; indices: GPUBuffer; count: number } | undefined
  /** Changes with the mesh, so the sun redraws its shadow. */
  revision = 0
  constructor(private readonly upload: (data: Float32Array | Uint32Array) => GPUBuffer) {}

  update(s: Settings, terrain: Terrain, area: string, palms: Float32Array, level: number) {
    const key = hasTreeRoots(s)
      ? [area, level, hasMangroves(s), s.palmRoots && s.palms, s.palmGirth, s.palmTaper, s.palmLean, s.palmCurve, s.palmHeight,
          ...Object.keys(treeRoots.defaults).map((k) => s[k as keyof typeof treeRoots.defaults])].join('/')
      : ''
    if (key === this.key) return
    this.release()
    this.key = key
    this.revision++
    const mesh = key ? treeRootMesh(s, terrain, palms, level) : undefined
    if (!mesh) return
    this.buffers = {
      vertices: this.upload(mesh.vertices), indices: this.upload(mesh.indices), count: mesh.indices.length,
    }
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
    this.key = ''
  }
}
