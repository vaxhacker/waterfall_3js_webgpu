import { Matrix4, Vector3 } from 'three'
import { deerKinds } from '@waterfallsim/studio/scene/deer'
import { deerLimit, deerRoles } from '@waterfallsim/studio/scene/placed-deer'
import { redwoodGround } from '@waterfallsim/studio/scene/redwoods'
import { authoredSettings, type Settings } from '@waterfallsim/studio/scene/settings'
import type { Terrain } from '@waterfallsim/studio/scene/terrain'
import { headUniforms } from '@waterfallsim/studio/graphics/deer-head'
import { headForm } from '@waterfallsim/studio/graphics/deer-head-forms'
import { deerLevels, type SkinJob } from '@waterfallsim/studio/graphics/deer-mesh'
import { smooth } from '@waterfallsim/studio/graphics/deer-mind'
import { deerMotion } from '@waterfallsim/studio/graphics/deer-motion'
import { poseFloats, solvePose, type DeerPose } from '@waterfallsim/studio/graphics/deer-pose'
import { jointIndex, rigOf, type Joint, type Point3 } from '@waterfallsim/studio/graphics/deer-rig'
import { herdOf, siteKey, type Deer } from '@waterfallsim/studio/graphics/deer-sites'
import { DeerSkins, type Drawn } from '@waterfallsim/studio/graphics/deer-skins'
import { allocateTogether } from '@waterfallsim/studio/graphics/resources'

/** Numbers of the shader's DeerLook and of its DeerPose. */
const lookFloats = 32,
  headFloats = 56,
  groundFloats = 32
const looksAt = deerLimit * poseFloats,
  headsAt = looksAt + deerLimit * lookFloats,
  groundsAt = headsAt + deerLimit * headFloats
const floats = groundsAt + deerLimit * groundFloats

/** Five spots of shade: under each hoof, darker the nearer it is to the
 * ground, and under the body. Then the slope of the ground at each. */
function shadeUnder({ ground, size, animal, stance }: Deer, { feet, x, z }: DeerPose) {
  const spots = [...feet, { x, z, y: undefined }],
    tall = size * rigOf(animal).at.bladeL[1],
    e = 0.08
  return [
    ...spots.flatMap(({ x, y, z }) => {
      const floor = ground(x, z)
      return [
        x,
        floor,
        z,
        y === undefined
          ? stance === 'Lying down'
            ? 0.85
            : 0.5
          : 0.8 * Math.max(0, 1 - Math.max(0, y - floor) / (0.09 * tall)),
      ]
    }),
    ...spots.flatMap(({ x, z }) => [
      (ground(x + e, z) - ground(x - e, z)) / (2 * e),
      (ground(x, z + e) - ground(x, z - e)) / (2 * e),
    ]),
  ]
}

/** The passes that draw a herd. A shadow map needs neither hairs nor the
 * shade on the ground. */
export interface DeerPipes {
  body: GPURenderPipeline
  head: GPURenderPipeline
  hair?: GPURenderPipeline
  fur?: GPURenderPipeline
  ground?: GPURenderPipeline
}
/** The skins without which a deer is never shown. Every view can make do with this level until its own is built. */
const pieces = (deer: readonly Deer[], age: number) =>
  deer.flatMap(({ animal, seed }): SkinJob[] => [
    { part: 'body', animal, level: 2 },
    { part: 'head', animal, level: 2 },
    ...(animal.role === 'male' && age > 0 ? [{ part: 'antlers', animal, level: 2, age, seed } as const] : []),
  ])
/** Antlers are built for each twentieth of their growth. */
const ageOf = (s: Settings) => Math.round(20 * s.deerAntlers) / 20
const nameOf = ({ animal, seed }: Pick<Deer, 'animal' | 'seed'>) => `${animal.kind} ${seed}`

/** Deer on one patch of ground. Herds share nothing but the skins, so a
 * window can draw one deer of its own beside the pool. */
export class DeerHerd {
  readonly group: GPUBindGroup
  /** Actual contacts with the pool, including those from a dry bank. */
  readonly sips = new Float32Array(4 * deerLimit)
  /** Whoever stands there now. */
  deer: readonly Deer[] = []
  /** Whoever takes their place as soon as every one of them has a skin. */
  private coming: { deer: readonly Deer[]; size: number; age: number } | undefined
  /** Deer size when they were placed. An LFO makes them larger and smaller from there. */
  private size: number | undefined
  /** The settings of the last picture. */
  private last: Settings | undefined
  private readonly buffer: GPUBuffer
  private readonly data = new Float32Array(floats)
  /** What the shader has. */
  private readonly sent = new Float32Array(floats)
  private readonly skins: DeerSkins
  private closed = false
  private key = ''
  private terrain: Terrain | undefined
  private antlers = 0
  /** The antlers each male wore in the last picture. */
  private readonly worn = new Map<string, Drawn>()
  /** The moment of the last picture, and the antlers that the sun's map can have. */
  private time: number | undefined
  private horns: readonly (Drawn | undefined)[] = []
  /** Changes whenever their shadows would, other than by the time going on. */
  revision = 0

