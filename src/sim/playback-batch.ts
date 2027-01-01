// How far a live output clock can jump at once. A processor books its sound
// at least this far ahead. It needs no page and opens no output itself.

// Manual buffers and high-rate overrides don't train Auto. Keep the requested
// frame count in case the browser exposes no usable base latency.
export const picked = new WeakMap<BaseAudioContext, number>()

// Preserve numeric hints accepted on Auto when baseLatency is unavailable.
// A rejected request is never recorded and cannot alter the next booking.
export const hints = new WeakMap<BaseAudioContext, number>()

/** Reserve for one advance of a live output clock, in seconds. The browser
 * can round a buffer up. Speaker travel time does not affect scheduling. */
export function playbackBatch(ctx: BaseAudioContext) {
  if ('startRendering' in ctx) return 0
  const latency = 'baseLatency' in ctx ? ctx.baseLatency : undefined
  const frames = picked.get(ctx)
  const batch = typeof latency === 'number' && Number.isFinite(latency) && latency > 0
    ? latency
    : frames ? frames / ctx.sampleRate : hints.get(ctx) ?? 0
  return Number.isFinite(batch) && batch > 0 ? Math.min(0.2, batch) : 0
}
