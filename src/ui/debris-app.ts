import { debrisSettings } from '@waterfallsim/studio/scene/debris-design'
import { defineApp } from '@waterfallsim/studio/ui/app-definition'

export const debrisApp = defineApp({
  id: 'debris',
  group: 'Water',
  element: 'debris-studio',
  keys: Object.keys(debrisSettings.defaults),
  opaque: true,
  needs: ['live', 'running', 'scene', 'readTransit', 'readTime', 'readTerrain', 'readDebris'],
  active: s => s.debrisRate ? s.debrisKind : '',
})
