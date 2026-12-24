import { Matrix4, Vector3 } from 'three'
import { deerKinds } from '../sim/deer'
import { deerLimit, deerRoles } from '../sim/placed-deer'
import type { Settings } from '../sim/settings'
import type { Terrain } from '../sim/terrain'
import { headUniforms } from './deer-head'
import { deerLevels, headOf } from './deer-mesh'
import { deerMotion } from './deer-motion'
import { poseFloats, solvePose, type DeerPose } from './deer-pose'
import { jointIndex, rigOf, type Joint, type Point3 } from './deer-rig'
import { herdOf, type Deer } from './deer-sites'
import { DeerSkins, type Drawn } from './deer-skins'

/** Numbers of the shader's DeerLook and of its DeerPose. */
const lookFloats = 32, headFloats = 56
const looksAt = deerLimit * poseFloats, headsAt = looksAt + deerLimit * lookFloats
const floats = headsAt + deerLimit * headFloats

/** The passes that draw a herd. A shadow needs no hairs. */
export interface DeerPipes { body: GPURenderPipeline; head: GPURenderPipeline; hair?: GPURenderPipeline }
/** Deer on one patch of ground. Herds share nothing but the skins, so a
 * window can draw one deer of its own beside the pool. */
export class DeerHerd {
  readonly group: GPUBindGroup
  deer: readonly Deer[] = []
  private readonly buffer: GPUBuffer
  private readonly data = new Float32Array(floats)
  private readonly skins: DeerSkins
  private key = ''
  private terrain: Terrain | undefined
  private antlers = 0
  /** The antlers each male wore in the last picture. */
  private readonly worn = new Map<string, Drawn>()
  /** Changes whenever their shadows would. */
  revision = 0

  constructor(private readonly device: GPUDevice, layout: GPUBindGroupLayout) {
    this.skins = DeerSkins.of(device)
    this.buffer = device.createBuffer({ label: 'Deer', size: 4 * floats, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST })
    this.group = device.createBindGroup({ layout, entries: [{ binding: 0, resource: { buffer: this.buffer } }] })
  }

  /** Bring the deer of a scene. `place` names its ground. */
  gather(s: Settings, terrain: Terrain, place: string) {
    const key = [place, s.deer, s.deerKind, s.deerSize, s.opening].join()
    if (this.key === key && this.terrain === terrain) return
    this.key = key
    this.terrain = terrain
    this.deer = herdOf(s, terrain)
    this.revision++
  }
  /** Stand exactly these deer, for a window or a study. */
  stand(deer: readonly Deer[]) {
    this.deer = deer.slice(0, deerLimit)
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
  /** Settles when a first skin of every deer is there. */
  dress() {
    return this.skins.ready(this.deer.flatMap(({ animal }) => (['body', 'head'] as const).map((part) => ({ part, animal, level: 2 }))))
  }
  /** Settles when the skins of the last picture have become as fine as it asked. */
  get building() {
    return this.skins.building
  }
  /** Where a point of the standing animal is in the last pose, if it moves with this joint. */
  where(id: number, joint: Joint, [x, y, z]: Point3) {
    const m = this.data.subarray(id * poseFloats + 12 * jointIndex[joint])
    const row = (i: number) => m[i]! * x + m[i + 1]! * y + m[i + 2]! * z + m[i + 3]!
    return new Vector3(row(0), row(4), row(8))
  }
  /** `level` runs from 0, the finest, to deerLevels - 1. With `wait`, as for a
   * photo, the right skins are built first. A live frame takes the nearest that is ready. */
  draw(pass: GPURenderPassEncoder, pipes: DeerPipes, wait: boolean, level: (deer: Deer) => number) {
    if (!this.deer.length) return
    pass.setBindGroup(1, this.group)
    const { skins, antlers: age } = this
    const herd = this.deer.map(({ animal, seed }, id) => ({ id, animal, seed, level: Math.min(deerLevels - 1, Math.max(0, level(this.deer[id]!))) }))
    const skin = (part: Drawn | undefined, id: number) => {
      if (!part) return
      pass.setVertexBuffer(0, part.vertices)
      pass.setIndexBuffer(part.indices, 'uint32')
      pass.drawIndexed(part.count, 1, 0, 0, id)
    }
    pass.setPipeline(pipes.body)
    for (const { id, animal, seed, level } of herd) {
      skin(skins.get({ part: 'body', animal, level }, wait), id)
      if (animal.role !== 'male' || age <= 0) continue
      // While they grow under a slider, the last pair stays until the next is built.
      const who = `${animal.kind} ${seed}`, horns = skins.get({ part: 'antlers', animal, level, age, seed }, wait) ?? this.worn.get(who)
      if (horns) this.worn.set(who, horns)
      skin(horns, id)
    }
    pass.setPipeline(pipes.head)
    const heads = herd.map(({ animal, level }) => skins.get({ part: 'head', animal, level }, wait))
    for (const [id, head] of heads.entries()) skin(head, id)
    if (!pipes.hair) return
    pass.setPipeline(pipes.hair)
    for (const [id, { hairs, strands } = { hairs: undefined, strands: 0 }] of heads.entries()) {
      if (!hairs) continue
      pass.setVertexBuffer(0, hairs)
      // The first vertex tells the shader whose hair it is, see deerHairVS.
      pass.draw(5, strands, 8 * id)
    }
  }
  destroy() {
    this.buffer.destroy()
    this.skins.leave()
  }
}
