/**
 * Poppies on one patch of ground: where each stem stands, what grows on it with
 * the present settings, and the lists that the graphics card draws. How a scene
 * uses a bed is in poppy-object.ts.
 */
import { Frustum, Sphere, Vector3, Vector4, WebGPUCoordinateSystem, type Matrix4 } from 'three'
import { poppyKinds, poppyLife, stemStage, type PoppyKind } from '../../../simulation/plants/poppies/poppies'
import { slideBuries, slideShape } from '../../../simulation/land/rock-slide/rock-slide'
import type { Settings } from '../../../simulation/settings/settings'
import type { Terrain } from '../../../simulation/land/terrain/terrain'
import { cliffSites, lakeLand } from '../../land/lake-cliff/lake-cliff'
import { plantSite } from '../planting'
import { buildPoppies, type Shape } from './poppy-mesh'
import { linearProjection, mirrorExtent } from '../../land/terrain/scan-visibility'

// Six rows for each kind, as the shader reads them: rim colour and petal
// length; base colour and mark size; mark colour and fringe; pollen colour and
// hair; pod radius, height, crown width and nod of the bud; filament colour
// and wax.
const looks: Record<PoppyKind, readonly number[]> = {
  Lilac: [.64, .43, .64, .062, .5, .13, .35, .95, .06, .008, .036, 0, .69, .56, .3, .1, .0215, 1, .8, 2.6, .6, .43, .54, 1],
  'Scarlet fringe': [.72, .018, .024, .066, .6, .04, .11, .9, .1, .01, .075, 1, .76, .64, .38, .1, .0205, 1, .82, 2.6, .7, .48, .56, 1],
  'Corn poppy': [.8, .03, .008, .043, .7, .018, .006, .62, .012, .006, .012, 0, .05, .046, .062, .95, .0085, 1.12, .86, 2.75, .06, .02, .035, .12],
  'Iceland poppy': [.93, .4, .03, .039, .9, .6, .11, 0, .8, .6, .1, 0, .85, .56, .06, .95, .008, 1.2, .74, 2.75, .8, .72, .3, .05],
  'Himalayan blue': [.105, .31, .76, .046, .2, .3, .7, 0, .2, .3, .7, 0, .86, .52, .07, .8, .0085, 1.35, .42, 2.0, .64, .7, .76, .05],
  'Oriental poppy': [.87, .085, .012, .076, .76, .04, .01, .74, .01, .005, .01, 0, .06, .03, .062, .95, .015, .92, .9, 1.6, .055, .015, .04, .1],
  'Peony form': [.78, .25, .42, .06, .7, .11, .26, .4, .33, .03, .11, 0, .76, .64, .38, .1, .0215, 1, .8, 2.6, .7, .48, .56, 1],
  // Scarlet with a white cross.
  'Danish flag': [.78, .02, .022, .06, .82, .7, .64, 1.0, .9, .87, .83, .85, .76, .66, .4, .1, .0205, 1, .82, 2.6, .8, .78, .72, 1],
}
interface Build { tall: number; petals: number; opium: boolean }
const builds: Record<PoppyKind, Build> = {
  Lilac: { tall: 1, petals: 4, opium: true },
  'Scarlet fringe': { tall: .95, petals: 8, opium: true },
  'Corn poppy': { tall: .62, petals: 4, opium: false },
  'Iceland poppy': { tall: .46, petals: 4, opium: false },
  'Himalayan blue': { tall: .92, petals: 4, opium: false },
  'Oriental poppy': { tall: .86, petals: 4, opium: false },
  'Peony form': { tall: 1, petals: 16, opium: true },
  'Danish flag': { tall: .95, petals: 8, opium: true },
}

