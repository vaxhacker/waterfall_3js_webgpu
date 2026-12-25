import { Frustum, Sphere, WebGPUCoordinateSystem, type Matrix4, type Vector3 } from 'three'
import { branchBudget, branchFrame, branchLimit } from '../sim/branches'
import type { Simulation } from '../sim/dynamics'
import type { Settings } from '../sim/settings'
import { linearProjection, mirrorExtent } from './scan-visibility'
import { buildForms, formFloats } from './vine-forms'
import { pieceWords, type Vines } from './vine-parts'

export const bareBranches = new Float32Array(2 * branchLimit)

const stride = 4 * pieceWords
export const vineLayout: GPUVertexBufferLayout[] = [
  { arrayStride: 4 * formFloats, attributes: [
    { shaderLocation: 0, offset: 0, format: 'float32x4' }, { shaderLocation: 1, offset: 16, format: 'float32x2' }] },
  { arrayStride: stride, stepMode: 'instance', attributes: [
    { shaderLocation: 2, offset: 0, format: 'float32x4' }, { shaderLocation: 3, offset: 16, format: 'float32x4' },
    { shaderLocation: 4, offset: 32, format: 'snorm16x4' }, { shaderLocation: 5, offset: 40, format: 'unorm8x4' },
    { shaderLocation: 6, offset: 44, format: 'unorm8x4' }, { shaderLocation: 7, offset: 48, format: 'uint32' }] },
]
export const leeLayout: GPUVertexBufferLayout = { arrayStride: stride, stepMode: 'instance', attributes: [
  ...[0, 1, 2, 3].map((i): GPUVertexAttribute => ({ shaderLocation: i, offset: 12 * i, format: 'float32x3' })),
  { shaderLocation: 4, offset: 48, format: 'uint32' }] }

/** The lists that bend a shape, and which. */
const drawn = [['wood', 'wood'], ['leaf', 'leaf'], ['fill', 'leaf'], ['bloom', 'flower']] as const
type Level = 0 | 1 | 2 | 3
interface Run { form: { first: number; count: number }; from: number; to: number }
interface Seen { runs: Run[]; lee: [from: number, to: number][] }

/** The vines of one landscape. All of them bend the same few shapes. */
export class BranchDraw {
  readonly frame = new Float32Array(bareBranches.length)
  private readonly shadow = new Float32Array(bareBranches.length)
  private previous = -Infinity
  private casting = false
  private readonly forms: { points: GPUBuffer; faces: GPUBuffer; levels: ReturnType<typeof buildForms>['levels'] }
  private readonly look: GPUBuffer
  private readonly group: GPUBindGroup
  private vines: Vines | undefined
  private pieces: GPUBuffer | undefined
  private readonly views: Record<'camera' | 'mirror' | 'all', Seen> =
    { camera: { runs: [], lee: [] }, mirror: { runs: [], lee: [] }, all: { runs: [], lee: [] } }
  /** The plants that show in this frame, from and to, for every entry of the bounds. */
  private shown: [from: number, to: number][] = []
  private filled = true
  private readonly frustum = new Frustum()
  private readonly sphere = new Sphere()
  /** Changes whenever the shade of the vines would. */
  revision = 0

  constructor(private readonly device: GPUDevice, layout: GPUBindGroupLayout, private readonly small: boolean) {
    const { points, faces, levels } = buildForms()
    this.forms = { levels, points: this.upload('Vine forms', points, GPUBufferUsage.VERTEX), faces: this.upload('Vine faces', faces, GPUBufferUsage.INDEX) }
    this.look = device.createBuffer({ label: 'Vine look', size: 16, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST })
    this.group = device.createBindGroup({ layout, entries: [{ binding: 0, resource: { buffer: this.look } }] })
  }
  private upload(label: string, data: ArrayBuffer | Float32Array<ArrayBuffer> | Uint32Array<ArrayBuffer>, usage: number) {
    const buffer = this.device.createBuffer({ label, size: Math.max(4, data.byteLength), usage: usage | GPUBufferUsage.COPY_DST })
    if (data.byteLength) this.device.queue.writeBuffer(buffer, 0, data)
    return buffer
  }

