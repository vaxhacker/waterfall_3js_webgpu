import type { Settings } from '../../../simulation/settings/settings'

// Alongside the Color values, live sliders also display assignments and
// source depths when the mapping editor is open. Route edits replace these
// objects, even when the current value of the destination stays the same.
export const colorRoutes = [
  'routes', 'routeAmounts', 'routeRanges', 'chainLanes',
  'depthA', 'depthB', 'depthC', 'depthD', 'chainDepth', 'sceneDepth',
] as const satisfies readonly (keyof Settings)[]
