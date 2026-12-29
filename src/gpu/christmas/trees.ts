/**
 * The Christmas trees of a scene: grows each kind once, places it on its spots
 * and draws boughs, lights and ornaments for every camera and the sun.
 */
import { Frustum, Sphere, WebGPUCoordinateSystem, type Matrix4, type Vector3 } from 'three'
import { treeLimit, xmasChoices } from '@waterfallsim/studio/scene/placed-trees'
import { xmas } from '@waterfallsim/studio/scene/christmas'
import { authoredSettings, type Settings } from '@waterfallsim/studio/scene/settings'
import type { Terrain } from '@waterfallsim/studio/scene/terrain'
import { landKey } from '@waterfallsim/studio/graphics/deer-sites'
import { partPass } from '@waterfallsim/studio/graphics/part-passes'
import { linearProjection, mirrorExtent } from '@waterfallsim/studio/graphics/scan-visibility'
import { baubles } from '@waterfallsim/studio/graphics/christmas/baubles'
import { fir } from '@waterfallsim/studio/graphics/christmas/fir'
import { garlands } from '@waterfallsim/studio/graphics/christmas/garlands'
import { gifts } from '@waterfallsim/studio/graphics/christmas/gifts'
import { lights, treeLampUniforms } from '@waterfallsim/studio/graphics/christmas/lights'
import {
  ownRows,
  waveRound,
  xmasViews,
  type GrownPart,
  type Mesh,
  type Sight,
  type XmasPart,
  type XmasPass,
  type XmasView,
} from '@waterfallsim/studio/graphics/christmas/parts'
import type { ChristmasTree } from '@waterfallsim/studio/graphics/christmas/shape'
import { growTree, standsOf, type Stand } from '@waterfallsim/studio/graphics/christmas/sites'
import { topper, topperReach } from '@waterfallsim/studio/graphics/christmas/topper'
import { type drawings, xmasPasses } from '@waterfallsim/studio/graphics/christmas/passes'

const parts: Readonly<Record<keyof typeof drawings, XmasPart>> = {
  fir,
  lights,
  baubles,
  garlands,
  topper,
  gifts,
}
const partList = Object.entries(parts),
  treesFrom = 4 + 4 * ownRows * partList.length,
  floats = treesFrom + 8 * treeLimit

function meshIndices(mesh: Mesh) {
  if ('quads' in mesh)
    return Uint16Array.from(
      { length: 6 * mesh.quads },
      (_, i) => 4 * Math.floor(i / 6) + [0, 1, 2, 0, 2, 3][i % 6]!,
    )
  const [columns, rows] = mesh.grid,
    list = new Uint16Array(6 * columns * rows)
  let k = 0
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < columns; i++) {
      const a = j * (columns + 1) + i,
        b = a + columns + 1
      list.set([a, a + 1, b, a + 1, b + 1, b], k)
      k += 6
    }
  return list
}
const meshKey = (mesh: Mesh) => ('quads' in mesh ? `${mesh.quads}` : mesh.grid.join('x'))

const lightsAt = Object.keys(parts).indexOf('lights')

/** One pass with one mesh, and the numbers of the instances it draws. */
interface Batch {
  pass: string
  mesh: Mesh
  rows: Float32Array[]
  first: number
  instances: number
}
/** What one view shows, and what it was chosen for. */
interface Drawn {
  buffer: GPUBuffer | undefined
  batches: Batch[]
  look: string
  news: number
}
export type XmasPipeline = (key: string, spec: XmasPass) => GPURenderPipeline | undefined

