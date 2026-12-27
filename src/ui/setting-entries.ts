import { html, LitElement, type PropertyDeclarations } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import type { Shortcut } from '../sim/control-folders'
import { GrowingList } from './growing-list'
import type { SettingValue } from './setting-value'
import type { SettingFeed } from './setting-feed'
import { known } from './setting-finder'
import './setting-value'
import styles from './styles/setting-entries.css'

/** A scrollable bank of values in folder order. Long lists grow on demand. */
export class SettingEntries extends LitElement {
  static override properties: PropertyDeclarations = {
    links: { attribute: false }, feed: { attribute: false }, editKey: { attribute: false }, across: { type: Boolean, reflect: true },
  }
  static override styles = styles
  declare links: readonly Shortcut[]
  declare feed: SettingFeed
  declare editKey: SettingValue['editKey']
  declare across: boolean
  private readonly rows = new GrowingList(this)

  protected override render() {
    return html`${repeat(this.rows.visible(this.links), link => link.key, ({ key, alias }) => known(key)
      ? html`<setting-value data-setting=${key} .field=${key} .alias=${alias} .feed=${this.feed}
          .editKey=${this.editKey}></setting-value>`
      : html`<small>${alias || key} · unavailable</small>`)}
      ${this.rows.tail()}`
  }
}
customElements.define('setting-entries', SettingEntries)
