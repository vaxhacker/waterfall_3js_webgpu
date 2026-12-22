import { html } from 'lit'
import { regions, subjects, type Region, type Subject } from '../../encyclopedia/entry'
import { entries, entryOf } from '../../encyclopedia/index'
import { find, letterOf } from '../../encyclopedia/search'
import { emit } from '../events'
import type { FindList, ListItem } from '../reference/find-list'
import focus from '../styles/focus.css'
import scroll from '../styles/period-scroll.css'
import styles from '../styles/catalog-page.css'
import { BookPage } from './book-page'
import { screens } from './stops'
import { subjectIcons } from './subject-icons'
import './entry-card'
import '../reference/choice-box'
import '../reference/find-list'
import '../reference/group-box'
import '../reference/letter-strip'
import '../reference/option-set'
import '../reference/text-field'
import '../reference/tool-key'

const every = { id: '', label: 'All' }
const subjectChoices = [every, ...Object.entries(subjects).map(([id, { title }]) => ({ id, label: title }))]
const placeChoices = [every, ...Object.entries(regions).map(([id, label]) => ({ id, label }))]
const mediaChoices = [every, { id: 'diagram', label: 'With a diagram' }, { id: 'scene', label: 'With a scene' }]

/** The list of articles. Contents runs from A to Z by subject. Find narrows
 * the same list by typed words, place and picture. */
export class CatalogPage extends BookPage {
  static override styles = [focus, scroll, styles]
  private get found() {
    const { query = '', subject, region, media } = this.stop
    return find(entries, query, { subject: subject || undefined, region: region || undefined, media: media || undefined })
  }
  /** Go straight to the box a reader came here to type in. */
  override focus() {
    const field = this.renderRoot.querySelector<HTMLElement>('text-field')
    if (field && !matchMedia('(pointer: coarse)').matches) field.focus()
    else super.focus()
  }
  private narrow(change: { query?: string; subject?: Subject | ''; region?: Region | ''; media?: 'diagram' | 'scene' | '' }) {
    this.amend({ ...change, chosen: '' })
  }
  /** Arrow keys work the list without leaving the box. */
  private readonly key = (event: KeyboardEvent) => {
    if (event.isComposing || event.defaultPrevented) return
    const list = this.renderRoot.querySelector<FindList>('find-list')
    if (!list) return
    if (event.key === 'Escape') {
      if (this.stop.query) this.narrow({ query: '' })
      else super.focus()
    } else if (event.key === 'ArrowDown') list.step(1)
    else if (event.key === 'ArrowUp') list.step(-1)
    else if (event.key === 'Enter') list.enter()
    else return
    event.preventDefault()
    event.stopPropagation()
  }
  private search() {
    const { query = '', subject = '', region = '', media = '' } = this.stop
    return html`<text-field label="Word or name" hint="Type a fall, a river, a country, a rock or any other word" .value=${query}
        @type=${(e: CustomEvent<string>) => this.narrow({ query: e.detail })} @keydown=${this.key}></text-field>
      <choice-box label="Subject" .options=${subjectChoices} .value=${subject} hint="Keeps one subject" @choose=${(e: CustomEvent<Subject | ''>) => this.narrow({ subject: e.detail })}></choice-box>
      <choice-box label="Place" .options=${placeChoices} .value=${region} hint="Keeps the falls of one part of the world" @choose=${(e: CustomEvent<Region | ''>) => this.narrow({ region: e.detail })}></choice-box>
      <choice-box label="Pictures" .options=${mediaChoices} .value=${media} hint="Keeps articles with a working diagram, or with a scene in the simulator" @choose=${(e: CustomEvent<'diagram' | 'scene' | ''>) => this.narrow({ media: e.detail })}></choice-box>
      <tool-key label="Clear" hint="Empties the box and shows every article" ?disabled=${!(query || subject || region || media)} @click=${() => this.narrow({ query: '', subject: '', region: '', media: '' })}></tool-key>`
  }
  protected override render() {
    const { found, stop } = this
    const chosen = found.find(({ id }) => id === stop.chosen) ?? found[0]
    const searching = stop.screen === 'find'
    const items: ListItem[] = found.map(({ id, title, summary, subject, scenes, diagram }) => ({
      id, title, note: summary, icon: subjectIcons[subject], marks: [...(diagram ? ['diagrams' as const] : []), ...(scenes?.length ? ['scene' as const] : [])],
    }))
    const { title, icon } = screens[searching ? 'find' : 'contents']
    return html`<page-frame .icon=${icon} kicker=${searching ? 'Search the encyclopedia' : 'Every article, from A to Z'} .heading=${title}>
      <div class="page">
        <div class="ask">
          ${searching ? html`<group-box label="Look for">${this.search()}</group-box>` : html`<option-set
            label="Subject" .options=${subjectChoices} .value=${stop.subject ?? ''} @choose=${(e: CustomEvent<Subject | ''>) => this.narrow({ subject: e.detail })}
          ></option-set>`}
          <dl class="legend" aria-label="Marks in the list"><div><dt><pixel-icon name="diagrams"></pixel-icon></dt><dd>Has a working diagram</dd></div><div><dt><pixel-icon name="scene"></pixel-icon></dt><dd>Has a scene in the simulator</dd></div></dl>
        </div>
        <div class="list">
          ${searching ? '' : html`<letter-strip .letters=${new Set(found.map(letterOf))} @letter=${(e: CustomEvent<string>) => this.amend({ chosen: found.find((entry) => letterOf(entry) === e.detail)!.id })}></letter-strip>`}
          <p role="status">${found.length === 1 ? '1 article' : `${found.length} articles`}</p>
          <find-list
            label="Articles" empty="No article matches. Try fewer words, or press Clear." .items=${items} .chosen=${chosen?.id ?? ''}
            @choose=${(e: CustomEvent<string>) => this.amend({ chosen: e.detail })} @open=${(e: CustomEvent<string>) => emit(this, 'visit', e.detail)}
          ></find-list>
        </div>
        <entry-card .entry=${chosen && entryOf(chosen.id)}></entry-card>
      </div>
    </page-frame>`
  }
}
customElements.define('catalog-page', CatalogPage)
