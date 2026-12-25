import type { ReactiveController } from 'lit'
import { readPins, writePins } from './catalog'
import type { Field, SettingsPanel } from './fields'

// Favorites belong to the session, regardless of which window edited them.
const shared = new EventTarget()

/** Add a favorite or take it out. Gives back the list as it is then. */
export function togglePin(key: Field, current: readonly Field[]) {
  const pinned = current.includes(key)
  const edit = (pins: readonly Field[]) => [...pins.filter((k) => k !== key), ...(pinned ? [] : [key])]
  // Another tab may have pinned more since this one read them.
  writePins(edit(readPins()))
  const pins = edit(current)
  shared.dispatchEvent(new CustomEvent('pins', { detail: pins }))
  return pins
}

export class PinController implements ReactiveController {
  constructor(private readonly host: SettingsPanel) {
    host.addController(this)
  }

  private readonly receive = (event: Event) => {
    this.host.pins = (event as CustomEvent<readonly Field[]>).detail
  }
  private readonly toggle = (event: Event) => {
    event.stopPropagation()
    togglePin((event as CustomEvent<Field>).detail, this.host.pins ?? [])
  }
  hostConnected() {
    this.host.pins = readPins()
    this.host.addEventListener('pin-setting', this.toggle)
    shared.addEventListener('pins', this.receive)
  }
  hostDisconnected() {
    this.host.removeEventListener('pin-setting', this.toggle)
    shared.removeEventListener('pins', this.receive)
  }
}