  constructor(
    private readonly device: GPUDevice,
    layout: GPUBindGroupLayout,
  ) {
    const { buffer, group } = allocateTogether(resources => {
      const buffer = resources.add(
        device.createBuffer({
          label: 'Deer',
          size: 4 * floats,
          usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
        }),
      )
      const group = device.createBindGroup({ layout, entries: [{ binding: 0, resource: { buffer } }] })
      return { buffer, group }
    })
    this.buffer = buffer
    this.group = group
    this.skins = DeerSkins.of(device)
  }

  /** Bring the deer of a scene. `place` names its ground. The old ones stay
   * until the new have their skins, unless a photo waits for them. */
  gather(s: Settings, terrain: Terrain, place: string, wait: boolean) {
    const size = authoredSettings(s).deerSize,
      key = [place, s.deer, s.deerKind, size, s.opening, redwoodGround(s), siteKey(s, terrain)].join()
    if (this.key !== key || this.terrain !== terrain) {
      this.coming = { deer: herdOf(s, terrain), size, age: ageOf(s) }
      // Nobody waits on ground that is gone.
      if (this.terrain !== terrain) this.deer = []
      this.key = key
      this.terrain = terrain
      this.revision++
    }
    const { coming } = this
    if (!coming || (!wait && this.skins.ready(pieces(coming.deer, coming.age)))) return
    for (const { animal, seed } of coming.deer) {
      const horns =
        animal.role === 'male' &&
        coming.age > 0 &&
        this.skins.get({ part: 'antlers', animal, level: 2, age: coming.age, seed }, wait)
      if (horns) this.worn.set(nameOf({ animal, seed }), horns)
    }
    this.coming = undefined
    this.deer = coming.deer
    this.size = coming.size
    this.revision++
  }
  /** Whether there are deer, or some on their way. */
  get any() {
    return !!(this.deer.length || this.coming?.deer.length)
  }
  /** A live view gets another frame to place them. A still has to wait. */
  get arriving() {
    return !!this.coming
  }
  /** Stand exactly these deer, for a window or a study. */
  stand(deer: readonly Deer[]) {
    this.coming = this.size = undefined
    this.deer = deer.slice(0, deerLimit)
    this.revision++
  }
  /** Pose every deer for this moment and hand their looks to the shader. False
   * when all of them are just as they were. */
  move(now: Settings, time: number, poses?: readonly DeerPose[], surface?: (x: number, z: number) => number) {
    // Whoever is about to leave does not put on the coat of the next.
    const s = (this.coming && this.last) || now,
      grown = this.size ? s.deerSize / this.size : 1
    this.last = s
    this.antlers = ageOf(s)
    this.sips.fill(0)
    let contacts = 0
    for (const [i, placed] of this.deer.entries()) {
      const deer = grown === 1 ? placed : { ...placed, size: grown * placed.size, placed: placed.size }
      const pose = poses?.[i] ?? deerMotion(deer, s, time, this.deer, surface),
        { animal, seed, size } = deer,
        rig = rigOf(animal)
      solvePose(rig, pose, this.data, i * poseFloats, size)
      const {
        at: { head: atlas },
        ring: { middle, axis },
        skull,
      } = rig
      this.data.set(
        [
          deerKinds.indexOf(animal.kind),
          deerRoles.indexOf(animal.role),
          seed,
          size,
          s.deerWinter,
          s.deerColor,
          s.deerSpots,
          s.deerFur,
          s.deerWet,
          s.deerVelvet,
          this.antlers,
          pose.blink,
          pose.breath,
          pose.x,
          pose.y,
          pose.z,
          ...atlas,
          skull / 0.3,
          ...axis,
          middle[0] * axis[0] + middle[1] * axis[1] + middle[2] * axis[2],
          rig.at.bladeL[1],
          skull,
          Math.sin(pose.heading),
          Math.cos(pose.heading),
          -(
            (rig.at.neck1[1] - atlas[1] - middle[1]) * axis[1] +
            (rig.at.neck1[2] - atlas[2] - middle[2]) * axis[2]
          ),
          pose.sip?.phase ?? 0,
          pose.sip?.strength ?? 0,
          0,
        ],
        looksAt + lookFloats * i,
      )
      // The head is modelled about its atlas, so its frame is the joint and the way there.
      const m = this.data.subarray(i * poseFloats + 12 * jointIndex.head)
      const frame = new Matrix4()
        .set(m[0]!, m[1]!, m[2]!, m[3]!, m[4]!, m[5]!, m[6]!, m[7]!, m[8]!, m[9]!, m[10]!, m[11]!, 0, 0, 0, 1)
        .multiply(new Matrix4().makeTranslation(...atlas))
      const [up, left] = pose.gaze,
        [l, r] = pose.ears
      const head = headForm(animal)
      if (surface && pose.sip) {
        // The first row of the head net is the centre of the muzzle, in mm.
        const lip = new Vector3(...head.net[0]![5]!).multiplyScalar(0.001).applyMatrix4(frame)
        const water = surface(lip.x, lip.z),
          scale = size * skull
        const touch =
          pose.sip.strength * (1 - smooth(0.012, 0.045, Math.abs(lip.y - water + 0.009 * scale) / scale))
        const angle = 2 * Math.PI * pose.sip.phase
        if (touch && deer.ground(lip.x, lip.z) < water)
          this.sips.set([lip.x, lip.z, touch * Math.cos(angle), touch * Math.sin(angle)], 4 * contacts++)
      }
      this.data.set(
        headUniforms(head, frame.elements, {
          gaze: [-left, up, left, up],
          ears: [...l, ...r],
          lids: [pose.blink, pose.blink],
          jaw: pose.jaw,
          grind: pose.grind ?? 0,
          breath: pose.breath,
          winter: s.deerWinter,
          chance: seed,
          pupils: pose.head[0],
          shine: 0,
        }),
        headsAt + headFloats * i,
      )
      this.data.set(shadeUnder(deer, pose), groundsAt + groundFloats * i)
    }
    // The deer of a scene cast a shadow, which has to follow a setting in a paused scene too, and once more when a new pair of antlers is built.
    const males =
      this.size && this.antlers > 0 ? this.deer.filter(({ animal }) => animal.role === 'male') : []
    const horns = males.map(({ animal, seed }) =>
      this.skins.get({ part: 'antlers', animal, level: 2, age: this.antlers, seed }, false),
    )
    const posed =
      time === this.time && this.data.subarray(0, looksAt).some((value, i) => value !== this.sent[i])
    if (posed || horns.length !== this.horns.length || horns.some((pair, i) => pair !== this.horns[i]))
      this.revision++
    this.time = time
    this.horns = horns
    if (this.data.every((value, i) => value === this.sent[i])) return false
    this.sent.set(this.data)
    this.device.queue.writeBuffer(this.buffer, 0, this.data)
    return true
  }
  /** Where legs stand in the pool, as `waders` in common.wgsl has them. The
   * water is this high now, and nobody makes rings from under it. */
  legsInWater(level: number) {
    const legs = new Float32Array(4 * deerLimit)
    let count = 0
    for (const [i, { stance, size, animal, ground }] of this.deer.entries()) {
      const look = this.data.subarray(looksAt + lookFloats * i),
        x = look[13]!,
        z = look[15]!
      if (
        stance === 'Lying down' ||
        ground(x, z) > level ||
        look[14]! + size * rigOf(animal).at.bladeL[1] < level
      )
        continue
      const reach = 0.365 * size * rigOf(animal).at.bladeL[1],
        ahead = reach * look[26]!,
        along = reach * look[27]!
      legs.set([x + ahead, z + along, x - ahead, z - along], 4 * count++)
    }
    return legs
  }
  /** Settles when a first skin of every deer is there. */
  dress() {
    return this.skins.ready(pieces(this.deer, 0))
  }
  /** A still only needs the first available meshes for its own herd. */
  get arrival() {
    const { coming } = this
    return coming && this.skins.ready(pieces(coming.deer, coming.age))
  }
  /** Settles when the skins have become as fine as the last picture asked, and
   * whoever is on the way has some. */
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
    const herd = this.deer.map(({ animal, seed }, id) => ({
      id,
      animal,
      seed,
      level: Math.min(deerLevels - 1, Math.max(0, level(this.deer[id]!))),
    }))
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
      const who = nameOf({ animal, seed }),
        horns = skins.get({ part: 'antlers', animal, level, age, seed }, wait) ?? this.worn.get(who)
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
    if (this.closed) return
    this.closed = true
    this.buffer.destroy()
    this.skins.leave()
  }
}
