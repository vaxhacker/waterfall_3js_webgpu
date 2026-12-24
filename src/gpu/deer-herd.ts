import { Matrix4 } from 'three'
import { deerKinds } from '../sim/deer'
import type { Settings } from '../sim/settings'
import type { Terrain } from '../sim/terrain'
import { headUniforms } from './deer-head'
import { antlerMesh, deerLevels, deerSkin, headLevel, headOf, headSkin } from './deer-mesh'
import { deerMotion } from './deer-motion'
import { poseFloats, solvePose, type DeerPose } from './deer-pose'
import { deerRoles, jointIndex, rigOf, type Animal } from './deer-rig'
import { herdOf, type Deer } from './deer-sites'

/** The most deer one herd can hold, as deer.wgsl has room for. */
export const mostDeer = 9
/** Numbers of the shader's DeerLook and of its DeerPose. */
const lookFloats = 32, headFloats = 56
const looksAt = mostDeer * poseFloats, headsAt = looksAt + mostDeer * lookFloats
const floats = headsAt + mostDeer * headFloats

/** The passes that draw a herd. A shadow needs no hairs. */
export interface DeerPipes { body: GPURenderPipeline; head: GPURenderPipeline; hair?: GPURenderPipeline }
interface Drawn { vertices: GPUBuffer; indices: GPUBuffer; count: number; hairs?: GPUBuffer | undefined; strands: number }
interface Made { vertices: ArrayBuffer; indices: Uint32Array; hairs?: ArrayBuffer }

/** Skins are made once for each animal and level, for all herds of a device. */
class Skins {
  users = 0
  private readonly made = new Map<string, Drawn | undefined>()
  constructor(private readonly device: GPUDevice) {}
  private get(key: string, make: () => Made) {
    if (!this.made.has(key)) this.made.set(key, this.upload(key, make()))
    return this.made.get(key)
  }
  private upload(label: string, { vertices, indices, hairs }: Made): Drawn | undefined {
    if (!indices.length) return
    const buffer = (data: ArrayBuffer | Uint32Array<ArrayBuffer>, usage: number) => {
      const made = this.device.createBuffer({ label, size: data.byteLength, usage: usage | GPUBufferUsage.COPY_DST })
      this.device.queue.writeBuffer(made, 0, data)
      return made
    }
    return {
      vertices: buffer(vertices, GPUBufferUsage.VERTEX), indices: buffer(indices as Uint32Array<ArrayBuffer>, GPUBufferUsage.INDEX), count: indices.length,
      hairs: hairs?.byteLength ? buffer(hairs, GPUBufferUsage.VERTEX) : undefined, strands: (hairs?.byteLength ?? 0) / 32,
    }
  }
  body(animal: Animal, level: number) {
    return this.get(`${animal.kind} ${animal.role} body ${level}`, () => deerSkin(animal, level))
  }
  head(animal: Animal, level: number) {
    return this.get(`${animal.kind} ${animal.role} head ${headLevel(level)}`, () => headSkin(animal, level))
  }
  antlers(animal: Animal, age: number, seed: number, level: number) {
    if (animal.role !== 'male' || age <= 0) return
    return this.get(`${animal.kind} antlers ${age} ${seed} ${level}`, () => antlerMesh(animal, age, seed, level))
  }
  destroy() {
    for (const drawn of this.made.values()) { drawn?.vertices.destroy(); drawn?.indices.destroy(); drawn?.hairs?.destroy() }
  }
}
const shared = new WeakMap<GPUDevice, Skins>()

/** Deer on one patch of ground. Herds share nothing but the skins, so a
 * window can draw one deer of its own beside the pool. */
export class DeerHerd {
  readonly group: GPUBindGroup
  deer: readonly Deer[] = []
  private readonly buffer: GPUBuffer
  private readonly data = new Float32Array(floats)
  private readonly skins: Skins
  private key = ''
  private terrain: Terrain | undefined
  private antlers = 0
  /** Changes whenever their shadows would. */
  revision = 0

  constructor(private readonly device: GPUDevice, layout: GPUBindGroupLayout) {
    this.skins = shared.get(device) ?? new Skins(device)
    shared.set(device, this.skins)
    this.skins.users++
    this.buffer = device.createBuffer({ label: 'Deer', size: 4 * floats, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST })
    this.group = device.createBindGroup({ layout, entries: [{ binding: 0, resource: { buffer: this.buffer } }] })
  }

