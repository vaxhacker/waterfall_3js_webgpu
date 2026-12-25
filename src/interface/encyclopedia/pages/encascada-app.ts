/**
 * Encascada: the encyclopedia of waterfalls.
 * Its window is in encascada/encascada-book.ts.
 */
import { defineApp } from '../../apps/app-definition'

export const encascadaApp = defineApp({
  id: 'encascada',
  title: 'Encascada',
  group: 'Educational',
  heading: 'Educational',

  element: 'encascada-book',
  keys: [],
  needs: ['preview'],
  windowNeeds: ['renderer'],

  words:
    'encascada encyclopedia encyclopaedia reference book articles waterfalls falls lava magma volcanoes facts atlas world map timeline diagrams physics geology history learn education study niagara wiki',
  glyph: 'M12 6q-4-3-9-1v14q5-2 9 1q4-3 9-1V5q-5-2-9 1zM12 6v14M6 9h3m-3 4h3m6-5v8m3-8v8',
  tags: ['educational', 'encyclopedia', 'nature'],
  use: 'Look up waterfalls and lava flows, work the diagrams and load a matching scene.',
  lore: 'Volume W is the only one in the company library with water damage.',
})
