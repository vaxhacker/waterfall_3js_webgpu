/**
 * UI Settings: the desktop style, the colors and the glass of the windows.
 * Its window is in interface-studio.ts.
 */
import { appearanceKeys } from '../../simulation/windows/appearance'
import { defineApp } from '../apps/app-definition'

export const interfaceApp = defineApp({
  id: 'interface',
  title: 'UI Settings',
  group: 'Interface',
  heading: 'System',

  element: 'interface-studio',
  keys: appearanceKeys,
  needs: [{ settings: 'live', base: 'settings' }, 'pins'],

  words:
    'window theme glass appearance desktop display properties user interface opacity font lettering tooltips amiga atari st windows macintosh dark light mode skins preferences options look',
  glyph: 'M2 4h20v16H2zM2 9h20M5 6.5h1m2 0h1m-3 6h11m-11 4h11M9 11v3m4 1v3',
  tags: ['system', 'theme', 'desktop'],
  use: 'Choose a desktop style and tune window colors and transparency.',
  lore: 'The computer museum left the machines plugged in.',
})
