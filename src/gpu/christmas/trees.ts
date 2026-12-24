import { Frustum, Sphere, WebGPUCoordinateSystem, type Matrix4, type Vector3 } from 'three'
import { treeLimit } from '../../sim/placed-trees'
import type { Settings } from '../../sim/settings'
import type { Terrain } from '../../sim/terrain'
import { linearProjection, mirrorExtent } from '../scan-visibility'
import { baubles } from './baubles'
import { fir } from './fir'
import { garlands } from './garlands'
import { gifts } from './gifts'
import { lights, treeLampUniforms } from './lights'
import { ownRows, xmasViews, type GrownPart, type Mesh, type XmasPart, type XmasPass, type XmasView } from './parts'
import type { ChristmasTree } from './shape'
import { shapeKeys, treesOf } from './sites'
import { topper } from './topper'
import shapeShader from './shape.wgsl'
import lightShader from './light.wgsl'

/** In the order of the XMAS_ numbers in shape.wgsl. */
const parts: Readonly<Record<string, XmasPart>> = { fir, lights, baubles, garlands, topper, gifts }
/** Every file that draws a Christmas tree, for one family of shaders. */
export const xmasShaders = [shapeShader, lightShader, ...Object.values(parts).map((part) => part.shader)]
/** Every pass, named "part pass". */
export const xmasPasses = new Map<string, XmasPass>(Object.entries(parts).flatMap(([name, part]) =>
  Object.entries(part.passes).map(([pass, spec]): [string, XmasPass] => [`${name} ${pass}`, spec])))
export const xmasLayout = (rows: number): GPUVertexBufferLayout => ({
  arrayStride: 16 * rows,
  stepMode: 'instance',
  attributes: Array.from({ length: rows }, (_, i) => ({ shaderLocation: i, format: 'float32x4', offset: 16 * i })),
})

const partList = Object.entries(parts), treesFrom = 4 + 4 * ownRows * partList.length, floats = treesFrom + 8 * treeLimit

function meshIndices(mesh: Mesh) {
  if ('quads' in mesh) return Uint16Array.from({ length: 6 * mesh.quads }, (_, i) => 4 * Math.floor(i / 6) + [0, 1, 2, 0, 2, 3][i % 6]!)
  const [columns, rows] = mesh.grid, list = new Uint16Array(6 * columns * rows)
  let k = 0
  for (let j = 0; j < rows; j++) for (let i = 0; i < columns; i++) {
    const a = j * (columns + 1) + i, b = a + columns + 1
    list.set([a, a + 1, b, a + 1, b + 1, b], k)
    k += 6
  }
  return list
}
const meshKey = (mesh: Mesh) => 'quads' in mesh ? `${mesh.quads}` : mesh.grid.join('x')

const lightsAt = Object.keys(parts).indexOf('lights')

/** One pass with one mesh, and the numbers of the instances it draws. */
interface Batch { pass: string; mesh: Mesh; rows: number[]; first: number; instances: number }
/** What one view shows, and what it was chosen for. */
interface Drawn { buffer: GPUBuffer | undefined; batches: Batch[]; look: string }
export type XmasPipeline = (key: string, spec: XmasPass) => GPURenderPipeline | undefined

/** The Christmas trees of a scene, or of a window. */
export class ChristmasTrees {
  readonly group: GPUBindGroup
  trees: readonly ChristmasTree[] = []
  /** Changes whenever their shadows would. */
  revision = 0
  private readonly look: GPUBuffer
  private readonly data = new Float32Array(floats)
  private readonly sent = new Float32Array(floats)
  private readonly grown: readonly GrownPart[] = partList.map(([, part]) => part.create())
  private readonly keys = partList.map(() => '')
  private readonly drawn = Object.fromEntries(xmasViews.map((view) => [view, { buffer: undefined, batches: [], look: '' }])) as unknown as Record<XmasView, Drawn>
  private readonly meshes = new Map<string, { buffer: GPUBuffer; count: number }>()
  private readonly frustum = new Frustum()
  private readonly sphere = new Sphere()
  /** The clock of each part, and the time of the scene they were last set by. */
  private readonly beats = partList.map(() => 0)
  private time: number | undefined
  private place = ''
  private terrain: Terrain | undefined

