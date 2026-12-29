import { html, LitElement, type PropertyValues } from 'lit'
import { emit } from '@waterfallsim/studio/ui/events'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import styles from './styles/device-snapshots.css'

type Bank = 'A' | 'B'

/** Local A/B memory. Only copy the requested controls, even if the host
 * supplies a whole scene. Hosts apply a fresh patch through their own undo path. */
export class DeviceSnapshots<Key extends string = string> extends LitElement {
  static override styles = [...foundation, styles]
  static override properties = {
    label: {}, keys: { attribute: false }, values: { attribute: false }, scope: { attribute: false },
  }
  declare label: string
  declare keys: readonly Key[]
  declare values: Readonly<Record<Key, number>>
  /** Change when reusing a mounted element for a different device. */
  declare scope: unknown
  private memory: Partial<Record<Bank, Record<Key, number>>> = {}

  protected override willUpdate(changes: PropertyValues<this>) {
    const old = changes.get('keys')
    if (changes.has('scope') || (old && (old.length !== this.keys?.length || old.some((key, i) => key !== this.keys[i]))))
      this.memory = {}
  }
  private bank(name: Bank) {
    const saved = this.memory[name]
    const matches = saved && this.keys.every(key => saved[key] === this.values[key])
    const store = () => {
      this.memory[name] = Object.fromEntries(this.keys.map(key => [key, this.values[key]])) as Record<Key, number>
      this.requestUpdate()
    }
    return html`<div role="group" aria-label=${this.label + ' snapshot ' + name}>
      <button type="button" part="store" data-tip="Store these settings until this panel closes."
        @click=${store}>Store ${name}</button>
      <button type="button" part="recall" ?disabled=${!saved} aria-pressed=${!!matches}
        @click=${() => saved && emit(this, 'recall', { ...saved })}>Recall ${name}</button>
    </div>`
  }
  protected override render() {
    return this.keys?.length && this.values ? html`${this.bank('A')}${this.bank('B')}` : null
  }
}
customElements.define('device-snapshots', DeviceSnapshots)
