import { Frustum, Sphere, type Vector3, WebGPUCoordinateSystem, type Matrix4 } from 'three'
import { framingKeys } from '@waterfallsim/studio/scene/framing'
import { palmKinds, palmTerrain } from '@waterfallsim/studio/scene/palms'
import { redwoodGround } from '@waterfallsim/studio/scene/redwoods'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Terrain } from '@waterfallsim/studio/scene/terrain'
import { kindRows, kindTable, palmForms } from '@waterfallsim/studio/graphics/palm-kinds'
import { buildPalms, palmParts, type PalmPart, type Range } from '@waterfallsim/studio/graphics/palm-mesh'
import {
  clearFalls,
  fallsSight,
  fallsWidth,
  findGround,
  growPalms,
  underPalms,
  type Palm,
  type Shrub,
} from '@waterfallsim/studio/graphics/palm-sites'
import { palmLens, viewKey } from '@waterfallsim/studio/graphics/palm-view'
import { linearProjection, mirrorExtent } from '@waterfallsim/studio/graphics/scan-visibility'

/** Trunks of one palm, as the shader draws them. */
interface Stem extends Palm {
  girth: number
  size: number
  fronds: number
  skirt: number
  pairs: number
  nuts: number
  bunches: number
}
const stemLimit = 80,
  shrubLimit = 96
const mostPairs = Math.floor(60 * Math.max(...palmKinds.map(kind => palmForms[kind].pairs)))
/** Floats before the stems, then in each stem and each shrub. */
const head = 8 + 4 * kindRows * palmKinds.length,
  stemFloats = 12,
  shrubFloats = 8

/** Clumps open into their trunks. The rest have one. */
function trunks(s: Settings, palms: readonly Palm[]): Stem[] {
  return palms
    .flatMap(palm => {
      const form = palmForms[palm.kind],
        nutty = palm.kind === 'Coconut' || palm.kind === 'Jungle'
      return Array.from({ length: form.stems }, (_, i): Stem => {
        const turn = palm.phase + 2.39996 * i,
          off = i ? 0.2 + 0.035 * i : 0,
          small = 1 - 0.11 * i
        const x = off * Math.cos(turn),
          z = off * Math.sin(turn)
        return {
          ...palm,
          x: palm.x + x,
          z: palm.z + z,
          y: palm.y - 0.05 * i,
          height: palm.height * small,
          phase: palm.phase + 2.31 * i,
          lean: [palm.lean[0] + 1.1 * x, palm.lean[1] + 1.1 * z],
          girth: s.palmGirth * form.girth * (0.9 + 0.1 * small),
          size: s.palmHeight * (0.55 + 0.45 * small),
          fronds: Math.max(3, Math.round(Math.floor(s.palmFronds) * form.fronds)),
          skirt: Math.round(s.palmSkirt * form.skirt),
          pairs: Math.floor(Math.floor(s.palmRibs) * form.pairs),
          nuts: nutty ? s.palmFruit : 0,
          bunches: nutty ? 0 : Math.ceil(s.palmFruit / (form.stems > 1 ? 12 : 2)),
        }
      })
    })
    .slice(0, stemLimit)
}

/** The push of the wind, the part of it that comes in gusts, and how leaves flutter. */
export function palmBreeze(s: Settings): readonly [steady: number, gusts: number, flutter: number] {
  const w = s.palmWind / 100
  return [0.12 * w + 0.95 * w * w, 0.95 * w ** 0.7 * (1 - 0.35 * w), w]
}

type Mesh = { faces: GPUBuffer; plan: ReturnType<typeof buildPalms> }
type Run = Range & { from: number; many: number }
/** What makes the kinds, the trunks and the crowns, wherever they stand. */
const growKeys = ['palmKind', 'palmOther', 'palmShare', 'palmHeight', 'palmLean', 'palmCurve'] as const
/** The shader reads these by itself, but the shade on the ground follows them too. */
const shapeKeys = [
  'palmTaper',
  'palmBark',
  'palmReach',
  'palmWidth',
  'palmDroop',
  'palmSplits',
  'palmTwist',
  'palmSnow',
  'palmWind',
] as const
const dressKeys = [
  'palmUnder',
  'palmGirth',
  'palmFronds',
  'palmRibs',
  'palmSkirt',
  'palmFruit',
  'palmRoots',
  'palmShade',
  'palmSnow',
  'palmWind',
] as const
const settingsOf = (s: Settings, keys: readonly (keyof Settings)[]) => keys.map(key => s[key]).join()
/** Two settings with the same key grow the same palms on the same ground. */
export const palmKey = (s: Settings) => settingsOf(s, [...growKeys, ...shapeKeys, ...dressKeys])
/** Lists of one grove: through the camera, in the pool, and all of it for the sun. */
export type GroveView = 'camera' | 'mirror' | 'all'
const views: readonly GroveView[] = ['camera', 'mirror', 'all']

