import { registerMusicOpening } from '@waterfallmusic/sdk/opening'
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
      // firstUpdated opens MIDI Mixer. Lit returns false when another render is queued.
      let update = desk.shell.updateComplete
      while (!(await update)) {
        const next = desk.shell.updateComplete
        if (next === update) break
        update = next
      }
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
