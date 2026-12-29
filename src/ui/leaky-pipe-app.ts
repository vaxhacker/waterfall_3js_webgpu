import { leakyPipe } from '@waterfallsim/studio/scene/leaky-pipe-design'
import { defineApp } from '@waterfallsim/studio/ui/app-definition'

export const leakyPipeApp = defineApp({
  id: 'leakypipe',
  windowLayout: 'flush',
  group: 'Sound',
  element: 'leakypipe-studio',
  bus: 'LeakyPipe',
  voice: 'LeakyPipe',
  keys: Object.keys(leakyPipe.controls),
  opaque: true,
  console: true,
  needs: [],
})
