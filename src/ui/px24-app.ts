import { defineApp } from '@waterfallsim/studio/ui/app-definition'

export const px24App = defineApp({
  id: 'px24',
  element: 'px24-studio',
  group: 'Modulation',
  keys: [],
  opaque: true,
  needs: ['running', 'readTime', 'readTick'],
  active: s => s.px24?.on ? 'Step sequencer' : '',
})
