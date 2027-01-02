import { MusicBuffering } from '@waterfallmusic/sdk/buffering'
import { chooseSpeaker, speakerFailure, speakerReady } from '@waterfallsim/studio/scene/audio-output'
import { playbackBatch, previewContext } from '@waterfallsim/studio/scene/audio-playback'
import { AudioPreferences } from '@waterfallsim/studio/scene/audio-preferences'

/** The buffer, sample rate and speaker picked in Audio Settings. Every desk
 * on the page shares them, because they share the same sound hardware. */
export const musicOutput = new AudioPreferences('waterfallmusic.audio-output.v1')

type Preview = 'instrument' | 'take'
const previews = new Map<AudioContext, Preview>()
// Keep the keyboard and pads on their own short deadlines even when a
// slow song edit needs a long reserve. Never retain a closed preview.
const previewPlans = new WeakMap<AudioContext, MusicBuffering>()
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
  let plan = previewPlans.get(ctx)
  if (!plan) {
    plan = new MusicBuffering()
    previewPlans.set(ctx, plan)
  }
  return plan.preview(playbackBatch(ctx), seconds, delay, queued.size)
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
  function start(source: AudioBufferSourceNode, now: number) {
    if (next > 0 && now - next > 0.5 / ctx.sampleRate && source.buffer) {
      // The missing frames cannot be recovered. Restart from silence rather
      // than jumping straight to the middle of a sustained wave.
      const { buffer } = source
      const fade = Math.min(buffer.length, Math.ceil(buffer.sampleRate * 0.004))
      for (let side = 0; side < buffer.numberOfChannels; side++) {
        const samples = buffer.getChannelData(side)
        for (let i = 0; i < fade; i++) samples[i] = samples[i]! * (i / fade)
      }
    }
    next = Math.max(now, next)
    source.start(next)
    next += seconds
    queued.set(source, next)
  }
  for (let i = 0; i < blocks; i++) {
    const source = render()
    if (!source) break
    if (cold) cold.push(source)
    else start(source, ctx.currentTime)
  }
  if (cold) {
    const now = ctx.currentTime
    for (const source of cold) start(source, now)
  }
  return next
}

// A pad or a take that is still sounding moves along with the song.
musicOutput.addEventListener('speaker', () => {
  for (const [ctx, kind] of previews) {
    chooseSpeaker(ctx, musicOutput.value.speaker?.id)
    // A refused switch can suspend the preview without a state event.
    // Do not replay stale attacks when the next strike retries the route.
    if (kind === 'instrument') void speakerReady(ctx).catch(() => retire(ctx))
  }
})

function retire(ctx: AudioContext) {
  if (ctx.state !== 'closed' && speakerFailure(ctx)) closePreview(ctx)
}

export function closePreview(ctx: AudioContext) {
  previews.delete(ctx)
  if (ctx.state !== 'closed') void ctx.close().catch(() => {})
}

/** Pads and takes play outside the mixer. Open their output the same way,
 * or an audition would come from a different speaker than the song. `own` is
 * what the preview opens with while everything is on Auto. */
export function openPreview(own?: AudioContextOptions, kind: Preview = 'take') {
  const ctx = previewContext(musicOutput.value, own)
  previews.set(ctx, kind)
  ctx.addEventListener('statechange', () => {
    if (ctx.state === 'closed') previews.delete(ctx)
    else if (kind === 'instrument' && ctx.state === 'suspended') retire(ctx)
  })
  return ctx
}
