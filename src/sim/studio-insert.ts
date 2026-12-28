import { deviceKeys, type DeviceKey, type TrackId } from './insert-design'
import type { InsertFrame } from './insert-path'
import { mistbank, mistbankFields } from './mistbank-design'
import { mistbankReadings, mistbankSource } from './mistbank-processor'
import { riptide, riptideFields } from './riptide-design'
import { riptideReadings, riptideSource } from './riptide-processor'
import { beatOf } from './score-beat'
import { stripWorklet } from './strip-worklet'
import { undertow, undertowFields } from './undertow-design'
import { undertowReadings, undertowSource } from './undertow-processor'

// Share only the module installer. Each strip gets its own parameter frame,
// processor and meters. Keep unrelated scene changes off the audio thread.
function wire<K extends DeviceKey>(
  processor: string, source: (name: string) => string, readings: number,
  defaults: Record<K, number>, fields: readonly K[], bypass: K, mix: K, tail = false,
) {
  type Frame = Record<K, number> & { audioTempo: number; loudness: number }
  const create = stripWorklet<Frame>({
    processor, source: () => source(processor), readings,
    heard: s => s[bypass] < .5 && s[mix] > 0,
    bypassHold: () => tail ? 2 : 0,
  })
  return (id: TrackId, output: AudioNode) => {
    const unit = create(output), ports = deviceKeys(id)
    const frame = { ...defaults, audioTempo: 96, loudness: 1 }
    const dials: Record<K, number> = frame
    function update(s: InsertFrame, open: boolean, loudness: number) {
      for (const field of fields) dials[field] = s[ports[field]] ?? defaults[field]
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
  MISTBANK: wire('cascade-mistbank', mistbankSource, mistbankReadings, mistbank.defaults, mistbankFields,
    'audioMistBypass', 'audioMistMix', true),
  UNDERTOW: wire('cascade-undertow', undertowSource, undertowReadings, undertow.defaults, undertowFields,
    'audioTowBypass', 'audioTowMix'),
}