/** A tree that is wanted. `form` names its shape and `place` its ground. */
interface Wish {
  slot: number
  form: string
  place: string
  x: number
  y: number
  z: number
  ground: ChristmasTree['ground']
  grow: () => ChristmasTree
}
/** One part as it grew on one tree. */
interface Unit {
  part: GrownPart
  tree: ChristmasTree
  key: string
  rows: Partial<Record<XmasView, Rows>>
}
/** All that one look needs of a unit. */
interface Rows {
  sight: Sight
  chunks: readonly Chunk[]
}
interface Chunk {
  key: string
  pass: string
  mesh: Mesh
  rows: Float32Array
  instances: number
}
/** A unit never changes, so each view keeps the rows of its last sight. */
function rowsOf(unit: Unit, part: number, slot: number, sight: Sight) {
  const kept = unit.rows[sight.view]
  if (kept?.sight.pixels === sight.pixels && kept.sight.level === sight.level) return kept.chunks
  const [name, { passes }] = partList[part]!,
    known = new Map<string, { pass: string; mesh: Mesh; rows: number[]; instances: number }>()
  unit.part.aim(unit.tree, slot, sight, (pass, mesh, row) => {
    const key = `${name} ${pass} ${meshKey(mesh)}`,
      wide = 4 * passes[pass]!.rows
    if (row.length !== wide) throw Error(`${name} ${pass} takes ${wide / 4} rows`)
    let one = known.get(key)
    if (!one) {
      one = { pass: `${name} ${pass}`, mesh, rows: [], instances: 0 }
      known.set(key, one)
    }
    for (const value of row) one.rows.push(value)
    one.instances++
  })
  const chunks = [...known].map(([key, one]): Chunk => ({ ...one, key, rows: new Float32Array(one.rows) }))
  unit.rows[sight.view] = { sight, chunks }
  return chunks
}
/** A tree with all its parts. `grew` has the place it grew for, and `tree` the one of now. */
interface Standing {
  form: string
  grew: ChristmasTree
  tree: ChristmasTree
  units: readonly Unit[]
}
/** What grows beside the trees that are shown, until all of it is there. */
interface Job {
  s: Settings
  steps: { slot: number; part: number; key: string }[]
  trees: Map<number, ChristmasTree>
  done: Map<number, Map<number, Unit>>
  wishes: Map<number, Wish>
  grounds: number
}

const ownKeys = [...Object.keys(xmas.defaults), ...Object.keys(xmasChoices)] as (keyof Settings)[]
const formOf = (s: Settings, slot: number, { height, turn }: { height: number; turn: number }) =>
  [slot, height, turn, s.xmasKind, s.xmasWidth].join()
/** After some work, this many times as long goes to the rest of the scene, up
 * to so many milliseconds. */
const rest = 3,
  longestRest = 120
/** Milliseconds of short steps that fit into one frame together. */
const together = 2

/** The Christmas trees of a scene, or of a window. */
export class ChristmasTrees {
  readonly group: GPUBindGroup
  /** Changes whenever their shadows would. */
  revision = 0
  /** A shape or a setting has changed, and what it changes is still growing. */
  growing = false
  private wishes: readonly Wish[] = []
  private readonly shown = new Map<number, Standing>()
  private job: Job | undefined
  /** Counts what has finished growing. */
  private news = 0
  /** When the next step may begin. */
  private free = -Infinity
  private stands: readonly Stand[] = []
  private readonly look: GPUBuffer
  private readonly data = new Float32Array(floats)
  private readonly sent = new Float32Array(floats)
  private readonly drawn = Object.fromEntries(
    xmasViews.map(view => [view, { buffer: undefined, batches: [], look: '', news: 0 }]),
  ) as unknown as Record<XmasView, Drawn>
  private readonly meshes = new Map<string, { buffer: GPUBuffer; count: number }>()
  private readonly frustum = new Frustum()
  private readonly sphere = new Sphere()
  /** The clock of each part, and the time of the scene they were last set by. */
  private readonly beats = partList.map(() => 0)
  private time: number | undefined
  private place = ''
  private terrain: Terrain | undefined
  /** Counts the grounds they have stood on. */
  private grounds = 0

