import { chooseSpeaker } from '@waterfallsim/studio/scene/audio-output'
import { playbackBatch, previewContext } from '@waterfallsim/studio/scene/audio-playback'
import { AudioPreferences } from '@waterfallsim/studio/scene/audio-preferences'

/** The buffer, sample rate and speaker picked in Audio Settings. Every desk
 * on the page shares them, because they share the same sound hardware. */
export const musicOutput = new AudioPreferences('waterfallmusic.audio-output.v1')

const previews = new Set<AudioContext>()
// A paint can start between two output batches and delay the callback
// until the following batch. Keep the full delay plus one clock advance,
// capped at two delay windows unless a single batch is longer.
export function previewBlocks(
  ctx: AudioContext,
  seconds: number,
  delay: number,
  queued: Map<AudioBufferSourceNode, number>,
) {
  // The browser may report just one completion after several blocks have
  // played. Count only the remaining audio, even if the queue isn't empty.
  // Each later completion must remove its own entry to request a refill.
  const now = ctx.currentTime
  for (const [source, end] of queued) {
    if (end > now + 0.5 / ctx.sampleRate) break
    queued.delete(source)
  }
  const batch = playbackBatch(ctx)
  const span = Math.max(batch, Math.min(2 * delay, delay + batch))
  return 1 + Math.ceil(span / seconds) - queued.size
}

/** Warm a cold or drained instrument before picking a start time. Once
 * playing, each finished block must reach the speakers before rendering
 * the next one, which can outlast all remaining audio in the queue. */
export function refillPreview(
  ctx: AudioContext,
  seconds: number,
  delay: number,
  queued: Map<AudioBufferSourceNode, number>,
  next: number,
  render: () => AudioBufferSourceNode | undefined,
) {
  const blocks = previewBlocks(ctx, seconds, delay, queued)
  const cold: AudioBufferSourceNode[] | undefined = queued.size ? undefined : []
  function start(source: AudioBufferSourceNode) {
    source.start(next)
    next += seconds
    queued.set(source, next)
  }
  for (let i = 0; i < blocks; i++) {
    const source = render()
    if (!source) break
    if (cold) cold.push(source)
    else {
      next = Math.max(ctx.currentTime, next)
      start(source)
    }
  }
  if (cold) {
    next = Math.max(ctx.currentTime, next)
    for (const source of cold) start(source)
  }
  return next
}

// A pad or a take that is still sounding moves along with the song.
musicOutput.addEventListener('speaker', () => {
  for (const ctx of previews) chooseSpeaker(ctx, musicOutput.value.speaker?.id)
})

/** Pads and takes play outside the mixer. Open their output the same way,
 * or an audition would come from a different speaker than the song. `own` is
 * what the preview opens with while everything is on Auto. */
export function openPreview(own?: AudioContextOptions) {
  const ctx = previewContext(musicOutput.value, own)
  previews.add(ctx)
  ctx.addEventListener('statechange', () => {
    if (ctx.state === 'closed') previews.delete(ctx)
  })
  return ctx
}
