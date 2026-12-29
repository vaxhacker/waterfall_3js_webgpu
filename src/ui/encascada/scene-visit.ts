import { sceneIndex } from '@waterfallsim/studio/scene/tours'
import { emit } from '@waterfallsim/studio/ui/events'

export interface SceneVisit {
  index: number
  elevation?: number
}

/** Only an explicit Load action can send a scene to the simulator. The
 * rainbow diagram can also supply its sun angle, never an arbitrary patch. */
export function visitScene(from: HTMLElement, title: string, elevation?: number) {
  const index = sceneIndex(title)
  if (index < 0) return
  if (elevation === undefined) emit<SceneVisit>(from, 'visit-scene', { index })
  else if (Number.isFinite(elevation)) emit<SceneVisit>(from, 'visit-scene', { index, elevation })
}
