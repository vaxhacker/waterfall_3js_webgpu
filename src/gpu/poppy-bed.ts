import { Frustum, Sphere, type Vector3, Vector4, WebGPUCoordinateSystem, type Matrix4 } from 'three'
import { poppyKinds, poppyLife, stemStage, type PoppyKind } from '@waterfallsim/studio/scene/poppies'
import { slideBuries, slideShape } from '@waterfallsim/studio/scene/rock-slide'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Terrain } from '@waterfallsim/studio/scene/terrain'
import { ownSites, plantSite } from '@waterfallsim/studio/graphics/planting'
import { bankPlan } from '@waterfallsim/studio/graphics/bank-plan'
import { buildPoppies, type Shape } from '@waterfallsim/studio/graphics/poppy-mesh'
import { linearProjection, mirrorExtent } from '@waterfallsim/studio/graphics/scan-visibility'

// Six rows for each kind, as the shader reads them: rim colour and petal
// length; base colour and mark size; mark colour and fringe; pollen colour and
// hair; pod radius, height, crown width and nod of the bud; filament colour
// and wax.
const looks: Record<PoppyKind, readonly number[]> = {
  Lilac: [
    0.64, 0.43, 0.64, 0.062, 0.5, 0.13, 0.35, 0.95, 0.06, 0.008, 0.036, 0, 0.69, 0.56, 0.3, 0.1, 0.0215, 1,
    0.8, 2.6, 0.6, 0.43, 0.54, 1,
  ],
  'Scarlet fringe': [
    0.72, 0.018, 0.024, 0.066, 0.6, 0.04, 0.11, 0.9, 0.1, 0.01, 0.075, 1, 0.76, 0.64, 0.38, 0.1, 0.0205, 1,
    0.82, 2.6, 0.7, 0.48, 0.56, 1,
  ],
  'Corn poppy': [
    0.8, 0.03, 0.008, 0.043, 0.7, 0.018, 0.006, 0.62, 0.012, 0.006, 0.012, 0, 0.05, 0.046, 0.062, 0.95,
    0.0085, 1.12, 0.86, 2.75, 0.06, 0.02, 0.035, 0.12,
  ],
  'Iceland poppy': [
    0.93, 0.4, 0.03, 0.039, 0.9, 0.6, 0.11, 0, 0.8, 0.6, 0.1, 0, 0.85, 0.56, 0.06, 0.95, 0.008, 1.2, 0.74,
    2.75, 0.8, 0.72, 0.3, 0.05,
  ],
  'Himalayan blue': [
    0.105, 0.31, 0.76, 0.046, 0.2, 0.3, 0.7, 0, 0.2, 0.3, 0.7, 0, 0.86, 0.52, 0.07, 0.8, 0.0085, 1.35, 0.42,
    2.0, 0.64, 0.7, 0.76, 0.05,
  ],
  'Oriental poppy': [
    0.87, 0.085, 0.012, 0.076, 0.76, 0.04, 0.01, 0.74, 0.01, 0.005, 0.01, 0, 0.06, 0.03, 0.062, 0.95, 0.015,
    0.92, 0.9, 1.6, 0.055, 0.015, 0.04, 0.1,
  ],
  'Peony form': [
    0.78, 0.25, 0.42, 0.06, 0.7, 0.11, 0.26, 0.4, 0.33, 0.03, 0.11, 0, 0.76, 0.64, 0.38, 0.1, 0.0215, 1, 0.8,
    2.6, 0.7, 0.48, 0.56, 1,
  ],
  // Scarlet with a white cross.
  'Danish flag': [
    0.78, 0.02, 0.022, 0.06, 0.82, 0.7, 0.64, 1.0, 0.9, 0.87, 0.83, 0.85, 0.76, 0.66, 0.4, 0.1, 0.0205, 1,
    0.82, 2.6, 0.8, 0.78, 0.72, 1,
  ],
}
interface Build {
  tall: number
  petals: number
  opium: boolean
}
const builds: Record<PoppyKind, Build> = {
  Lilac: { tall: 1, petals: 4, opium: true },
  'Scarlet fringe': { tall: 0.95, petals: 8, opium: true },
  'Corn poppy': { tall: 0.62, petals: 4, opium: false },
  'Iceland poppy': { tall: 0.46, petals: 4, opium: false },
  'Himalayan blue': { tall: 0.92, petals: 4, opium: false },
  'Oriental poppy': { tall: 0.86, petals: 4, opium: false },
  'Peony form': { tall: 1, petals: 16, opium: true },
  'Danish flag': { tall: 0.95, petals: 8, opium: true },
}

