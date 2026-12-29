import { carriesTrain } from '@waterfallsim/studio/graphics/christmas/gifts'
import type { Planting } from '@waterfallsim/studio/ui/planting'

/** Whether a toy train can run around any tree of a scene. Laying a track
 * takes a while, so each look tries one tree, and only once the trees rest. */
export class TrainGround {
  private planting: Planting | undefined
  private presents = 0
  private next = 0
  /** The last answer holds until there is a new one. */
  level = true

  /** Says whether the answer changed. */
  look(planting: Planting | undefined, presents: number) {
    if (planting !== this.planting || presents !== this.presents) {
      Object.assign(this, { planting, presents, next: 0 })
      return false
    }
    const before = this.level, tree = planting?.all[this.next]
    if (!planting || !tree) return false
    const level = carriesTrain(tree, presents)
    this.next = level ? planting.count : this.next + 1
    if (this.next === planting.count) this.level = level
    return this.level !== before
  }
}
