import { videoEffectKeys, videoEffectsActive } from '@waterfallsim/studio/scene/video-effects'
import { defineApp } from '@waterfallsim/studio/ui/app-definition'

export const videoEffectsApp = defineApp({
  id: 'videofx',
  group: 'Video',
  element: 'video-effects-studio',
  keys: videoEffectKeys,
  needs: ['live', 'watchVideo', 'black', 'sceneName', 'preview'],
  active: (s) => (videoEffectsActive(s) ? 'Video effects' : ''),
})
