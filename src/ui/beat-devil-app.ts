import { beatDevil, beatSign } from '../sim/beat-devil-design'
import { defineApp } from './app-definition'

export const beatDevilApp = defineApp({
  id: 'beatdevil',
  windowLayout: 'flush',
  group: 'Sound',
  element: 'beat-devil-studio',
  keys: Object.keys(beatDevil.controls),
  opaque: true,
  console: true,
  monitor: 'BeatDevil',
  needs: [],
  active: s => s.audioBeatDevil ? beatSign(s.audioBeatDevil)[1] : '',
})
