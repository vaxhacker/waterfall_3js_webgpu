/**
 * OPEN WIDE: the carved face that the water falls from, at the dentist's. Its
 * window is in open-wide.ts.
 */
import { defineApp } from '@waterfallsim/studio/ui/app-definition'
import { faceCarved, openWideKeys } from '@waterfallsim/studio/ui/open-wide-settings'

export const openWideApp = defineApp({
  id: 'openwide',
  windowLayout: 'illustrated',
  group: 'World',
  element: 'open-wide-studio',
  opaque: true,
  keys: openWideKeys,
  needs: ['live', 'running', 'watchVideo', 'scene', 'origin', 'preview'],
  active: (s) => (faceCarved(s) ? 'Carved face' : ''),
})
