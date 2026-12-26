/**
 * FireSound: the crackle and the low roar of the fire.
 * Its window is in fire-studio.ts.
 */
import { fireSound } from '../../../simulation/instruments/fire/fire-sound'
import { keysOf } from '../../../simulation/core/typed'
import { defineApp, soundNeeds } from '../../apps/app-definition'

export const fireApp = defineApp({
  id: 'fire',
  title: 'FireSound',
  group: 'Sound',
  heading: 'Soundscape',

  element: 'fire-studio',
  keys: keysOf(fireSound.controls),
  bus: 'Fire',
  needs: soundNeeds,

  words: 'firesound crackle audio flame embers logs combustion',
  glyph: 'M11 2q2 6-4 10l-1-4Q-2 20 12 22q12-1 7-14l-2 3q0-6-6-9Zm0 19q-3-4 2-7 3 5-1 7',
  tags: ['audio', 'fire', 'nature'],
  use: 'Shape the crackle and low roar of the fire in the soundtrack.',
  lore: 'A small tape reel marked “Embers, side B.”',
})