  /** Bring the deer of a scene. `place` names its ground. */
  gather(s: Settings, terrain: Terrain, place: string) {
    const key = [place, s.deer, s.deerKind, s.deerPlace, s.deerHerd, s.deerBucks, s.deerFawns, s.deerSize].join()
    if (this.key === key && this.terrain === terrain) return
    this.key = key
    this.terrain = terrain
    this.deer = herdOf(s, terrain)
    this.revision++
  }
  /** Stand exactly these deer, for a window or a study. */
  stand(deer: readonly Deer[]) {
    this.deer = deer.slice(0, mostDeer)
    this.revision++
  }
  /** Pose every deer for this moment and hand their looks to the shader. */
  move(s: Settings, time: number, poses?: readonly DeerPose[]) {
    this.antlers = Math.round(20 * s.deerAntlers) / 20
    for (const [i, deer] of this.deer.entries()) {
      const pose = poses?.[i] ?? deerMotion(deer, s, time), { animal, seed, size } = deer, rig = rigOf(animal)
      solvePose(rig, pose, this.data, i * poseFloats, size)
      const { at: { head: atlas }, ring: { middle, axis } } = rig, { form, scale } = headOf(animal)
      this.data.set([
        deerKinds.indexOf(animal.kind), deerRoles.indexOf(animal.role), seed, size,
        s.deerWinter, s.deerColor, s.deerSpots, s.deerFur,
        s.deerWet, s.deerVelvet, this.antlers, pose.blink,
        pose.breath, pose.x, pose.y, pose.z,
        ...atlas, scale,
        ...axis, middle[0] * axis[0] + middle[1] * axis[1] + middle[2] * axis[2],
      ], looksAt + lookFloats * i)
      // The head is modelled about its atlas, so its frame is the joint and the way there.
      const m = this.data.subarray(i * poseFloats + 12 * jointIndex.head)
      const frame = new Matrix4().set(m[0]!, m[1]!, m[2]!, m[3]!, m[4]!, m[5]!, m[6]!, m[7]!, m[8]!, m[9]!, m[10]!, m[11]!, 0, 0, 0, 1)
        .multiply(new Matrix4().makeTranslation(...atlas)).multiply(new Matrix4().makeScale(scale, scale, scale))
      const [up, left] = pose.gaze, [l, r] = pose.ears
      this.data.set(headUniforms(form, frame.elements, {
        gaze: [-left, up, left, up], ears: [...l, ...r], lids: [pose.blink, pose.blink], jaw: pose.jaw, breath: pose.breath,
        winter: s.deerWinter, chance: seed, pupils: pose.head[0], shine: 0,
      }), headsAt + headFloats * i)
    }
    this.device.queue.writeBuffer(this.buffer, 0, this.data)
  }
  /** `level` runs from 0, the finest, to deerLevels - 1. */
  draw(pass: GPURenderPassEncoder, pipes: DeerPipes, level: (deer: Deer) => number) {
    if (!this.deer.length) return
    pass.setBindGroup(1, this.group)
    const herd = this.deer.map((deer, id) => ({ id, animal: deer.animal, seed: deer.seed, fine: Math.min(deerLevels - 1, Math.max(0, level(deer))) }))
    const skin = (part: Drawn | undefined, id: number) => {
      if (!part) return
      pass.setVertexBuffer(0, part.vertices)
      pass.setIndexBuffer(part.indices, 'uint32')
      pass.drawIndexed(part.count, 1, 0, 0, id)
    }
    pass.setPipeline(pipes.body)
    for (const { id, animal, seed, fine } of herd) {
      skin(this.skins.body(animal, fine), id)
      skin(this.skins.antlers(animal, this.antlers, seed, fine), id)
    }
    pass.setPipeline(pipes.head)
    for (const { id, animal, fine } of herd) skin(this.skins.head(animal, fine), id)
    if (!pipes.hair) return
    pass.setPipeline(pipes.hair)
    for (const { id, animal, fine } of herd) {
      const { hairs, strands } = this.skins.head(animal, fine) ?? {}
      if (!hairs) continue
      pass.setVertexBuffer(0, hairs)
      // The first vertex tells the shader whose hair it is, see deerHairVS.
      pass.draw(5, strands, 8 * id)
    }
  }
  destroy() {
    this.buffer.destroy()
    if (--this.skins.users) return
    this.skins.destroy()
    shared.delete(this.device)
  }
}
