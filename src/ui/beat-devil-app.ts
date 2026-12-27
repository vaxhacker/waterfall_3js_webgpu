import { beatDevil, beatSign } from '../sim/beat-devil-design'
import { defineApp } from './app-definition'

export const beatDevilApp = defineApp({
  id: 'beatdevil',
  title: 'BEAT DEVIL',
  group: 'Sound',
  heading: 'Sound design',
  element: 'beat-devil-studio',
  keys: Object.keys(beatDevil.controls),
  opaque: true,
  console: true,
  needs: [],
  active: s => s.audioBeatDevil ? beatSign(s.audioBeatDevil)[1] : '',
  words: 'beat devil rhythm duck ducking sidechain ghost wood pulse answer groove planet alchemy kick',
  glyph: 'M4 3Q4 8 10 9H14Q20 8 20 3Q23 10 19 14L12 22L5 14Q1 10 4 3M8 12L10 14M16 12L14 14',
  tags: ['audio', 'rhythm', 'ducking'],
  use: 'Turn the dial to let a generated rhythm move the dry level of another strip. Salt turns it off.',
  lore: 'The first model kept perfect time. The second knew when to get out of the way.',
})
