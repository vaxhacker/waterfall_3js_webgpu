import { html, LitElement, type PropertyValues } from 'lit'
import { keyed } from 'lit/directives/keyed.js'
import { isFall, regions, sayFlow, sayLength, subjects, type Entry, type Fall, type Section } from '@waterfallsim/studio/encyclopedia/entry'
import { exampleFor } from '@waterfallsim/studio/encyclopedia/waterfall-example'
import { workedFor } from '@waterfallsim/studio/encyclopedia/worked'
import { emit } from '@waterfallsim/studio/ui/events'
import type { Fact } from '@waterfallsim/studio/ui/reference/fact-table'
import { hotWords, linkedText } from '@waterfallsim/studio/ui/reference/linked-text'
import type { OutlineItem } from '@waterfallsim/studio/ui/reference/outline-list'
import { rememberPlace } from '@waterfallsim/studio/ui/reference/page-frame'
import type { TitleBand } from '@waterfallsim/studio/ui/reference/title-band'
import focus from '../styles/focus.css'
import scroll from '../styles/period-scroll.css'
import styles from '../styles/article-page.css'
import { formulas } from '@waterfallsim/studio/ui/encascada/formulas'
import withoutColumns from '../samples/sunlight-off.webp'
import withColumns from '../samples/sunlight-on.webp'
import '@waterfallsim/studio/ui/reference/fact-table'
import '@waterfallsim/studio/ui/reference/outline-list'
import '@waterfallsim/studio/ui/reference/title-band'
import '@waterfallsim/studio/ui/waterfall-calculator'

/** One article: outline, title, text, the picture column, and what to read
 * next. The page asks its host for titles and never loads anything itself. */
export class ArticlePage extends LitElement {
  static override styles = [focus, scroll, styles]
  static override properties = {
    entry: { attribute: false },
    titleOf: { attribute: false },
    diagram: {},
    current: { state: true },
    calculating: { state: true },
  }
  declare entry: Entry
  declare titleOf: (id: string) => string
  /** Name of the working diagram in the bench slot, if there is one. */
  declare diagram: string
  declare private current: string
  declare private calculating: boolean
  private example: ReturnType<typeof exampleFor>

