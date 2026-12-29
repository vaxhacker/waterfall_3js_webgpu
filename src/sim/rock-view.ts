import type { CascadeTransit } from '@waterfallsim/studio/scene/cascade'
import { riverFlow } from '@waterfallsim/studio/scene/discharge'
import { shareOf } from '@waterfallsim/studio/scene/liquid-mix'
import { rockBlocked } from '@waterfallsim/studio/scene/placed-rocks'
import { poolStage } from '@waterfallsim/studio/scene/ripples'
import { RockContact, rockStride } from '@waterfallsim/studio/scene/rock-contact'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Terrain } from '@waterfallsim/studio/scene/terrain'

/** A placed pile has its own terrain. Share the renderer's CPU-side contacts
 * without reading back from the GPU or simulating the falls twice. */
interface Frame { contact: RockContact; revision: number; level: number; text: string }
const frames = new WeakMap<Terrain, Frame>()
export function showRockWater(terrain: Terrain, contact: RockContact, level: number, text: string) {
  const last = frames.get(terrain), revision = contact.revision
  // RockContact recomputes at centimetre intervals. Reuse the frame between them.
  const stage = Math.round(level * 100) / 100
  if (last?.contact === contact && last.revision === revision && last.level === stage && last.text === text) return
  frames.set(terrain, { contact, revision, level: stage, text })
}

export interface StoneWater {
  /** Strength of the impact at each point across the top and flow off the stone. */
  readonly crown: Float32Array
  readonly outlets: Float32Array
  readonly left: number | undefined
  /** Pool height as a proportion of this rock's height. */
  readonly level: number
}

export interface RockView {
  /** Only actual water appears in the drawing. */
  readonly water: readonly StoneWater[]
  /** How much of its width the water covers, for each boulder, in the order of the places. */
  readonly wet: readonly number[]
  /** Share of the falls that meets a placed rock, 0 to 1. */
  readonly taken: number
}
const dry: RockView = { water: [], wet: [], taken: 0 }

/** Why the falls can't break on a boulder in this scene right now. With less
 * than half water the rest passes them by, and they stand there dry. */
export function rockProblem(s: Settings) {
  const blocked = rockBlocked(s)
  if (blocked) return blocked
  if (s.freeze > 94) return 'These falls are frozen, and ice doesn’t break on boulders.'
  if (shareOf(s, 'Water') < .5) return 'These falls are less than half water, and only water breaks on boulders.'
  return ''
}

/** What the renderer's own contact finder says. It looks even while Rock
 * spray is at zero, to tell what the water would meet. */
export class RockViewer {
  private readonly contact = new RockContact()
  private readonly probe = { settings: undefined as Settings | undefined, scene: undefined as Settings | undefined }
  private last: { contact: RockContact; revision: number; strength: number; view: RockView } | undefined

  read(s: Settings, terrain: Terrain, transit: CascadeTransit): RockView {
    const { probe } = this, { rocks } = terrain
    if (!rocks?.length || rockProblem(s) || riverFlow(s) <= 0) return dry
    const frame = frames.get(terrain)
    // A replacement or a turn can keep the count unchanged.
    if (frame && (frame.text !== s.rocks || frame.revision !== frame.contact.revision)) return dry
    const level = frame?.level ?? Math.round(poolStage(s, 0) * 100) / 100
    const strength = Math.min(1, s.rockSpray)
    const contact = frame && strength ? frame.contact : this.contact
    if (contact === this.contact) {
      if (probe.settings !== s) {
        probe.settings = s
        // Live settings read through a prototype, which a spread would lose.
        probe.scene = Object.assign(Object.create(s) as Settings, { rockSpray: 1 })
      }
      contact.update(probe.scene!, terrain, transit, level)
    }
    if (this.last?.contact === contact && this.last.revision === contact.revision && this.last.strength === strength) return this.last.view
    const { placed, strikes } = contact
    let taken = 0
    for (let i = 2; i < strikes.length; i += 4) taken += strikes[i]! / (strikes.length / 4)
    const water = rocks.map((rock, i) => ({ ...contact.waterAt(i, strength), level: level / rock.top }))
    const view = { water, wet: rocks.map((_, i) => placed[i * rockStride + 12]!), taken }
    this.last = { contact, revision: contact.revision, strength, view }
    return view
  }
}
