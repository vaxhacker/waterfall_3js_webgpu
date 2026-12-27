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
  glyph: 'M12 2 20.7 17H3.3Z M12 22 20.7 7H3.3Z M4.5 12a7.5 7.5 0 1 0 15 0a7.5 7.5 0 1 0-15 0',
  tags: ['audio', 'rhythm', 'ducking'],
  use: 'Turn the dial to let a generated rhythm move the dry level of another strip. Salt turns it off.',
  lore: 'The first model kept perfect time. The second knew when to get out of the way.',
})
