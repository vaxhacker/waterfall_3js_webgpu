import { drawn, registerMusicOpening } from '@waterfallmusic/sdk/opening'
import type { MusicHost } from '@waterfallmusic/sdk/host'

registerMusicOpening()

type MusicPage = Window & { waterfallMusic?: MusicHost; waterfallMusicOpening?: Promise<void> }

// Both the inline edition and the module host mount before DOMContentLoaded,
// unless they wait for the song of the last visit.
document.addEventListener('DOMContentLoaded', async () => {
  const opening = document.querySelector('music-opening')
  if (!opening) return
  const page = window as MusicPage
  await page.waterfallMusicOpening
  const desk = page.waterfallMusic
  if (desk) {
    try {
      // The first drawing opens MIDI Mixer, which asks for another one.
      await drawn(desk.shell)
      opening.remove()
      return
    } catch {
      try {
        desk.close()
      } catch {
        // An interrupted teardown must still leave the reload message visible.
      }
    }
  }
  document.getElementById('waterfallmusic')?.replaceChildren()
  opening.textContent = 'The studio couldn’t start. Reload to try again.'
})
