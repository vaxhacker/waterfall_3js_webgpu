import type { AudioDesign } from './audio-design'
import type { VoiceNodes } from './voice'

/** A root, its fifth and the octave below. Each part has its own level and
 * swells once in this many seconds, so they rarely rise together. */
const chord = [[0.5, 0.03, 19], [1, 0.026, 27], [2 ** (7 / 12), 0.009, 35]] as const

/** The very quiet chord under the round notes. `pitch` tunes it in cents. */
export function createHum(
  { gain, oscillator, slowly, set, layer }: VoiceNodes, reference: number, pitch: AudioNode, output: AudioNode,
) {
  const sources: AudioScheduledSourceNode[] = []
  const parts = gain(0), hum = gain(1)
  parts.connect(hum)
  for (const [ratio, level, turn] of chord) {
    const part = gain(0.6 * level), sway = gain(0.38 * level)
    const slow = slowly(oscillator(1 / turn), 'frequency', 'detune')
    slow.connect(sway).connect(part.gain)
    part.connect(parts)
    sources.push(slow)
    for (const cents of [-3, 3]) {
      const source = slowly(oscillator(reference * ratio, 'triangle'), 'frequency', 'detune')
      source.detune.value = cents
      pitch.connect(source.detune)
      source.connect(part)
      sources.push(source)
    }
  }
  const humming = layer([hum, output])
  let first = true
  return {
    update(s: AudioDesign) {
      const level = s.audioPanFordRound / 100 * s.audioPanFordHum / 20
      // It creeps in under the first note.
      set(parts.gain, level, first ? 3 : 0.4)
      humming(level > 0)
      first = false
    },
    close(at: number) {
      for (const source of sources) source.stop(at)
    },
  }
}
