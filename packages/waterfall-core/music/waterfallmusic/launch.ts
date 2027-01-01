import { showAudioKernelFailures } from '@waterfallsim/sdk/audio/kernel'
import { prepareBuffering } from '@waterfallmusic/sdk/buffering'
import type { DesktopPictures } from '@waterfallmusic/sdk/appearance'
import { mountWaterfallMusic, type MusicHost, type MusicHostOptions } from '@waterfallmusic/sdk/host'
import { SongKeeper } from '@waterfallmusic/sdk/song-keeper'

export interface MusicPageOptions extends Readonly<Pick<MusicHostOptions, 'title' | 'initialApp' | 'shortcuts' | 'workstation'>> {
  /** ID of the element that receives the workstation. */
  readonly target: string
  /** Stable namespace for song storage on a shared origin. */
  readonly slug?: string
  /** ID of the inline JSON catalog of desktop pictures. */
  readonly pictures: string
  /** Reopen and keep the song across visits. False leaves stored songs untouched. */
  readonly restore: boolean
}

/** Start one full-page workstation. Use mountWaterfallMusic for embedded desks. */
export function launch(options: MusicPageOptions) {
  if (Object.hasOwn(window, 'waterfallMusic') || Object.hasOwn(window, 'waterfallMusicOpening'))
    throw Error('A workstation already owns this page')
  const opening = document.querySelector('music-opening')
  if (opening) {
    opening.dataset.target = options.target
    if (options.title !== undefined) opening.setAttribute('product-title', options.title)
  }
  const container = document.getElementById(options.target)
  if (!container) throw Error('Missing Music target ' + options.target)
  const catalog = document.getElementById(options.pictures)
  if (catalog === container) throw Error('The Music catalog needs a separate element')
  const pictures: DesktopPictures = JSON.parse(catalog?.textContent || '{}')
  catalog?.remove()

  showAudioKernelFailures(document)
  const keeper = options.restore ? new SongKeeper(window, options.slug) : undefined
  const mount = () =>
    mountWaterfallMusic(container, {
      page: true,
      ...(options.workstation && { workstation: options.workstation }),
      ...(options.shortcuts && { shortcuts: options.shortcuts }),
      ...(options.title !== undefined && { title: options.title }),
      ...(options.initialApp !== undefined && { initialApp: options.initialApp }),
      pictures,
      prepare(documents) {
        try {
          keeper?.restore(documents)
        } catch (error) {
          // No desk exists to release these resources yet. The host owns the clips.
          documents.transport.close()
          documents.project.close()
          throw error
        }
      },
    })
  const open = (desk: MusicHost) => {
    const waterfallMusic = Object.assign(desk, { mount: mountWaterfallMusic })
    Object.defineProperty(window, 'waterfallMusic', { value: waterfallMusic })
    keeper?.keep(waterfallMusic)
    return waterfallMusic
  }

  // Playback and storage prepare in parallel. A failed Wasm program must
  // leave the cover visible even when song recovery was turned off.
  const buffering = prepareBuffering()
  const restoring = keeper?.waiting ? keeper : undefined
  if (opening && !restoring) opening.dataset.restore = 'false'
  const pending = Promise.all([buffering, restoring?.find()])
    .then(() => (restoring ? restoring.first(mount, recover) : mount()))
    .then(open)
  Object.defineProperties(window, {
    waterfallMusicBuffering: { value: buffering },
    waterfallMusicOpening: { value: pending },
  })
  // The page observes the original promises in start.ts. An SDK host without
  // the opening script must still see a rejection.
  void pending.catch(error => {
    if (!document.querySelector('music-opening')) reportError(error)
  })
  return pending
}

// Leave the cover up until the musician chooses what to open. Reload retries
// the original even if the failure was in the desk's first drawing.
function recover(failure: 'read' | 'open', earlier?: number) {
  // A caller of the runtime API can supply a target without a page template.
  const opening = document.querySelector('music-opening')
  const cover = opening ?? document.createElement('section')
  if (!opening) document.body.append(cover)
  const status = cover.querySelector('[data-status]') ?? document.createElement('span')
  if (!status.parentNode) {
    status.setAttribute('role', 'status')
    cover.append(status)
  }
  cover.setAttribute('failure', '')
  status.textContent =
    failure === 'read'
      ? 'The saved song could not be read. Your saved versions are unchanged.'
      : 'The studio could not open this song. Your saved versions are unchanged.'
  return new Promise<'copy' | 'new'>(resolve => {
    const actions: HTMLButtonElement[] = []
    function action(label: string, run: () => void) {
      const button = document.createElement('button')
      button.type = 'button'
      button.textContent = label
      button.onclick = run
      actions.push(button)
      cover.append(button)
    }
    function openVersion(choice: 'copy' | 'new') {
      for (const button of actions) button.remove()
      status.textContent = 'Opening studio…'
      cover.removeAttribute('failure')
      if (!opening) cover.remove()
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
