/**
 * ON AIR: streams the falls to Twitch from this browser.
 * Its window is in on-air.ts.
 */
import { defineApp } from '../../apps/app-definition'

export const onairApp = defineApp({
  id: 'onair',
  title: 'ON AIR',
  group: 'Interface',
  heading: 'System',

  element: 'on-air',
  keys: [],
  needs: ['audible', 'preview'],
  windowNeeds: ['broadcast'],

  words: 'on air utility twitch stream streaming live go live broadcast obs channel viewers',
  glyph:
    'M9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0M7 6a8 8 0 0 0 0 12m10-12a8 8 0 0 1 0 12M4 3a13 13 0 0 0 0 18M20 3a13 13 0 0 1 0 18',
  tags: ['system', 'twitch', 'streaming'],
  use: 'Stream the falls to your Twitch channel straight from this browser.',
  lore: 'The red lamp came from the station that covered the 1962 flood.',
})
