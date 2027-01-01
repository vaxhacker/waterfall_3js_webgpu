import type { DesktopPictures } from '@waterfallmusic/sdk/appearance'
import { mountWaterfallMusic, type MusicHost, type MusicHostOptions } from '@waterfallmusic/sdk/host'
import { SongKeeper } from '@waterfallmusic/sdk/song-keeper'

export interface MusicPageOptions extends Readonly<Pick<MusicHostOptions, 'title' | 'initialApp' | 'shortcuts'>> {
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

  const keeper = options.restore ? new SongKeeper(window, options.slug) : undefined
  const mount = () =>
    mountWaterfallMusic(container, {
      page: true,
      ...(options.shortcuts && { shortcuts: options.shortcuts }),
      ...(options.title !== undefined && { title: options.title }),
      ...(options.initialApp !== undefined && { initialApp: options.initialApp }),
      pictures,
      ...(keeper && { prepare: keeper.restore }),
    })
  const open = (desk: MusicHost) => {
    const waterfallMusic = Object.assign(desk, { mount: mountWaterfallMusic })
    Object.defineProperty(window, 'waterfallMusic', { value: waterfallMusic })
    keeper?.keep(waterfallMusic)
    return waterfallMusic
  }

  // A saved song can fail on the first draw. Keep the opening visible while
  // SongKeeper retries the earlier copy and, as a last resort, an empty song.
  if (!keeper?.waiting) return open(mount())
  const pending = keeper
    .find()
    .then(() => keeper.first(mount))
    .then(open)
  Object.defineProperty(window, 'waterfallMusicOpening', { value: pending.catch(reportError) })
  return pending
}
