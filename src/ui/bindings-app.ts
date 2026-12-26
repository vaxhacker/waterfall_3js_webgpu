import { defineApp } from './app-definition'

export const bindingsApp = defineApp({
  id: 'bindings', title: 'KEYBINDINGZZZZZ', group: 'Interface', heading: 'System',
  element: 'bindings-studio', keys: [], needs: ['preview', 'live'], opaque: true,
  words: 'keybindings keyboard gamepad controller joystick buttons sticks shortcuts learn input routes mapping controls WF-88 mirror triggers response curves',
  glyph: 'M6 6h12q3 0 4 9t-6 1H8q-7 8-6-1T6 6M5 11h5m-2.5-2.5v5M16 12h.1M18 10h.1',
  tags: ['gamepad', 'keyboard', 'routes'],
  use: 'Send a button, stick or key to several actions and sliders.',
  lore: 'Spare key under the space bar.',
})
