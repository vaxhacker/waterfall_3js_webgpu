import { chooseSpeaker } from '@waterfallsim/studio/scene/audio-output'
import { previewContext } from '@waterfallsim/studio/scene/audio-playback'
import { AudioPreferences } from '@waterfallsim/studio/scene/audio-preferences'

/** The buffer, sample rate and speaker picked in Audio Settings. Every desk
 * on the page shares them, because they share the same sound hardware. */
export const musicOutput = new AudioPreferences('waterfallmusic.audio-output.v1')

const previews = new Set<AudioContext>()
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
