/**
 * LFO Studio: four oscillators with envelopes, and what they move.
 * Its window is in lfo.ts.
 */
import { channels, lfoDials } from '../../../simulation/settings/settings'
import { keysOf } from '../../../simulation/core/typed'
import { defineApp } from '../../apps/app-definition'

export const lfoApp = defineApp({
  id: 'lfo',
  title: 'LFO Studio',
  group: 'Modulation',
  heading: 'Rhythm',

  element: 'lfo-rack',
  keys: [
    'tempo',
    ...channels.flatMap((channel) =>
      ['shape', 'envelope', 'loop', 'sync', ...keysOf(lfoDials)].map((key) => key + channel),
    ),
  ],
  needs: ['settings', 'live', 'pins', 'running', { readTime: 'readSignalTime' }],
  active: (s) => (Object.values(s.routes).some((mask) => (mask ?? 0) & 15) ? 'LFO routing' : ''),

  words:
    'oscillator low frequency eurorack designer modular patch modulation envelope adsr waveform mappings tempo sync automation automate wobble random animate',
  glyph: 'M2 12c3-13 7-13 10 0s7 13 10 0M2 3h5m10 18h5M4 16v5h5M15 3h5v5',
  tags: ['modulation', 'motion', 'rhythm'],
  use: 'Shape four oscillators and their envelopes to move assigned controls over time.',
  lore: 'Four clocks on the same wall. None of them agree.',
})
