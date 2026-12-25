/**
 * SPECTRASCOPE: the spectrum and the waveform of any signal.
 * Its window is in spectra-scope.ts.
 */
import { defineApp } from '../../apps/app-definition'

export const spectraApp = defineApp({
  id: 'spectra',
  title: 'SPECTRASCOPE',
  group: 'Sound',
  heading: 'Sound design',

  element: 'spectra-scope',
  keys: [],
  needs: [{ settings: 'live', playing: 'running' }, 'audible', 'audio'],

  words:
    'signal analyzer audio spectrum visualizer visualiser sound waveform spectrogram waterfall frequency stereo phase levels',
  glyph: 'M2 12v3M5 8v10M9 3v18M13 6v13M17 11v4M21 9v9',
  tags: ['audio', 'visualizer', 'analysis'],
  use: 'Choose a signal and inspect its spectrum, waveform and movement.',
  lore: 'The sound engineer drew a river where the graph paper ended.',
})
