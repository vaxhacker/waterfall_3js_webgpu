import { html, LitElement } from 'lit'
import { isFall, sayFlow, sayLength, subjects, type Entry } from '@waterfallsim/studio/encyclopedia/entry'
import { emit } from '@waterfallsim/studio/ui/events'
import type { Fact } from '@waterfallsim/studio/ui/reference/fact-table'
import focus from '../styles/focus.css'
import styles from '../styles/entry-card.css'
import { hotWords } from '@waterfallsim/studio/ui/reference/linked-text'

/** What an article is about, in a few lines, with a direct link on its title. */
export class EntryCard extends LitElement {
  static override styles = [focus, styles]
  static override properties = { entry: { attribute: false }, empty: {}, wide: { type: Boolean, reflect: true } }
  declare entry?: Entry | undefined
  /** Shown while nothing is chosen. */
  declare empty: string
  /** Text beside the facts instead of above them. */
  declare wide: boolean

  constructor() {
    super()
    this.empty = ''
    this.wide = false
  }
  private get facts(): Fact[] {
    const { entry } = this
    if (!entry || !isFall(entry)) return []
    return [
      { label: 'Place', value: entry.place },
      ...(entry.height === undefined ? [] : [{ label: 'Height', value: sayLength(entry.height) }]),
      ...(entry.width === undefined ? [] : [{ label: 'Width', value: sayLength(entry.width) }]),
      ...(entry.flow === undefined ? [] : [{ label: 'Flow', value: sayFlow(entry.flow) }]),
    ]
  }
  protected override render() {
    const { entry } = this
    if (!entry) return html`<p class="empty">${this.empty}</p>`
    return html`<section aria-label=${entry.title} aria-live="polite">
      <div class="head">${hotWords(entry.title, entry.id, (id) => emit(this, 'visit', id), `Open ${entry.title}`)}<small>${subjects[entry.subject].title}</small></div>
      <p>${entry.summary}</p>
      <dl>${this.facts.map(({ label, value }) => html`<div><dt>${label}</dt><dd>${value}</dd></div>`)}</dl>
    </section>`
  }
}
customElements.define('entry-card', EntryCard)
