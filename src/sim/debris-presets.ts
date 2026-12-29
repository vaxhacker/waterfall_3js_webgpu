import { debrisDials } from '@waterfallsim/studio/scene/debris-design'
import type { Settings } from '@waterfallsim/studio/scene/settings'

/** Keep the chosen outlets, river, weather and year length. */
const { debrisSize, debrisSpread, debrisLife, debrisDensity, debrisLift, debrisDrag, debrisBounce, debrisCatch } = debrisDials.defaults
const base = { debrisSize, debrisSpread, debrisLife, debrisDensity, debrisLift, debrisDrag, debrisBounce, debrisCatch }

export const debrisPresets: readonly { name: string, patch: Partial<Settings> }[] = [
  { name: 'Storm surge', patch: {
    ...base, debrisKind: 'Mixed', debrisCycle: 'Storm surge', debrisRate: 58, debrisSize: .16, debrisSpread: 67,
    debrisLife: 65, debrisBounce: .55, debrisCatch: 72,
  } },
  { name: 'Spring thaw', patch: {
    ...base, debrisKind: 'Mixed', debrisCycle: 'Seasonal', debrisRate: 42, debrisSize: .14, debrisSpread: 58,
    debrisDensity: 1.18, debrisCatch: 52, debrisLife: 70,
  } },
  { name: 'Autumn drift', patch: {
    ...base, debrisKind: 'Leaves', debrisCycle: 'Seasonal', debrisRate: 55, debrisSize: .12, debrisSpread: 52,
    debrisBounce: .05, debrisDrag: 1.5, debrisCatch: 85, debrisLife: 48,
  } },
  { name: 'Log jam', patch: {
    ...base, debrisKind: 'Logs', debrisCycle: 'Steady', debrisRate: 40, debrisSize: .18, debrisSpread: 28,
    debrisBounce: .16, debrisCatch: 100, debrisLife: 120,
  } },
]
