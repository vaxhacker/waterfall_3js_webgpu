import { defineApp } from './app-definition'

export const pathfinderApp = defineApp({
  id: 'pathfinder', title: 'PATHFINDER', group: 'Video', heading: 'Video',
  element: 'pathfinder-studio', keys: [], needs: ['rig', 'preview', 'pathClock', 'sceneName', 'readTerrain'], opaque: true,
  words: 'camera path fly pilot gamepad controller train track rail ride route recorder dolly joystick cockpit',
  glyph: 'M2 9 12 3l10 6-3 10H5zM6 16l3-4h6l3 4M12 6v3M8 19v2m8-2v2',
  tags: ['camera', 'flight', 'rail'],
  use: 'Fly the camera and record one path per scene. Play it back as flown.',
  lore: 'The pilot has logged 840 hours and is still three metres from the departure platform.',
})
