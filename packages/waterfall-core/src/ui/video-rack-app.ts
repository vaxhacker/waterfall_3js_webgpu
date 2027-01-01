import { rackActive, rackKeys, rackVoices } from '@waterfallsim/studio/scene/video-rack'
import { defineApp } from '@waterfallsim/studio/ui/app-definition'

export const videoRackApp = defineApp({
  id: 'videorack',
  group: 'Video',
  element: 'video-rack',
  keys: rackKeys,
  needs: ['live', 'running', 'watchVideo'],
  active: (s) => rackActive(s) ? (rackVoices[Math.round(s.rackVoice)] ?? rackVoices[0])[0] : '',
})
