import { riverFlow } from '@waterfallsim/studio/scene/discharge'
import { worksRunning } from '@waterfallsim/studio/scene/headworks-design'
import { shareOf } from '@waterfallsim/studio/scene/liquid-mix'
import { fallsLook } from '@waterfallsim/studio/scene/real-falls'
import { defaults, type Settings } from '@waterfallsim/studio/scene/settings'
import { tallAndHeavy } from '@waterfallsim/studio/ui/real-falls'

/** Why no surge comes down now, and the one step that changes it. */
export interface SurgeStop { text: string, label: string, patch: Partial<Settings> }

/** Lower falls take surges, but too faint to see. Their own water flickers too,
 * with or without surges. */
export const smallest = 10
/** The shortest fall time on offer. In faster water the falls flicker even
 * without surges, so that no pace is calm. */
export const leastFallTime = .6
const photographic: readonly Settings['look'][] = ['Photorealistic', 'Ultra photorealistic']

/** What the scene lacks of its own. The look of a real tall fall comes from
 * the "Tall and heavy" preset. A scene that has a real look keeps it. */
function missing(s: Settings): Partial<Settings> {
  if (!fallsLook(s)) return tallAndHeavy
  const { realHeight, realSurges, realPace } = tallAndHeavy
  // Surges need the time of a real fall. They flicker when they rush past.
  return { ...s.realHeight < smallest && { realHeight }, ...s.realSurges <= 0 && { realSurges, realPace } }
}

/** Reads the authored settings, and the water as it runs right now. What an LFO
 * moves is not stuck where it stands, and its swing can pass through nothing. */
export function surgeStop(s: Settings, live = s): SurgeStop | undefined {
  const stop = (text: string, label: string, patch: Partial<Settings> = {}): SurgeStop => ({ text, label, patch: { ...missing(s), ...patch } })
  if (s.fallDirection <= 0) return stop('The water isn’t falling.', 'Let it fall', { fallDirection: 1 })
  if (riverFlow(s.routes.flow ? s : live) <= 0) return stop('The falls are dry.', 'Turn on the water', { flow: s.flow || defaults.flow, ...worksRunning(s) && { worksEnabled: false } })
  if (s.freeze > 25) return stop('The falls are frozen.', 'Thaw them', { freeze: 0 })
  if (shareOf(s, 'Water') < .3) return stop('Only water comes down in surges.', 'Use water', { liquid: 'Water', liquidB: 'Water', mixDoseC: 0, mixDoseD: 0 })
  if (!photographic.includes(s.look)) return stop('A drawn look can’t show surges.', 'Use a photographic look', { look: 'Ultra photorealistic' })
  if (s.realSurges <= 0 && !s.routes.realSurges) return stop('No surges in this scene.', 'Start the surges')
  if (s.realHeight < smallest && !s.routes.realHeight) return stop('This fall is too small for surges.', 'Make it tall')
  return
}
