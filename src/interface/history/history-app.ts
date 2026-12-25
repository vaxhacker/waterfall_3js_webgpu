/**
 * History: every change so far, and the way back to any of them.
 * Its window is in history-browser.ts.
 */
import { defineApp } from '../apps/app-definition'

export const historyApp = defineApp({
  id: 'history',
  title: 'History',
  group: 'Interface',
  heading: 'System',

  element: 'history-browser',
  keys: [],
  needs: ['history', 'preview'],
  windowNeeds: ['sessions'],

  words: 'history undo redo steps versions branches back commands changes log timeline revert',
  glyph: 'M3 4v5h5M3.6 8.6a9 9 0 1 1-.5 4.6M12 7v5l4 2',
  tags: ['system', 'undo', 'versions'],
  use: 'Read every change you have made, go back to any of them and return to what you undid.',
  lore: 'The night shift logs each turn of the wheel, including the ones it takes back.',
})
