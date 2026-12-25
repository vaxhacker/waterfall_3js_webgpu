import type { CascadeTransit } from '../../water/falls/cascade'
import { riverFlow } from '../../water/discharge'
import { shareOf } from '../../water/liquids/liquid-mix'
import { rockBlocked } from './placed-rocks'
import { RockContact, rockStride } from './rock-contact'
import type { Settings } from '../../settings/settings'
import type { Terrain } from '../terrain/terrain'

export interface RockView {
  /** How much of its width the water covers, for each boulder, in the order of the places. */
  readonly wet: readonly number[]
  /** Share of the falls that meets a placed rock, 0 to 1. */
  readonly taken: number
}
const dry: RockView = { wet: [], taken: 0 }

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
  private last: { revision: number; view: RockView } | undefined

  read(s: Settings, terrain: Terrain, transit: CascadeTransit): RockView {
    const { contact, probe } = this, { rocks } = terrain
    if (!rocks?.length || rockProblem(s) || riverFlow(s) <= 0) return dry
    if (probe.settings !== s) {
      probe.settings = s
      // Live settings read through a prototype, which a spread would lose.
      probe.scene = Object.assign(Object.create(s) as Settings, { rockSpray: 1 })
    }
    contact.update(probe.scene!, terrain, transit)
    if (this.last?.revision === contact.revision) return this.last.view
    const { placed, strikes } = contact
    let taken = 0
    for (let i = 2; i < strikes.length; i += 4) taken += strikes[i]! / (strikes.length / 4)
    const view = { wet: rocks.map((_, i) => placed[i * rockStride + 12]!), taken }
    this.last = { revision: contact.revision, view }
    return view
  }
}
