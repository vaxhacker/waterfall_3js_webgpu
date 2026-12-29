import { html, LitElement, nothing, type PropertyValues } from 'lit'
import type { Shortcut } from '@waterfallsim/studio/scene/control-folders'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { emit } from '@waterfallsim/studio/ui/events'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { icon } from '@waterfallsim/studio/ui/icons'
import { provideValueKeys, type ValueKey } from '@waterfallsim/studio/ui/precise-value'
import { SettingFeed } from '@waterfallsim/studio/ui/setting-feed'
import '@waterfallsim/studio/ui/setting-list'
import '@waterfallsim/studio/ui/size-grip'
import styles from './styles/folder-panel.css'

/** A window adds only layout controls around the shared field list. */
export class FolderPanel extends LitElement {
  static override properties = {
    base: { attribute: false }, settings: { attribute: false }, links: { attribute: false },
    editKey: { attribute: false }, across: { type: Boolean, reflect: true },
  }
  static override styles = [...foundation, styles]
  declare base: Settings
  declare settings: Settings
  declare links: readonly Shortcut[]
  declare editKey?: ValueKey
  declare across: boolean
  private readonly feed = new SettingFeed()

  constructor() {
    super()
    provideValueKeys(this, () => this.editKey)
  }

  protected override shouldUpdate(changed: PropertyValues<this>) {
    this.feed.publish({ base: this.base, settings: this.settings })
    return !this.hasUpdated || changed.has('links') || changed.has('across') || changed.has('editKey')
  }

  private step(direction: number) {
    const bank = this.renderRoot.querySelector('.bank')
    if (!bank) return
    const end = bank.scrollWidth - bank.clientWidth
    const next = direction > 0 && bank.scrollLeft >= end - 1 ? 0
      : direction < 0 && bank.scrollLeft <= 1 ? end : bank.scrollLeft + bank.clientWidth * direction
    bank.scrollTo({ left: next })
  }

  protected override render() {
    const { links } = this
    return html`${links.length ? html`<setting-list located class=${links.length === 2 ? 'bank pair' : 'bank'} .links=${links} .feed=${this.feed}
      ?across=${this.across}></setting-list>` : html`<small>Empty folder</small>`}
    <footer><button @click=${() => emit(this, 'return-folder', null)}>Back to Explorer</button>
      <button @click=${() => emit(this, 'turn-folder', null)}>${this.across ? 'Vertical' : 'Horizontal'}</button>
      ${this.across && links.length > 1 ? html`<button aria-label="Previous controls" @click=${() => this.step(-1)}>${icon('left', 14)}</button>
        <button aria-label="Next controls" @click=${() => this.step(1)}>${icon('right', 14)}</button>` : nothing}
      <size-grip></size-grip></footer>`
  }
}
customElements.define('folder-panel', FolderPanel)
