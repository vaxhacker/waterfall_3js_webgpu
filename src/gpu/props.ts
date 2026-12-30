import type { Simulation } from '@waterfallsim/studio/scene/dynamics'
import { vectorCount } from '@waterfallsim/studio/scene/idle'
import { fixtures } from '@waterfallsim/studio/scene/lighting'
import { plumageLevels, type Settings } from '@waterfallsim/studio/scene/settings'
import { stationRoof } from '@waterfallsim/studio/scene/station'
import { bread, toaster } from '@waterfallsim/studio/graphics/breakfast'
import { frog } from '@waterfallsim/studio/graphics/frog'
import { macaw } from '@waterfallsim/studio/graphics/macaw'
import { monitor } from '@waterfallsim/studio/graphics/monitor'
import { blossomGrid, padGrid, pondDetail } from '@waterfallsim/studio/graphics/pond'
import { allocateTogether } from '@waterfallsim/studio/graphics/resources'
import { roofAccess, roofWorker } from '@waterfallsim/studio/graphics/roof-shift'
import { shroomIndices } from '@waterfallsim/studio/graphics/shroom-grid'
import { stationConductors } from '@waterfallsim/studio/graphics/station'
import { mill, pavilion, saucer, study, tower } from '@waterfallsim/studio/graphics/web-worlds'

export function birdPlumage(s: Settings, miniature: boolean, photo = false) {
  // Each silhouette on Low still has the articulated Hi-fi beak and flight
  // feathers. Keep the selected plumage for stills and the other two tiers.
  const compact = miniature || (!photo && s.quality === 'Low')
  return Math.min(compact ? 1 : 2, plumageLevels.indexOf(s.birdDetail))
}

// A grid can derive positions from the vertex index alone. Generated
// meshes can either be expanded triangles or retain their index list.
type IndexedMesh = { vertices?: Float32Array; indices: Uint32Array }
type Geometry =
  | { generate: (level: number) => Float32Array | Required<IndexedMesh> }
  | { indices: (level: number) => Uint32Array }
  | { vertices: number | ((s: Settings) => number) }

export type SceneProp = {
  id: string
  module: 'landscape' | 'cascade' | 'saver' | 'archive' | 'pond'
  meshLevel?: (s: Settings, birdLevel: number) => number
  vertex: string
  fragment: string
  transparent?: boolean
  submerged?: boolean
  instances: (s: Settings, sim?: Simulation) => number
  geometry: Geometry
}