  constructor(
    private readonly device: GPUDevice,
    layout: GPUBindGroupLayout,
  ) {
    this.look = device.createBuffer({
      label: 'Christmas trees',
      size: 4 * floats,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    })
    this.group = device.createBindGroup({
      label: 'Christmas trees',
      layout,
      entries: [{ binding: 0, resource: { buffer: this.look } }],
    })
  }

  /** Whether there is or will be something to draw. */
  get any() {
    return !!(this.wishes.length || this.shown.size)
  }
  /** The trees that are shown, in the order of their slots. */
  get trees(): readonly ChristmasTree[] {
    return this.standing().map(([, { tree }]) => tree)
  }
  private standing() {
    return [...this.shown].sort(([a], [b]) => a - b)
  }

  /** Stand the trees of a scene. `area` names its ground. */
  plant(s: Settings, terrain: Terrain, area: string) {
    // The ground follows the scene as it was made, not a slider in the middle of an LFO.
    const place = [area, landKey(s, terrain), authoredSettings(s).opening, s.xmasTrees].join()
    if (this.place !== place || this.terrain !== terrain) {
      if (this.terrain !== terrain || !this.place.startsWith(`${area},`)) this.grounds++
      this.place = place
      this.terrain = terrain
      this.stands = standsOf(s, terrain)
    }
    this.wishes = this.stands.map(({ slot, placed, x, y, z, ground }) => ({
      slot,
      x,
      y,
      z,
      ground,
      form: formOf(s, slot, placed),
      place: [this.grounds, x, y, z].join(),
      grow: () => growTree(s, slot, placed, x, y, z, ground),
    }))
  }
  /** Grow a little of what the first picture will need. */
  ahead(s: Settings, terrain: Terrain, area: string) {
    this.plant(s, terrain, area)
    this.grow(s, false)
  }
  /** Stand exactly these trees, for a window or a study. */
  stand(trees: readonly ChristmasTree[]) {
    this.grounds++
    this.wishes = trees
      .slice(0, treeLimit)
      .map(tree => ({ ...tree, form: `${this.grounds}`, place: '', grow: () => tree }))
  }

  /** What would have to grow for the wishes and settings of now. */
  private plan(s: Settings): Job | undefined {
    const steps = this.wishes.flatMap(({ slot, form, place }) =>
      partList.flatMap(([, { grows, grounded }], part) => {
        const key = [
          form,
          grounded ? place : '',
          ...grows.map(own => (typeof own === 'function' ? own(s) : s[own])),
        ].join('|')
        return this.shown.get(slot)?.units[part]?.key === key ? [] : [{ slot, part, key }]
      }),
    )
    if (!steps.length) return
    return {
      s: Object.fromEntries(ownKeys.map(key => [key, s[key]])) as unknown as Settings,
      steps,
      trees: new Map(),
      done: new Map(),
      wishes: new Map(this.wishes.map(wish => [wish.slot, wish])),
      grounds: this.grounds,
    }
  }
  private step({ s, steps, trees, done, wishes }: Job) {
    const { slot, part, key } = steps.shift()!,
      wish = wishes.get(slot)!,
      { x, y, z, ground } = wish,
      old = this.shown.get(slot),
      [, { create, grounded }] = partList[part]!
    let form = trees.get(slot)
    if (!form) {
      form = old?.form === wish.form ? old.grew : wish.grow()
      trees.set(slot, form)
    }
    const moved = grounded && (form.x !== x || form.y !== y || form.z !== z || form.ground !== ground),
      tree = moved ? { ...form, x, y, z, ground } : form
    const unit: Unit = { part: create(), tree, key, rows: {} }
    unit.part.grow([tree], s)
    // Whoever looks at the old one will look at this one from the same place.
    for (const { sight } of Object.values(old?.units[part]?.rows ?? {})) rowsOf(unit, part, slot, sight)
    done.set(slot, (done.get(slot) ?? new Map<number, Unit>()).set(part, unit))
  }
  /** Everything of a job takes its place at once, so that no tree is half new. */
  private finish({ trees, done, wishes }: Job) {
    for (const { slot, x, y, z, ground } of this.wishes) {
      const grew = trees.get(slot),
        fresh = done.get(slot),
        wish = wishes.get(slot),
        old = this.shown.get(slot)
      if (!grew || !fresh || !wish) continue
      const units = partList.flatMap((_, i) => fresh.get(i) ?? old?.units[i] ?? [])
      if (units.length === partList.length)
        this.shown.set(slot, { form: wish.form, grew, tree: { ...grew, x, y, z, ground }, units })
    }
    this.news++
    this.revision++
  }
  /** Bring what is shown closer to what is wanted, all the way if it is `whole`. */
  private grow(s: Settings, whole: boolean) {
    const wanted = new Map(this.wishes.map(wish => [wish.slot, wish]))
    for (const [slot, one] of this.shown) {
      const wish = wanted.get(slot),
        { x, y, z } = one.tree
      if (!wish) this.shown.delete(slot)
      else if (wish.x === x && wish.y === y && wish.z === z) continue
      else one.tree = { ...one.tree, x: wish.x, y: wish.y, z: wish.z, ground: wish.ground }
      this.revision++
    }
    // The job was for a tree that is gone, or for another ground.
    if (
      whole ||
      (this.job &&
        (this.job.grounds !== this.grounds || [...this.job.wishes.keys()].some(slot => !wanted.has(slot))))
    )
      this.job = undefined
    const start = performance.now()
    if (whole || start >= this.free)
      for (;;) {
        this.job ??= this.plan(s)
        if (!this.job) break
        while (this.job.steps.length && (whole || performance.now() - start < together)) this.step(this.job)
        if (this.job.steps.length) break
        this.finish(this.job)
        this.job = undefined
        if (!whole) break
      }
    if (!whole) this.pause(performance.now() - start)
    this.growing = !!(this.job ?? this.plan(s))
  }

