import { rotorFactory, rotorReadings } from '@waterfallsim/studio/scene/rotor-kernel'
import { wavefolderSource } from '@waterfallsim/studio/scene/wavefolder'
import { flightSource, flightReadings } from '@waterfallsim/studio/scene/flight-processor'
import { color, colorFields, colorMix, colorPower, type ColorEffect } from '@waterfallsim/studio/scene/color-catalog'
import { colorKernel, type ColorFrame } from '@waterfallsim/studio/scene/color-kernel'
import { driveSource } from '@waterfallsim/studio/scene/drive-processor'
import { deviceKeys, type TrackId } from '@waterfallsim/studio/scene/insert-design'
import type { InsertFrame } from '@waterfallsim/studio/scene/insert-path'
import { beatOf } from '@waterfallsim/studio/scene/score-beat'
import { stripProcessor, stripWorklet, volumeStripProcessor } from '@waterfallsim/studio/scene/strip-worklet'

function make(effect: ColorEffect) {
  const processor = 'cascade-strip-' + effect
  const mix = colorMix[effect]
  // Peak's ceiling is absolute. The other effects should keep their drive
  // and fade repeats already on the delay line with the Master.
  const processorSource = effect === 'Peak' ? stripProcessor : volumeStripProcessor
  return stripWorklet<ColorFrame>({
    processor, readings: effect === 'TURBULENCE' ? flightReadings : effect === 'ROT0R' ? rotorReadings : 1, lasts: effect === 'Peak',
    source() {
      if (effect === 'TURBULENCE') return flightSource(processor)
      if (effect === 'ROT0R') return volumeStripProcessor(processor, rotorFactory())
      if (effect === 'Wavefolder') return volumeStripProcessor(processor, wavefolderSource())
      if (effect === 'Drive') return volumeStripProcessor(processor, driveSource())
      return processorSource(processor, `(rate,s)=>(${colorKernel.toString()})(rate,s,'${effect}')`)
    },
    // A quick comparison should leave at least one pass through the delay
    // in memory. Bypass still fades to dry immediately.
    bypassHold(s) {
      // A dotted eighth lasts 3/4 of a quarter note, hence (3/4)(60/BPM) seconds.
      // Trails uses the later stereo tap, so 400 ms on the dial needs 548 ms of
      // history. Spectrum can have a different last echo on every band.
      if (effect === 'Dotted') return 45 / Math.max(24, s.audioTempo)
      if (effect === 'TURBULENCE') return Math.max(120 / Math.max(24, s.audioTempo),
        s.audioFlightTrails! >= .5 ? 1.37 * s.audioFlightTrailTime! / 1000 : 0)
      if (effect === 'Trails') return 1.37 * (s.audioTrailTime ?? 0) / 1000
      if (effect === 'Spectrum') {
        let longest = 0
        for (const k of colorFields.Spectrum) {
          if (k.startsWith('audioPrismBand')) longest = Math.max(longest, s[k] ?? 0)
        }
        return longest / 1000
      }
      return 0
    },
    heard: s => s[colorPower[effect]]! < .5 && (!mix || s[mix]! > 0),
  })
}
const factories = new Map<ColorEffect, ReturnType<typeof make>>()
export function colorInsert(effect: ColorEffect, id: TrackId, output: AudioNode) {
  const factory = factories.get(effect) ?? make(effect)
  factories.set(effect, factory)
  const unit = factory(output)
  const keys = deviceKeys(id)
  const frame: ColorFrame & { loudness?: number } = { audioTempo: 96 }
  function update(s: InsertFrame, open: boolean, loudness: number) {
    if (id === 'Master' && effect !== 'Peak') frame.loudness = loudness
    for (const k of colorFields[effect]) frame[k] = s[keys[k]] ?? color.defaults[k]
    frame.audioTempo = s.audioTempo ?? 96
    if (effect === 'Drive') frame.extraOversampling = !!s.extraOversampling
    if (effect === 'TURBULENCE' && open) {
      const { step, time, seconds } = beatOf(output.context, frame.audioTempo)
      if (seconds > 0) {
        frame.audioTempo = 15 / seconds
        // The processor counts sixteenths as phase + t / seconds. Solve at the
        // clock reading to keep the same step when tempo changes. At 120 BPM, step
        // 9 at 3 s and step 19 at 4.25 s both give phase = −15.
        const phase = step - time / seconds
        if (Math.abs(phase - (frame.phase ?? 0)) > .001) frame.phase = phase
      }
    }
    unit.update(frame, open)
  }
  return { unit, update }
}
