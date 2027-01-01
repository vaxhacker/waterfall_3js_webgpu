import type { AudioDesign } from '@waterfallsim/studio/scene/audio-design'
import type { VoiceNodes } from '@waterfallsim/studio/scene/voice'

/** The octave below the root, the root and its fifth. Each part has its own
 * level and swells once in this many seconds, so they rarely rise together. */
const chord = [[0.5, 0.03, 19], [1, 0.026, 27], [2 ** (7 / 12), 0.009, 35]] as const

/** The very quiet chord of sines under the bass. `pitch` tunes it in cents. */
export function createHum(
  { gain, oscillator, slowly, set, layer }: VoiceNodes, reference: number, pitch: AudioNode, output: AudioNode,
) {
  const sources: AudioScheduledSourceNode[] = []
  const parts = gain(0)
  for (const [ratio, level, turn] of chord) {
    const part = gain(0.6 * level), sway = gain(0.38 * level)
    // The three swell periods (19, 27 and 35 s) have no common factors in pairs.
    // Running continuously, the three envelopes first return together to their
    // starting phases after 17955 s, just short of five hours.
    const slow = slowly(oscillator(1 / turn), 'frequency', 'detune')
    slow.connect(sway).connect(part.gain)
    part.connect(parts)
    sources.push(slow)
    for (const cents of [-3, 3]) {
      const source = slowly(oscillator(reference * ratio), 'frequency', 'detune')
      source.detune.value = cents
      pitch.connect(source.detune)
      source.connect(part)
      sources.push(source)
    }
  }
  const humming = layer([parts, output])
  let resting = true
  return {
    update(s: AudioDesign) {
      const level = s.audioPanFordHum / 20
      // Its sines are already turning, so it cannot start as abruptly as a note.
      set(parts.gain, level, resting ? 0.035 : 0.15)
      humming(level > 0)
      resting = false
    },
    rest() {
      resting = true
      set(parts.gain, 0, 0.012)
    },
    close(at: number) {
      for (const source of sources) source.stop(at)
    },
  }
}
