import { html, LitElement, nothing, type PropertyDeclarations } from 'lit'
import { channels } from '../../../simulation/modulation/modulation'
import type { Parameter } from '../../../simulation/settings/settings'
import type { Field } from '../fields'
import { foundation } from '../../controls/foundation'
import { icon } from '../../controls/icons'
import { valueText } from './setting-changes'
import type { SettingFeed } from './setting-feed'
import styles from './setting-brief.css'

/** Reads a feed while it is on the page. */
abstract class FeedReader extends LitElement {
  static override properties: PropertyDeclarations = { feed: { attribute: false } }
  static override styles = [...foundation, styles]
  declare feed: SettingFeed
  private stop?: (() => void) | undefined

  /** Look at the feed, and ask for an update only if something shows. */
  protected abstract read(): void
  override connectedCallback() {
    super.connectedCallback()
    this.stop = this.feed.read(() => this.read())
    this.read()
  }
  override disconnectedCallback() {
    this.stop?.()
    super.disconnectedCallback()
  }
}

const sidechain = 16

/** One setting in a line: its value now, and small marks if it was changed,
 * pinned, or is moved by an LFO or the sidechain. It only shows. */
export class SettingBrief extends FeedReader {
  static override properties: PropertyDeclarations = { field: {}, valueless: { type: Boolean }, shown: { state: true } }
  declare field: Field
  /** Leave the value out, for example beside a control that has it. */
  declare valueless: boolean
  declare private shown: string
  private value: unknown
  private text = ''
  private changed = false
  private pinned = false
  private mask = 0

  constructor() {
    super()
    this.valueless = false
    this.shown = ''
  }
  protected read() {
    const { feed, field } = this
    if (!feed.settings || !feed.base) return
    const value = feed.settings[field]
    if (value !== this.value || !this.text) {
      this.value = value
      this.text = valueText(field, value)
    }
    this.changed = feed.changes.has(field)
    this.pinned = feed.pins.includes(field)
    this.mask = feed.base.routes[field as Parameter] ?? 0
    // Most frames move a value by less than the text can show.
    this.shown = `${this.text}|${this.changed}|${this.pinned}|${this.mask}`
  }
  protected override willUpdate() {
    // The same row can be given another setting.
    this.text = ''
    this.read()
  }
  protected override render() {
    const { changed, pinned, mask, text } = this
    const lfos = channels.filter((_, i) => mask & (1 << i))
    const marks = [
      ...(changed ? [['changed', html`<i></i>`] as const] : []),
      ...(pinned ? [['pinned', icon('pin', 11)] as const] : []),
      ...(lfos.length ? [[`moved by LFO ${lfos.join(', ')}`, icon('math', 12)] as const] : []),
      ...(mask & sidechain ? [['moved by the sidechain', icon('sound', 12)] as const] : []),
    ]
    return html`${marks.map(([name, mark]) => html`<span class="mark" role="img" aria-label=${name} title=${name.charAt(0).toUpperCase() + name.slice(1)}>${mark}</span>`)}
      ${this.valueless ? nothing : html`<output aria-live="off">${text}</output>`}`
  }
}
customElements.define('setting-brief', SettingBrief)

/** How many settings changed inside a folder. Nothing if none did. */
export class FolderBrief extends FeedReader {
  static override properties: PropertyDeclarations = { folder: {}, total: { state: true } }
  declare folder: string
  declare private total: number

  protected read() {
    this.total = this.feed.inside.get(this.folder) ?? 0
  }
  protected override willUpdate() {
    this.read()
  }
  protected override render() {
    const { total } = this
    return total ? html`<span class="mark" role="img" aria-label=${`${total} changed`} title=${`${total} changed inside`}><i></i>${total}</span>` : nothing
  }
}
customElements.define('folder-brief', FolderBrief)
