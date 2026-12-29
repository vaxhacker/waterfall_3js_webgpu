import { PIT } from '@waterfallsim/studio/scene/hearth'
import type { Family } from '@waterfallsim/studio/scene/mote-air'
import { inPicture, type PictureCamera, type SceneCrop } from '@waterfallsim/studio/scene/scene-crop'
import { intoCrop, levelHit, outOfCrop, pictureRight, uprightHit } from '@waterfallsim/studio/scene/picture-ray'
import { controls, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'
import { type ChamberAir, markedAge, mistClimb, mistReach } from '@waterfallsim/studio/ui/dryft-air'
import { deskLayer, type DeskPage, type DeskView } from '@waterfallsim/studio/ui/dryft-desk'
import { travel } from '@waterfallsim/studio/ui/setting-step'

type Patch = Partial<Record<Parameter, number>>
interface Spot { readonly x: number; readonly y: number }
export type GripId = 'bank' | 'left' | 'right' | 'plume' | 'spark'
/** A handle on the picture. x and y are pixels of the glass and can lie
 * outside it. `grab` takes the pointer there and returns what each later
 * place of the pointer means for the settings. */
export interface Grip extends Spot {
  readonly id: GripId
  readonly layer: Family
  readonly keys: readonly [Parameter, Parameter?]
  /** Which way up raises the second setting. */
  readonly down?: boolean
  readonly reverseX?: boolean
  readonly grab: (from: Spot) => ((to: Spot) => Patch) | undefined
}
export interface Trace { readonly layer: Family; readonly d: string; readonly dash?: boolean }
export interface Guides { readonly grips: readonly Grip[]; readonly traces: readonly Trace[]; readonly dots: readonly Spot[]; readonly ring?: { x: number, y: number, rx: number, ry: number } | undefined }

export interface GuideScene {
  readonly camera: PictureCamera
  readonly crop: SceneCrop
  readonly width: number
  readonly height: number
  /** What the controls say, and what plays now. */
  readonly settings: Settings
  readonly live: Settings
  readonly air: Pick<ChamberAir, 'site' | 'landings' | 'plume'>
  readonly view: DeskView
  readonly phone: boolean
}

/** Where a middling ember is at the marked age, as moteVS moves it. */
export function emberReach(s: Settings) {
  const age = markedAge, drag = 0.99 * s.sparkDrag
  const free = drag > 1e-3 ? (1 - Math.exp(-drag * age)) / drag : age, rest = age - free
  const climb = 0.96 * Math.sqrt(s.gravity * Math.max(.4, s.flame)) * free, spread = 0.95 * free
  return {
    climb, spread, across: s.flameRadius * 0.7 + s.emberSpread * spread,
    y: Math.max(0.05, PIT.y + 0.12 + s.emberLift * climb - 0.39 * Math.sqrt(s.gravity / 9.81) * rest),
    drift: (s.wind + s.fireDraft) * s.moteWind * rest,
  }
}

const surface = 0.05
/** Resting places for the layers that fill the whole air. */
const open: Partial<Record<Family, readonly [Spot, Spot]>> = {
  ash: [{ x: 0.29, y: 0.24 }, { x: 0.29, y: 0.24 }],
  pollen: [{ x: 0.23, y: 0.42 }, { x: 0.12, y: 0.36 }],
  flies: [{ x: 0.72, y: 0.6 }, { x: 0.62, y: 0.6 }],
  glitter: [{ x: 0.66, y: 0.76 }, { x: 0.55, y: 0.74 }],
}
const path = (spots: readonly (Spot | undefined)[]) => {
  let pen = 'M'
  return spots.map(spot => {
    if (!spot) { pen = 'M'; return '' }
    const step = `${pen}${spot.x.toFixed(1)} ${spot.y.toFixed(1)}`
    pen = 'L'
    return step
  }).join('')
}

/** Place every handle where its layer is in the picture right now. */
export function readGuides({ camera, crop, width, height, settings, live, air, view, phone }: GuideScene): Guides {
  const show = (x: number, y: number, z: number): Spot | undefined => {
    const at = inPicture(camera, x, y, z)
    if (!at) return
    const spot = intoCrop(crop, at.x, at.y)
    return { x: spot.x * width, y: spot.y * height }
  }
  const pick = ({ x, y }: Spot) => outOfCrop(crop, x / width, y / height)
  const grips: Grip[] = [], traces: Trace[] = [], dots: Spot[] = []
  const shown = view.at === 'layer' ? view : undefined, first = view.at !== 'layer'
  const wants = (id: Family) => first || shown?.layer === id
  const page = shown && deskLayer(shown.layer).pages[shown.page]
  const right = pictureRight(camera)
  let ring: Guides['ring']

  /** A handle on a scale of its own beside a place, for what has none. */
  const scale = (layer: Family, id: GripId, { axes: [kx, ky], down }: DeskPage, from: Spot) => {
    const span = (key: Parameter) => controls[key][2] - controls[key][1]
    const part = (key: Parameter) => (live[key] - controls[key][1]) / span(key)
    const sx = 128 * (phone ? 0.7 : 1), sy = (down ? 1 : -1) * 118 * (phone ? 0.7 : 1), start = [settings[kx], settings[ky]] as const
    const spot = { x: from.x + 14 + sx * part(kx), y: from.y + sy * part(ky) }
    grips.push({
      ...spot, id, layer, keys: [kx, ky], ...(down ? { down } : {}),
      grab: a => b => ({ [kx]: travel(kx, start[0], (b.x - a.x) / sx * span(kx)), [ky]: travel(ky, start[1], (b.y - a.y) / sy * span(ky)) }),
    })
    traces.push({ layer, dash: true, d: `M${from.x} ${from.y}Q${from.x} ${from.y + (spot.y - from.y) * 0.79} ${spot.x} ${spot.y}` },
      { layer, d: `M${spot.x - 32} ${spot.y}h64` })
    dots.push(from)
  }

  if (wants('fog')) {
    const middle = show(live.fogX, surface, live.fogZ)
    if (shown && shown.page > 0) middle && page && scale('fog', 'bank', page, middle)
    else {
      const depth = (x: number, z: number) => right ? x * -right.z + z * right.x : z
      const around = Array.from({ length: 49 }, (_, i) => {
        const a = i / 48 * 2 * Math.PI, x = Math.cos(a), z = Math.sin(a)
        return { x, z, spot: show(live.fogX + x * live.fogRadius, surface, live.fogZ + z * live.fogRadius), front: depth(x, z) >= -0.01 }
      })
      const seen = around.filter((p): p is typeof p & { spot: Spot } => !!p.spot)
      const front = path(around.map(p => p.front ? p.spot : undefined)), back = path(around.map(p => p.front ? undefined : p.spot))
      traces.push({ layer: 'fog', d: front }, { layer: 'fog', d: back, dash: true })
      if (middle) {
        const { fogX, fogZ } = settings
        grips.push({
          ...middle, id: 'bank', layer: 'fog', keys: ['fogX', 'fogZ'], down: true,
          grab: from => {
            const u = pick(from), a = levelHit(camera, u.u, u.v, surface)
            return a && (to => {
              const v = pick(to), b = levelHit(camera, v.u, v.v, surface)
              return b ? { fogX: travel('fogX', fogX, b.x - a.x), fogZ: travel('fogZ', fogZ, b.z - a.z) } : {}
            })
          },
        })
      }
      if (seen.length > 8) {
        const sides = [...seen].sort((a, b) => a.spot.x - b.spot.x), { fogRadius } = settings
        const lo = sides[0]!, hi = sides.at(-1)!, ys = seen.map(p => p.spot.y)
        ring = { x: (lo.spot.x + hi.spot.x) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2, rx: (hi.spot.x - lo.spot.x) / 2, ry: (Math.max(...ys) - Math.min(...ys)) / 2 }
        for (const [id, p] of [['left', lo], ['right', hi]] as const) grips.push({
          ...p.spot, id, layer: 'fog', keys: ['fogRadius'],
          grab: from => {
            const u = pick(from), a = levelHit(camera, u.u, u.v, surface)
            return a && (to => {
              const v = pick(to), b = levelHit(camera, v.u, v.v, surface)
              return b ? { fogRadius: travel('fogRadius', fogRadius, (b.x - a.x) * p.x + (b.z - a.z) * p.z) } : {}
            })
          },
        })
      }
    }
  }

  if (wants('mist')) {
    const { site, landings } = air, foot = show(site.x, surface, site.z)
    const row = landings.slice(0, 25)
    for (let i = 0; i < 7; i++) {
      const p = row[i * 4], spot = p && show(p.x, surface, p.z)
      if (spot) dots.push(spot)
    }
    if (foot && shown && shown.page > 0) page && scale('mist', 'plume', page, foot)
    else if (foot && right) {
      const { width: wide, height: tall } = air.plume(), climb = mistClimb(live), reach = mistReach(live)
      const end = (side: number) => show(site.x + side * right.x * wide / 2, tall, site.z + side * right.z * wide / 2)
      const inside = (spot?: Spot) => !!spot && spot.x > 20 && spot.x < width - 20
      const side = inside(end(phone ? -1 : 1)) || !inside(end(phone ? 1 : -1)) ? (phone ? -1 : 1) : phone ? 1 : -1
      const spot = end(side), edge = show(site.x + side * right.x * site.half, surface, site.z + side * right.z * site.half)
      if (spot) {
        const { mistFan, mistRise } = settings, through = { x: site.x, y: 0, z: site.z }
        grips.push({
          ...spot, id: 'plume', layer: 'mist', reverseX: side < 0, keys: ['mistFan', 'mistRise'],
          grab: from => {
            const u = pick(from), a = uprightHit(camera, u.u, u.v, through)
            return a && (to => {
              const v = pick(to), b = uprightHit(camera, v.u, v.v, through)
              return b ? { mistFan: travel('mistFan', mistFan, side * (b.across - a.across) / reach), mistRise: travel('mistRise', mistRise, (b.y - a.y) / climb) } : {}
            })
          },
        })
        if (edge) traces.push({ layer: 'mist', d: `M${edge.x} ${edge.y}Q${edge.x} ${edge.y * 0.45 + spot.y * 0.55} ${spot.x} ${spot.y}` })
        traces.push({ layer: 'mist', dash: true, d: `M${foot.x} ${foot.y}Q${foot.x} ${foot.y * 0.35 + spot.y * 0.65} ${spot.x} ${spot.y}` })
      }
    }
  }

  const fire = show(PIT.x, PIT.y + 0.2, PIT.z), cooled = shown && (shown.layer === 'embers' || shown.layer === 'fireAsh')
  if (first || cooled) {
    const layer = shown?.layer ?? 'embers'
    if (fire && shown && shown.page > 0) page && scale(layer, 'spark', page, fire)
    else if (fire && right) {
      const reach = emberReach(live), { emberLift, emberSpread } = settings, spot = show(PIT.x + right.x * reach.across + reach.drift, reach.y, PIT.z + right.z * reach.across)
      if (spot) {
        const through = { x: PIT.x, y: 0, z: PIT.z }
        grips.push({
          ...spot, id: 'spark', layer, keys: ['emberSpread', 'emberLift'],
          grab: from => {
            const u = pick(from), a = uprightHit(camera, u.u, u.v, through)
            return a && (to => {
              const v = pick(to), b = uprightHit(camera, v.u, v.v, through)
              if (!b) return {}
              return { emberSpread: travel('emberSpread', emberSpread, (b.across - a.across) / Math.max(0.05, reach.spread)),
                ...(reach.climb > 0.02 ? { emberLift: travel('emberLift', emberLift, (b.y - a.y) / reach.climb) } : {}) }
            })
          },
        })
        traces.push({ layer, dash: true, d: `M${fire.x} ${fire.y}Q${fire.x} ${fire.y + (spot.y - fire.y) * 0.79} ${spot.x} ${spot.y}` }, { layer, d: `M${spot.x - 26} ${spot.y}h52` })
        dots.push(fire)
      }
    }
  }
  if (shown?.layer === 'glitter' && page?.axes[0] === 'glitterReach' && right) {
    // The Place page shows the actual limits of the glitter column.
    const through = { x: -.48, y: 0, z: live.glitterZ }
    const edge = (side: number, y: number) => show(through.x + right.x * side * live.glitterReach, y, through.z + right.z * side * live.glitterReach)
    const top = edge(1, live.glitterHeight), { glitterHeight, glitterReach } = settings
    if (top) {
      traces.push({ layer: 'glitter', d: path([edge(-1, 0), edge(-1, live.glitterHeight), top, edge(1, 0)]), dash: true })
      grips.push({
        ...top, id: 'spark', layer: 'glitter', keys: page.axes,
        grab: from => {
          const u = pick(from), a = uprightHit(camera, u.u, u.v, through)
          return a && (to => {
            const v = pick(to), b = uprightHit(camera, v.u, v.v, through)
            return b ? { glitterReach: travel('glitterReach', glitterReach, b.across - a.across),
              glitterHeight: travel('glitterHeight', glitterHeight, b.y - a.y) } : {}
          })
        },
      })
    }
  } else if (shown && page) {
    const rest = open[shown.layer]?.[phone ? 1 : 0]
    if (rest) scale(shown.layer, 'spark', page, { x: rest.x * width, y: rest.y * height })
  }
  return { grips, traces, dots, ring }
}
