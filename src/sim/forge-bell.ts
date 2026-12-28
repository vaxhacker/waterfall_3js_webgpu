import { busAudible } from './mixer'
import type { EdgeReader } from './scene-sensors'
import type { SoundScene } from './soundscape'
import { strikeReader } from './strike-input'

type Strike = (begin: number, end: number, length: number, level: number, pan: number) => void

export function forgeBell(strike: Strike, attack?: (gain: number, pan: number) => void, edge?: EdgeReader) {
  const read = strikeReader('audioHammerStrike', edge)
  let side = 1
  return (s: SoundScene, restart: boolean) => {
    const signal = read(s, restart)
    if (signal === undefined || !s.routes?.audioHammerStrike || !s.audioHammer || !s.audioLevel || !busAudible(s, 'Bells')) return
    const pan = side * s.audioBellWidth * 0.01
    side *= -1
    const gain = s.audioHammer * 0.01 * Math.min(1, signal / 100)
    attack?.(gain, pan)
    const pitch = Math.min(2350, 4 * s.audioRoot)
    strike(173, 65, 0.21, gain * 0.37, pan)
    strike(pitch * 1.011, pitch, 1.47, gain * 0.16, pan)
    strike(pitch * 2.736, pitch * 2.736, 0.82, gain * 0.092, pan)
    strike(pitch * 4.37, pitch * 4.29, 0.36, gain * 0.076, pan)
  }
}