/** One stem as it stands, whatever its kind and age turn out to be. */
interface Root {
  x: number; y: number; z: number; lean: readonly [number, number]; yaw: number; seed: number
  /** Where it stands in the mixed ages of the bank, -1 to 1. */
  ahead: number
  /** Fixed chances that settle its size, kind, height and marks. */
  size: number; kind: number; height: number; cut: number; wax: number
}
export interface Stem {
  x: number; y: number; z: number; height: number; lean: readonly [number, number]; yaw: number; seed: number
  kind: PoppyKind; stage: number; scale: number; petals: number; wax: number; cuts: number; beads: number
}

/** Stems on one bank at 100 %. With every poppy moved to one bank there are twice as many. */
const bankful = 220
const drift = 11
/** Larger than life, or the flowers are specks from where the scenes stand. */
const grand = { flower: 2.15, stem: 1.15 }

/** Where the bank leaves the water, looking out from the middle of the pool. */
function shoreline(terrain: Terrain, side: number, z: number) {
  for (let out = .4; out < 9; out += .05) if (terrain.at(-.5 + side * out, z) > .06) return -.5 + side * out
  return -.5 + side * 3
}

/** Every place a poppy can stand, for each bank, in the order they come up.
 * Only the ground decides them, so no poppy setting ever moves a stem. */
export function poppyRoots(s: Settings, terrain: Terrain) {
  const top = lakeLand(s) ? cliffSites(s) : undefined
  let state = 11846
  const random = () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0
    return state / 4294967296
  }
  const rows = s.plantLayout === 'Cultivated'
  return [-1, 1].map((side) => {
    const roots: Root[] = [], drifts: { x: number; z: number; tone: number }[] = []
    for (let i = 0; i < 2 * bankful; i++) {
      // Drifts follow the waterline, spread along the stretch that the scenes
      // look across. A new one opens every few stems, the rest fill those standing.
      if (i % drift === 0) {
        const z = -.9 + 8.6 * ((.41 + .618034 * drifts.length) % 1) + .4 * (random() - .5)
        // On a lake cliff x runs along its edge instead, and z counts back from it.
        if (top) drifts.push({ x: side * (3.4 + .95 * z), z: .2 + 1.3 * random() ** 1.6, tone: random() })
        else drifts.push({ x: shoreline(terrain, side, z) + side * (.15 + .95 * random() ** 1.6), z, tone: random() })
      }
      const home = drifts[i % drift < 7 ? drifts.length - 1 : Math.floor(random() * drifts.length)]!
      const angle = 2 * Math.PI * random(), far = .62 * Math.sqrt(random()) * (.4 + 1.2 * random())
      const lean = [.34 * (random() - .5), .34 * (random() - .5)] as const
      const own = {
        seed: random(), ahead: .65 * (random() + random() - 1) + .35 * (2 * home.tone - 1),
        size: random(), kind: random(), height: random(), cut: random(), wax: random(),
      }
      const row = -.9 + .24 * Math.floor(i / 6)
      const x = !rows ? home.x + Math.cos(angle) * far : top ? side * (3.4 + row) : shoreline(terrain, side, row) + side * (.3 + .32 * (i % 6)) + .3 * lean[0]
      const z = !rows ? home.z + Math.sin(angle) * far : top ? .2 + .32 * (i % 6) : row + .3 * lean[1]
      const site = top ? top(x, Math.max(.08, z)) : plantSite(terrain, x, z, 'poppy', s, 6, roots)
      // Not on the wall beside the falls.
      if (!site || (!top && site.z < .4 && site.y > .9)) continue
      // Open flowers turn to the water, where the light and the scenes' cameras are.
      const yaw = Math.atan2(10 - site.z, -1.5 - site.x) + 1.5 * (random() - .5)
      roots.push({ ...own, yaw, x: site.x, y: site.y - .02, z: site.z, lean: [lean[0] - .12 * site.dx, lean[1] - .12 * site.dz] })
    }
    return roots
  })
}

