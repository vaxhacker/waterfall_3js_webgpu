import { underwaterDials } from '../sim/underwater'
import { defineApp } from './app-definition'

export const underwaterApp = defineApp({
  id: 'underwater',
  group: 'Water',
  element: 'underwater-studio',
  keys: Object.keys(underwaterDials.controls),
  opaque: true,
  needs: ['live', 'rig', 'watchVideo'],
  active: (s) => (s.diveEnabled ? 'Waterline' : ''),
})