  update(s: Settings, sim: Simulation, hz: number) {
    const { branches = [], vines } = sim.terrain!
    if (this.vines !== vines) {
      this.pieces?.destroy()
      this.vines = vines
      this.pieces = vines && this.upload('Vines', vines.data, GPUBufferUsage.VERTEX)
      this.revision++
    }
    const n = Math.min(branchFrame(s, sim, this.frame), branches.length)
    this.frame.fill(0, 2 * n)
    // Bare roots lose the leaves above them as the root share rises.
    this.device.queue.writeBuffer(this.look, 0, new Float32Array([Math.min(1, 1.35 * (1 - s.branchRoots)), 0, 0, 0]))
    const budget = branchBudget(s), clocked = vines ? vines.bounds.length / 4 - vines.clumps.length : 0
    this.filled = s.quality !== 'Low'
    this.shown = Array.from({ length: clocked }, (_, i) => [i, i < budget && this.frame[2 * i] ? i + 1 : i])
    for (const { first, prop, hang, priorities } of vines?.clumps ?? []) {
      const reach = (hang ? s.vineDrop : s.vineDensity) * (prop ? s.vineWall : s.vineRock), end = priorities.findIndex((priority) => priority > reach)
      this.shown.push([first, first + (end < 0 ? priorities.length : end)])
    }
    if (!s.shadows) return
    // Let moving wetness use the existing plant shadow cadence. Preserve
    // immediate slider edits while paused, including a density of zero.
    const last = this.previous
    this.previous = sim.time
    const moving = sim.time > last && Math.floor(sim.time * hz) === Math.floor(last * hz)
    if (moving && this.casting === !!n) return
    this.casting = !!n
    for (let i = 0; i < this.frame.length; i++) {
      if (Math.abs(this.frame[i]! - this.shadow[i]!) > 0.02) {
        this.shadow.set(this.frame)
        this.revision++
        break
      }
    }
  }

  /** Choose the plants in sight and how finely to bend each. `pixels` is how
   * many a meter covers at a distance of one meter. */
  aim(view: 'camera' | 'mirror', s: Settings, vp: Matrix4, eye: Vector3, pixels: number, finest: Level) {
    const { frustum, sphere } = this, cull = linearProjection(s), mirror = view === 'mirror'
    if (cull) {
      frustum.setFromProjectionMatrix(vp, WebGPUCoordinateSystem)
      if (mirror) for (const plane of frustum.planes) plane.normal.y *= -1
    }
    const slack = 0.15 + 0.1 * s.vineWind * (1 + Math.abs(s.wind)) + 0.03 * s.fanPower + (mirror ? mirrorExtent(s) : 0)
    this.list(view, (i) => {
      const [x, y, z, r] = this.vines!.bounds.subarray(4 * i, 4 * i + 4) as unknown as [number, number, number, number]
      sphere.center.set(x, y, z)
      sphere.radius = r * Math.max(1, 0.75 * s.vineSize) + slack
      if (cull && !frustum.intersectsSphere(sphere)) return
      // A leaf is about 16 centimeters long.
      const leaf = 0.16 * s.vineSize * pixels / Math.max(0.3, Math.hypot(x - eye.x, y - eye.y, z - eye.z) - 0.7 * r)
      return Math.min(finest, leaf > 60 ? 3 : leaf > 18 ? 2 : leaf > 7 ? 1 : 0) as Level
    })
  }

  private list(view: keyof BranchDraw['views'], levelOf: (entry: number) => Level | undefined) {
    const { vines, forms } = this, seen: Seen = { runs: [], lee: [] }
    this.views[view] = seen
    if (!vines) return
    const picked = this.shown.flatMap(([a, b], i) => {
      const level = a < b ? levelOf(i) : undefined
      return level === undefined ? [] : [{ a, b, level }]
    })
    for (const [key, form] of drawn) if (key !== 'fill' || this.filled) for (const { a, b, level } of picked) {
      const from = vines.spans[key][a]!, to = vines.spans[key][b]!, last = seen.runs.at(-1), shape = forms.levels[level]![form]
      if (from === to) continue
      if (last?.to === from && last.form === shape) last.to = to
      else seen.runs.push({ form: shape, from, to })
    }
    for (const { a, b } of picked) {
      const from = vines.spans.shade[a]!, to = vines.spans.shade[b]!, last = seen.lee.at(-1)
      if (last?.[1] === from) last[1] = to
      else if (from < to) seen.lee.push([from, to])
    }
  }

  /** `all` is for the sun and the sky capture, which are not drawn in every frame. */
  draw(pass: GPURenderPassEncoder, view: 'camera' | 'mirror' | 'all') {
    // A strand is small in the shadow map. The plants with a clock stand closer.
    const clocked = this.shown.length - (this.vines?.clumps.length ?? 0)
    if (view === 'all') this.list('all', (i) => i < clocked && !this.small ? 1 : 0)
    const { runs } = this.views[view]
    if (!runs.length) return
    pass.setBindGroup(1, this.group)
    pass.setVertexBuffer(0, this.forms.points)
    pass.setVertexBuffer(1, this.pieces!)
    pass.setIndexBuffer(this.forms.faces, 'uint32')
    for (const { form, from, to } of runs) pass.drawIndexed(form.count, to - from, form.first, 0, from)
  }
  /** Darken the stone behind the plants, before they are drawn. */
  shade(pass: GPURenderPassEncoder, view: 'camera' | 'mirror') {
    const { lee } = this.views[view]
    if (!lee.length) return
    pass.setBindGroup(1, this.group)
    pass.setVertexBuffer(0, this.pieces!)
    for (const [from, to] of lee) pass.draw(6, to - from, 0, from)
  }
  destroy() {
    this.pieces?.destroy()
    this.look.destroy()
    this.forms.points.destroy()
    this.forms.faces.destroy()
  }
}