/** The palms of a scene and what grows under them. */
export class PalmGrove {
  readonly group: GPUBindGroup
  private readonly look: GPUBuffer
  private readonly values = new Float32Array(head + stemFloats * stemLimit + shrubFloats * shrubLimit)
  private readonly mesh: Mesh
  private readonly lists: Record<GroveView, { buffer?: GPUBuffer; room: number; runs: Run[] }> = {
    camera: { room: 0, runs: [] },
    mirror: { room: 0, runs: [] },
    all: { room: 0, runs: [] },
  }
  private readonly frustum = new Frustum()
  private readonly sphere = new Sphere()
  private planted: { terrain: Terrain; key: string } | undefined
  private grown = ''
  private shape = ''
  private under = 0
  private ground: ReturnType<typeof findGround> = []
  private stands: ReturnType<typeof clearFalls> = []
  private sight = ''
  private palms: readonly Palm[] = []
  stems: readonly Stem[] = []
  shrubs: readonly Shrub[] = []
  /** Changes whenever the shade of a still grove would. */
  revision = 0

  constructor(
    private readonly device: GPUDevice,
    layout: GPUBindGroupLayout,
  ) {
    const plan = buildPalms(mostPairs)
    const faces = device.createBuffer({
      label: 'Palm faces',
      size: Math.ceil(plan.indices.byteLength / 4) * 4,
      usage: GPUBufferUsage.INDEX | GPUBufferUsage.COPY_DST,
    })
    device.queue.writeBuffer(faces, 0, plan.indices)
    this.mesh = { faces, plan }
    this.values.set(kindTable(palmKinds), 8)
    this.look = device.createBuffer({
      label: 'Palm grove',
      size: this.values.byteLength,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    })
    this.group = device.createBindGroup({
      layout,
      entries: [{ binding: 0, resource: { buffer: this.look } }],
    })
  }

  /** Grow the grove of a scene. `area` names its ground, `roots` the places palms always had. */
  plant(s: Settings, terrain: Terrain, area: string, roots: Float32Array) {
    const key = [
      area,
      Math.floor(s.palms),
      s.palmPlace,
      s.plantLayout,
      redwoodGround(s),
      ...Object.values(fallsWidth(s)),
      viewKey(s),
      // Also in its old place: a palm in the way of the falls finds another by the starting view.
      palmLens(s),
      ...[...palmTerrain, ...framingKeys].map(name => s[name]),
    ].join()
    if (this.planted?.terrain !== terrain || this.planted.key !== key) {
      this.planted = { terrain, key }
      this.ground = findGround(s, terrain, roots)
      this.sight = this.grown = ''
    }
    const sight = Object.values(fallsSight(s)).join()
    if (this.sight !== sight) {
      this.sight = sight
      const stands = clearFalls(s, this.ground)
      if (stands.some((stand, i) => stand !== this.stands[i])) this.grown = ''
      this.stands = stands
    }
    const shape = settingsOf(s, shapeKeys)
    if (this.shape !== shape) {
      this.shape = shape
      this.revision++
    }
    const grown = settingsOf(s, [...growKeys, ...dressKeys])
    if (this.grown === grown) return
    this.palms = growPalms(s, this.stands)
    if (!this.grown || this.under !== s.palmUnder) {
      this.under = s.palmUnder
      this.shrubs = underPalms(s, terrain, this.ground, this.stands)
    }
    this.grown = grown
    this.grow(s)
  }
  /** Stand palms of its own, such as an example, with these plants under them. */
  stand(s: Settings, palms: readonly Palm[], shrubs: readonly Shrub[]) {
    this.palms = palms
    this.shrubs = shrubs
    this.grow(s)
  }
  private grow(s: Settings) {
    this.stems = trunks(s, this.palms)
    this.revision++
    this.dress(s)
    this.list(
      'all',
      this.stems.map(stem => ({ stem, level: 0, skip: 1, fine: false })),
      this.shrubs,
    )
  }
  private dress(s: Settings) {
    const { values } = this
    values.set([...palmBreeze(s), s.palmShade, s.palmSnow, s.palmRoots, 0, 0])
    for (const [i, t] of this.stems.entries())
      values.set(
        [
          t.x,
          t.y,
          t.z,
          t.height,
          ...t.lean,
          t.bend,
          t.phase,
          palmKinds.indexOf(t.kind),
          t.girth,
          t.size,
          t.fronds + t.skirt / 64,
        ],
        head + stemFloats * i,
      )
    for (const [i, t] of this.shrubs.entries())
      values.set(
        [t.x, t.y, t.z, t.size, t.form, t.turn, t.dice, t.leaves],
        head + stemFloats * stemLimit + shrubFloats * i,
      )
    this.device.queue.writeBuffer(this.look, 0, values)
  }

