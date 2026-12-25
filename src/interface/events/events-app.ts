/**
 * Event Viewer: what the app did, what went wrong, and when.
 * Its window is in event-viewer.ts.
 */
import { defineApp } from '../apps/app-definition'

export const eventsApp = defineApp({
  id: 'events',
  title: 'Event Viewer',
  group: 'Interface',
  heading: 'System',

  element: 'event-viewer',
  keys: [],
  needs: ['preview'],

  words: 'event viewer log console errors warnings messages events debug diagnostics crash',
  glyph: 'M4 2h16v20H4zM8 7h.1M11 7h6M8 12h.1M11 12h6M8 17h.1M11 17h6',
  tags: ['system', 'log', 'errors'],
  use: 'Read what the app did, what went wrong and when, and copy it for a bug report.',
  lore: 'The gatehouse ledger has a coffee ring on every page but one.',
})
