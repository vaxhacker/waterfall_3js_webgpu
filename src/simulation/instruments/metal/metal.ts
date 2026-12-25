/**
 * Metal: a band of noise that sweeps up and down, moved off its pitch by a triangle wave.
 */
import { metalCenter, metalDials } from './metal-design'
import { oscillatorBank } from '../../sound/oscillator-bank'
import type { SoundPart, VoiceNodes } from '../../sound/voice'

export function createMetal(nodes: VoiceNodes, wind: AudioNode, output: AudioNode): SoundPart {
  const { ctx, set, slowly } = nodes
  const level = nodes.gain(0)
  level.connect(output)

  const bank = oscillatorBank(ctx, ({ oscillator, gain, filter }) => {
    const ring = gain(0)
    const carrier = oscillator(620, 'triangle')
    const resonance = slowly(filter('bandpass', metalCenter), 'frequency')
    resonance.Q.value = metalDials.defaults.audioMetalFocus
    const sweep = oscillator(metalDials.defaults.audioMetalRate)
    const sweepDepth = gain(metalDials.defaults.audioMetalDepth)
    sweep.connect(sweepDepth).connect(resonance.frequency)
    oscillator(3.31).connect(gain(84)).connect(carrier.frequency)
    carrier.connect(ring.gain)
    wind.connect(resonance).connect(ring).connect(level)
    return {
      tune(s, adjust) {
        adjust(carrier.frequency, s.audioMetalRatio * s.audioRoot)
        adjust(resonance.Q, s.audioMetalFocus)
        adjust(sweep.frequency, s.audioMetalRate)
        adjust(sweepDepth.gain, s.audioMetalDepth)
      },
      detach() {
        wind.disconnect(resonance)
        ring.disconnect()
      },
    }
  })

  return {
    update(s) {
      bank.update(s, s.audioNoise)
    },
    fader(s) {
      set(level.gain, s.audioNoise * 0.037 * (0.67 + 0.0033 * s.audioNoise))
    },
    close: bank.close,
  }
}
