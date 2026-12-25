import { legacyColorKey } from '../../../simulation/picture/color/material-edits'
import { sceneRecipe, type EditableKey } from '../../../simulation/settings/recipe'
import type { Settings } from '../../../simulation/settings/settings'
import { inactiveSetting } from '../setting-availability'

const recipes = new WeakMap<Settings, readonly EditableKey[]>()

/** What a scene sets, without controls that do nothing in it. Finding out
 * compares every setting, so views that ask about the same scene share it. */
export function recipeKeys(scene: Settings) {
  let keys = recipes.get(scene)
  if (!keys) {
    keys = sceneRecipe(scene).filter((key) => !legacyColorKey(key) && !inactiveSetting(scene, key))
    recipes.set(scene, keys)
  }
  return keys
}