  /** Choose the palms in sight and how finely to draw each. `pixels` is how many
   * a meter covers at a distance of one meter. */
  aim(view: 'camera' | 'mirror', s: Settings, vp: Matrix4, eye: Vector3, pixels: number, finest: 0 | 1 | 2) {
    const cull = linearProjection(s),
      mirror = view === 'mirror',
      { frustum, sphere } = this
    if (cull) {
      frustum.setFromProjectionMatrix(vp, WebGPUCoordinateSystem)
      if (mirror) for (const plane of frustum.planes) plane.normal.y *= -1
    }
    const slack = 0.4 + 0.03 * s.palmWind + 0.03 * s.fanPower + (mirror ? mirrorExtent(s) : 0)
    const seen = (x: number, y: number, z: number, radius: number) => {
      sphere.center.set(x, y, z)
      sphere.radius = radius + slack
      return !cull || frustum.intersectsSphere(sphere)
    }
    const distance = (x: number, y: number, z: number) =>
      Math.max(0.3, Math.hypot(x - eye.x, y - eye.y, z - eye.z))
    const stems = this.stems
      .flatMap(stem => {
        const { x, y, z, height, lean, size } = stem,
          form = palmForms[stem.kind]
        const reach = 1.2 * s.palmReach * size * form.frond + 0.7 * s.palmWidth * form.leaflet
        const top = [x + lean[0] * height, y + height, z + lean[1] * height] as const
        if (
          !seen(
            (x + top[0]) / 2,
            (y + top[1]) / 2,
            (z + top[2]) / 2,
            0.5 * height * Math.hypot(1, ...lean) + reach,
          )
        )
          return []
        // The nearest point of trunk or crown decides how much detail shows.
        const crown = pixels / Math.max(0.3, distance(...top) - 0.6 * reach),
          trunk = pixels / distance(x, Math.min(top[1], Math.max(y, eye.y)), z)
        const pitch = ((s.palmReach * size * form.frond) / Math.max(1, stem.pairs)) * crown
        return [
          {
            stem,
            level: Math.min(finest, trunk > 95 ? 2 : trunk > 38 ? 1 : 0),
            skip: (finest < 1 && pitch < 3) || pitch < 0.8 ? 4 : pitch < 1.7 ? 2 : 1,
            fine: finest > 0 && crown > 120,
            far: 1 / trunk,
          },
        ]
      })
      .sort((a, b) => a.far - b.far)
    const shrubs = this.shrubs.filter(({ x, y, z, size }) => seen(x, y + 0.6 * size, z, 1.5 * size))
    this.list(view, stems, shrubs)
  }

  private list(
    view: GroveView,
    stems: readonly { stem: Stem; level: number; skip: number; fine: boolean }[],
    shrubs: readonly Shrub[],
  ) {
    const { plan } = this.mesh,
      target = this.lists[view],
      words: number[] = [],
      runs: Run[] = []
    const add = (part: PalmPart, range: Range, level: number, fine: boolean, one: number, count: number) => {
      if (!count) return
      const last = runs.at(-1)
      if (last?.first === range.first && last.count === range.count) last.many += count
      else runs.push({ ...range, from: words.length, many: count })
      for (let i = 0; i < count; i++)
        words.push(palmParts.indexOf(part) | (level << 3) | (+fine << 5) | (i << 8) | (one << 16))
    }
    const at = (stem: Stem) => this.stems.indexOf(stem)
    for (const { stem, level } of stems) add('trunk', plan.trunks[level]!, level, false, at(stem), 1)
    for (const { stem, skip, fine } of stems)
      add(
        'frond',
        plan.frond(Math.floor(stem.pairs / skip), fine),
        Math.log2(skip),
        fine,
        at(stem),
        stem.fronds + stem.skirt,
      )
    for (const { stem } of stems) add('nut', plan.nut, 0, false, at(stem), stem.nuts)
    for (const { stem, fine } of stems) add('bunch', plan.bunches[+fine]!, 0, false, at(stem), stem.bunches)
    for (const shrub of shrubs) add('plant', plan.plant, 0, false, this.shrubs.indexOf(shrub), shrub.leaves)
    target.runs = runs
    if (!words.length) return
    if (words.length > target.room) {
      target.buffer?.destroy()
      target.room = Math.ceil(words.length / 256) * 256
      target.buffer = this.device.createBuffer({
        label: 'Palm parts',
        size: 4 * target.room,
        usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
      })
    }
    this.device.queue.writeBuffer(target.buffer!, 0, new Uint32Array(words))
  }

  draw(pass: GPURenderPassEncoder, view: GroveView) {
    const { buffer, runs } = this.lists[view]
    if (!buffer || !runs.length) return
    pass.setBindGroup(1, this.group)
    pass.setVertexBuffer(0, buffer)
    pass.setIndexBuffer(this.mesh.faces, 'uint16')
    for (const { first, count, from, many } of runs) pass.drawIndexed(count, many, first, 0, from)
  }
  destroy() {
    for (const view of views) this.lists[view].buffer?.destroy()
    this.look.destroy()
    this.mesh.faces.destroy()
  }
}
