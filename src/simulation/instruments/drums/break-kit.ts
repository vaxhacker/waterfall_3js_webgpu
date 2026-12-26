/**
 * Drums: a kick, a snare and a hi-hat that play the pattern in break-score.ts.
 */
import type { NightGlass } from '../night-glass/night-glass'
import type { AudioDesign } from '../../sound/audio-design'
import { playBreak } from './break-score'
import type { StruckTone } from '../../sound/struck-tone'
import type { SoundPart, VoiceNodes } from '../../sound/voice'

export function createBreakKit(
  nodes: VoiceNodes,
  strike: StruckTone,
  noise: AudioBuffer,
  output: AudioNode,
  glass: NightGlass,
): SoundPart {
  const { ctx, gain, filter, set } = nodes
  const drums = gain(0)
  drums.connect(output)

  function kick(s: AudioDesign, time: number, level: number) {
    const { audioBreakRate: pitch, audioBreakDecay: decay } = s
    strike(drums, time, 157 * pitch, 44 * pitch, 0.25 * decay, 0.83 * level)
  }

  /** A snare or a hi-hat: a burst of noise, and for the snare a tone below it. */
  function hit(s: AudioDesign, time: number, snare: boolean, level: number) {
    const { audioBreakRate: pitch, audioBreakDecay: decay } = s
    const src = ctx.createBufferSource()
    src.buffer = noise
    const amp = gain(0)
    const length = (snare ? 0.18 : 0.055) * decay
    amp.gain.setValueAtTime(0, time)
    amp.gain.linearRampToValueAtTime(level, time + 0.001)
    amp.gain.exponentialRampToValueAtTime(0.0001, time + length)
    const cutoff = Math.min(ctx.sampleRate * 0.46, (snare ? 780 : 5400) * pitch)
    src.connect(filter('highpass', cutoff)).connect(amp).connect(drums)
    src.start(time, Math.random() * 3, length)
    if (snare) strike(drums, time, 232 * pitch, 164 * pitch, 0.105 * decay, (0.29 * level) / 0.85)
  }

  return {
    update(s) {
      set(drums.gain, s.audioBeat * 0.01)
    },
    pulse(s, step, when, duration) {
      if (!s.audioBeat) return
      playBreak(s, step, (voice, fraction, level) => {
        const due = when + fraction * duration
        if (voice === 0) kick(s, due, level)
        else if (voice === 1) hit(s, due, true, 0.85 * level)
        else {
          hit(s, due, false, 0.416 * level)
          glass.play('shaker', drums, due, s.audioBreakRate, level * 0.47, step % 4 ? 0.35 : -0.35)
        }
      })
    },
  }
}
