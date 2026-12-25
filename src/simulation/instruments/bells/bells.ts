/**
 * Bells: single notes on a slow pattern of their own, and the ring of the forge
 * hammer, which has its own level and comes with a blow in the picture.
 */
import { forgeBell } from './forge-bell'
import type { StruckTone } from '../../sound/struck-tone'
import type { SoundPart, VoiceNodes } from '../../sound/voice'

const melody = [2, 3, 4.5, 5, 4, 6, 3]

export function createBells(nodes: VoiceNodes, strike: StruckTone, output: AudioNode): SoundPart {
  const { ctx, gain, set } = nodes
  const bells = gain(0)
  bells.connect(output)
  const hammer = forgeBell((first, last, seconds, level, position) =>
    strike(output, ctx.currentTime + 0.004, first, last, seconds, level, position),
  )

  return {
    update(s, _, { impact }) {
      set(bells.gain, s.audioBells * 0.011)
      hammer(impact, s.audioHammer, s.audioBellWidth, s.audioRoot)
    },
    pulse(s, step, when) {
      if (!s.audioBells) return
      const plays = step % 13 === 0 || (step % 16 === 6 && Math.random() < 0.5)
      if (!plays) return
      const pitch = s.audioRoot * (melody[Math.floor(step / 13) % melody.length] ?? 1)
      const x = ((Math.random() * 2 - 1) * s.audioBellWidth) / 100
      strike(bells, when, pitch, pitch, 2.6, 0.37, x)
      strike(bells, when, pitch * 2.71, pitch * 2.71, 0.54, 0.1, x)
    },
  }
}
