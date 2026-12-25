/**
 * Widget: frame times, load and audio latency in a corner.
 * Its element is in benchmark.ts, and main.ts puts it on the page.
 */
import { defineShellApp } from '../apps/app-definition'

export const widgetApp = defineShellApp({
  id: 'widget',
  title: 'Widget',
  group: 'System',
  heading: 'System',

  words:
    'performance statistics telemetry fps gpu monitor system audio load cpu latency lag framerate stats',
  glyph: 'M2 4h20v16H2zM4 13h4l2-6 4 10 3-6 1 2h2',
  tags: ['system', 'performance', 'meters'],
  use: 'Read frame timing, rendering load and audio latency while the scene runs.',
  lore: 'The control room keeps this gauge in sight of the red telephone.',
})
