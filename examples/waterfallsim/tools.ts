import { html } from 'lit'
import { requiredElements } from '@waterfallsim/sdk/dom'
import type { DesktopApp, DesktopHost } from '@waterfallsim/studio/ui/desktop'

// Only this SDK consumer opts into the extra tools. Each document loads on
// first open and has its own input, capture and audio lifetime.
const { desktop } = requiredElements(document)<DesktopHost>('cascade-lab')
function tool(id: string, title: string, icon: DesktopApp['icon'], width: number, page: string): DesktopApp {
  const raise = () => desktop.raise(id)
  const connect = (event: Event) => {
    const frame = event.currentTarget as HTMLIFrameElement
    // Same-origin document events do not bubble through an iframe.
    frame.contentDocument?.addEventListener('pointerdown', raise, true)
    frame.contentDocument?.addEventListener('focusin', raise)
  }
  return {
    id,
    title,
    icon,
    width,
    view: () => html`<iframe title=${title} src=${page} @load=${connect}></iframe>`,
  }
}

desktop.install(
  tool('duet', 'Duet', 'sound', 998, 'mixer.html'),
  tool('phosphor', 'Phosphor', 'video', 1200, 'phosphor.html'),
  tool('webcam', 'Signal desk', 'video', 1010, 'video.html'),
  tool('gamepad', 'Pad Check', 'keys', 820, 'input.html'),
  tool('notes', 'Daybook', 'list', 850, 'notes.html'),
  tool('waterfallmusic', 'WaterfallMusic', 'sound', 1216, 'waterfallmusic.html'),
  tool('mapsimulator', 'MapSimulator', 'pin', 1216, 'map.html'),
  tool('fourxsimulator', '4XSimulator', 'atom', 1216, '4x.html'),
)
