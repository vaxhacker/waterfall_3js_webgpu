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
    if (!audio) return
    renderWave(patch, frame, audio)
    // The pass can loop while notes still sound. Close it over two milliseconds.
    const { left, right, rate } = frame
    const edge = Math.min(left.length, Math.round(rate * 0.002))
    for (let i = 0; i < edge; i++) {
      const at = left.length - 1 - i
      left[at] = (left[at]! * i) / edge
      right[at] = (right[at]! * i) / edge
    }
  },
  face: ({ html }) => html`One Wave`,
}
