import { html, LitElement, type PropertyValues } from 'lit'
import { emit } from '@waterfallsim/studio/ui/events'
import { gamepad, keyboard } from '@waterfallsim/studio/ui/gamepad-mirror'
import styles from './styles/input-mirror.css'

export interface MirrorInput { source: string; phase: 'press' | 'release' | 'select' }
type Levels = ReadonlyMap<string, number>

function levelsChanged(next: Levels, previous?: Levels) {
  if (!previous || next.size !== previous.size) return true
  for (const [id, value] of next) if (value !== previous.get(id)) return true
  return false
}

/** A controlled picture. No device access, router, settings or timers.
 * Supply a fresh map when inputs change. Moving the sticks never moves
 * the native buttons that own pointer capture and keyboard focus. */
export class InputMirror extends LitElement {
  static override properties = {
    layout: {}, selected: {}, buttons:{ attribute:false }, levels: { attribute: false, hasChanged: levelsChanged }, held: { state: true },
  }
  static override styles = styles
  declare buttons?: readonly string[]
  declare layout: 'keyboard' | 'gamepad'
  declare selected: string
  declare levels: Levels
  declare private held: string

  constructor() {
    super()
    this.layout = 'gamepad'
    this.selected = this.held = ''
    this.levels = new Map()
  }
  override disconnectedCallback() {
    this.releaseHeld()
    super.disconnectedCallback()
  }
  protected override willUpdate(changes: PropertyValues<this>) {
    if (changes.has('layout')) this.releaseHeld()
  }
  private releaseHeld = () => {
    if (this.held) this.up(this.held)
  }
  private down = (source: string) => {
    this.releaseHeld()
    this.held = source
    this.ownerDocument.defaultView?.addEventListener('blur', this.releaseHeld)
    emit<MirrorInput>(this, 'mirror-input', { source, phase: 'press' })
  }
  private up = (source: string) => {
    // Both pointerup and lostpointercapture can arrive for a single press.
    if (source !== this.held) return
    this.ownerDocument.defaultView?.removeEventListener('blur', this.releaseHeld)
    this.held = ''
    emit<MirrorInput>(this, 'mirror-input', { source, phase: 'release' })
  }
  private pick = (source: string) => emit<MirrorInput>(this, 'mirror-input', { source, phase: 'select' })
  private level = (source: string) => source === this.held ? 1 : this.levels.get(source) ?? 0

  protected override render() {
    const draw = this.layout === 'keyboard' ? keyboard : gamepad
    return html`${draw({ buttons:this.buttons, selected: this.selected, level: this.level, down: this.down, up: this.up, pick: this.pick })}`
  }
}
customElements.define('input-mirror', InputMirror)