  constructor() {
    super()
    this.titleOf = (id) => id
    this.current = this.diagram = ''
  }
  private get scroller() { return this.renderRoot.querySelector('.page') }
  get place() { return this.scroller?.scrollTop ?? 0 }
  set place(value) {
    if (this.scroller) this.scroller.scrollTop = value
  }
  override focus() {
    this.renderRoot.querySelector<TitleBand>('title-band')?.focus()
  }
  /** The deeper notes, with a sum worked for this fall where one fits. */
  private get technical(): readonly Section[] {
    const { entry } = this
    const worked = isFall(entry) ? workedFor(entry) : undefined
    return [...(entry.technical ?? []), ...(worked ? [worked] : [])]
  }
  private get outline(): OutlineItem[] {
    const { entry, technical } = this
    return [
      ...(this.diagram ? [{ id: 'diagram', title: 'Working diagram', level: 0 }] : []),
      ...entry.text.map(({ title }, i) => ({ id: `text-${i}`, title, level: 0 })),
      ...(technical.length ? [{ id: 'technical', title: 'Technical notes', level: 0 }] : []),
      ...technical.map(({ title }, i) => ({ id: `technical-${i}`, title, level: 1 })),
      { id: 'see', title: 'See also', level: 0 },
      { id: 'sources', title: 'Sources', level: 0 },
    ]
  }
  protected override willUpdate(changed: PropertyValues) {
    if (changed.has('entry')) {
      this.current = this.diagram ? 'diagram' : 'text-0'
      this.example = exampleFor(this.entry)
      this.calculating = false
    }
  }
  protected override updated(changed: PropertyValues) {
    if (changed.has('entry')) this.place = 0
  }
  private readonly follow = (target: string) => emit(this, 'visit', target)
  private readonly say = (target: string) => {
    const [kind, name] = target.includes(':') ? [target.slice(0, target.indexOf(':')), target.slice(target.indexOf(':') + 1)] : ['', target]
    if (kind === 'scene') return `Shows the scene ${name} in the picture box`
    if (kind === 'app') return 'Opens this app in the simulator'
    if (kind === 'control') return 'Opens this control in the simulator'
    if (kind === 'diagram') return 'Opens the working diagram'
    return `Opens ${this.titleOf(name)}`
  }
  private jump(id: string) {
    const heading = this.renderRoot.querySelector<HTMLElement>(`#${id}`)
    if (!heading) return
    this.current = id
    heading.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
    heading.focus({ preventScroll: true })
  }
  /** Mark the heading the reader has reached. */
  private readonly track = (event: Event) => {
    rememberPlace(event)
    const page = event.currentTarget as HTMLElement
    const edge = page.getBoundingClientRect().top + 60
    let current = this.outline[0]!.id
    for (const heading of page.querySelectorAll<HTMLElement>('h3[id]:not(#see)')) if (heading.getBoundingClientRect().top <= edge) current = heading.id
    if (page.scrollTop + page.clientHeight >= page.scrollHeight - 2) current = 'sources'
    this.current = current
  }
  private section(id: string, { title, text, formula }: Section) {
    return html`<h3 id=${id} tabindex="-1">${title}</h3>
      ${formula ? html`<div class="formula">${formulas[formula]}</div>` : ''}
      ${text.map((paragraph) => html`<p>${linkedText(paragraph, this.follow, this.say)}</p>`)}`
  }
  protected override render() {
    const { entry, technical } = this
    if (!entry) return html``
    return html`<outline-list .items=${this.outline} .current=${this.current} @jump=${(e: CustomEvent<string>) => this.jump(e.detail)}></outline-list>
      <div class="page" @scroll=${this.track}>
        <title-band .kicker=${subjects[entry.subject].title} .heading=${entry.title}></title-band>
        ${this.example ? keyed(entry.id, html`<details class="calculator" @toggle=${(event: Event) => {
          // A queued toggle from the previous article can arrive after navigation.
          if (entry === this.entry && (event.currentTarget as HTMLDetailsElement).open) this.calculating = true
        }}>
          <summary>Waterfall calculator <span>· ${this.example.label}</span></summary>
          ${this.calculating ? html`<waterfall-calculator .initial=${this.example}></waterfall-calculator>` : ''}
        </details>`) : ''}
        ${this.diagram ? html`<section class="bench">
          <p class="lead">${entry.summary}</p>
          <h3 id="diagram" class=${this.diagram === entry.title ? 'sr' : ''} tabindex="-1">${this.diagram}</h3>
          <slot name="bench"></slot>
        </section>` : ''}
        ${entry.id === 'rendering-light' ? html`<figure class="comparison">
          <div>
            <img src=${withoutColumns} alt="Shaded pool in Hidden Sanctuary with pollen and no sun columns" />
            <img src=${withColumns} alt="Same view with bright shafts of sunlight crossing the bank" />
          </div>
          <label>Compare Sun columns at 0% (left) and 200% (right)
            <input type="range" min="0" max="100" value="50" aria-label="Share showing the original scene"
              @input=${(e: Event) => {
                const range = e.currentTarget as HTMLInputElement
                range.closest('figure')?.style.setProperty('--split', range.value + '%')
              }} />
          </label>
        </figure>` : ''}
        <div class="columns">
          <article>
            ${this.diagram ? '' : html`<p class="lead">${entry.summary}</p>`}
            ${entry.text.map((section, i) => this.section(`text-${i}`, section))}
            ${technical.length ? html`<div class="technical"><h3 id="technical" class="part" tabindex="-1">Technical notes</h3>
              ${technical.map((section, i) => this.section(`technical-${i}`, section))}</div>` : ''}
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
          <ol>${entry.sources.map(({ title, publisher, url }) => html`<li><a href=${url} target="_blank" rel="noreferrer" data-tip="Opens the source in a new tab">${title}</a>. ${publisher}.</li>`)}</ol>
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
