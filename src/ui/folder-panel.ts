import { html, nothing, type PropertyValues } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import { macroLabel } from '../sim/macros'
import { isMacro } from '../sim/macro-dials'
import type { Shortcut } from '../sim/control-folders'
import type { Settings } from '../sim/settings'
import { settingLabel } from './catalog'
import { emit } from './events'
import { icon } from './icons'
import { SettingsPanel } from './fields'
import { inactiveSetting } from './setting-availability'
import { known } from './setting-finder'
import { moversOf } from './setting-facts'
import { pathFor } from './paths'
import { moved } from './setting-row'
import './size-grip'
import styles from './styles/folder-panel.css'

/** Existing editors keep their exact value entry, mapping and touch behavior. */
export class FolderPanel extends SettingsPanel {
  static override properties = { base: { attribute: false }, links: { attribute: false }, across: { type: Boolean, reflect: true } }
  static override styles = [...super.styles, styles]
  declare base: Settings
  declare links: readonly Shortcut[]
  declare across: boolean

  protected override shouldUpdate(changed: PropertyValues<this>) {
    const before = changed.get('settings')
    if (this.hasUpdated && changed.size === 1 && before &&
      !this.links.some(({ key }) => known(key) && moved(before, this.settings, key))) return false
    return super.shouldUpdate(changed)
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
    const { base, settings, links } = this
    return html`<div class="bank">
      ${repeat(links, link => link.key, ({ key, alias }) => {
        if (!known(key)) return html`<small>${alias || key} · unavailable</small>`
        const inactive = inactiveSetting(base, key)
        const name = isMacro(key) ? macroLabel(base, key) : settingLabel(key)
        const moves = moversOf(base, key)
        return html`<section><header><span title=${name}>${alias || name}</span>
          ${moves.length ? html`<small title=${moves.map(m => m.name).join(', ')}>∿ ${moves[0]?.name}</small>` : nothing}</header>
          <setting-row .inline=${!inactive} saved .field=${key} .base=${base} .settings=${settings}
            .path=${pathFor(key)} .inactive=${inactive}></setting-row></section>`
      })}
      ${links.length ? nothing : html`<small>Add settings in Explorer to fill this panel.</small>`}
    </div>
    <footer><button @click=${() => emit(this, 'return-folder', null)}>Back to Explorer</button>
      <button @click=${() => emit(this, 'turn-folder', null)}>${this.across ? 'Vertical' : 'Horizontal'}</button>
      ${this.across && links.length > 1 ? html`<button aria-label="Previous controls" @click=${() => this.step(-1)}>${icon('left', 14)}</button>
        <button aria-label="Next controls" @click=${() => this.step(1)}>${icon('right', 14)}</button>` : nothing}
      <size-grip></size-grip></footer>`
  }
}
customElements.define('folder-panel', FolderPanel)
