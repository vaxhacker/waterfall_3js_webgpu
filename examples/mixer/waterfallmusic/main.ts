import { showAudioKernelFailures } from '@waterfallsim/sdk/audio/kernel'
import type { DesktopPictures } from '@waterfallmusic/sdk/appearance'
import { requiredElements } from '@waterfallsim/sdk/dom'
import { mountWaterfallMusic, type MusicHost } from '@waterfallmusic/sdk/host'
import { prepareBuffering } from '@waterfallmusic/sdk/buffering'
import { SongKeeper } from '@waterfallmusic/sdk/song-keeper'

showAudioKernelFailures(document)

const catalog = document.getElementById('desktop-pictures')
const pictures: DesktopPictures = JSON.parse(catalog?.textContent || '{}')
catalog?.remove()
const keeper = new SongKeeper()
const mount = () =>
  mountWaterfallMusic(requiredElements(document)('#waterfallmusic'), {
    page: true,
    ...(new URLSearchParams(location.search).has('about') ? { initialApp: 'about' } : {}),
    pictures,
    prepare(documents) {
      try {
        keeper.restore(documents)
      } catch (error) {
        // The desk does not yet exist to close these. The host owns the clips.
        documents.transport.close()
        documents.project.close()
        throw error
      }
    },
  })
function open(desk: MusicHost) {
  const waterfallMusic = Object.assign(desk, { mount: mountWaterfallMusic })
  Object.defineProperty(window, 'waterfallMusic', { value: waterfallMusic })
  keeper.keep(waterfallMusic)
}
// Leave the cover up until the musician chooses what to open. Reload retries
// the original even if the failure was in the desk's first drawing.
function recover(failure: 'read' | 'open' | 'recordings' | 'slow', earlier?: number, ready?: AbortSignal) {
  const element = requiredElements(document)
  const cover = element('music-opening')
  const status = element('[data-status]', cover)
  cover.setAttribute('failure', '')
  status.textContent = {
    slow: 'Still reading your saved song. It will open automatically when it’s ready.',
    recordings:
      'Some recordings are missing from the latest score. Opening a copy keeps saved versions unchanged.',
    read: 'The saved song could not be read. Your saved versions are unchanged.',
    open: 'The studio could not open this song. Your saved versions are unchanged.',
  }[failure]
  return new Promise<'copy' | 'score' | 'new'>(resolve => {
    const actions: HTMLButtonElement[] = []
    function action(label: string, run: () => void) {
      const button = document.createElement('button')
      button.textContent = label
      button.onclick = run
      actions.push(button)
      cover.append(button)
    }
    function dismiss() {
      for (const button of actions) button.remove()
      status.textContent = 'Opening studio…'
      cover.removeAttribute('failure')
    }
    ready?.addEventListener('abort', dismiss, { once: true })
    function openVersion(choice: 'copy' | 'score' | 'new') {
      ready?.removeEventListener('abort', dismiss)
      dismiss()
      resolve(choice)
    }
    action('Reload', () => location.reload())
    if (failure === 'recordings')
      action('Open latest score with missing audio as a copy', () => openVersion('score'))
    if (earlier !== undefined) {
      const date = earlier ? ` from ${new Date(earlier).toLocaleString()}` : ''
      action(`Open a copy${date}`, () => openVersion('copy'))
    }
    action('Start a new song', () => openVersion('new'))
    actions[0]!.focus()
  })
}
// The song of the last visit comes from the disk. The opening screen stays until a desk is
// drawn with it, as a song that breaks the desk must not keep the page shut.
// Compile in parallel with storage. The opening screen is the only
// loading UI. It also owns the error and reload action if Wasm is blocked.
const buffering = prepareBuffering()
// Such a page stays shut until its reload. Another tab can have the song meanwhile.
buffering.catch(() => keeper.letGo())
const restoring = keeper.waiting
const song = restoring
  ? keeper.find(async ready => {
      // A blocked Wasm module owns the opening screen and its Reload button. The
      // song can also arrive while the module still compiles.
      await buffering
      if (!ready.aborted) await recover('slow', undefined, ready)
    })
  : undefined
const opening = Promise.all([buffering, song])
  .then(() => (restoring ? keeper.first(mount, recover) : mount()))
  .then(open)
Object.defineProperties(window, {
  waterfallMusicBuffering: { value: buffering },
  waterfallMusicOpening: { value: opening },
})
// The page observes the original promises after DOMContentLoaded. An
// embedded entry without the opening script must still surface the error.
void opening.catch(error => {
  if (!document.querySelector('music-opening')) reportError(error)
})
