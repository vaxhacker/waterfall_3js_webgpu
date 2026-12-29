/**
 * OPIUM: poppies on both banks, from bud to dry pod. Its window is in opium.ts.
 */
import { defineApp } from '@waterfallsim/studio/ui/app-definition'
import { opiumKeys } from '@waterfallsim/studio/ui/opium-settings'

export const opiumApp = defineApp({
  id: 'opium',
  group: 'World',
  element: 'opium-studio',
  keys: opiumKeys,
  needs: ['live', 'running', 'watchVideo'],
  active: (s) => (s.poppies ? 'Poppies' : ''),
})
