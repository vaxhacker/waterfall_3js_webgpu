/**
 * Campfire: the fire on the bank, its flames, sparks, smoke and steam.
 * Its window is in campfire.ts.
 */
import { defineApp } from '../../apps/app-definition'
import { campfireKeys } from './campfire-design'

export const campfireApp = defineApp({
  id: 'campfire',
  title: 'Campfire',
  group: 'World',
  heading: 'Scene',

  element: 'campfire-studio',
  keys: campfireKeys,
  needs: ['settings', 'live', 'pins', 'doused', 'preview'],
  active: (s) => (s.fire ? 'Campfire' : ''),

  words:
    'camp campfire scouting scout bonfire wood campsite visual fireplace embers warmth flames relight douse quench sparks smoke steam',
  glyph:
    'M3 21l18-5M3 16l18 5M12 2C13 7 8 7 8 11c-1-1-2-2-2-4-3 5 0 8 6 8s8-5 4-10c0 3-1 4-2 4 0-3-1-5-2-7Z',
  tags: ['nature', 'fire', 'light'],
  use: 'Set the fire, shape the flames and tune the sparks, smoke and steam.',
  lore: 'Troop 32 earned its last badge drying socks in the spray.',
})
