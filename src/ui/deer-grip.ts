import { rigOf } from '../gpu/deer-rig'
import type { Deer } from '../gpu/deer-sites'
import { roleNames } from '../sim/placed-deer'
import type { Settings } from '../sim/settings'
import type { Terrain } from '../sim/terrain'
import { ChosenDeer } from './chosen-deer'
import { herdingOf } from './herding'
import { hoofGrip } from './hoof'
import { SceneGrip } from './scene-grip'
import styles from './styles/deer-grip.css'

/** The deer of the scene itself, while HUSH is open. */
export class DeerGrip extends SceneGrip<Deer> {
  static override styles = [SceneGrip.styles, styles]
  protected override readonly names = { setting: 'deer', one: 'deer' } as const
  protected override readonly ring = new ChosenDeer(this)
  protected override place(settings: Settings, land: Terrain) { return herdingOf(settings, land) }
  protected override body({ animal, size }: Deer) {
    const tall = size * rigOf(animal).at.bladeL[1]
    return { name: roleNames[animal.kind][animal.role].toLowerCase(), wide: .85 * tall, tall: 1.2 * tall }
  }
  protected override heading({ heading }: Deer) { return heading }
  protected override handle(toward: number) { return hoofGrip(toward) }
}
customElements.define('deer-grip', DeerGrip)
