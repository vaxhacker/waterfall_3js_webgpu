import { html, LitElement, type PropertyValues } from 'lit'
import { isFall, regions, sayFlow, sayLength, subjects, type Entry, type Fall, type Section } from '../../encyclopedia/entry'
import { emit } from '../events'
import type { Fact } from '../reference/fact-table'
import { hotWords, linkedText } from '../reference/linked-text'
import type { OutlineItem } from '../reference/outline-list'
import type { IconName } from '../reference/pixel-icon'
import focus from '../styles/focus.css'
import scroll from '../styles/period-scroll.css'
import styles from '../styles/article-page.css'
import '../reference/fact-table'
import '../reference/media-box'
import '../reference/outline-list'
import '../reference/pixel-icon'
import '../reference/tool-key'

export const subjectIcons = {
  falls: 'falls', water: 'water', rock: 'rock', life: 'life', people: 'people', set: 'scene',
} as const satisfies Record<Entry['subject'], IconName>

/** One article: outline, title, text, the picture column, and what to read
 * next. The page asks its host for titles and never loads anything itself. */
export class ArticlePage extends LitElement {
  static override styles = [focus, scroll, styles]
  static override properties = {
    entry: { attribute: false },
    titleOf: { attribute: false },
    current: { state: true },
  }
  declare entry: Entry
  declare titleOf: (id: string) => string
  declare private current: string

  constructor() {
    super()
    this.titleOf = (id) => id
    this.current = ''
  }
  private get outline(): OutlineItem[] {
    const { entry } = this
    return [
      ...entry.text.map(({ title }, i) => ({ id: `text-${i}`, title, level: 0 })),
      ...(entry.technical ? [{ id: 'technical', title: 'Technical notes', level: 0 }] : []),
      ...(entry.technical ?? []).map(({ title }, i) => ({ id: `technical-${i}`, title, level: 1 })),
      { id: 'see', title: 'See also', level: 0 },
      { id: 'sources', title: 'Sources', level: 0 },
    ]
  }
  protected override willUpdate(changed: PropertyValues) {
    if (changed.has('entry')) this.current = 'text-0'
  }
  protected override updated(changed: PropertyValues) {
    if (changed.has('entry')) this.renderRoot.querySelector('.page')!.scrollTop = 0
  }
  private readonly follow = (target: string) => emit(this, 'visit', target)
  private jump(id: string) {
    const heading = this.renderRoot.querySelector<HTMLElement>(`#${id}`)
    if (!heading) return
    this.current = id
    heading.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
    heading.focus({ preventScroll: true })
  }
  /** Mark the heading the reader has reached. */
  private readonly track = (event: Event) => {
    const page = event.currentTarget as HTMLElement
    const edge = page.getBoundingClientRect().top + 60
    let current = 'text-0'
    for (const heading of page.querySelectorAll<HTMLElement>('h3[id]')) if (heading.getBoundingClientRect().top <= edge) current = heading.id
    if (page.scrollTop + page.clientHeight >= page.scrollHeight - 2) current = 'sources'
    this.current = current
  }
  private section(id: string, { title, text }: Section) {
    return html`<h3 id=${id} tabindex="-1">${title}</h3>
      ${text.map((paragraph) => html`<p>${linkedText(paragraph, this.follow)}</p>`)}`
  }
  protected override render() {
    const { entry } = this
    if (!entry) return html``
    const subject = subjects[entry.subject]
    return html`<outline-list .items=${this.outline} .current=${this.current} @jump=${(e: CustomEvent<string>) => this.jump(e.detail)}></outline-list>
      <div class="page" @scroll=${this.track}>
        <header>
          <pixel-icon .name=${subjectIcons[entry.subject]}></pixel-icon>
          <div><span>${subject.title}</span><h2>${entry.title}</h2></div>
        </header>
        <div class="columns">
          <article>
            <p class="lead">${entry.summary}</p>
            ${entry.text.map((section, i) => this.section(`text-${i}`, section))}
            ${entry.technical ? html`<div class="technical"><h3 id="technical" tabindex="-1">Technical notes</h3>
              ${entry.technical.map((section, i) => this.section(`technical-${i}`, section))}</div>` : ''}
          </article>
          <aside>
            <slot name="media"></slot>
            ${isFall(entry) ? html`<fact-table label="Facts" .facts=${factsOf(entry)}></fact-table>` : ''}
            <section>
              <h3 id="see" tabindex="-1">See also</h3>
              <ul>${entry.see.map((id) => html`<li>${hotWords(this.titleOf(id), id, this.follow, `Opens ${this.titleOf(id)}`)}</li>`)}</ul>
            </section>
          </aside>
        </div>
        <section class="sources">
          <h3 id="sources" tabindex="-1">Sources</h3>
          <ol>${entry.sources.map(({ title, publisher, url }) => html`<li><a href=${url} target="_blank" rel="noreferrer" data-hint="Opens the source in a new tab">${title}</a>. ${publisher}.</li>`)}</ol>
        </section>
      </div>`
  }
}
customElements.define('article-page', ArticlePage)

function factsOf(fall: Fall): Fact[] {
  const { notes = {} } = fall
  const facts: (Fact | undefined)[] = [
    { label: 'Place', value: fall.place, note: regions[fall.region] },
    { label: 'River', value: fall.river },
    fall.height === undefined ? undefined : { label: 'Height', value: sayLength(fall.height), ...(notes.height && { note: notes.height }) },
    fall.drop === undefined ? undefined : { label: 'Longest drop', value: sayLength(fall.drop), ...(notes.drop && { note: notes.drop }) },
    fall.width === undefined ? undefined : { label: 'Width', value: sayLength(fall.width), ...(notes.width && { note: notes.width }) },
    fall.flow === undefined ? undefined : { label: 'Flow', value: sayFlow(fall.flow), ...(notes.flow && { note: notes.flow }) },
    { label: 'Kind', value: fall.kind },
    fall.rock === undefined ? undefined : { label: 'Rock', value: fall.rock },
    fall.names ? { label: 'Names', value: fall.names } : undefined,
  ]
  return facts.filter((fact) => fact !== undefined)
}
