/** FUMAR0LE on a strip: the shared worklet wiring, and the beat its sweep keeps to. */
import { fumarole, ventFields } from '@waterfallsim/studio/scene/fumarole-design'
import type { VentMessage } from '@waterfallsim/studio/scene/fumarole-kernel'
import { ventProcessor, ventSource } from '@waterfallsim/studio/scene/fumarole-processor'
import { beatOf } from '@waterfallsim/studio/scene/score-beat'
import { stripWorklet } from '@waterfallsim/studio/scene/strip-worklet'

const insert = stripWorklet<VentMessage>({
  processor: ventProcessor, source: ventSource, readings: 8,
  heard: s => s.audioVentBypass < .5 && s.audioVentMix > 0,
})

export type VentInput = typeof fumarole.defaults & { audioTempo: number; loudness: number; ladderBendsEveryStage?: boolean }

export function fumaroleInsert(destination: AudioNode) {
  const ctx = destination.context
  const unit = insert(destination)
  const frame: VentMessage = { ...fumarole.defaults, beatStep: 0, beatTime: 0, beatSeconds: 0, loudness: 1 }

  /** The beat goes over only when the music leaves the straight line of before:
   * at a new tempo, after a pause or in the next scene. */
  function keepTime(tempo: number) {
    const { step, time, seconds } = beatOf(ctx, tempo)
    // Step counts sixteenths. At 120 BPM each lasts 125 ms, so the .01 tolerance
    // absorbs a 1 ms discrepancy but a 1.5 ms slip resets the clock. A new tempo
    // changes the slope even if the two counts agree at this instant.
    const expected = frame.beatStep + (time - frame.beatTime) / frame.beatSeconds
    if (seconds === frame.beatSeconds && Math.abs(step - expected) < .01) return
    frame.beatStep = step
    frame.beatTime = time
    frame.beatSeconds = seconds
  }
  return {
    ...unit,
    // A spread copies a getter's value of the moment, so name these again.
    get ready() { return unit.ready },
    get processing() { return unit.processing },
    get unavailable() { return unit.unavailable },
    get lost() { return unit.lost },
    update(dials: VentInput, enabled: boolean) {
      for (const key of ventFields) frame[key] = dials[key]
      frame.loudness = dials.loudness
      frame.ladderBendsEveryStage = !!dials.ladderBendsEveryStage
      keepTime(dials.audioTempo)
      unit.update(frame, enabled)
    },
  }
}
