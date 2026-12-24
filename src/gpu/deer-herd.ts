import { Matrix4, Vector3 } from 'three'
import { deerKinds } from '../sim/deer'
import { deerLimit, deerRoles } from '../sim/placed-deer'
import type { Settings } from '../sim/settings'
import type { Terrain } from '../sim/terrain'
import { headUniforms } from './deer-head'
import { headForm } from './deer-head-forms'
import { deerLevels } from './deer-mesh'
import { deerMotion } from './deer-motion'
import { poseFloats, solvePose, type DeerPose } from './deer-pose'
import { jointIndex, rigOf, type Joint, type Point3 } from './deer-rig'
import { herdOf, type Deer } from './deer-sites'
import { DeerSkins, type Drawn } from './deer-skins'

/** Numbers of the shader's DeerLook and of its DeerPose. */
const lookFloats = 32, headFloats = 56, groundFloats = 32
const looksAt = deerLimit * poseFloats, headsAt = looksAt + deerLimit * lookFloats, groundsAt = headsAt + deerLimit * headFloats
const floats = groundsAt + deerLimit * groundFloats

/** Five spots of shade: under each hoof, darker the nearer it is to the
 * ground, and under the body. Then the slope of the ground at each. */
function shadeUnder({ ground, size, animal, stance }: Deer, { feet, x, z }: DeerPose) {
  const spots = [...feet, { x, z, y: undefined }], tall = size * rigOf(animal).at.bladeL[1], e = .08
  return [
    ...spots.flatMap(({ x, y, z }) => {
      const floor = ground(x, z)
      return [x, floor, z, y === undefined ? stance === 'Lying down' ? .85 : .5 : .8 * Math.max(0, 1 - Math.max(0, y - floor) / (.09 * tall))]
    }),
    ...spots.flatMap(({ x, z }) => [(ground(x + e, z) - ground(x - e, z)) / (2 * e), (ground(x, z + e) - ground(x, z - e)) / (2 * e)]),
  ]
}

/** The passes that draw a herd. A shadow map needs neither hairs nor the
 * shade on the ground. */
export interface DeerPipes { body: GPURenderPipeline; head: GPURenderPipeline; hair?: GPURenderPipeline; fur?: GPURenderPipeline; ground?: GPURenderPipeline }
/** Deer on one patch of ground. Herds share nothing but the skins, so a
 * window can draw one deer of its own beside the pool. */
export class DeerHerd {
  readonly group: GPUBindGroup
  deer: readonly Deer[] = []
  private readonly buffer: GPUBuffer
  private readonly data = new Float32Array(floats)
  /** What the shader has. */
  private readonly sent = new Float32Array(floats)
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
  /** Pose every deer for this moment and hand their looks to the shader. False
   * when all of them are just as they were. */
  move(s: Settings, time: number, poses?: readonly DeerPose[]) {
    this.antlers = Math.round(20 * s.deerAntlers) / 20
    for (const [i, deer] of this.deer.entries()) {
      const pose = poses?.[i] ?? deerMotion(deer, s, time), { animal, seed, size } = deer, rig = rigOf(animal)
      solvePose(rig, pose, this.data, i * poseFloats, size)
      const { at: { head: atlas }, ring: { middle, axis }, skull } = rig
      this.data.set([
        deerKinds.indexOf(animal.kind), deerRoles.indexOf(animal.role), seed, size,
        s.deerWinter, s.deerColor, s.deerSpots, s.deerFur,
        s.deerWet, s.deerVelvet, this.antlers, pose.blink,
        pose.breath, pose.x, pose.y, pose.z,
        ...atlas, skull / .3,
        ...axis, middle[0] * axis[0] + middle[1] * axis[1] + middle[2] * axis[2],
        rig.at.bladeL[1], skull, Math.sin(pose.heading), Math.cos(pose.heading),
      ], looksAt + lookFloats * i)
      // The head is modelled about its atlas, so its frame is the joint and the way there.
      const m = this.data.subarray(i * poseFloats + 12 * jointIndex.head)
      const frame = new Matrix4().set(m[0]!, m[1]!, m[2]!, m[3]!, m[4]!, m[5]!, m[6]!, m[7]!, m[8]!, m[9]!, m[10]!, m[11]!, 0, 0, 0, 1)
        .multiply(new Matrix4().makeTranslation(...atlas))
      const [up, left] = pose.gaze, [l, r] = pose.ears
      this.data.set(headUniforms(headForm(animal), frame.elements, {
        gaze: [-left, up, left, up], ears: [...l, ...r], lids: [pose.blink, pose.blink], jaw: pose.jaw, breath: pose.breath,
        winter: s.deerWinter, chance: seed, pupils: pose.head[0], shine: 0,
      }), headsAt + headFloats * i)
      this.data.set(shadeUnder(deer, pose), groundsAt + groundFloats * i)
    }
    if (this.data.every((value, i) => value === this.sent[i])) return false
    this.sent.set(this.data)
    this.device.queue.writeBuffer(this.buffer, 0, this.data)
    return true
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
    // The first vertex tells the shader whose hair it is, see deerHairVS.
    const hairy = (pipe: GPURenderPipeline | undefined, parts: readonly (Drawn | undefined)[]) => {
      if (!pipe) return
      pass.setPipeline(pipe)
      for (const [id, { hairs, strands } = { hairs: undefined, strands: 0 }] of parts.entries()) {
        if (!hairs) continue
        pass.setVertexBuffer(0, hairs)
        pass.draw(5, strands, 8 * id)
      }
    }
    pass.setPipeline(pipes.body)
    const bodies = herd.map(({ animal, level }) => skins.get({ part: 'body', animal, level }, wait))
    for (const { id, animal, seed, level } of herd) {
      skin(bodies[id], id)
      if (animal.role !== 'male' || age <= 0) continue
      // While they grow under a slider, the last pair stays until the next is built.
      const who = `${animal.kind} ${seed}`, horns = skins.get({ part: 'antlers', animal, level, age, seed }, wait) ?? this.worn.get(who)
      if (horns) this.worn.set(who, horns)
      skin(horns, id)
    }
    pass.setPipeline(pipes.head)
    const heads = herd.map(({ animal, level }) => skins.get({ part: 'head', animal, level }, wait))
    for (const [id, head] of heads.entries()) skin(head, id)
    if (pipes.ground) {
      pass.setPipeline(pipes.ground)
      pass.draw(30, herd.length)
    }
    hairy(pipes.fur, bodies)
    hairy(pipes.hair, heads)
  }
  destroy() {
    this.buffer.destroy()
    this.skins.leave()
  }
}