/** What grows on those roots with the present settings. */
export function poppyStems(s: Settings, banks: readonly (readonly Root[])[]): Stem[] {
  return banks.flatMap((roots, i) => {
    const share = 1 + (i ? 1 : -1) * s.poppySide
    return roots.slice(0, Math.round(bankful * share * s.poppies / 100)).map((root): Stem => {
      const { x, y, z, lean, yaw, seed } = root
      const kind = 100 * root.kind < s.poppyShare ? s.poppyOther : s.poppyKind
      const { tall, petals, opium } = builds[kind], stage = stemStage(s, root.ahead)
      const left = 1 - (stage - poppyLife.falls) / (poppyLife.bare - poppyLife.falls)
      return {
        x, y, z, lean, yaw, seed, kind, stage,
        height: s.poppyHeight * grand.stem * tall * (.70 + .52 * root.height) * (.62 + .38 * Math.min(1, stage / 30)),
        scale: s.poppySize * grand.flower * (.84 + .34 * root.size),
        petals: Math.ceil(petals * Math.min(1, Math.max(0, left))),
        wax: .75 + .5 * root.wax,
        cuts: opium && 100 * root.cut < s.poppyCutShare ? s.poppyCuts : 0,
        beads: Math.min(1, Math.max(0, s.poppyBeads + .3 * (root.size - .5))),
      }
    })
  })
}

/** From the first drawn to the last. */
const shapes: readonly Shape[] = ['bud', 'flower', 'full flower', 'pod']
const shapeOf = ({ stage, petals }: Stem): Shape =>
  stage < 30 ? 'bud' : petals > 4 ? 'full flower' : petals > 0 && stage < poppyLife.bare ? 'flower' : 'pod'
const headOf = ({ x, y, z, height, lean }: Stem): [number, number, number] =>
  [x + lean[0] * height, y + height, z + lean[1] * height]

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
  const shape = shapeOf(stem), flower = stem.petals > 0 && stem.stage >= 30
  return {
    stem, shape, head: headOf(stem), order: 2 * shapes.indexOf(shape) + +!stem.cuts,
    wide: 2 * (flower ? looks[stem.kind][3]! : .03) * stem.scale,
    row: [stem.x, stem.y, stem.z, stem.height, stem.lean[0], stem.lean[1], stem.yaw, stem.seed,
      stem.stage / 100, poppyKinds.indexOf(stem.kind), stem.scale, 0, stem.beads, stem.wax, stem.cuts, stem.petals],
    level: 0, far: 0,
  }
}

// All beds on a device share the one mesh. It goes when the last bed goes.
type Mesh = ReturnType<typeof makeMesh>
const meshes = new WeakMap<GPUDevice, { mesh: Mesh; beds: number }>()
function makeMesh(device: GPUDevice) {
  const { vertices, indices, levels } = buildPoppies()
  const upload = (label: string, data: Uint32Array<ArrayBuffer> | Uint16Array<ArrayBuffer>, usage: number) => {
    const buffer = device.createBuffer({ label, size: data.byteLength, usage: usage | GPUBufferUsage.COPY_DST })
    device.queue.writeBuffer(buffer, 0, data)
    return buffer
  }
  return { levels, vertices: upload('Poppy points', vertices, GPUBufferUsage.VERTEX), indices: upload('Poppy faces', indices, GPUBufferUsage.INDEX) }
}

