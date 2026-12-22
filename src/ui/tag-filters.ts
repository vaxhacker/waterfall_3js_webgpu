import { html, LitElement, nothing } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import { emit } from './fields'
import { foundation } from './foundation'
import filterStyles from './styles/tag-filters.css'
import { icon } from './icons'

export interface TagGroup {
  title: string
  options: readonly { key: string; name: string }[]
}

/** Faceted choices for any catalog. A selected option remains removable
 * even when changing the text search drops its result count to zero.
 * `noun` names what is counted. Other buttons can go in the actions slot. */
export class TagFilters extends LitElement {
  static override properties = {
    sections: { attribute: false },
    selected: { attribute: false },
    counts: { attribute: false },
    noun: { attribute: false },
    section: { state: true },
  }
  static override styles = [...foundation, filterStyles]
  declare sections: readonly TagGroup[]
  declare selected: ReadonlySet<string>
  declare counts: ReadonlyMap<string, number>
  declare noun: readonly [one: string, many: string]
  declare section: number
  constructor() {
    super()
    this.sections = []
    this.selected = new Set()
    this.counts = new Map()
    this.noun = ['scene', 'scenes']
    this.section = 0
  }
  private switch(index: number) {
    this.section = index
    this.renderRoot.querySelector('.options')?.scrollTo(0, 0)
  }
  private keys(e: KeyboardEvent) {
    const count = this.sections.length
    if (!count) return
    const next =
      e.key === 'ArrowRight'
        ? (this.section + 1) % count
        : e.key === 'ArrowLeft'
          ? (this.section + count - 1) % count
          : e.key === 'Home'
            ? 0
            : e.key === 'End'
              ? count - 1
              : -1
    if (next < 0) return
    e.preventDefault()
    e.stopPropagation()
    this.switch(next)
    this.renderRoot.querySelectorAll<HTMLButtonElement>('[role=tab]')[next]?.focus()
  }
  protected override render() {
    const row = this.sections[this.section]
    if (!row) return nothing
    return html`
      <div class="head">
        <div role="tablist" aria-label="Filter groups" @keydown=${this.keys}>
          ${repeat(
            this.sections,
            (r) => r.title,
            ({ title, options }, i) => {
              const n = options.reduce((n, o) => n + Number(this.selected.has(o.key)), 0)
              return html`<button role="tab" id=${`tab-${i}`} aria-selected=${i === this.section} tabindex=${i === this.section ? 0 : -1}
              aria-controls="choices" @click=${() => this.switch(i)}>${title}${n ? html`<b>${n}</b>` : nothing}</button>`
            },
          )}
        </div>
        <slot name="actions"></slot>
        <button class="clear" ?disabled=${!this.selected.size} @click=${() => emit(this, 'clear-tags', null)}
          title="Clear these filters and keep your search and category">${icon('close', 13)}Clear</button>
      </div>
      <div class="options" role="tabpanel" id="choices" aria-labelledby=${`tab-${this.section}`}>
        ${repeat(
          row.options,
          (o) => o.key,
          ({ key, name }) => {
            const n = this.counts.get(key) ?? 0
            const chosen = this.selected.has(key)
            return html`<button aria-pressed=${chosen} ?disabled=${!n && !chosen} data-key=${key}
            title=${`${n} ${this.noun[n === 1 ? 0 : 1]} with ${name}${this.sections.length > 1 ? ' and your other groups' : ''}. Choose any in this group.`}
            @click=${() => emit(this, 'toggle-tag', key)}>${name}<small>${n}</small></button>`
          },
        )}
      </div>`
  }
}
customElements.define('tag-filters', TagFilters)