  constructor(private readonly device: GPUDevice, layout: GPUBindGroupLayout) {
    this.look = device.createBuffer({ label: 'Christmas trees', size: 4 * floats, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST })
    this.group = device.createBindGroup({ label: 'Christmas trees', layout, entries: [{ binding: 0, resource: { buffer: this.look } }] })
  }

  /** Stand the trees of a scene. `area` names its ground. */
  plant(s: Settings, terrain: Terrain, area: string) {
    const place = [area, s.fire, s.freeze, s.opening, ...shapeKeys.map((key) => s[key])].join()
    if (this.place === place && this.terrain === terrain) return
    this.place = place
    this.terrain = terrain
    this.stand(treesOf(s, terrain))
  }
  /** Stand exactly these trees, for a window or a study. */
  stand(trees: readonly ChristmasTree[]) {
    this.trees = trees.slice(0, treeLimit)
    this.keys.fill('')
  }
  /** Catch up with the settings and the time. Call it once in each frame, before anything is drawn. */
  update(s: Settings, time: number) {
    const { data, beats } = this, before = this.time
    this.time = time
    for (const [i, [, part]] of partList.entries()) {
      const rate = part.rate?.(s) ?? 0
      // A long pause of the picture is no reason to run through all of it.
      beats[i] = before === undefined ? time * rate : beats[i]! + Math.min(.1, Math.max(0, time - before)) * rate
      const key = `${part.grows.map((own) => typeof own === 'function' ? own(s) : s[own]).join()}|`
      if (this.keys[i] !== key) {
        this.keys[i] = key
        this.grown[i]!.grow(this.trees, s)
        this.revision++
      }
      const own = part.look?.(s, time, beats[i]!) ?? []
      if (own.length > 4 * ownRows) throw Error('Too many numbers for one part of a Christmas tree')
      data.set(own, 4 + 4 * ownRows * i)
    }
    data.set([s.xmasSnow, s.xmasSway, this.trees.length, time])
    for (const [i, tree] of this.trees.entries()) data.set([tree.x, tree.y, tree.z, tree.height, tree.radius, tree.trunk, tree.seed, tree.skirt], treesFrom + 8 * i)
    if (data.every((value, i) => value === this.sent[i])) return
    this.sent.set(data)
    this.device.queue.writeBuffer(this.look, 0, data)
  }

