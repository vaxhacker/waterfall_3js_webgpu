import { drawn, registerMusicOpening } from '@waterfallmusic/sdk/opening'
import type { MusicHost } from '@waterfallmusic/sdk/host'

registerMusicOpening()

type MusicPage = Window & {
  waterfallMusic?: MusicHost
  waterfallMusicOpening?: Promise<unknown>
  waterfallMusicBuffering?: Promise<void>
}

// Publish one promise before the inline catalog or module host loads. A saved song
// can take longer than the load event, and a first render can still fail after mount.
Object.defineProperty(window, 'waterfallMusicReady', { value: ready() })

async function ready() {
  await new Promise<Event>(resolve => document.addEventListener('DOMContentLoaded', resolve, { once: true }))
  const opening = document.querySelector('music-opening')
  if (!opening) return undefined
  const status = opening.querySelector('[data-status]') ?? opening
  const page = window as MusicPage
  let loadingAudio = !!page.waterfallMusicBuffering
  let reason = ''
  try {
    if (page.waterfallMusicBuffering) {
      if (!opening.hasAttribute('failure')) status.textContent = 'Preparing playback…'
      await page.waterfallMusicBuffering
      loadingAudio = false
    }
    if (page.waterfallMusicOpening) {
      // Recovery may have presented a choice before DOMContentLoaded.
      if (!opening.hasAttribute('failure'))
        status.textContent = opening.dataset.restore === 'false' ? 'Opening studio…' : 'Restoring your song…'
      await page.waterfallMusicOpening
    }
    const desk = page.waterfallMusic
    if (desk) {
      // The first drawing opens MIDI Mixer, which asks for another one.
      status.textContent = 'Opening studio…'
      await drawn(desk.shell)
      if (!desk.closed) {
        opening.remove()
        return desk
      }
    }
  } catch (error) {
    if (loadingAudio && error instanceof Error) reason = error.message
    try {
      page.waterfallMusic?.close()
    } catch {
      // An interrupted teardown must still leave the reload message visible.
    }
  }
  document.getElementById(opening.dataset.target ?? 'waterfallmusic')?.replaceChildren()
  opening.setAttribute('failure', '')
  status.textContent = loadingAudio
    ? (reason || 'WaterfallMusic couldn’t load the WebAssembly buffer.') +
      ' Check browser permissions and reload.'
    : 'The studio couldn’t start.'
  const retry = document.createElement('button')
  retry.textContent = 'Reload'
  retry.onclick = () => location.reload()
  opening.append(retry)
  return undefined
}
