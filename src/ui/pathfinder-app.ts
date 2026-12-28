import { defineApp } from './app-definition'

export const pathfinderApp = defineApp({
  id: 'pathfinder', group: 'Video',
  element: 'pathfinder-studio', keys: [], needs: ['rig', 'preview', 'pathClock', 'sceneName', 'terrain'], opaque: true,
})
