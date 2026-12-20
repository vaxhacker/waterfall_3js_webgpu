import {monitor} from './monitor'
import { fixtures } from '../sim/lighting'
import { vectorCount } from '../sim/idle'
import type { Settings } from '../sim/settings'
import { toaster, bread } from './breakfast'
import { mill, pavilion, saucer, tower, study } from './web-worlds'
import { macaw } from './macaw'

type Geometry = { generate: (level: number) => Float32Array } | { vertices: number }

export type SceneProp = {
  id: string
  module: 'landscape' | 'cascade' | 'saver' | 'archive'
  meshLevel?: (s: Settings, birdLevel: number) => number
  vertex: string
  fragment: string
  transparent?: boolean
  submerged?: boolean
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

function line(id: string, segments: number, instances: SceneProp['instances']): SceneProp {
  return {
    id,
    module: 'saver',
    vertex: id + 'VS',
    fragment: 'traceFS',
    transparent: true,
    instances,
    geometry: { vertices: 6 * segments },
  }
}

// Order is also draw order. Opaque props write depth before emissive particles.
const propCatalog: readonly SceneProp[] = [
  {
    id:'fluorescent',
    module:'cascade',
    vertex:'practicalVS',
    fragment:'practicalFS',
    instances: (s) => fixtures.some(id=>s[`${id}Bar`]>0&&s[`${id}Housing`]>0) ? 3:0,
    geometry:{vertices:7*12*6},
  },
  {
    id: 'macaw',
    module: 'landscape',
    vertex: 'birdVS',
    fragment: 'birdFS',
    instances: (s) => s.birds,
    meshLevel: (_s, level) => level,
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
    submerged: true,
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
    id:'monitor',
    module: 'saver',
    vertex:'monitorVS',
    fragment:'monitorFS',
    instances:(s)=>Math.round(s.crtCount),
    geometry:{generate:monitor},
  },
  {
    id: 'checkerball',
    module: 'saver',
    vertex: 'checkerVS',
    fragment: 'checkerFS',
    instances: (s) => (s.checkerBall > 0 ? 1 : 0),
    geometry: { vertices: 64 * 32 * 6 },
  },
  {
    id: 'skyline',
    module: 'saver',
    vertex: 'skylineVS',
    fragment: 'skylineFS',
    instances: (s) => (s.saverCity > 0 ? 3 * 22 : 0),
    geometry: { vertices: 36 * 4 },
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
    id: 'shoal',
    module: 'saver',
    vertex: 'shoalVS',
    fragment: 'shoalFS',
    submerged: true,
    instances: (s) => (s.aquarium > 0 ? 3 * Math.round(s.tankShoals) : 0),
    geometry: { vertices: 6 * 20 * (20 + 5 * 3) },
  },
  {
    id: 'aerator',
    module: 'saver',
    vertex: 'aeratorVS',
    fragment: 'aeratorFS',
    transparent: true,
    submerged: true,
    instances: (s) => (s.aquarium > 0 && s.tankBubbles > 0 ? 18 * Math.round(s.tankShoals) : 0),
    geometry: { vertices: 6 },
  },
  line('hyper', 1, vectorCount),
  line('star', 1, (s) => (s.saverStars > 0 ? 960 : 0)),
  line('ring', 112, (s) => (s.lattice > 0 ? Math.round(s.tunnelDepth) : 0)),
  line('spoke', 48, (s) => (s.lattice > 0 ? Math.round(s.tunnelSides) : 0)),
  line('ribbon', 192, (s) => (s.ribbons > 0 ? Math.round(s.ribbonBands) : 0)),
  line('rose', 384, (s) => (s.saverRose > 0 ? 7 : 0)),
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

// The checkered ball shares a pipeline module with the retro effects but
// belongs to the physics world. Its collisions and reflection stay intact.
export const sceneProps: readonly SceneProp[] = propCatalog.map((prop) =>
  prop.module === 'saver' && prop.id !== 'checkerball'
    ? { ...prop, instances: (s: Settings) => s.saverBypass ? 0 : prop.instances(s) }
    : prop,
)

export class PropPass {
  private readonly meshes = new Map<string, GPUBuffer>()
  constructor(
    private readonly pipeline: (prop: SceneProp) => GPURenderPipeline,
    private readonly upload: (vertices: Float32Array) => GPUBuffer,
    private readonly catalog = sceneProps,
  ) {}
  private mesh(item: SceneProp, level: number) {
    const geometry = item.geometry
    if ('vertices' in geometry) return geometry.vertices
    const key = `${item.id}:${level}`
    let mesh = this.meshes.get(key)
    if (!mesh) {
      const vertices = geometry.generate(level)
      if (!vertices.length || vertices.length % 24 !== 0)
        throw Error('Invalid triangle data for ' + item.id)
      mesh = this.upload(vertices)
      this.meshes.set(key, mesh)
    }
    return mesh
  }
  warm(settings: Settings, level: number, compile: (item: SceneProp) => void) {
    for (const item of this.catalog) {
      if (item.instances(settings) <= 0) continue
      compile(item)
      this.mesh(item, item.meshLevel?.(settings, level) ?? 0)
    }
  }
  draw(pass: GPURenderPassEncoder, settings: Settings, level: number, mirror = false, variant?: import('./coverage').Variant) {
    for (const item of this.catalog) {
      if (mirror && item.submerged) continue
      const count = item.instances(settings)
      if (count <= 0) continue
      const pipeline = this.pipeline(item)
      pass.setPipeline(variant ? variant(pipeline) : pipeline)
      const mesh = this.mesh(item, item.meshLevel?.(settings,level) ?? 0)
      if (typeof mesh === 'number') pass.draw(mesh, count)
      else {
        pass.setVertexBuffer(0, mesh)
        pass.draw(mesh.size / 32, count)
      }
    }
  }
  destroy() {
    for (const mesh of this.meshes.values()) mesh.destroy()
    this.meshes.clear()
  }
}
