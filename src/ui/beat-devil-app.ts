import { beatDevil, beatSign } from '@waterfallsim/studio/scene/beat-devil-design'
import { defineApp } from '@waterfallsim/studio/ui/app-definition'

export const beatDevilApp = defineApp({
  id: 'beatdevil',
  group: 'Sound',
  element: 'beat-devil-studio',
  keys: Object.keys(beatDevil.controls),
  opaque: true,
  console: true,
  needs: [],
  active: s => s.audioBeatDevil ? beatSign(s.audioBeatDevil)[1] : '',
})
