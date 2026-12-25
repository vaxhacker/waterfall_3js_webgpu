/**
 * PHiLTER: the picture as an old display or a compressed file shows it.
 * Its window is in philter.ts.
 */
import { displayActive, philterKeys } from '../../../simulation/picture/film/philter'
import { defineApp } from '../../apps/app-definition'

export const philterApp = defineApp({
  id: 'philter',
  title: 'PHiLTER',
  group: 'Video',
  heading: 'Image',

  element: 'philter-studio',
  keys: philterKeys,
  needs: ['settings', 'live', 'pins', 'running', 'readTime', 'watchVideo'],
  active: (s) => (displayActive(s) ? s.filter : ''),

  words:
    'filter filters video display format jpeg gif interlaced bbs ansi crt game boy vhs halftone dos vga pixels vintage old tv ascii 8 bit',
  glyph: 'M3 4h18v16H3zM6 7v5m4-5v5m4-5v5m4-5v5M6 16h4m4 0h4',
  tags: ['image', 'filter', 'retro'],
  use: 'Process the picture with old displays, interlacing and digital compression.',
  lore: 'A stack of mislabeled signal adapters from the video cupboard.',
})
