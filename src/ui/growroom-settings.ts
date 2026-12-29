import { gorgeLand } from '@waterfallsim/studio/scene/basalt-gorge'
import { lakeLand } from '@waterfallsim/studio/scene/lake-cliff'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Field } from '@waterfallsim/studio/ui/fields'

export const canopy = ['hemp', 'hempHeight', 'hempLeaf'] as const
export const details = ['hempWidth', 'hempFlower', 'hempResin', 'hempFiber', 'hempTint'] as const
export const banks = ['shrubs', 'grass', 'foreground', 'plantVariation', 'rootShade'] as const
export const growroomKeys = [
  'foliage', 'hempForm', ...canopy, ...details, 'plantLayout', ...banks,
] as const satisfies readonly Field[]

/** These choices plant the bank anew. That takes the better part of a second. */
export const replants = (patch: Partial<Settings>) => 'hempForm' in patch || 'plantLayout' in patch || !!patch.foliage

// Search and the controls agree on prerequisites. Keep the sheen control
// mounted while automation moves the clusters through zero.
export function detailGate(key: Field, s: Settings) {
  const land = lakeLand(s) ? 'A lake cliff' : gorgeLand(s) ? 'The Basalt gorge' : undefined
  if (gorgeLand(s) && (key === 'shrubs' || key === 'grass')) return undefined
  if (land && [...canopy, ...details, 'shrubs', 'grass', 'plantVariation'].includes(key))
    return { focus: key, hint: `${land} has no bank for these plants. Choose another landscape to grow them.` } as const
  if (s.hempForm === 'Classic fans' && details.some(item => item === key))
    return { focus: 'hempForm', hint: 'Choose a different Hemp appearance to edit leaf and flower details.' } as const
  if (key === 'hempResin' && !s.hempFlower && !s.routes.hempFlower)
    return { focus: 'hempFlower', hint: 'Raise Flower fullness above zero to show trichome sheen.' } as const
}