type Run = { level: number; shape: Shape; first: number; count: number; beads: boolean }
const floats = 16, levelAt = 11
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

  constructor(private readonly device: GPUDevice, layout: GPUBindGroupLayout) {
    const shared = meshes.get(device) ?? { mesh: makeMesh(device), beds: 0 }
    meshes.set(device, shared)
    shared.beds++
    this.mesh = shared.mesh
    const rows = poppyKinds.flatMap((kind) => looks[kind])
    this.look = device.createBuffer({ label: 'Poppy look', size: 4 * (8 + rows.length), usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST })
    device.queue.writeBuffer(this.look, 32, new Float32Array(rows))
    this.group = device.createBindGroup({ layout, entries: [{ binding: 0, resource: { buffer: this.look } }] })
  }

  /** Settings that the shader reads. They change no stem. */
  dress(s: Settings) {
    this.device.queue.writeBuffer(this.look, 0, new Float32Array([
      s.poppyWax, s.poppyDew, s.poppyGlow, s.poppySatin, s.poppyFringe, s.poppyCrumple, s.poppySway, s.poppyNod]))
  }
  /** Grow the banks of a scene. `place` names its ground. */
  plant(s: Settings, terrain: Terrain, place: string) {
    if (this.roots?.terrain !== terrain || this.roots.place !== place) {
      this.roots = { terrain, place, banks: poppyRoots(s, terrain) }
      this.grown = ''
    }
    const grown = [s.poppies, s.poppyKind, s.poppyOther, s.poppyShare, s.poppySide, s.poppyHeight, s.poppySize, s.poppyStage,
      s.poppyAges, s.poppyCuts, s.poppyCutShare, s.poppyBeads, slideShape(s)].join()
    // These settings leave the stems as they are and change only their shadow.
    const moved = [s.poppyFringe, s.poppyCrumple, s.poppySway, s.poppyNod, s.wind].join()
    if (this.grown !== grown) {
      this.grown = grown
      // A rock slope swallows some of them. The others stay where they are. On a lake cliff they stand above it.
      const buried = slideBuries(s), above = lakeLand(s)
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
      this.instances = this.device.createBuffer({ label: 'Poppy stems', size: views.length * this.room * floats * 4,
        usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST })
    }
    this.placed = stems.map(place)
    this.sort('all', [...this.placed])
  }
  /** Choose the stems in sight and how finely to draw each, nearest first.
   * `pixels` is how many a metre covers at a distance of one metre. A picture
   * may leave out every plant whose head is nearer than `near`. */
  aim(view: 'camera' | 'mirror', s: Settings, vp: Matrix4, eye: Vector3, pixels: number, finest: number, near = 0) {
    const cull = linearProjection(s), mirror = view === 'mirror'
    if (cull) {
      this.frustum.setFromProjectionMatrix(vp, WebGPUCoordinateSystem)
      if (mirror) for (const plane of this.frustum.planes) plane.normal.y *= -1
    }
    const sway = .15 + .1 * s.sway * s.poppySway * (1 + Math.abs(s.wind)) + .025 * s.fanPower + (mirror ? mirrorExtent(s) : 0)
    const chosen: Placed[] = []
    for (const one of this.placed) {
      const { stem, head: [x, y, z] } = one
      this.sphere.center.set((x + stem.x) / 2, (y + stem.y) / 2, (z + stem.z) / 2)
      this.sphere.radius = .6 * stem.height + .1 * stem.scale + sway
      if (cull && !this.frustum.intersectsSphere(this.sphere)) continue
      one.far = Math.max(.05, Math.hypot(x - eye.x, y - eye.y, z - eye.z))
      const size = one.wide * pixels / one.far
      one.level = Math.min(finest, size > 230 ? 3 : size > 90 ? 2 : size > 22 ? 1 : 0)
      chosen.push(one)
    }
    // The finest mesh is for the few stems that fill the frame.
    const specimens = chosen.filter(({ level }) => level === 3).sort((a, b) => a.far - b.far)
    for (const one of specimens.slice(6)) one.level = 2
    this.sort(view, near ? chosen.filter(({ head }) => this.head.set(...head, 1).applyMatrix4(vp).w > near) : chosen)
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
      const beads = stem.cuts > 0 && shape === 'pod', last = runs.at(-1)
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
      const spans = [...ranges[run.shape], ...run.beads ? ranges.beads : [], ...dew && run.shape === 'pod' ? ranges.drops : []]
      for (const [first, count] of spans) if (count) pass.drawIndexed(count, run.count, first, base, run.first)
    }
  }
  /** Where the flowers, buds and pods are, before the wind moves them. */
  get heads() {
    return this.stems.map((stem) => ({ at: headOf(stem), stage: stem.stage, kind: stem.kind }))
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
