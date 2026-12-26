/**
 * Tour Editor: scenes in a row, the transitions between them and a title.
 * Its element is in tours.ts, and main.ts draws the window.
 */
import { defineShellApp } from '../apps/app-definition'

export const timelineApp = defineShellApp({
  id: 'timeline',
  title: 'Tour Editor',
  group: 'Editors',
  heading: 'Editors',

  words:
    'tour editor tours timeline slides scenes cues sequences arrange transitions slideshow presentation animation story intro text title card',
  glyph: 'M2 5h20M2 9h6v10H2zM11 9h11v10H11zM14 3v18',
  tags: ['video', 'tour', 'motion'],
  use: 'Arrange scenes, shape the transitions between them and set the title that opens the tour.',
  lore: 'A strip of tape marks the route from the headwaters to the sea.',
})
