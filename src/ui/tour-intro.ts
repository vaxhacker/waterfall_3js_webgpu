import { html, LitElement, nothing } from 'lit'
import { holds, places, sizeNames, styleIds, type Intro, type StyleId } from '@waterfallsim/studio/scene/tour-intro'
import '@waterfallsim/studio/ui/choice-list'
import type { Choice } from '@waterfallsim/studio/ui/choice-list'
import { emit } from '@waterfallsim/studio/ui/events'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { icon } from '@waterfallsim/studio/ui/icons'
import '@waterfallsim/studio/ui/title-sample'
import { titleStyles } from '@waterfallsim/studio/ui/titles/styles'
import styles from './styles/tour-intro.css'

interface Option {
  readonly name: string
  readonly on: boolean
  readonly change: Partial<Omit<Intro, 'text'>>
}

/** Style and preview for the tour name when Lead-in is on. */
export class TourIntro extends LitElement {
  static override styles = [...foundation, styles]
  static override properties = { intro: { attribute: false }, open: { type: Boolean, reflect: true } }
  declare intro: Intro
  declare open: boolean

  constructor() {
    super()
    this.open = false
  }
  override focus(options?: FocusOptions) {
    this.renderRoot.querySelector<HTMLButtonElement>('.preview')?.focus(options)
  }
  private change(change: Option['change']) {
    emit(this, 'intro-change', { ...this.intro, ...change })
  }
  private pick(label: string, options: readonly Option[]) {
    return html`<label>${label}<select @change=${(e: Event) => {
      const next = options[(e.currentTarget as HTMLSelectElement).selectedIndex]
      if (next) this.change(next.change)
    }}>${options.map(({ name, on }) => html`<option .selected=${on}>${name}</option>`)}</select></label>`
  }
  private looks({ text, style, place, size, hold }: Intro) {
    const choices: Choice[] = styleIds.map(id => ({
      id, label: titleStyles[id].name, help: titleStyles[id].note, art: html`<title-sample .kind=${id} .text=${text}></title-sample>`,
    }))
    return html`<div class="looks">
      <choice-list look="grid" wide label="Style" .choices=${choices} .selected=${style}
        @choose=${(e: CustomEvent<StyleId>) => this.change({ style: e.detail })}></choice-list>
      <div class="fields">
        ${this.pick('Position', [undefined, ...places].map(option =>
          ({ name: option ?? `As designed (${titleStyles[style].home.toLowerCase()})`, on: option === place, change: { place: option } })))}
        ${this.pick('Size', sizeNames.map(option => ({ name: option, on: option === size, change: { size: option } })))}
        ${this.pick('Time', holds.map(option => ({ name: `${option} seconds`, on: option === hold, change: { hold: option } })))}
      </div>
    </div>`
  }
  protected override render() {
    const { intro } = this
    return html`<details ?open=${this.open} @toggle=${(e: Event) => { this.open = (e.currentTarget as HTMLDetailsElement).open }}>
      <summary aria-label=${`Title style: ${titleStyles[intro.style].name}`}>Style<span> · <strong>${titleStyles[intro.style].name}</strong></span></summary>
      ${this.open ? html`
        <button class="preview" type="button" ?disabled=${!intro.text}
          @click=${() => emit(this, 'show-intro', intro)}>${icon('eye', 15)}Show now</button>
        ${this.looks(intro)}` : nothing}
    </details>`
  }
}
customElements.define('tour-intro', TourIntro)
