import { getWave } from '@waterfallmusic/sdk/devices/one-assets'
import { idFor, waveDials } from '@waterfallmusic/sdk/devices/one-model'
import { renderWave } from '@waterfallmusic/sdk/devices/one-engine'
import type { Device } from '@waterfallmusic/sdk/devices/types'
export const oneWave: Device = {
  id: 'onewave',
  title: 'One Wave',
  kind: 'instrument',
  help: 'Play one recording, loop its body or sustain a cycle from the same wave.',
  accent: '#97f4cd',
  surface: '#0c2429',
  dials: waveDials,
  presets: [],
  render(patch, frame) {
    const audio = getWave(idFor(patch))
    if (audio) renderWave(patch, frame, audio)
  },
  face: ({ html }) => html`One Wave`,
}
