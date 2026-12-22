import type { Quench } from '../sim/steam'
import { type Family, MoteAir } from '../sim/mote-air'
import { moteSources } from '../sim/motes'
import { readLayers } from '../sim/mote-layers'
import type { Settings } from '../sim/settings'
import { designSurface, type DesignTransit } from '../sim/designer-flow'

/** What DRYFT reads from the running scene. Nothing is written back. */
export interface AirSource {
  readonly settings: Settings
  readonly live: Settings
  readonly seconds: number
  readonly quench?: Quench | undefined
  readonly transit?: DesignTransit | undefined
}
export interface LandingPoint { readonly x: number; readonly z: number; readonly cover: number }

/** Values per particle in a packed layer. */
export const stride = 7
/** Every particle of a thin layer, then one in ten up to a limit. The rows
 * give the counts. */
const sampled = (n: number) => (n <= 140 ? n : Math.min(260, Math.round(140 + (n - 140) / 10)))

const lipX = -0.72
const lipZ = -3.26
/** Drag slows the mist from the first moment. See moteVS. */
export const mistTravel = (life: number) => Math.log(1 + 1.2 * life) / 1.2
/** Metres the mean billow climbs in one lifetime for each m/s of lift. */
export const mistClimb = (s: Settings) => mistTravel(s.mistLife) * 0.93 * Math.sqrt(s.gravity / 9.81)

/** One reading of the scene's air, shared by the two views and the rows.
 * Repeated calls at one scene time with the same settings cost nothing. */
export class ChamberAir {
  private readonly motes = new MoteAir()
  private readonly packed = new Map<Family, Float32Array>()
  private at: AirSource | undefined
  /** Counts the moments read, so that a paused scene redraws once per step. */
  revision = 0
  surface!: ReturnType<typeof designSurface>
  landings: readonly LandingPoint[] = []
  /** Centre and half-width of the main landing, even while it is dry. */
  site = { x: lipX, z: lipZ, half: 1 }

  constructor(private readonly source: () => AirSource) {}

  get live() { return this.source().live }
  get settings() { return this.source().settings }

  sync() {
    const now = this.source(), was = this.at
    if (was && was.live === now.live && was.seconds === now.seconds && was.quench?.out === now.quench?.out) return this
    this.at = { ...now, quench: now.quench && ({ ...now.quench.snapshot() } as Quench) }
    this.revision++
    const s = now.live
    const surface = designSurface(s, now.seconds, now.transit)
    this.surface = surface
    const end = surface.station(1)
    this.motes.update(s, now.quench, now.seconds, (lane, across, age) => {
      const p = surface.filament(across, lane)(end)
      return { x: p.x + lipX, z: p.z + lipZ, cover: p.cover, flow: Math.sqrt(surface.feed(1, age) / 10.5) }
    })
    this.packed.clear()
    const points: LandingPoint[] = []
    let lo = Infinity, hi = -Infinity, depth = 0
    for (let lane = 0; lane < (surface.side ? 5 : 1); lane++) {
      const count = lane ? 4 : 24
      for (let i = 0; i <= count; i++) {
        const { x, z, cover } = surface.filament(i / count - 0.5, lane)(end)
        if (!lane) {
          lo = Math.min(lo, x)
          hi = Math.max(hi, x)
          depth += z / (count + 1)
        }
        points.push({ x: x + lipX, z: z + lipZ, cover })
      }
    }
    this.landings = points
    this.site = { x: (lo + hi) / 2 + lipX, z: depth + lipZ, half: (hi - lo) / 2 }
    return this
  }

  /** Metres per second across the scene, as the particles feel it. */
  get wind() { return this.live.wind * this.live.moteWind }

  /** Whether the falls and the fire can feed their layers. */
  get sources() {
    const { live, quench } = this.source()
    const { impact, chutes, frozen } = moteSources(live, quench && { quench })
    return { falls: (impact || chutes) && !frozen, fire: live.fire && !quench?.out }
  }

  /** Share of the full flame, 0 once the logs are doused. */
  get burn() { return this.source().quench?.burn ?? 1 }

  /** Reach of the mean billow at the end of its life. */
  plume(s = this.live) {
    return {
      width: 2 * (this.site.half + s.mistFan * mistTravel(s.mistLife)),
      height: 0.08 + s.mistRise * mistClimb(s),
    }
  }

  /** x, y, z, half-width, half-height, opacity and detail of a sample. */
  particles(family: Family) {
    let list = this.packed.get(family)
    if (list) return list
    const count = sampled(this.motes.released(family))
    list = new Float32Array(count * stride)
    for (let i = 0; i < count; i++) {
      const p = this.motes.place(family, i)
      list.set([p.x, p.y, p.z, p.w, p.h, p.alpha, p.detail], i * stride)
    }
    this.packed.set(family, list)
    return list
  }

  readings() {
    this.sync()
    const { settings, live, quench } = this.source()
    return readLayers(settings, live, this.motes, quench)
  }
}
export type Readings = ReturnType<ChamberAir['readings']>
