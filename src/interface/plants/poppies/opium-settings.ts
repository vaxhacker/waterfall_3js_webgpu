import type { PoppyKind } from '../../../simulation/plants/poppies/poppies'
import type { Settings } from '../../../simulation/settings/settings'
import type { Field } from '../../settings/fields'

export const field = ['poppyShare', 'poppySide'] as const
export const petals = ['poppySize', 'poppyGlow', 'poppySatin', 'poppyCrumple', 'poppyFringe'] as const
export const pods = ['poppyWax', 'poppyDew', 'poppyCuts', 'poppyCutShare', 'poppyBeads'] as const
export const stems = ['poppyHeight', 'poppySway', 'poppyNod'] as const
export const opiumKeys = [
  'poppies', ...field, 'poppyKind', 'poppyOther', 'poppyStage', 'poppyAges', ...petals, ...pods, ...stems,
] as const satisfies readonly Field[]

const fringed: readonly PoppyKind[] = ['Scarlet fringe', 'Danish flag']
const opium: readonly PoppyKind[] = ['Lilac', 'Peony form', ...fringed]
/** Automation can bring a setting back from zero, so it counts as raised. */
const raised = (s: Settings, key: 'poppyShare' | 'poppyCuts') => !!s[key] || !!s.routes[key]

/** Why a slider would change nothing right now. */
export function opiumIdle(key: Field, s: Settings) {
  const grows = (kinds: readonly PoppyKind[]) => kinds.includes(s.poppyKind) || (raised(s, 'poppyShare') && kinds.includes(s.poppyOther))
  if (key === 'poppyFringe' && !grows(fringed)) return 'Choose Scarlet fringe or Danish flag to cut the petals.'
  if (key !== 'poppyCuts' && key !== 'poppyCutShare' && key !== 'poppyBeads') return
  if (!grows(opium)) return 'Choose an opium poppy to mark its pods: Lilac, Scarlet fringe, Peony form or Danish flag.'
  if (key !== 'poppyCuts' && !raised(s, 'poppyCuts')) return 'Raise Cut marks first.'
}