/** One stem as it stands, whatever its kind and age turn out to be. */
interface Root {
  x: number
  y: number
  z: number
  lean: readonly [number, number]
  yaw: number
  seed: number
  /** Where it stands in the mixed ages of the bank, -1 to 1. */
  ahead: number
  /** Fixed chances that settle its size, kind, height and marks. */
  size: number
  kind: number
  height: number
  cut: number
  wax: number
}
export interface Stem {
  x: number
  y: number
  z: number
  height: number
  lean: readonly [number, number]
  yaw: number
  seed: number
  kind: PoppyKind
  stage: number
  scale: number
  petals: number
  wax: number
  cuts: number
  beads: number
}

/** Stems on one bank at 100 %. With every poppy moved to one bank there are twice as many. */
const bankful = 220
const drift = 11
/** Larger than life, or the flowers are specks from where the scenes stand. */
const grand = { flower: 2.15, stem: 1.15 }

/** Where the bank leaves the water, looking out from the middle of the pool. */
function shoreline(terrain: Terrain, side: number, z: number) {
  for (let out = 0.4; out < 9; out += 0.05)
    if (terrain.at(-0.5 + side * out, z) > 0.06) return -0.5 + side * out
  return -0.5 + side * 3
}

/** Every place a poppy can stand, for each bank, in the order they come up.
 * Only the ground decides them, so no poppy setting ever moves a stem. */
export function poppyRoots(s: Settings, terrain: Terrain) {
  const top = ownSites(s)
  const plan = bankPlan(s)
  let state = 11846
  const random = () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0
    return state / 4294967296
  }
  const rows = s.plantLayout === 'Cultivated'
  return [-1, 1].map(side => {
    const roots: Root[] = [],
      drifts: { x: number; z: number; tone: number }[] = []
    for (let i = 0; i < 2 * bankful; i++) {
      // Drifts follow the waterline, spread along the stretch that the scenes
      // look across. A new one opens every few stems, the rest fill those standing.
      if (i % drift === 0) {
        const z = -0.9 + 8.6 * ((0.41 + 0.618034 * drifts.length) % 1) + 0.4 * (random() - 0.5)
        // On a lake cliff or in a gorge x runs along its edge instead, and z counts back from it.
        if (top) drifts.push({ x: side * (3.4 + 0.95 * z), z: 0.2 + 1.3 * random() ** 1.6, tone: random() })
        else
          drifts.push({
            x: shoreline(terrain, side, z) + side * (0.15 + 0.95 * random() ** 1.6),
            z,
            tone: random(),
          })
      }
      const home = drifts[i % drift < 7 ? drifts.length - 1 : Math.floor(random() * drifts.length)]!
      const angle = 2 * Math.PI * random(),
        far = 0.62 * Math.sqrt(random()) * (0.4 + 1.2 * random())
      const lean = [0.34 * (random() - 0.5), 0.34 * (random() - 0.5)] as const
      const own = {
        seed: random(),
        ahead: 0.65 * (random() + random() - 1) + 0.35 * (2 * home.tone - 1),
        size: random(),
        kind: random(),
        height: random(),
        cut: random(),
        wax: random(),
      }
      const row = -0.9 + 0.24 * Math.floor(i / 6)
      const x = !rows
        ? home.x + Math.cos(angle) * far
        : top
          ? side * (3.4 + row)
          : shoreline(terrain, side, row) + side * (0.3 + 0.32 * (i % 6)) + 0.3 * lean[0]
      const z = !rows ? home.z + Math.sin(angle) * far : top ? 0.2 + 0.32 * (i % 6) : row + 0.3 * lean[1]
      const site = top ? top(x, Math.max(0.08, z)) : plantSite(terrain, x, z, 'poppy', s, 6, roots, plan)
      // Not on the wall beside the falls.
      if (!site || (!top && site.z < 0.4 && site.y > 0.9)) continue
      // Open flowers turn to the water, where the light and the scenes' cameras are.
      const yaw = Math.atan2(10 - site.z, -1.5 - site.x) + 1.5 * (random() - 0.5)
      roots.push({
        ...own,
        yaw,
        x: site.x,
        y: site.y - 0.02,
        z: site.z,
        lean: [lean[0] - 0.12 * site.dx, lean[1] - 0.12 * site.dz],
      })
    }
    return roots
  })
}