  /** Leave the next frames to the rest of the scene after so many milliseconds of work. */
  private pause(took: number) {
    const now = performance.now()
    if (took > together / 4) this.free = Math.min(now + longestRest, Math.max(this.free, now) + rest * took)
  }

  /** Catch up with the settings and the time. Call it once in each frame,
   * before anything is drawn. A picture that is kept has to be `whole`. */
  update(s: Settings, time: number, whole = false) {
    const { data, beats } = this,
      before = this.time
    this.time = time
    for (const [i, [, part]] of partList.entries()) {
      const rate = part.rate?.(s) ?? 0
      // A long pause of the picture is no reason to run through all of it.
      beats[i] =
        before === undefined ? time * rate : beats[i]! + Math.min(0.1, Math.max(0, time - before)) * rate
      const own = part.look?.(s, time, beats[i]!) ?? []
      if (own.length > 4 * ownRows) throw Error('Too many numbers for one part of a Christmas tree')
      data.set(own, 4 + 4 * ownRows * i)
    }
    // The first picture of a scene has its trees.
    this.grow(s, whole || before === undefined)
    data.set([s.xmasSnow, s.xmasSway, this.shown.size, time % waveRound])
    data.fill(0, treesFrom)
    for (const [slot, { tree }] of this.shown)
      data.set(
        [tree.x, tree.y, tree.z, tree.height, tree.radius, tree.trunk, tree.seed, tree.skirt],
        treesFrom + 8 * slot,
      )
    if (data.every((value, i) => value === this.sent[i])) return
    this.sent.set(data)
    this.device.queue.writeBuffer(this.look, 0, data)
  }

