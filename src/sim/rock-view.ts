import type { CascadeTransit } from './cascade'
import { riverFlow } from './discharge'
import { designSurface, smooth } from './designer-flow'
import { shareOf } from './liquid-mix'
import { placedRock, rockBlocked } from './placed-rock'
import { contactLanes, outlet, RockContact, steady } from './rock-contact'
import type { Settings } from './settings'
import { faceHeight, type Terrain } from './terrain'

/** Meters across, up and toward the viewer. */
export type Point3 = readonly [x: number, y: number, z: number]
export interface Strand {
  /** Lip to pool, over the rock and off it when the water breaks there. */
  readonly path: readonly Point3[]
  /** Index in the path where it meets stone. */
  readonly hit?: number
}
export interface RockView {
  readonly strands: readonly Strand[]
  /** Share of the falls that meets the placed rock, 0 to 1. */
  readonly taken: number
  /** Rock spray is up, so the renderer breaks the water on stone. */
  readonly active: boolean
}

const rows = 28

/** Why the falls can't break on a rock in this scene right now. */
export function rockProblem(s: Settings) {
  const blocked = rockBlocked(s)
  if (blocked) return blocked
  if (s.freeze > 94) return 'The falls are frozen, and ice doesn’t break on rocks.'
  if (!shareOf(s, 'Water')) return 'Only water breaks on rocks, and these falls have none.'
  return ''
}

/** What the renderer's own contact finder says, as lines to draw. It looks
 * even while Rock spray is at zero, to show what the water would meet. */
export class RockViewer {
  private readonly contact = new RockContact()
  private readonly probe = { settings: undefined as Settings | undefined, scene: undefined as Settings | undefined }
  private last: { key: string; terrain: Terrain; view: RockView } | undefined

  read(s: Settings, terrain: Terrain, transit: CascadeTransit): RockView {
    const { contact, probe } = this
    if (probe.settings !== s) {
      probe.settings = s
      // Live settings read through a prototype, which a spread would lose.
      probe.scene = Object.assign(Object.create(s) as Settings, { rockSpray: 1 })
    }
    const usable = !rockProblem(s) && riverFlow(s) > 0
    if (usable) contact.update(probe.scene!, terrain, transit)
    const amount = Math.min(1, s.rockSpray)
    const key = `${usable}/${contact.revision}/${amount}`
    if (this.last?.key === key && this.last.terrain === terrain) return this.last.view
    const view = usable ? this.trace(s, transit, amount) : { strands: [], taken: 0, active: amount > 0 }
    this.last = { key, terrain, view }
    return view
  }

  private trace(s: Settings, transit: CascadeTransit, amount: number): RockView {
    const { lanes, runs, lands, drape, strikes } = this.contact
    const surface = designSurface(steady(s), 0, transit)
    const stations = Array.from({ length: rows + 1 }, (_, i) => surface.station(i / rows))
    const strands = Array.from({ length: contactLanes }, (_, lane): Strand => {
      const filament = surface.filament(lane / (contactLanes - 1) - .5), k = 4 * lane
      const point = (station: (typeof stations)[number]): Point3 => {
        const p = filament(station)
        return [outlet.x + p.x, outlet.brink * (1 - station.t * station.t), outlet.z + p.z + .09]
      }
      const hit = lanes[k]!
      if (lanes[k + 1]! <= .05) return { path: stations.map(point) }
      const before = stations.filter(({ t }) => t < hit).map(point)
      const after = stations.filter(({ t }) => t > hit).map((station): Point3 => {
        const [x0, y, z0] = point(station), past = (station.t - hit) / Math.max(.02, 1 - hit)
        // Off a placed rock by its nearer side. Then as rockDrape in
        // rock-spray.wgsl: outward, then up onto stone.
        const x = x0 + (runs[k + 3]! ? lands[lane]! - x0 : 0) * amount * smooth(0, .55, past)
        const z = z0 + runs[k]! * amount * past * past
        const rise = Math.max(0, faceHeight(drape, x, z - y) - y) * amount * runs[k + 1]!
        return [x, y + rise, z + rise]
      })
      return { path: [...before, point(surface.station(hit)), ...after], hit: before.length }
    })
    let taken = 0
    for (let i = 2; i < strikes.length; i += 4) taken += strikes[i]! / (strikes.length / 4)
    return { strands, taken, active: amount > 0 }
  }
}

/** Where the middle of the falls comes down on a rock of this size. */
export function underFalls(view: RockView | undefined, s: Settings) {
  const strands = view?.strands ?? []
  const at = strands[strands.length >> 1]?.path.find(([, y]) => y <= s.boulderY + .6)
  if (!at) return {}
  const [, xLow, xHigh] = placedRock.controls.boulderX, [, zLow, zHigh] = placedRock.controls.boulderZ
  return {
    boulderX: Number(Math.min(xHigh, Math.max(xLow, at[0])).toFixed(2)),
    boulderZ: Number(Math.min(zHigh, Math.max(zLow, at[2] - .2)).toFixed(2)),
  }
}
