import { deviceKeys, type LocalKey, type TrackId } from '@waterfallsim/studio/scene/insert-design'
import type { InsertFrame } from '@waterfallsim/studio/scene/insert-path'
import { mistbank, mistbankFields } from '@waterfallsim/studio/scene/mistbank-design'
import { mistbankReadings, mistbankSource } from '@waterfallsim/studio/scene/mistbank-processor'
import { riptide, riptideFields } from '@waterfallsim/studio/scene/riptide-design'
import { riptideReadings, riptideSource } from '@waterfallsim/studio/scene/riptide-processor'
import { beatOf } from '@waterfallsim/studio/scene/score-beat'
import { stripWorklet } from '@waterfallsim/studio/scene/strip-worklet'
import { undertow, undertowFields } from '@waterfallsim/studio/scene/undertow-design'
import { undertowReadings, undertowSource } from '@waterfallsim/studio/scene/undertow-processor'

// Share only the module installer. Each strip gets its own parameter frame,
// processor and meters. Keep unrelated scene changes off the audio thread.
function wire<K extends LocalKey>(
  processor: string, source: (name: string) => string, readings: number,
  defaults: Record<K, number>, fields: readonly K[], bypass: K, mix: K,
  { tail, oversamples, movingTaps }: { tail?: boolean; oversamples?: boolean; movingTaps?: boolean } = {},
) {
  type Frame = Record<K, number> & { audioTempo: number; loudness: number; extraOversampling?: boolean; cubicRoomModulation?: boolean }
  const create = stripWorklet<Frame>({
    processor, source: () => source(processor), readings, fourier: movingTaps ? 'MISTBANK' : '',
    heard: s => s[bypass] < .5 && s[mix] > 0,
    bypassHold: () => tail ? 2 : 0,
  })
  return (id: TrackId, output: AudioNode) => {
    const unit = create(output), ports = deviceKeys(id)
    const frame: Frame = { ...defaults, audioTempo: 96, loudness: 1 }
    const dials: Record<K, number> = frame
    function update(s: InsertFrame, open: boolean, loudness: number) {
      // Every local port has a Binding. Use the common key type here so
      // TypeScript need not compare the entire address space for each K.
      for (const field of fields) dials[field] = s[ports[field as LocalKey]] ?? defaults[field]
      if (movingTaps) frame.cubicRoomModulation = !!s.cubicRoomModulation
      if (oversamples) frame.extraOversampling = !!s.extraOversampling
      if (id === 'Master') frame.loudness = loudness
      if (tail && open) {
        const tempo = s.audioTempo ?? 96
        const { seconds } = beatOf(output.context, tempo)
        frame.audioTempo = seconds > 0 ? 15 / seconds : tempo
      }
      unit.update(frame, open)
    }
    return { unit, update }
  }
}

export const studioInsert = {
  RIPTIDE: wire('cascade-riptide', riptideSource, riptideReadings, riptide.defaults, riptideFields,
    'audioRipBypass', 'audioRipMix'),
  MISTBANK: wire('cascade-mistbank', name => mistbankSource(name, true), mistbankReadings, mistbank.defaults, mistbankFields,
    'audioMistBypass', 'audioMistMix', { tail: true, movingTaps: true }),
  UNDERTOW: wire('cascade-undertow', undertowSource, undertowReadings, undertow.defaults, undertowFields,
    'audioTowBypass', 'audioTowMix', { oversamples: true }),
}
