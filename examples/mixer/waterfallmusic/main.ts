import { localWavesAvailable } from '@waterfallmusic/sdk/devices/one-assets'
import { requiredElements } from '@waterfallsim/sdk/dom'
import { mountWaterfallMusic } from '@waterfallmusic/sdk/host'

declare const MUSIC_WALLPAPERS: Record<string, string>
const localWave = localWavesAvailable()
export const waterfallMusic = Object.assign(
  mountWaterfallMusic(requiredElements(document)('#waterfallmusic'), {
    page: true,
    ...(localWave ? { initialApp: 'midi' } : {}),
    pictures: typeof MUSIC_WALLPAPERS === 'undefined' ? {} : MUSIC_WALLPAPERS,
  }),
  { mount: mountWaterfallMusic },
)
Object.defineProperty(window, 'waterfallMusic', { value: waterfallMusic })

// Only the private local edition starts with this blank, playable desk.
// An instrument change never reassigns a receiver or writes mixer settings.
if (localWave) {
  // Bring the instrument into view once on this empty local launch.
  // Leave subsequent song loads, selections and scroll positions alone.
  waterfallMusic.shell.addEventListener(
    'one-wave-opened',
    event => {
      const panel = event.composedPath()[0]
      if (!(panel instanceof HTMLElement)) return
      requestAnimationFrame(() => {
        if (!panel.isConnected) return
        panel.scrollIntoView({ block: panel.clientHeight > innerHeight - 215 ? 'start' : 'center' })
        panel.focus({ preventScroll: true })
      })
    },
    { once: true },
  )
  waterfallMusic.project.receive('Wf33', 2)
  waterfallMusic.project.sequence.editChain(1, { add: 'onewave' })
  const program = document.querySelector<HTMLMetaElement>('meta[name="one-wave-program"]')?.content
  if (program)
    waterfallMusic.project.sequence.editChain(1, {
      configure: 'onewave',
      patch: JSON.parse(decodeURIComponent(program)),
    })
}
