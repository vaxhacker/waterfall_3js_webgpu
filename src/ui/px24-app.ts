import { defineApp } from './app-definition'

export const px24App = defineApp({
  id: 'px24',
  title: 'WF-24',
  element: 'px24-studio',
  group: 'Modulation',
  heading: 'Rhythm',
  keys: [],
  opaque: true,
  needs: ['running', 'readTime', 'readTick'],
  words: 'wf24 wf 24 px24 px 24 step sequencer sequence automation audio video controller parameter modulation pattern swing glide rhythm',
  glyph: 'M2 20h20M3 16V8h2v8M9 16V3h2v13M15 16v-5h2v5M21 16V6',
  active: s => s.px24?.on ? 'Step sequencer' : '',
  tags: ['sequencer', 'audio', 'video'],
  use: 'Draw two loops of up to 24 steps each. Assign either track to sound or picture.',
  lore: 'The night operator marked the water level on a strip of paper. Someone fed it through the organ.',
})
