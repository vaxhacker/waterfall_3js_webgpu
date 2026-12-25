/**
 * TINSEL: Christmas trees on the banks.
 * Its window is in tinsel.ts.
 */
import { defineApp } from '../../apps/app-definition'
import { tinselKeys } from './tinsel-settings'

export const tinselApp = defineApp({
  id: 'tinsel',
  title: 'TINSEL',
  group: 'World',
  heading: 'Scene',

  element: 'tinsel-studio',
  keys: tinselKeys,
  needs: [
    'settings',
    'live',
    'pins',
    'running',
    'watchVideo',
    'preview',
    'readTerrain',
    'readLand',
  ],
  active: (s) => (s.xmasTrees ? 'Christmas trees' : ''),
  opaque: true,

  words:
    'christmas tree trees xmas noel tannenbaum weihnachten yule navidad holiday holidays fairy lights string lights baubles bauble ornaments ornament decorations garland beads ribbon star angel bow topper presents gifts toy train fir spruce snow santa advent december',
  glyph: 'M12 1.5V5M12 5 6.5 11H9L4.5 17H19.5L15 11H17.5ZM12 17v5M9 22h6',
  tags: ['nature', 'trees', 'christmas'],
  use: 'Put up to seven Christmas trees on the banks and dress them with lights, baubles and garlands.',
  lore: 'Strung up by the night shift in 1954. Nobody has found the plug.',
})