  /** Choose what the camera or the pool's mirror sees, and how finely to draw it.
   * `pixels` is how many a meter covers from one meter away. */
  aim(view: 'camera' | 'mirror', s: Settings, vp: Matrix4, eye: Vector3, pixels: number, level: number) {
    const cull = linearProjection(s), mirror = view === 'mirror', { frustum, sphere } = this
    if (cull) {
      frustum.setFromProjectionMatrix(vp, WebGPUCoordinateSystem)
      if (mirror) for (const plane of frustum.planes) plane.normal.y *= -1
    }
    const seen = this.trees.map(({ x, y, z, height, radius }) => {
      sphere.center.set(x, y + .5 * height, z)
      sphere.radius = Math.hypot(.62 * height, radius) + (mirror ? mirrorExtent(s) : 0)
      if (cull && !frustum.intersectsSphere(sphere)) return 0
      const up = Math.min(y + height, Math.max(y, eye.y)), wide = radius * Math.max(.1, 1 - (up - y) / height)
      const near = Math.max(.25, Math.hypot(Math.max(0, Math.hypot(x - eye.x, z - eye.z) - wide), up - eye.y))
      return 1.2 ** Math.round(Math.log(pixels / near) / Math.log(1.2))
    })
    this.collect(view, seen, level)
  }
  /** Everything for the sun's map, or for a small picture that looks every way. */
  all(view: 'sun' | 'around', level: number) {
    this.collect(view, this.trees.map(() => 60), level)
  }
  private collect(view: XmasView, seen: readonly number[], level: number) {
    const target = this.drawn[view], look = [this.revision, level, ...seen].join()
    if (target.look === look) return
    target.look = look
    const known = new Map<string, Batch>()
    // The nearest first hides the most of the rest.
    const order = seen.map((pixels, at) => ({ pixels, at })).filter(({ pixels }) => pixels).sort((a, b) => b.pixels - a.pixels)
    for (const [i, [name, part]] of partList.entries()) for (const { pixels, at } of order)
      this.grown[i]!.aim(this.trees[at]!, at, { view, pixels, level }, (pass, mesh, row) => {
        const key = `${name} ${pass} ${meshKey(mesh)}`
        let batch = known.get(key)
        if (!batch) {
          batch = { pass: `${name} ${pass}`, mesh, rows: [], first: 0, instances: 0 }
          known.set(key, batch)
        }
        if (row.length !== 4 * part.passes[pass]!.rows) throw Error(`${name} ${pass} takes ${part.passes[pass]!.rows} rows`)
        for (const value of row) batch.rows.push(value)
        batch.instances++
      })
    const last = ({ pass }: Batch) => +!!xmasPasses.get(pass)!.cut
    target.batches = [...known.values()].sort((a, b) => last(a) - last(b))
    const total = target.batches.reduce((sum, { rows }) => sum + rows.length, 0)
    if (!total) return
    if (!target.buffer || target.buffer.size < 4 * total) {
      target.buffer?.destroy()
      target.buffer = this.device.createBuffer({ label: `Christmas trees, ${view}`, size: 4 * Math.ceil(1.3 * total), usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST })
    }
    const all = new Float32Array(total)
    let at = 0
    for (const batch of target.batches) {
      batch.first = 4 * at
      all.set(batch.rows, at)
      at += batch.rows.length
      batch.rows = []
    }
    this.device.queue.writeBuffer(target.buffer, 0, all)
  }
  private mesh(mesh: Mesh) {
    const key = meshKey(mesh)
    let known = this.meshes.get(key)
    if (!known) {
      const data = meshIndices(mesh)
      const buffer = this.device.createBuffer({ label: 'Christmas mesh', size: 4 * Math.ceil(data.byteLength / 4), usage: GPUBufferUsage.INDEX | GPUBufferUsage.COPY_DST })
      this.device.queue.writeBuffer(buffer, 0, data)
      known = { buffer, count: data.length }
      this.meshes.set(key, known)
    }
    return known
  }
  /** Draw what is solid, or with `blended` what goes over it. `pipeline` gives
   * the one for a pass, or nothing to leave it out. */
  draw(pass: GPURenderPassEncoder, view: XmasView, pipeline: XmasPipeline, blended = false) {
    const { buffer, batches } = this.drawn[view]
    if (!buffer) return
    pass.setBindGroup(1, this.group)
    for (const { pass: key, mesh, instances, first } of batches) {
      const spec = xmasPasses.get(key)!, look = !!spec.blend === blended && pipeline(key, spec)
      if (!look) continue
      const { buffer: indices, count } = this.mesh(mesh)
      pass.setPipeline(look)
      pass.setVertexBuffer(0, buffer, first)
      pass.setIndexBuffer(indices, 'uint16')
      pass.drawIndexed(count, instances)
    }
  }
  /** Light on the scene, two rows for each of the seven. */
  lamps(s: Settings) {
    const rows = treeLampUniforms(s, this.trees, this.beats[lightsAt]!)
    return [...rows, ...Array<number>(8 * treeLimit - rows.length).fill(0)]
  }
  destroy() {
    this.look.destroy()
    for (const { buffer } of Object.values(this.drawn)) buffer?.destroy()
    for (const { buffer } of this.meshes.values()) buffer.destroy()
  }
}
