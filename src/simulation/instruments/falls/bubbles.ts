/**
 * Single drops that fall into the pool. They play into the water of the falls,
 * so the tide and the strip's filter move them along with it.
 */
import type { StruckTone } from '../../sound/struck-tone'
import type { SoundPart } from '../../sound/voice'

export function createBubbles(strike: StruckTone, water: AudioNode): SoundPart {
  let next = 0

  return {
    schedule(s, now, horizon) {
      next = Math.max(next, now)
      if (!s.audioDrops) return
      while (next < horizon) {
        const pitch = 470 + Math.random() ** 2 * 2100
        const duration = 0.048 + Math.random() * 0.074
        const level = 0.045 + Math.random() * 0.09
        strike(water, next, pitch, pitch * 1.46, duration, level, 2 * Math.random() - 1)
        next += (0.25 + 1.5 * Math.random()) / (0.5 + s.audioDrops * 0.13)
      }
    },
  }
}
