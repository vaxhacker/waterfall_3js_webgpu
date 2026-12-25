import type { RoomState } from './field-room'
import type { FieldArea } from './field-mic-design'

export type FieldClip = { buffer: AudioBuffer; start: number; take?: number }
export interface FieldSource {
  load(file: File, seconds: number): Promise<void>
  restore(): void
  readonly name: string
  readonly room: RoomState
  readonly area: FieldArea | undefined
  readonly levels: Float32Array
}
export type FieldReading =
  | { state: 'loading' | 'fallback'; source?: FieldSource }
  | { state: 'loop'; duration: number; position: number; peaks: Float32Array; take?: number; unavailable?: boolean; source?: FieldSource }
export type FieldReader = () => FieldReading | undefined

// Build a single overview on first inspection. Overlapping cues share
// the decoded clip but have independent start times. Keep both polarities
// and both ears, excluding the head already folded into the end of the loop.
const overviews = new WeakMap<FieldClip, Float32Array>()
function overview(clip: FieldClip) {
  const cached = overviews.get(clip)
  if (cached) return cached
  const { buffer, start } = clip
  const head = Math.round(start * buffer.sampleRate)
  const bins = Math.min(512, buffer.length - head)
  const peaks = new Float32Array(2 * bins)
  for (let ear = 0; ear < buffer.numberOfChannels; ear++) {
    const samples = buffer.getChannelData(ear)
    let i = head
    for (let j = 0; j < bins; j++) {
      const end = head + Math.floor((j + 1) * (buffer.length - head) / bins)
      let lo = peaks[2 * j] ?? 0, hi = peaks[2 * j + 1] ?? 0
      for (; i < end; i++) {
        const sample = samples[i] ?? 0
        lo = Math.min(lo, sample)
        hi = Math.max(hi, sample)
      }
      peaks[2 * j] = lo
      peaks[2 * j + 1] = hi
    }
  }
  overviews.set(clip, peaks)
  return peaks
}

/** The existing water loop runs at unity rate, even when its level is
 * zero. Track its audio clock independently of the scene and mixer. */
export function createFieldMonitor(ctx: BaseAudioContext) {
  let source: FieldClip | undefined
  let started: number | undefined
  let duration = 0
  function loaded(clip: FieldClip | undefined, start = ctx.currentTime, span?: number) {
    source = clip
    started = start
    duration = span ?? (clip ? clip.buffer.duration - clip.start : 0)
  }
  function read(): FieldReading {
    if (started === undefined) return { state: 'loading' }
    if (!source) return { state: 'fallback' }
    const position = (ctx.currentTime - started) % duration
    return { state: 'loop', duration, position, peaks: overview(source) }
  }
  return { loaded, read }
}
