import { showAudioKernelFailures } from '@waterfallsim/sdk/audio/kernel'
import type { DesktopPictures } from '@waterfallmusic/sdk/appearance'
import { requiredElements } from '@waterfallsim/sdk/dom'
import { mountWaterfallMusic, type MusicHost } from '@waterfallmusic/sdk/host'
import { SongKeeper } from '@waterfallmusic/sdk/song-keeper'

showAudioKernelFailures(document)

const catalog = document.getElementById('desktop-pictures')
const pictures: DesktopPictures = JSON.parse(catalog?.textContent || '{}')
catalog?.remove()
const keeper = new SongKeeper()
const mount = () =>
  mountWaterfallMusic(requiredElements(document)('#waterfallmusic'), {
    page: true,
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
function recover(failure: 'read' | 'open', earlier?: number) {
  const element = requiredElements(document)
  const cover = element('music-opening')
  const status = element('[data-status]', cover)
  cover.setAttribute('failure', '')
  status.textContent =
    failure === 'read'
      ? 'The saved song could not be read. Your saved versions are unchanged.'
      : 'The studio could not open this song. Your saved versions are unchanged.'
  return new Promise<'copy' | 'new'>(resolve => {
    const actions: HTMLButtonElement[] = []
    function action(label: string, run: () => void) {
      const button = document.createElement('button')
      button.textContent = label
      button.onclick = run
      actions.push(button)
      cover.append(button)
    }
    function openVersion(choice: 'copy' | 'new') {
      for (const button of actions) button.remove()
      status.textContent = 'Opening studio…'
      cover.removeAttribute('failure')
      resolve(choice)
    }
    action('Reload', () => location.reload())
    if (earlier !== undefined) {
      const date = earlier ? ` from ${new Date(earlier).toLocaleString()}` : ''
      action(`Open a copy${date}`, () => openVersion('copy'))
    }
    action('Start a new song', () => openVersion('new'))
    actions[0]!.focus()
  })
}
if (keeper.waiting)
  Object.defineProperty(window, 'waterfallMusicOpening', {
    value: keeper
      .find()
      .then(() => keeper.first(mount, recover))
      .then(open)
      .catch(reportError),
  })
else open(mount())
