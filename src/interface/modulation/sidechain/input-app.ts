/**
 * Input: a tab, a file, the mic or the Mixer as a signal that moves settings.
 * Its element is in sidechain.ts, and main.ts draws the window.
 */
import { keysOf } from '../../../simulation/core/typed'
import { defineShellApp } from '../../apps/app-definition'
import { sensorRoute } from '../sensors/sensor-layout'

export const inputApp = defineShellApp({
  id: 'input',
  title: 'Input',
  group: 'Sound',
  heading: 'Sound design',

  active: (s) => {
    const listens = keysOf(s.routes).some((key) => {
      return (s.routes[key] ?? 0) & 16 && !sensorRoute(s.chainLanes[key] ?? 0, false)
    })
    return listens ? 'Sidechain routing' : ''
  },

  words:
    'input sidechain side chain microphone mic tab file audio in source detector compressor response automation reactive',
  glyph: 'M2 12h4l2-6 4 12 2-6h6m-3-3 3 3-3 3M22 3v18',
  tags: ['audio', 'sidechain', 'mic'],
  use: 'Move sliders with a tab, file, mic or the Mixer. Press O to open it.',
  lore: 'One socket in the wall is labeled “the outside.”',
})
