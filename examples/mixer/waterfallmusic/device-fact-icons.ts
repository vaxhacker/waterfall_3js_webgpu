import { html, LitElement, nothing, svg } from 'lit'
import { icon, type Icon } from '@waterfallsim/studio/ui/icons'
import { factInfo, type DeviceFact, type DeviceFacts } from '@waterfallmusic/sdk/device-facts'
import styles from './device-fact-icons.css'

// A note with what happens to it. An arrow to the note comes in and an arrow
// from it goes out. A bar through it means that it stops there.
const drawn = {
  needsNotes: 'M2 12h8M7 9l3 3-3 3M17 18V5l5 2M17 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
  sendsNotes: 'M8 18V5l5 2M8 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M13 14h9M19 11l3 3-3 3',
  makesNotes: 'M10 18V5l6 2M10 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M18 12v8M14 16h8',
  replacesNotes: 'M12 18V5l6 2M12 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M3 4l18 17',
  processesAudio: 'M2 12h7M6 9l3 3-3 3M13 9v6M17 5v14M21 9v6',
  hearsSound: 'M4 14a8 8 0 0 1 16 0M4 14v4h3v-5H4M20 14v4h-3v-5h3',
  sendsCC: 'M3 12a6 6 0 1 0 12 0 6 6 0 1 0-12 0M9 12l3-3M17 12h5M19 9l3 3-3 3',
  blocked: 'M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0M5.6 5.6l12.8 12.8',
}
const shared: Record<Exclude<DeviceFact, keyof typeof drawn>, Icon> = {
  playsItself: 'replay',
  movesControls: 'sliders',
  makesSound: 'sound',
}
/** The drawing alone. Give its label to what holds it. */
export function factIcon(fact: DeviceFact | 'blocked', size = 16) {
  if (!(fact in drawn)) return icon(shared[fact as keyof typeof shared], size)
  return svg`<svg aria-hidden="true" width=${size} height=${size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d=${drawn[fact as keyof typeof drawn]}/></svg>`
}

/** What a device needs and gives, as icons. Each has its name as a tooltip and
 * for screen readers.
 * `<music-device-facts .facts=${factsOf('chain:driftbank')}></music-device-facts>`
 * With `words` the names stand beside them, for a list that explains the icons.
 * With `silent` nothing is drawn, for a row that draws its icon elsewhere. */
export class MusicDeviceFacts extends LitElement {
  static override properties = {
    facts: { attribute: false },
    words: { type: Boolean, reflect: true },
    silent: { type: Boolean, reflect: true },
  }
  static override styles = [styles]
  /** Nothing is drawn while they are not known. */
  declare facts?: DeviceFacts | undefined
  declare words: boolean
  declare silent: boolean
  constructor() {
    super()
    this.words = this.silent = false
  }
  protected override render() {
    const { facts, words, silent } = this
    if (!facts?.length) return nothing
    return html`<ul aria-label="What it needs and gives">${facts.map(fact => {
      const { label } = factInfo[fact]
      return html`<li data-fact=${fact} title=${words || silent ? nothing : label}>${silent ? nothing : factIcon(fact, 18)}<span>${label}</span></li>`
    })}</ul>`
  }
}
customElements.define('music-device-facts', MusicDeviceFacts)
