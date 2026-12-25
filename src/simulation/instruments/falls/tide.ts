/**
 * The slow swell of the water. The Falls and the Recording strip share one tide,
 * with its phase and its brightness. Both get darker as the listener walks away.
 */
import type { SoundScene } from '../../sound/soundscape'
import type { SceneSound, VoiceNodes } from '../../sound/voice'

export function createTide(nodes: VoiceNodes) {
  const { gain, filter, oscillator, slowly, set } = nodes
  const wave = oscillator(0.12)
  const swell = gain(0)
  const brightness = gain(0)
  wave.connect(swell)
  wave.connect(brightness)
  const shores: { inlet: GainNode; foam: BiquadFilterNode }[] = []

  return {
    /** A way into a strip that moves with the tide. */
    shore(strip: AudioNode) {
      const inlet = gain(1)
      const foam = slowly(filter('lowpass', 5200), 'frequency')
      swell.connect(inlet.gain)
      brightness.connect(foam.frequency)
      inlet.connect(foam).connect(strip)
      shores.push({ inlet, foam })
      return { inlet, foam }
    },
    update(s: SoundScene, _: number, { intensity }: SceneSound) {
      const follow = s.audioResponse / 100
      const cutoff = 7200 * (1 - follow) + follow * (2100 + 7000 * intensity)
      const swing = s.audioSwell * 0.005
      set(wave.frequency, 1 / s.audioCycle)
      set(swell.gain, swing)
      for (const { inlet, foam } of shores) {
        set(inlet.gain, 1 - swing)
        set(foam.frequency, cutoff)
      }
      set(brightness.gain, cutoff * s.audioSwell * 0.006)
    },
  }
}
