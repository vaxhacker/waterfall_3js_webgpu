import { registerMusicOpening } from '@waterfallmusic/sdk/opening'
import type { MusicHost } from '@waterfallmusic/sdk/host'

registerMusicOpening()

// Both the inline edition and the module host mount before DOMContentLoaded.
document.addEventListener('DOMContentLoaded', () => {
  const opening = document.querySelector('music-opening')
  if (!opening) return
  const desk = (window as Window & { waterfallMusic?: MusicHost }).waterfallMusic
  const failed = () => {
    opening.textContent = 'The studio couldn’t start. Reload to try again.'
  }
  if (!desk) return failed()
  void desk.shell.updateComplete.then(() => opening.remove(), failed)
})
