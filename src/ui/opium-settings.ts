import { routedDial } from '@waterfallsim/studio/scene/macro-dials'
import type { PoppyKind } from '@waterfallsim/studio/scene/poppies'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Field } from '@waterfallsim/studio/ui/fields'
import { sliderGroups } from '@waterfallsim/studio/ui/slider-groups'

export const opiumKeys = [
  'poppies', 'poppyShare', 'poppySide', 'poppyKind', 'poppyOther', 'poppyStage', 'poppyAges',
  'poppySize', 'poppyGlow', 'poppySatin', 'poppyCrumple', 'poppyFringe', 'poppyWax', 'poppyDew',
  'poppyCuts', 'poppyCutShare', 'poppyBeads', 'poppyHeight', 'poppySway', 'poppyNod',
] as const satisfies readonly Field[]
export const { field, petals, pods, stems } = sliderGroups(
  'opium', opiumKeys, ['field', 'petals', 'pods', 'stems'],
  ['poppies', 'poppyKind', 'poppyOther', 'poppyStage', 'poppyAges'],
)

const fringed: readonly PoppyKind[] = ['Scarlet fringe', 'Danish flag']
const opium: readonly PoppyKind[] = ['Lilac', 'Peony form', ...fringed]
/** Automation can bring a setting back from zero, so it counts as raised. */
export const raised = (s: Settings, key: 'poppies' | 'poppyShare' | 'poppyCuts') => !!s[key] || routedDial(s, key)

/** Why a slider would change nothing right now. */
export function opiumIdle(key: Field, s: Settings) {
  const grows = (kinds: readonly PoppyKind[]) => kinds.includes(s.poppyKind) || (raised(s, 'poppyShare') && kinds.includes(s.poppyOther))
  if (key === 'poppyFringe' && !grows(fringed)) return 'Choose Scarlet fringe or Danish flag to cut the petals.'
  if (key !== 'poppyCuts' && key !== 'poppyCutShare' && key !== 'poppyBeads') return
  if (!grows(opium)) return 'Choose an opium poppy to mark its pods: Lilac, Scarlet fringe, Peony form or Danish flag.'
  if (key !== 'poppyCuts' && !raised(s, 'poppyCuts')) return 'Raise Cut marks first.'
}
