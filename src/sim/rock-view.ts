import type { CascadeTransit } from './cascade'
import { riverFlow } from './discharge'
import { shareOf } from './liquid-mix'
import { rockBlocked } from './placed-rocks'
import { poolStage } from './ripples'
import { RockContact, rockStride } from './rock-contact'
import type { Settings } from './settings'
import type { Terrain } from './terrain'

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

/** Read the same flow that the renderer uses, even with the spray muted. */
export class RockViewer {
  private readonly contact = new RockContact()
  private last: { contact: RockContact; revision: number; view: RockView } | undefined

  read(s: Settings, terrain: Terrain, transit: CascadeTransit): RockView {
    const { rocks } = terrain
    if (!rocks?.length || rockProblem(s) || riverFlow(s) <= 0) return dry
    const frame = frames.get(terrain)
    if (frame && (frame.text !== s.rocks || frame.revision !== frame.contact.revision)) return dry
    const level = frame?.level ?? Math.round(poolStage(s, 0) * 100) / 100
    const contact = frame?.contact ?? this.contact
    if (!frame) contact.update(s, terrain, transit, level)
    if (this.last?.contact === contact && this.last.revision === contact.revision) return this.last.view
    const water = rocks.map((rock, i) => ({ ...contact.waterAt(i, 1), level: level / rock.top }))
    const view = { water, wet: rocks.map((_, i) => contact.placed[i * rockStride + 12]!), taken: contact.placedShare }
    this.last = { contact, revision: contact.revision, view }
    return view
  }
}
