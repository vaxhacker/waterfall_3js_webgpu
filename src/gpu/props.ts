import type { Settings } from '../sim/settings'
import { toaster, bread } from './breakfast'
import { mill, pavilion, saucer, tower, study } from './web-worlds'
import { macaw } from './macaw'

type Geometry = { generate: (level: number) => Float32Array } | { vertices: number }

export type SceneProp = {
  id: string
  module: 'landscape' | 'cascade' | 'saver' | 'archive'
  vertex: string
  fragment: string
  transparent?: boolean
  instances: (s: Settings) => number
  geometry: Geometry
}

function archive(id: string, generate: () => Float32Array, instances: SceneProp['instances']): SceneProp {
  return {
    id,
    module: 'archive',
    vertex: 'archiveVS',
    fragment: 'archiveFS',
    instances,
    geometry: { generate },
  }
}

// Order is also draw order. Opaque props write depth before emissive particles.
export const sceneProps: readonly SceneProp[] = [
  {
    id: 'macaw',
    module: 'landscape',
    vertex: 'birdVS',
    fragment: 'birdFS',
    instances: (s) => s.birds,
    geometry: { generate: macaw },
  },
  {
    id: 'bat',
    module: 'cascade',
    vertex: 'batVS',
    fragment: 'batFS',
    instances: (s) => s.bats,
    geometry: { vertices: 3 * 144 },
  },
  {
    id: 'evergreen',
    module: 'cascade',
    vertex: 'pineVS',
    fragment: 'pineFS',
    instances: (s) => (s.foliage ? Math.max(0, Math.min(16 - s.palms, s.pines)) : 0),
    geometry: { vertices: 6 * (8 * 8 + 8 * 84) },
  },
  {
    id: 'grove',
    module: 'cascade',
    vertex: 'floraVS',
    fragment: 'floraFS',
    instances: (s) => (s.palmFronds + 1) * s.palms + s.fungi + s.tendrils,
    geometry: { vertices: 6 * 20 * 10 },
  },
  {
    id: 'reef',
    module: 'cascade',
    vertex: 'marineVS',
    fragment: 'marineFS',
    instances: (s) => s.fish + s.rays + s.jellies,
    geometry: { vertices: 6 * 16 * 18 },
  },
  archive('pavilion', pavilion, (s) => +(s.vrTemple > 0)),
  archive('mill', mill, (s) => +(s.vrMill > 0)),
  archive('saucer', saucer, (s) => Math.round(s.vrShips)),
  archive('tower', tower, (s) => Math.round(s.vrTowers) * 2),
  archive('study', study, (s) => +(s.vrShapes > 0)),
  {
    id: 'checkerball',
    module: 'saver',
    vertex: 'checkerVS',
    fragment: 'checkerFS',
    instances: (s) => (s.checkerBall > 0 ? 1 : 0),
    geometry: { vertices: 64 * 32 * 6 },
  },
  {
    id: 'toaster',
    module: 'saver',
    vertex: 'breakfastVS',
    fragment: 'breakfastFS',
    instances: (s) => s.toasters,
    geometry: { generate: toaster },
  },
  {
    id: 'toast',
    module: 'saver',
    vertex: 'breakfastVS',
    fragment: 'breakfastFS',
    instances: (s) => s.toastSlices,
    geometry: { generate: bread },
  },
  {
    id: 'spore',
    module: 'cascade',
    vertex: 'sporeVS',
    fragment: 'sporeFS',
    transparent: true,
    instances: (s) => s.spores * 6,
    geometry: { vertices: 6 },
  },
]

export class PropPass {
  private readonly meshes = new Map<string, GPUBuffer>()
  constructor(
    private readonly pipeline: (prop: SceneProp) => GPURenderPipeline,
    private readonly upload: (vertices: Float32Array) => GPUBuffer,
    private readonly catalog = sceneProps,
  ) {}
  draw(pass: GPURenderPassEncoder, settings: Settings, level: number, mirror = false) {
    for (const item of this.catalog) {
      if (mirror && item.id === 'reef') continue
      const count = item.instances(settings)
      if (count <= 0) continue
      pass.setPipeline(this.pipeline(item))
      const geometry = item.geometry
      if ('vertices' in geometry) {
        pass.draw(geometry.vertices, count)
        continue
      }
      const key = `${item.id}:${item.id === 'macaw' ? level : 0}`
      let mesh = this.meshes.get(key)
      if (!mesh) {
        const vertices = geometry.generate(level)
        if (!vertices.length || vertices.length % 24 !== 0)
          throw Error('Invalid triangle data for ' + item.id)
        mesh = this.upload(vertices)
        this.meshes.set(key, mesh)
      }
      pass.setVertexBuffer(0, mesh)
      pass.draw(mesh.size / 32, count)
    }
  }
  destroy() {
    for (const mesh of this.meshes.values()) mesh.destroy()
    this.meshes.clear()
  }
}
