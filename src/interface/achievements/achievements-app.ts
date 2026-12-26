/**
 * ACHIEV~1.EXE: what somebody has unlocked, and what is next.
 * Its window is in achievements-browser.ts.
 */
import { defineApp } from '../apps/app-definition'

export const achievementsApp = defineApp({
  id: 'achievements',
  title: 'ACHIEV~1.EXE',
  group: 'Interface',
  heading: 'System',

  element: 'achievements-browser',
  keys: [],
  needs: ['preview'],

  words:
    'achievements trophies trophy medals awards badges unlock progress goals secrets lore collection rewards',
  glyph: 'M7 3h10v7a5 5 0 0 1-10 0ZM7 5H3q0 5 4 6M17 5h4q0 5-4 6M12 15v4M7 21h10M9.5 19h5',
  tags: ['system', 'achievements', 'progress'],
  use: 'See what you have unlocked, read its lore and find what to try next.',
  lore: 'The trophy case by the canteen, one shelf kept empty for floods.',
})