  /** Choose what the camera or the pool's mirror sees, and how finely to draw it.
   * `pixels` is how many a meter covers from one meter away. */
  aim(view: 'camera' | 'mirror', s: Settings, vp: Matrix4, eye: Vector3, pixels: number, level: number) {
    const cull = linearProjection(s),
      mirror = view === 'mirror',
      { frustum, sphere } = this
    if (cull) {
      frustum.setFromProjectionMatrix(vp, WebGPUCoordinateSystem)
      if (mirror) for (const plane of frustum.planes) plane.normal.y *= -1
    }
    const seen = this.trees.map(({ x, y, z, height, radius }) => {
      // With the topper, and with what lies around the foot.
      const top = height + topperReach(height, s.xmasTopperSize)
      sphere.center.set(x, y + 0.5 * top, z)
      sphere.radius = Math.hypot(0.5 * top + 0.12 * height, 1.6 * radius) + (mirror ? mirrorExtent(s) : 0)
      if (cull && !frustum.intersectsSphere(sphere)) return 0
      const up = Math.min(y + height, Math.max(y, eye.y)),
        wide = radius * Math.max(0.1, 1 - (up - y) / height)
      const near = Math.max(
        0.25,
        Math.hypot(Math.max(0, Math.hypot(x - eye.x, z - eye.z) - wide), up - eye.y),
      )
      return 1.2 ** Math.round(Math.log(pixels / near) / Math.log(1.2))
    })
    this.collect(view, seen, level)
  }
  /** Everything for the sun's map, or for a small picture that looks every way. */
  all(view: 'sun' | 'around', level: number) {
    this.collect(
      view,
      this.trees.map(() => 60),
      level,
    )
  }
  private collect(view: XmasView, seen: readonly number[], level: number) {
    const target = this.drawn[view],
      look = [this.revision, level, ...seen].join()
    if (target.look === look) return
    target.look = look
    const start = performance.now(),
      known = new Map<string, Batch>()
    // The nearest first hides the most of the rest.
    const order = seen
      .map((pixels, at) => ({ pixels, at }))
      .filter(({ pixels }) => pixels)
      .sort((a, b) => b.pixels - a.pixels)
    const standing = this.standing()
    for (const i of partList.keys())
      for (const { pixels, at } of order) {
        const [slot, { units }] = standing[at]!
        for (const { key, pass, mesh, rows, instances } of rowsOf(units[i]!, i, slot, {
          view,
          pixels,
          level,
        })) {
          let batch = known.get(key)
          if (!batch) {
            batch = { pass, mesh, rows: [], first: 0, instances: 0 }
            known.set(key, batch)
          }
          batch.rows.push(rows)
          batch.instances += instances
        }
      }
    const last = ({ pass }: Batch) => +!!partPass(xmasPasses, pass).cut
    target.batches = [...known.values()].sort((a, b) => last(a) - last(b))
    const total = target.batches.reduce(
      (sum, { rows }) => rows.reduce((all, { length }) => all + length, sum),
      0,
    )
    if (total) {
      if (!target.buffer || target.buffer.size < 4 * total) {
        target.buffer?.destroy()
        target.buffer = this.device.createBuffer({
          label: `Christmas trees, ${view}`,
          size: 4 * Math.ceil(1.3 * total),
          usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
        })
      }
      const all = new Float32Array(total)
      let at = 0
      for (const batch of target.batches) {
        batch.first = 4 * at
        for (const rows of batch.rows) {
          all.set(rows, at)
          at += rows.length
        }
        batch.rows = []
      }
      this.device.queue.writeBuffer(target.buffer, 0, all)
    }
    // What has just grown costs this as well, and the next has to wait for it. A camera that moves holds nothing up.
    if (target.news !== this.news) this.pause(performance.now() - start)
    target.news = this.news
  }
  private mesh(mesh: Mesh) {
    const key = meshKey(mesh)
    let known = this.meshes.get(key)
    if (!known) {
      const data = meshIndices(mesh)
      const buffer = this.device.createBuffer({
        label: 'Christmas mesh',
        size: 4 * Math.ceil(data.byteLength / 4),
        usage: GPUBufferUsage.INDEX | GPUBufferUsage.COPY_DST,
      })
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
      const spec = partPass(xmasPasses, key),
        look = !!spec.blend === blended && pipeline(key, spec)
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
