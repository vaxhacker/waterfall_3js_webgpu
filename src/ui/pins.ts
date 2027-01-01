import type { ReactiveController } from 'lit'
import { readPins, writePins } from '@waterfallsim/studio/ui/catalog'
import type { Field, SettingsPanel } from '@waterfallsim/studio/ui/fields'

// Favorites belong to the session, regardless of which window edited them.
const shared = new EventTarget()
export class PinController implements ReactiveController {
  constructor(private readonly host: SettingsPanel) {
    host.addController(this)
  }

  private readonly receive = (event: Event) => {
    this.host.pins = (event as CustomEvent<readonly Field[]>).detail
  }
  private readonly toggle = (event: Event) => {
    event.stopPropagation()
    const key = (event as CustomEvent<Field>).detail
    const current = this.host.pins ?? []
    const pinned = current.includes(key)
    const edit = (pins: readonly Field[]) => [...pins.filter((k) => k !== key), ...(pinned ? [] : [key])]
    // Another tab may have pinned more since this one read them.
    writePins(edit(readPins()))
    shared.dispatchEvent(new CustomEvent('pins', { detail: edit(current) }))
  }
  hostConnected() {
    // An embedding desk can supply its own pins and handle pin-setting.
    if (this.host.hasAttribute('external-pins')) return
    this.host.pins = readPins()
    this.host.addEventListener('pin-setting', this.toggle)
    shared.addEventListener('pins', this.receive)
  }
  hostDisconnected() {
    this.host.removeEventListener('pin-setting', this.toggle)
    shared.removeEventListener('pins', this.receive)
  }
}
