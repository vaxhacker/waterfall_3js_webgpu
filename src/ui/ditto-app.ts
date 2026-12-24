/**
 * DITT0: a note for each scene, kept in this browser.
 * Its window is in ditto.ts.
 */
import { defineApp } from './app-definition'

export const dittoApp = defineApp({
  id: 'ditto',
  title: 'DITT0',
  group: 'Interface',
  heading: 'System',

  element: 'ditto-editor',
  keys: [],
  needs: [{ scene: 'sceneName' }, 'preview'],

  words: 'ditto notepad notes comment text editor write document preset',
  glyph: 'M4 2h12l4 4v16H4zM15 2v6h5M8 11h8M8 15h8M8 19h5',
  tags: ['system', 'notes', 'scene'],
  use: 'Write a note for the current scene and keep it in this browser.',
  lore: 'The company stationery still bears a faint ring from a coffee mug.',
})
