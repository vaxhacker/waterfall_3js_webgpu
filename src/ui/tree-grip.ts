import { html } from 'lit'
import type { ChristmasTree } from '../gpu/christmas/shape'
import { treeHeight, treeHeights } from '../sim/placed-trees'
import type { Settings } from '../sim/settings'
import type { Terrain } from '../sim/terrain'
import { ChosenTree } from './chosen-tree'
import { plantingOf } from './planting'
import { SceneGrip } from './scene-grip'
import styles from './styles/tree-grip.css'
import { growHandle, turnHandle } from './tree-handles'

/** The Christmas trees of the scene itself, while TINSEL is open. The handle
 * at the tip makes one taller or shorter. */
export class TreeGrip extends SceneGrip<ChristmasTree> {
  static override styles = [SceneGrip.styles, styles]
  protected override readonly names = { setting: 'xmasTrees', one: 'tree' } as const
  protected override readonly ring = new ChosenTree(this)
  protected override place(settings: Settings, land: Terrain) { return plantingOf(settings, land) }
  protected override body({ height, radius }: ChristmasTree) { return { name: 'tree', wide: radius, tall: height } }
  protected override heading({ slot }: ChristmasTree) { return (this.land ? plantingOf(this.settings, this.land).heading(slot) : 0) * Math.PI / 180 }
  protected override handle(toward: number) { return turnHandle(toward) }
  protected override more(tree: ChristmasTree) {
    const { drag } = this, { slot, x, y, z, height } = tree, foot = this.show(x, y, z), tip = this.show(x, y + height, z)
    if (!foot || !tip) return ''
    // From straight above, the tip is over the foot.
    const meter = Math.max(24, Math.hypot(tip.x - foot.x, tip.y - foot.y) / height)
    return html`<div class="grow" data-tip="Drag to make it taller or shorter." style=${`left:${tip.x.toFixed(1)}px;top:${tip.y.toFixed(1)}px`}
      @pointerdown=${(e: PointerEvent) => this.grow(e, slot, height, meter)} @pointermove=${drag.move} @pointerup=${drag.end} @pointercancel=${drag.cancel}>${growHandle}</div>`
  }
  private grow(event: PointerEvent, slot: number, height: number, meter: number) {
    // The trees of now, so that the tree cannot wander off while it grows.
    const planting = this.land && plantingOf(this.settings, this.land), [least, most] = treeHeights
    this.take(event, slot, (_, __, down) => planting?.change(slot, { height: treeHeight(Math.min(most, Math.max(least, height - down / meter))) }))
  }
}
customElements.define('tree-grip', TreeGrip)
