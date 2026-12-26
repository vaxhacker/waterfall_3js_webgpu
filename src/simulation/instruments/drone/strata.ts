/**
 * Strata, on the Drone strip: six tones that swell and fade at speeds of their
 * own. It can wait for the next bar before it enters.
 */
import { chordPitch } from '../moods/mood-design'
import type { NightGlass } from '../night-glass/night-glass'
import { BarEntry } from '../../sound/bar-entry'
import { oscillatorBank } from '../../sound/oscillator-bank'
import type { PulseClock } from '../../sound/pulse-clock'
import type { SoundPart, VoiceNodes } from '../../sound/voice'

const ratios = [1, 1, 1.5, 2, 2.25, 3.75]

export function createStrata(
  nodes: VoiceNodes,
  output: AudioNode,
  clock: PulseClock,
  glass: NightGlass,
): SoundPart & { resume(step: number, when: number): void } {
  const { ctx } = nodes
  const level = nodes.gain(0)
  const entry = new BarEntry(level.gain, clock, 0.035, nodes.start)
  level.connect(output)

  // Slowly overlapping voices breathe at incommensurate rates. Two adjacent
  // fundamentals beat against one another as the detune control opens.
  const bank = oscillatorBank(ctx, ({ oscillator, gain, pan }) => {
    const voices = ratios.map((ratio, i) => {
      const o = oscillator(110 * ratio, i === 2 ? 'triangle' : 'sine')
      const motion = oscillator(0.02)
      const envelope = gain(0.55)
      motion.connect(gain(0.44)).connect(envelope.gain)
      const position = pan((i % 2 ? 1 : -1) * (0.22 + i * 0.12))
      o.connect(envelope).connect(position).connect(level)
      return { o, motion, ratio, position }
    })
    return {
      tune(s, adjust) {
        voices.forEach(({ o, motion, ratio }, i) => {
          adjust(o.frequency, chordPitch(s, s.audioRoot * ratio), 0.12)
          adjust(o.detune, (i % 2 ? -1 : 1) * s.audioDetune * (1 - i * 0.12))
          adjust(motion.frequency, (1 + Math.sqrt(i + 1) * 0.7) / s.audioDrift)
        })
      },
      detach() {
        for (const { position } of voices) position.disconnect()
      },
    }
  })

  return {
    update(s) {
      bank.update(s, s.audioPad)
      entry.update(s.audioPad * 0.0016, s.audioPadEnter, ctx.currentTime)
    },
    resume(step, when) {
      if (step % 16 === 0) entry.downbeat(when)
    },
    pulse(s, step, when) {
      if (step % 16 !== 0) return
      entry.downbeat(when)
      if (s.audioPad)
        glass.play(
          'fog',
          level,
          when,
          chordPitch(s, s.audioRoot) / 65.65,
          1.7,
          step % 32 ? 0.38 : -0.38,
        )
    },
    read() {
      const time = ctx.currentTime
      return entry.waiting(time) ? { time, waiting: true } : undefined
    },
    silence: () => entry.pause(ctx.currentTime),
    close: bank.close,
  }
}
