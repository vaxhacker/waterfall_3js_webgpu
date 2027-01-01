import { busAudible } from '@waterfallsim/studio/scene/mixer'
import type { EdgeReader } from '@waterfallsim/studio/scene/scene-sensors'
import type { SoundScene } from '@waterfallsim/studio/scene/soundscape'
import { strikeReader } from '@waterfallsim/studio/scene/strike-input'

type Strike = (begin: number, end: number, length: number, level: number, pan: number) => void

export function forgeBell(strike: Strike, edge?: EdgeReader) {
  const read = strikeReader('audioHammerStrike', edge)
  let side = 1
  return (s: SoundScene, restart: boolean) => {
    // Read before testing mute. A fresh trigger advances the stored count even
    // when silent, so unmuting a held pulse cannot replay it.
    const signal = read(s, restart)
    if (signal === undefined || !s.routes?.audioHammerStrike || !s.audioHammer || !s.audioLevel || !busAudible(s, 'Bells')) return
    // The trigger supplies strength. With width 80 and a 110 Hz root, successive
    // hits alternate between +.8 and −.8 while the main ring settles at 440 Hz.
    const pan = side * s.audioBellWidth * 0.01
    side *= -1
    const gain = s.audioHammer * 0.01 * Math.min(1, signal / 100)
    const pitch = Math.min(2350, 4 * s.audioRoot)
    strike(173, 65, 0.21, gain * 0.37, pan)
    strike(pitch * 1.011, pitch, 1.47, gain * 0.16, pan)
    strike(pitch * 2.736, pitch * 2.736, 0.82, gain * 0.092, pan)
    strike(pitch * 4.37, pitch * 4.29, 0.36, gain * 0.076, pan)
  }
}
