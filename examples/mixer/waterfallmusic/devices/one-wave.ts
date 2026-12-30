import { renderWave } from '@waterfallmusic/sdk/devices/one-engine'
import { initialWave, waveDials } from '@waterfallmusic/sdk/devices/one-model'
import { toneAudio, waveTones } from '@waterfallmusic/sdk/devices/one-tones'
import type { Device, Patch } from '@waterfallmusic/sdk/devices/types'

function program(name: string, tone: number, patch: Patch) {
  return { name, patch: { ...initialWave, tone, root: waveTones[tone]!.root, ...patch } }
}

export const oneWave: Device = {
  id: 'onewave',
  panelOnly: true,
  title: 'One Wave',
  kind: 'instrument',
  help: 'Play a built-in tone once, loop part of it or sustain its attack with a moving wavetable.',
  accent: '#97f4cd',
  surface: '#0c2429',
  dials: waveDials,
  presets: [
    program('Round horizon', 0, { mode: 2 }),
    program('Tine drop', 6, {
      mode: 0,
      attack: 1,
      decay: 530,
      sustain: 18,
      filter: 1,
      cutoff: 2100,
      filterEnv: 1,
      filterAmount: 24,
      filterDecay: 190,
      filterSustain: 0,
    }),
    program('Reed current', 3, {
      mode: 1,
      loopStart: 5,
      loopEnd: 17,
      seam: 24,
      attack: 35,
      release: 440,
      route1Source: 1,
      route1Target: 1,
      route1Depth: 1,
      lfo1Fade: 350,
      lfo1Rate: 5.2,
    }),
  ],
  render(patch, frame) {
    renderWave(patch, frame, toneAudio(patch.tone!))
    // The pass can loop while notes still sound. Close it over two milliseconds.
    const { left, right, rate } = frame
    const edge = Math.min(left.length, Math.round(rate * 0.002))
    for (let i = 0; i < edge; i++) {
      const at = left.length - 1 - i
      left[at] = (left[at]! * i) / edge
      right[at] = (right[at]! * i) / edge
    }
  },
  face: ({ html, patch, change }) =>
    html`<music-one-wave .patch=${patch} .change=${change}></music-one-wave>`,
}
