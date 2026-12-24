import type { Settings } from '../sim/settings'
import { matchesRecipe } from './preset-picker'

/** The look someone applied last. A window goes on naming it while they change
 * it by hand, until the look is undone or another scene opens. */
export class LastLook {
  name: string | undefined
  /** What the settings of the look were before it. */
  private before: Partial<Settings> | undefined

  apply(name: string, look: Partial<Settings>, now: Settings) {
    this.name = name
    if (!matchesRecipe(now, look)) this.before = Object.fromEntries(Object.keys(look).map((key) => [key, now[key as keyof Settings]]))
  }
  /** The settings are new, or belong to another scene. */
  follow(now: Settings, otherScene: boolean) {
    if (otherScene || (this.before && matchesRecipe(now, this.before))) this.name = this.before = undefined
  }
}
