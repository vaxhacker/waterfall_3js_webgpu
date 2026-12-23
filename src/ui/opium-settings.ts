import type { PoppyKind } from '../sim/poppies'
import type { Settings } from '../sim/settings'
import type { Field } from './fields'

export const field = ['poppySide', 'poppyHeight', 'poppySize'] as const
export const petals = ['poppyGlow', 'poppySatin', 'poppyCrumple', 'poppyFringe'] as const
export const pods = ['poppyWax', 'poppyDew', 'poppyCuts', 'poppyCutShare', 'poppyBeads'] as const
export const motion = ['poppySway', 'poppyNod'] as const
export const opiumKeys = [
  'poppies', ...field, 'poppyKind', 'poppyOther', 'poppyShare', 'poppyStage', 'poppyAges', ...petals, ...pods, ...motion,
] as const satisfies readonly Field[]

const fringed: readonly PoppyKind[] = ['Scarlet fringe', 'Peony form', 'Danish flag']
const opium: readonly PoppyKind[] = ['Lilac', ...fringed]
/** Automation can bring a setting back from zero, so it counts as raised. */
const raised = (s: Settings, key: 'poppyShare' | 'poppyCuts') => !!s[key] || !!s.routes[key]

/** Why a slider would change nothing right now. */
export function opiumIdle(key: Field, s: Settings) {
  const grows = (kinds: readonly PoppyKind[]) => kinds.includes(s.poppyKind) || (raised(s, 'poppyShare') && kinds.includes(s.poppyOther))
  if (key === 'poppyFringe' && !grows(fringed)) return 'Choose Scarlet fringe, Danish flag or Peony form to cut the petals.'
  if (key !== 'poppyCuts' && key !== 'poppyCutShare' && key !== 'poppyBeads') return
  if (!grows(opium)) return 'Choose an opium poppy to mark its pods: Lilac, Scarlet fringe, Peony form or Danish flag.'
  if (key !== 'poppyCuts' && !raised(s, 'poppyCuts')) return 'Raise Cut marks first.'
}