/** What grows on those roots with the present settings. */
export function poppyStems(s: Settings, banks: readonly (readonly Root[])[]): Stem[] {
  return banks.flatMap((roots, i) => {
    const share = 1 + (i ? 1 : -1) * s.poppySide
    return roots.slice(0, Math.round((bankful * share * s.poppies) / 100)).map((root): Stem => {
      const { x, y, z, lean, yaw, seed } = root
      const kind = 100 * root.kind < s.poppyShare ? s.poppyOther : s.poppyKind
      const { tall, petals, opium } = builds[kind],
        stage = stemStage(s, root.ahead)
      const left = 1 - (stage - poppyLife.falls) / (poppyLife.bare - poppyLife.falls)
      return {
        x,
        y,
        z,
        lean,
        yaw,
        seed,
        kind,
        stage,
        height:
          s.poppyHeight *
          grand.stem *
          tall *
          (0.7 + 0.52 * root.height) *
          (0.62 + 0.38 * Math.min(1, stage / 30)),
        scale: s.poppySize * grand.flower * (0.84 + 0.34 * root.size),
        petals: Math.ceil(petals * Math.min(1, Math.max(0, left))),
        wax: 0.75 + 0.5 * root.wax,
        cuts: opium && 100 * root.cut < s.poppyCutShare ? s.poppyCuts : 0,
        beads: Math.min(1, Math.max(0, s.poppyBeads + 0.3 * (root.size - 0.5))),
      }
    })
  })
}

/** From the first drawn to the last. */
const shapes: readonly Shape[] = ['bud', 'flower', 'full flower', 'pod']
const shapeOf = ({ stage, petals }: Stem): Shape =>
  stage < 30 ? 'bud' : petals > 4 ? 'full flower' : petals > 0 && stage < poppyLife.bare ? 'flower' : 'pod'
const headOf = ({ x, y, z, height, lean }: Stem): [number, number, number] => [
  x + lean[0] * height,
  y + height,
  z + lean[1] * height,
]

/** A stem with all that a view asks of it, and how the last one saw it. */
interface Placed {
  readonly stem: Stem
  readonly head: readonly [number, number, number]
  readonly shape: Shape
  /** Its place among the shapes, those with cuts first. */
  readonly order: number
  /** The flower across, or the bud or pod. */
  readonly wide: number
  /** As the shader reads it, but for the level. */
  readonly row: readonly number[]
  level: number
  far: number
}
function place(stem: Stem): Placed {
  const shape = shapeOf(stem),
    flower = stem.petals > 0 && stem.stage >= 30
  return {
    stem,
    shape,
    head: headOf(stem),
    order: 2 * shapes.indexOf(shape) + +!stem.cuts,
    wide: 2 * (flower ? looks[stem.kind][3]! : 0.03) * stem.scale,
    row: [
      stem.x,
      stem.y,
      stem.z,
      stem.height,
      stem.lean[0],
      stem.lean[1],
      stem.yaw,
      stem.seed,
      stem.stage / 100,
      poppyKinds.indexOf(stem.kind),
      stem.scale,
      0,
      stem.beads,
      stem.wax,
      stem.cuts,
      stem.petals,
    ],
    level: 0,
    far: 0,
  }
}

// All beds on a device share the one mesh. It goes when the last bed goes.
type Mesh = ReturnType<typeof makeMesh>
const meshes = new WeakMap<GPUDevice, { mesh: Mesh; beds: number }>()
function makeMesh(device: GPUDevice) {
  const { vertices, indices, levels } = buildPoppies()
  const upload = (
    label: string,
    data: Uint32Array<ArrayBuffer> | Uint16Array<ArrayBuffer>,
    usage: number,
  ) => {
    const buffer = device.createBuffer({
      label,
      size: data.byteLength,
      usage: usage | GPUBufferUsage.COPY_DST,
    })
    device.queue.writeBuffer(buffer, 0, data)
    return buffer
  }
  return {
    levels,
    vertices: upload('Poppy points', vertices, GPUBufferUsage.VERTEX),
    indices: upload('Poppy faces', indices, GPUBufferUsage.INDEX),
  }
}

