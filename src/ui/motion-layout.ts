import { keysOf, shake } from '@waterfallsim/studio/scene/picture-devices'
import { dyeDefaults } from '@waterfallsim/studio/scene/dye'
import { diveKeys } from '@waterfallsim/studio/scene/dive-design'
import { framingKeys } from '@waterfallsim/studio/scene/framing'
import type { Settings } from '@waterfallsim/studio/scene/settings'

export const chromaKeys = (Object.keys(dyeDefaults) as (keyof typeof dyeDefaults)[]).filter(key => key !== 'dyeMask')
export const gripKeys = [
  'path', 'drift', 'panArc', 'tiltArc', 'push', 'crane', 'smoothing', 'zoomRise',
  ...diveKeys.filter(key => key !== 'diveMuffle' && key !== 'diveCutoff'),
  ...framingKeys, 'roll', 'bars', 'inverted', 'intro', 'settle', 'breath', 'breathPeriod',
  'rollArc', 'bankGuard', 'bankSpace', 'bankLookahead', ...keysOf(shake),
] as const satisfies readonly (keyof Settings)[]

/** A shot reset deliberately leaves optics, performance assignments and
 * simulation time alone. The rig's pending wheel/pan motion resets in frame(). */
export function shotSettings(scene: Settings) {
  const patch: Partial<Settings> = {}
  const copy = <K extends typeof gripKeys[number]>(key: K) => { patch[key] = scene[key] }
  for (const key of gripKeys) copy(key)
  return patch
}
