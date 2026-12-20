type Clip = { buffer: AudioBuffer; start: number }
type FieldReading =
  | { state: 'loading' | 'fallback' }
  | { state: 'loop'; duration: number; position: number; peaks: Float32Array }
export type FieldReader = () => FieldReading | undefined

// Build a single overview on first inspection. Overlapping cues share
// the decoded clip but have independent start times. Keep both polarities
// and both ears, excluding the head already folded into the end of the loop.
const overviews = new WeakMap<Clip, Float32Array>()
function overview(clip: Clip) {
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
  let source: Clip | undefined
  let started: number | undefined
  function loaded(clip: Clip | undefined) {
    source = clip
    started = ctx.currentTime
  }
  function read(): FieldReading {
    if (started === undefined) return { state: 'loading' }
    if (!source) return { state: 'fallback' }
    const duration = source.buffer.duration - source.start
    const position = (ctx.currentTime - started) % duration
    return { state: 'loop', duration, position, peaks: overview(source) }
  }
  return { loaded, read }
}
