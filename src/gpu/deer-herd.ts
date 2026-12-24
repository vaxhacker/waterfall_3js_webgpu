import type { Settings } from '../sim/settings'
import type { Terrain } from '../sim/terrain'
import { type Mesh } from './deer-form'
import { antlerMesh, deerLevels, deerSkin } from './deer-mesh'
import { deerMotion } from './deer-motion'
import { poseFloats, solvePose, type DeerPose } from './deer-pose'
import { deerRoles, rigOf, type Animal } from './deer-rig'
import { deerKinds } from '../sim/deer'
import { herdOf, type Deer } from './deer-sites'

/** The most deer one herd can hold, as deer.wgsl has room for. */
export const mostDeer = 9
/** Rows of the shader's look of one deer, see DeerLook in deer.wgsl. */
const lookRows = 8
const floats = mostDeer * (poseFloats + 4 * lookRows)

interface Drawn { vertices: GPUBuffer; indices: GPUBuffer; count: number }
/** Skins are made once for each animal and level, for all herds of a device. */
class Skins {
  users = 0
  private readonly made = new Map<string, Drawn | undefined>()
  constructor(private readonly device: GPUDevice) {}
  private get(key: string, make: () => Mesh) {
    if (!this.made.has(key)) this.made.set(key, this.upload(key, make()))
    return this.made.get(key)
  }
  private upload(label: string, { vertices, indices }: Mesh): Drawn | undefined {
    if (!indices.length) return
    const buffer = (data: ArrayBuffer | Uint32Array<ArrayBuffer>, usage: number) => {
      const made = this.device.createBuffer({ label, size: data.byteLength, usage: usage | GPUBufferUsage.COPY_DST })
      this.device.queue.writeBuffer(made, 0, data)
      return made
    }
    return { vertices: buffer(vertices, GPUBufferUsage.VERTEX), indices: buffer(indices as Uint32Array<ArrayBuffer>, GPUBufferUsage.INDEX), count: indices.length }
  }
  skin(animal: Animal, level: number) {
    return this.get(`${animal.kind} ${animal.role} skin ${level}`, () => deerSkin(animal, level))
  }
  antlers(animal: Animal, age: number, seed: number, level: number) {
    if (animal.role !== 'male' || age <= 0) return
    return this.get(`${animal.kind} antlers ${age} ${seed} ${level}`, () => antlerMesh(animal, age, seed, level))
  }
  destroy() {
    for (const drawn of this.made.values()) { drawn?.vertices.destroy(); drawn?.indices.destroy() }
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
      const pose = poses?.[i] ?? deerMotion(deer, s, time), { animal, seed, size } = deer
      solvePose(rigOf(animal), pose, this.data, i * poseFloats, size)
      const kind = deerKinds.indexOf(animal.kind), role = deerRoles.indexOf(animal.role)
      this.data.set([
        kind, role, seed, size,
        s.deerWinter, s.deerColor, s.deerSpots, s.deerFur,
        s.deerWet, s.deerVelvet, this.antlers, pose.blink,
        pose.breath, pose.x, pose.y, pose.z,
      ], mostDeer * poseFloats + 4 * lookRows * i)
    }
    this.device.queue.writeBuffer(this.buffer, 0, this.data)
  }
  /** `level` runs from 0, the finest, to deerLevels - 1. */
  draw(pass: GPURenderPassEncoder, level: (deer: Deer) => number) {
    if (!this.deer.length) return
    pass.setBindGroup(1, this.group)
    for (const [i, deer] of this.deer.entries()) {
      const fine = Math.min(deerLevels - 1, Math.max(0, level(deer)))
      for (const part of [this.skins.skin(deer.animal, fine), this.skins.antlers(deer.animal, this.antlers, deer.seed, fine)]) {
        if (!part) continue
        pass.setVertexBuffer(0, part.vertices)
        pass.setIndexBuffer(part.indices, 'uint32')
        pass.drawIndexed(part.count, 1, 0, 0, i)
      }
    }
  }
  destroy() {
    this.buffer.destroy()
    if (--this.skins.users) return
    this.skins.destroy()
    shared.delete(this.device)
  }
}
