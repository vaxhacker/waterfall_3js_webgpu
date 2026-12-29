/**
 * PUREMOODS: one big dial for the mood of the whole scene. Its window is in
 * puremoods-studio.ts, the moods are in sim/mood-design.ts.
 */
import { mood, moodOf } from '@waterfallsim/studio/scene/mood-design'
import { defineApp } from '@waterfallsim/studio/ui/app-definition'

export const puremoodsApp = defineApp({
  id: 'puremoods',
  windowLayout: 'flush',
  group: 'Sound',
  element: 'puremoods-studio',
  keys: Object.keys(mood.controls),
  opaque: true,
  console: true,
  needs: ['live', 'running'],
  active: (s) => moodOf(s)?.name ?? '',
})