type Run = { level: number; shape: Shape; first: number; count: number; beads: boolean }
const floats = 16,
  levelAt = 11
/** Lists of one bed: through the camera, in the pool, and every stem for the sun. */
export type PoppyView = 'camera' | 'mirror' | 'all'
const views: readonly PoppyView[] = ['camera', 'mirror', 'all']

/** Poppies on one patch of ground. Beds share nothing but the mesh, so a
 * window can draw one of its own beside the bank. */
export class PoppyBed {
  readonly group: GPUBindGroup
  private readonly look: GPUBuffer
  private instances: GPUBuffer | undefined
  private room = 0
  private data = new Float32Array(0)
  private readonly runs: Record<PoppyView, Run[]> = { camera: [], mirror: [], all: [] }
  private readonly mesh: Mesh
  private roots: { terrain: Terrain; place: string; banks: ReturnType<typeof poppyRoots> } | undefined
  private grown = ''
  private moved = ''
  private readonly frustum = new Frustum()
  private readonly sphere = new Sphere()
  private readonly head = new Vector4()
  stems: readonly Stem[] = []
  private placed: readonly Placed[] = []
  /** Changes whenever the shadow of a still plant would. */
  revision = 0

  constructor(
    private readonly device: GPUDevice,
    layout: GPUBindGroupLayout,
  ) {
    const shared = meshes.get(device) ?? { mesh: makeMesh(device), beds: 0 }
    meshes.set(device, shared)
    shared.beds++
    this.mesh = shared.mesh
    const rows = poppyKinds.flatMap(kind => looks[kind])
    this.look = device.createBuffer({
      label: 'Poppy look',
      size: 4 * (8 + rows.length),
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    })
    device.queue.writeBuffer(this.look, 32, new Float32Array(rows))
    this.group = device.createBindGroup({
      layout,
      entries: [{ binding: 0, resource: { buffer: this.look } }],
    })
  }