function archive(
  id: string,
  generate: (edition: number) => Float32Array,
  form: keyof Settings,
  instances: SceneProp['instances'],
): SceneProp {
  return {
    id,
    module: 'archive',
    meshLevel: s => Math.round(Number(s[form])),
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

/** Corners of one animal of the pool. */
export const seaCorners = 6 * 16 * 18

// Order is also draw order. Opaque props write depth before emissive particles.
const propCatalog: readonly SceneProp[] = [
  {
    id: 'fluorescent',
    module: 'cascade',
    vertex: 'practicalVS',
    fragment: 'practicalFS',
    instances: s => (fixtures.some(id => s[`${id}Bar`] > 0 && s[`${id}Housing`] > 0) ? 3 : 0),
    geometry: { vertices: 7 * 12 * 6 },
  },
  {
    id: 'roof-access',
    module: 'landscape',
    vertex: 'shiftVS',
    fragment: 'shiftFS',
    instances: s => (s.roofWorkers && stationRoof(s) ? 1 : 0),
    geometry: { generate: roofAccess },
  },
  {
    id: 'roof-workers',
    module: 'landscape',
    vertex: 'shiftVS',
    fragment: 'shiftFS',
    instances: (s, sim) =>
      s.roofWorkers && stationRoof(s) && (!sim || sim.roofAge < 13) ? Math.round(s.roofWorkers) : 0,
    geometry: { generate: roofWorker },
  },
  {
    id: 'macaw',
    module: 'landscape',
    vertex: 'birdVS',
    fragment: 'birdFS',
    instances: s => s.birds,
    meshLevel: (_s, level) => level,
    geometry: { generate: macaw },
  },
  {
    id: 'bat',
    module: 'cascade',
    vertex: 'batVS',
    fragment: 'batFS',
    instances: s => s.bats,
    geometry: { vertices: 3 * 144 },
  },
  {
    id: 'evergreen',
    module: 'cascade',
    vertex: 'pineVS',
    fragment: 'pineFS',
    instances: s => (s.foliage ? Math.max(0, Math.min(16 - s.palms, s.pines)) : 0),
    geometry: { vertices: 6 * (8 * 8 + 8 * 84) },
  },
  {
    id: 'palms',
    module: 'cascade',
    vertex: 'palmVS',
    fragment: 'palmFS',
    instances: s => s.palms,
    // A trunk, then a midrib and pairs of leaflets for every frond.
    geometry: { vertices: s => 1152 + Math.floor(s.palmFronds) * (144 + 24 * Math.floor(s.palmRibs)) },
  },
  {
    id: 'grove',
    module: 'cascade',
    vertex: 'floraVS',
    fragment: 'floraFS',
    instances: s => s.fungi + s.tendrils,
    meshLevel: pondDetail,
    geometry: {
      indices: level =>
        shroomIndices(level === 3 ? 'grove' : level === 2 ? 'ultra' : level === 1 ? 'high' : 'low'),
    },
  },
  {
    id: 'lilies',
    module: 'pond',
    vertex: 'padVS',
    fragment: 'padFS',
    instances: s => (s.hardFloor ? 0 : Math.round(s.lilyPads)),
    meshLevel: pondDetail,
    geometry: { indices: padGrid },
  },
  {
    id: 'blossoms',
    module: 'pond',
    vertex: 'blossomVS',
    fragment: 'blossomFS',
    instances: s => (s.hardFloor ? 0 : Math.round(s.lilyBlooms)),
    meshLevel: pondDetail,
    geometry: { indices: blossomGrid },
  },
  {
    id: 'frogs',
    module: 'pond',
    vertex: 'frogVS',
    fragment: 'frogFS',
    instances: s => (s.hardFloor ? 0 : Math.round(s.frogs)),
    meshLevel: pondDetail,
    geometry: { generate: frog },
  },
  {
    id: 'reef',
    submerged: true,
    module: 'cascade',
    vertex: 'marineVS',
    fragment: 'marineFS',
    instances: s => s.fish + s.rays + s.jellies,
    geometry: { vertices: seaCorners },
  },
  archive('pavilion', pavilion, 'vrTempleForm', s => +(s.vrTemple > 0)),
  archive('mill', mill, 'vrMillForm', s => +(s.vrMill > 0)),
  archive('saucer', saucer, 'vrShipForm', s => Math.round(s.vrShips)),
  archive('tower', tower, 'vrTowerForm', s => Math.round(s.vrTowers) * 2),
  archive('study', study, 'vrStudyForm', s => +(s.vrShapes > 0)),
  {
    id: 'monitor',
    module: 'saver',
    vertex: 'monitorVS',
    fragment: 'monitorFS',
    instances: s => Math.round(s.crtCount),
    geometry: { generate: monitor },
  },
  {
    id: 'checkerball',
    module: 'saver',
    vertex: 'checkerVS',
    fragment: 'checkerFS',
    instances: s => (s.checkerBall > 0 ? 1 : 0),
    geometry: { vertices: 64 * 32 * 6 },
  },
  {
    id: 'skyline',
    module: 'saver',
    vertex: 'skylineVS',
    fragment: 'skylineFS',
    instances: s => (s.saverCity > 0 ? 3 * 22 : 0),
    geometry: { vertices: 36 * 4 },
  },
  {
    id: 'toaster',
    module: 'saver',
    vertex: 'breakfastVS',
    fragment: 'breakfastFS',
    instances: s => s.toasters,
    geometry: { generate: toaster },
  },
  {
    id: 'toast',
    module: 'saver',
    vertex: 'breakfastVS',
    fragment: 'breakfastFS',
    instances: s => s.toastSlices,
    geometry: { generate: bread },
  },
  {
    id: 'shoal',
    module: 'saver',
    vertex: 'shoalVS',
    fragment: 'shoalFS',
    submerged: true,
    instances: s => (s.aquarium > 0 ? 3 * Math.round(s.tankShoals) : 0),
    geometry: { vertices: 6 * 20 * (20 + 5 * 3) },
  },
  {
    id: 'switchgear',
    module: 'landscape',
    vertex: 'conductorVS',
    fragment: 'conductorFS',
    transparent: true,
    instances: s => (stationRoof(s) ? 1 : 0),
    geometry: { generate: stationConductors },
  },
  {
    id: 'aerator',
    module: 'saver',
    vertex: 'aeratorVS',
    fragment: 'aeratorFS',
    transparent: true,
    submerged: true,
    instances: s => (s.aquarium > 0 && s.tankBubbles > 0 ? 18 * Math.round(s.tankShoals) : 0),
    geometry: { vertices: 6 },
  },
  line('hyper', 1, vectorCount),
  line('star', 1, s => (s.saverStars > 0 ? 960 : 0)),
  line('ring', 112, s => (s.lattice > 0 ? Math.round(s.tunnelDepth) : 0)),
  line('spoke', 48, s => (s.lattice > 0 ? Math.round(s.tunnelSides) : 0)),
  line('ribbon', 192, s => (s.ribbons > 0 ? Math.round(s.ribbonBands) : 0)),
  line('rose', 384, s => (s.saverRose > 0 ? 7 : 0)),
  {
    id: 'spore',
    module: 'cascade',
    vertex: 'sporeVS',
    fragment: 'sporeFS',
    transparent: true,
    instances: s => s.spores * 6,
    geometry: { vertices: 6 },
  },
]

// The checkered ball shares a pipeline module with the retro effects but
// belongs to the physics world. Its collisions and reflection stay intact.
export const sceneProps: readonly SceneProp[] = propCatalog.map(prop =>
  prop.module === 'saver' && prop.id !== 'checkerball'
    ? { ...prop, instances: (s: Settings) => (s.saverBypass ? 0 : prop.instances(s)) }
    : prop,
)

const propNamed = (id: string) => sceneProps.find(prop => prop.id === id)!
export const pineProp = propNamed('evergreen')
/** The scene and the specimen window use the same trunk and bough layout. */
export function drawPines(pass: GPURenderPassEncoder, first: number, count: number, detail: number) {
  pass.draw(6 * (64 + 8 * 84 * detail), count, (detail - 1) * 16384, first)
}

/** The passes that a window with its own mushrooms borrows. */
export const mushroomProp = propNamed('grove'),
  sporeProp = propNamed('spore')
/** The pass that a window with its own tank borrows. */
export const seaProp = propNamed('reef')

interface PlantView {
  roots: Float32Array
  eye: { x: number; y: number; z: number }
  pixels: number
}

// Pines encode density in firstVertex. Fungi share the indexed SHROOMZ
// lattice. Both use firstInstance so their placement and species stay fixed.
function plantGrid(
  pass: GPURenderPassEncoder,
  s: Settings,
  view: PlantView,
  pine: boolean,
  count: number,
  drawGrove: (detail: number, start: number, count: number) => void,
) {
  const { roots, eye, pixels } = view
  const levelAt = (i: number) => {
    const site = pine ? s.palms + ((i + s.pineSeed) % Math.max(1, 16 - s.palms)) : 16 + (i % 16)
    const k = 4 * Math.floor(site)
    const h = pine ? s.pineHeight : s.fungusSize
    const distance = Math.hypot(eye.x - roots[k]!, eye.y - roots[k + 1]! - 0.5 * h, eye.z - roots[k + 2]!)
    const size = (h * pixels) / Math.max(0.15, distance)
    return pine ? (size > 420 ? 2 : 1) : size > 320 ? 3 : size > 85 ? 2 : 1
  }
  let first = 0,
    previous = 0
  for (let i = 0; i <= count; i++) {
    const level = i === count ? 0 : levelAt(i)
    if (level === previous) continue
    if (previous) {
      if (pine) drawPines(pass, first, i - first, previous)
      else drawGrove(previous, first, i - first)
    }
    first = i
    previous = level
  }
}

export class PropPass {
  private readonly meshes = new Map<
    string,
    { vertices: GPUBuffer | undefined; indices: GPUBuffer | undefined }
  >()
  constructor(
    private readonly pipeline: (prop: SceneProp) => GPURenderPipeline,
    private readonly upload: (data: Float32Array | Uint32Array) => GPUBuffer,
    private readonly catalog = sceneProps,
  ) {}
  private mesh(item: SceneProp, settings: Settings, level: number) {
    const geometry = item.geometry
    if ('vertices' in geometry)
      return typeof geometry.vertices === 'number' ? geometry.vertices : geometry.vertices(settings)
    const key = `${item.id}:${level}`
    let mesh = this.meshes.get(key)
    if (!mesh) {
      const shape: Float32Array | IndexedMesh =
        'generate' in geometry ? geometry.generate(level) : { indices: geometry.indices(level) }
      const vertices = shape instanceof Float32Array ? shape : shape.vertices
      const indices = shape instanceof Float32Array ? undefined : shape.indices
      const count = indices?.length ?? (vertices?.length ?? 0) / 8
      if (!count || count % 3 !== 0 || (vertices && vertices.length % 8 !== 0))
        throw Error(`Invalid triangle data for ${item.id}`)
      mesh = allocateTogether(group => ({
        vertices: vertices && group.add(this.upload(vertices)),
        indices: indices && group.add(this.upload(indices)),
      }))
      this.meshes.set(key, mesh)
    }
    return mesh
  }
  warm(settings: Settings, level: number, compile: (item: SceneProp) => void) {
    for (const item of this.catalog) {
      if (item.instances(settings) <= 0) continue
      compile(item)
      this.mesh(item, settings, item.meshLevel?.(settings, level) ?? 0)
    }
  }
  draw(
    pass: GPURenderPassEncoder,
    settings: Settings,
    level: number,
    mirror = false,
    variant?: import('@waterfallsim/studio/graphics/coverage').Variant,
    sim?: Simulation,
    without?: string,
    plants?: PlantView,
  ) {
    for (const item of this.catalog) {
      if ((mirror && item.submerged) || item.id === without) continue
      const count = item.instances(settings, sim)
      if (count <= 0) continue
      const pipeline = this.pipeline(item)
      pass.setPipeline(variant ? variant(pipeline) : pipeline)
      if (plants && (item.id === 'grove' || item.id === 'evergreen')) {
        const base = item.meshLevel?.(settings, level) ?? 0
        plantGrid(
          pass,
          settings,
          plants,
          item.id === 'evergreen',
          Math.floor(count),
          (detail, first, instances) => {
            const grid = this.mesh(item, settings, Math.max(base, detail === 1 ? 0 : detail))
            if (typeof grid === 'number' || !grid.indices) throw Error('Missing indexed mushroom grid')
            pass.setIndexBuffer(grid.indices, 'uint32')
            pass.drawIndexed(grid.indices.size / 4, instances, 0, 0, first)
          },
        )
        continue
      }
      const mesh = this.mesh(item, settings, item.meshLevel?.(settings, level) ?? 0)
      if (typeof mesh === 'number') pass.draw(mesh, count)
      else {
        if (mesh.vertices) pass.setVertexBuffer(0, mesh.vertices)
        if (mesh.indices) {
          pass.setIndexBuffer(mesh.indices, 'uint32')
          pass.drawIndexed(mesh.indices.size / 4, count)
        } else if (mesh.vertices) pass.draw(mesh.vertices.size / 32, count)
      }
    }
  }
  destroy() {
    for (const mesh of this.meshes.values()) {
      mesh.vertices?.destroy()
      mesh.indices?.destroy()
    }
    this.meshes.clear()
  }
}
