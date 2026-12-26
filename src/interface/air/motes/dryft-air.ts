import type { Quench } from '../../../simulation/fire/steam'
import { evenMotes, type MoteClocks } from '../../../simulation/air/motes/mote-clocks'
import { MoteAir } from '../../../simulation/air/motes/mote-air'
import { moteSources, sinceDousing } from '../../../simulation/air/motes/motes'
import { type LayerReading, readLayers } from '../../../simulation/air/motes/mote-layers'
import { slides } from '../../../simulation/land/rock-slide/rock-slide'
import type { Settings } from '../../../simulation/settings/settings'
import { designSurface, type DesignTransit } from '../../../simulation/water/designer/designer-flow'

/** What DRYFT reads from the running scene. Nothing is written back. */
export interface AirSource {
  readonly settings: Settings
  readonly live: Settings
  readonly seconds: number
  readonly quench?: Quench | undefined
  readonly transit?: DesignTransit | undefined
  readonly clocks?: MoteClocks | undefined
}
export interface LandingPoint { readonly x: number; readonly z: number; readonly cover: number }

const lipX = -0.72
const lipZ = -3.26
/** Drag slows the mist from the first moment. See moteVS. */
export const mistTravel = (life: number) => Math.log(1 + 1.2 * life) / 1.2
/** The age in seconds at which a handle marks its layer. It is fixed, so that
 * a longer lifetime does not move a handle that sets something else. */
export const markedAge = 2
/** Mist off a rock slope is lower, smaller and fainter. The same in moteVS. */
export const mistOff = (s: Settings) => slides(s) ? { way: 0.4, size: 0.6, glow: 0.35 } : { way: 1, size: 1, glow: 1 }
/** Meters the mean billow spreads by the marked age for each m/s, and climbs. */
export const mistReach = (s: Settings) => mistTravel(markedAge) * mistOff(s).way
export const mistClimb = (s: Settings) => mistReach(s) * 0.93 * Math.sqrt(s.gravity / 9.81)

/** One reading of the scene's air, shared by the picture, the tubes and the console.
 * Repeated calls at one scene time with the same settings cost nothing. */
export class ChamberAir {
  private readonly motes = new MoteAir()
  private at: AirSource | undefined
  /** What a moved speed or lifetime adds to the time, see mote-clocks.ts. */
  apart = evenMotes
  /** Counts the moments read, so that a paused scene redraws once per step. */
  revision = 0
  surface!: ReturnType<typeof designSurface>
  landings: readonly LandingPoint[] = []
  /** Centre and half-width of the main landing, even while it is dry. */
  site = { x: lipX, z: lipZ, half: 1 }

  constructor(private readonly source: () => AirSource) {}

  get live() { return this.source().live }
  get settings() { return this.source().settings }
  get seconds() { return this.source().seconds }

  /** A fire that is switched on and was put out by water. */
  get doused() { return this.settings.fire && !!this.source().quench?.out }
  /** Seconds since then. What had already risen fades as it cools. */
  get cooling() {
    const { quench } = this.source()
    return quench ? sinceDousing({ quench }) : -1
  }

  sync() {
    const now = this.source(), was = this.at
    if (was && was.live === now.live && was.seconds === now.seconds && was.quench?.out === now.quench?.out) return this
    this.at = { ...now, quench: now.quench && ({ ...now.quench.snapshot() } as Quench) }
    this.revision++
    const s = now.live
    const surface = designSurface(s, now.seconds, now.transit)
    this.surface = surface
    const end = surface.station(1)
    this.apart = now.clocks?.apart(s, now.seconds) ?? evenMotes
    this.motes.update(s, now.quench, now.seconds, (lane, across, age) => {
      const p = surface.filament(across, lane)(end)
      return { x: p.x + lipX, z: p.z + lipZ, cover: p.cover, flow: Math.sqrt(surface.feed(1, age) / 10.5) }
    }, this.apart)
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

  /** Whether the falls and the fire can feed their layers. */
  get sources() {
    const { live, quench } = this.source()
    const { impact, chutes, frozen } = moteSources(live, quench && { quench })
    return { falls: (impact || chutes) && !frozen, fire: live.fire && !quench?.out }
  }

  /** Reach of the mean billow at the marked age. */
  plume(s = this.live) {
    return {
      width: 2 * (this.site.half + s.mistFan * mistReach(s)),
      height: 0.08 + s.mistRise * mistClimb(s),
    }
  }

  readings() {
    this.sync()
    const { settings, live, quench } = this.source()
    return readLayers(settings, live, this.motes, quench)
  }
}
export type { LayerReading }
export type Readings = ReturnType<ChamberAir['readings']>
