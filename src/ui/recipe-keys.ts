import { legacyControlKey } from '@waterfallsim/studio/scene/legacy-controls'
import { sceneRecipe, type EditableKey } from '@waterfallsim/studio/scene/recipe'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { inactiveSetting } from '@waterfallsim/studio/ui/setting-availability'

const recipes = new WeakMap<Settings, readonly EditableKey[]>()

/** What a scene sets, without controls that do nothing in it. Finding out
 * compares every setting, so views that ask about the same scene share it. */
export function recipeKeys(scene: Settings) {
  let keys = recipes.get(scene)
  if (!keys) {
    keys = sceneRecipe(scene).filter((key) => !legacyControlKey(key) && !inactiveSetting(scene, key))
    recipes.set(scene, keys)
  }
  return keys
}
