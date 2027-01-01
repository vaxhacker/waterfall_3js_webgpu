import { drawn, registerMusicOpening } from '@waterfallmusic/sdk/opening'
import type { MusicHost } from '@waterfallmusic/sdk/host'

registerMusicOpening()

type MusicPage = Window & { waterfallMusic?: MusicHost; waterfallMusicOpening?: Promise<unknown> }

// Publish one promise before the inline catalog or module host loads. A saved song
// can take longer than the load event, and a first render can still fail after mount.
Object.defineProperty(window, 'waterfallMusicReady', { value: ready() })

async function ready() {
  await new Promise<Event>(resolve => document.addEventListener('DOMContentLoaded', resolve, { once: true }))
  const opening = document.querySelector('music-opening')
  if (!opening) return undefined
  const page = window as MusicPage
  try {
    await page.waterfallMusicOpening
    const desk = page.waterfallMusic
    if (desk) {
      // The first drawing opens MIDI Mixer, which asks for another one.
      await drawn(desk.shell)
      if (!desk.closed) {
        opening.remove()
        return desk
      }
    }
  } catch {
    try {
      page.waterfallMusic?.close()
    } catch {
      // An interrupted teardown must still leave the reload message visible.
    }
  }
  document.getElementById(opening.dataset.target ?? 'waterfallmusic')?.replaceChildren()
  opening.textContent = 'The studio couldn’t start. Reload to try again.'
  return undefined
}