  /** Settings that the shader reads. They change no stem. */
  dress(s: Settings) {
    this.device.queue.writeBuffer(
      this.look,
      0,
      new Float32Array([
        s.poppyWax,
        s.poppyDew,
        s.poppyGlow,
        s.poppySatin,
        s.poppyFringe,
        s.poppyCrumple,
        s.poppySway,
        s.poppyNod,
      ]),
    )
  }
  /** Grow the banks of a scene. `place` names its ground. */
  plant(s: Settings, terrain: Terrain, place: string) {
    if (this.roots?.terrain !== terrain || this.roots.place !== place) {
      this.roots = { terrain, place, banks: poppyRoots(s, terrain) }
      this.grown = ''
    }
    const grown = [
      s.poppies,
      s.poppyKind,
      s.poppyOther,
      s.poppyShare,
      s.poppySide,
      s.poppyHeight,
      s.poppySize,
      s.poppyStage,
      s.poppyAges,
      s.poppyCuts,
      s.poppyCutShare,
      s.poppyBeads,
      slideShape(s),
    ].join()
    // These four leave the stems as they are and change only their shadow.
    const moved = [s.poppyFringe, s.poppyCrumple, s.poppySway, s.poppyNod].join()
    if (this.grown !== grown) {
      this.grown = grown
      // A rock slope swallows some of them. The others stay where they are. On a lake cliff or in a gorge they stand above it.
      const buried = slideBuries(s),
        above = !!ownSites(s)
      this.stand(poppyStems(s, this.roots.banks).filter(({ x, y, z }) => above || !buried(x, y, z)))
    } else if (this.moved !== moved) this.revision++
    this.moved = moved
    this.dress(s)
  }
  /** Stand exactly these stems. */
  stand(stems: readonly Stem[]) {
    this.stems = stems
    this.revision++
    if (stems.length > this.room) {
      this.instances?.destroy()
      this.room = Math.ceil(stems.length / 64) * 64
      this.data = new Float32Array(this.room * floats)
      this.instances = this.device.createBuffer({
        label: 'Poppy stems',
        size: views.length * this.room * floats * 4,
        usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
      })
    }
    this.placed = stems.map(place)
    this.sort('all', [...this.placed])
  }
  /** Choose the stems in sight and how finely to draw each, nearest first.
   * `pixels` is how many a metre covers at a distance of one metre. A picture
   * may leave out every plant whose head is nearer than `near`. */
  aim(
    view: 'camera' | 'mirror',
    s: Settings,
    vp: Matrix4,
    eye: Vector3,
    pixels: number,
    finest: number,
    near = 0,
  ) {
    const cull = linearProjection(s),
      mirror = view === 'mirror'
    if (cull) {
      this.frustum.setFromProjectionMatrix(vp, WebGPUCoordinateSystem)
      if (mirror) for (const plane of this.frustum.planes) plane.normal.y *= -1
    }
    const sway =
      0.15 +
      0.1 * s.sway * s.poppySway * (1 + Math.abs(s.wind)) +
      0.025 * s.fanPower +
      (mirror ? mirrorExtent(s) : 0)
    const chosen: Placed[] = []
    for (const one of this.placed) {
      const {
        stem,
        head: [x, y, z],
      } = one
      this.sphere.center.set((x + stem.x) / 2, (y + stem.y) / 2, (z + stem.z) / 2)
      this.sphere.radius = 0.6 * stem.height + 0.1 * stem.scale + sway
      if (cull && !this.frustum.intersectsSphere(this.sphere)) continue
      one.far = Math.max(0.05, Math.hypot(x - eye.x, y - eye.y, z - eye.z))
      const size = (one.wide * pixels) / one.far
      one.level = Math.min(finest, size > 230 ? 3 : size > 90 ? 2 : size > 22 ? 1 : 0)
      chosen.push(one)
    }
    // The finest mesh is for the few stems that fill the frame.
    const specimens = chosen.filter(({ level }) => level === 3).sort((a, b) => a.far - b.far)
    for (const one of specimens.slice(6)) one.level = 2
    this.sort(
      view,
      near ? chosen.filter(({ head }) => this.head.set(...head, 1).applyMatrix4(vp).w > near) : chosen,
    )
  }
  /** Puts them in the order they are drawn in, and sends them to the graphics card. */
  private sort(view: PoppyView, chosen: Placed[]) {
    const runs: Run[] = []
    this.runs[view] = runs
    if (!chosen.length) return
    const start = views.indexOf(view) * this.room
    const { data } = this
    chosen.sort((a, b) => b.level - a.level || a.order - b.order || a.far - b.far)
    for (const [i, { stem, level, shape, row }] of chosen.entries()) {
      data.set(row, i * floats)
      data[i * floats + levelAt] = level
      const beads = stem.cuts > 0 && shape === 'pod',
        last = runs.at(-1)
      if (last?.level === level && last.shape === shape && last.beads === beads) last.count++
      else runs.push({ level, shape, beads, first: start + i, count: 1 })
    }
    this.device.queue.writeBuffer(this.instances!, start * floats * 4, data, 0, chosen.length * floats)
  }
  /** `level` draws every stem alike, for the sun and for small captures. */
  draw(pass: GPURenderPassEncoder, view: PoppyView, dew: boolean, level?: number) {
    if (!this.instances || !this.runs[view].length) return
    pass.setBindGroup(1, this.group)
    pass.setVertexBuffer(0, this.mesh.vertices)
    pass.setVertexBuffer(1, this.instances)
    pass.setIndexBuffer(this.mesh.indices, 'uint16')
    for (const run of this.runs[view]) {
      const { base, ranges } = this.mesh.levels[level ?? run.level]!
      const spans = [
        ...ranges[run.shape],
        ...(run.beads ? ranges.beads : []),
        ...(dew && run.shape === 'pod' ? ranges.drops : []),
      ]
      for (const [first, count] of spans)
        if (count) pass.drawIndexed(count, run.count, first, base, run.first)
    }
  }
  /** Where the flowers, buds and pods are, before the wind moves them. */
  get heads() {
    return this.stems.map(stem => ({ at: headOf(stem), stage: stem.stage, kind: stem.kind }))
  }
  destroy() {
    this.instances?.destroy()
    this.look.destroy()
    const shared = meshes.get(this.device)
    if (!shared || --shared.beds) return
    shared.mesh.vertices.destroy()
    shared.mesh.indices.destroy()
    meshes.delete(this.device)
  }
}
