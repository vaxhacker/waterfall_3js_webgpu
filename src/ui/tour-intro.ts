import { html, LitElement, nothing, type PropertyValues } from 'lit'
import { holds, maxIntro, places, plainLook, readIntro, sizeNames, styleIds, type Intro, type StyleId } from '../sim/tour-intro'
import type { Tour } from '../sim/tours'
import './choice-list'
import type { Choice } from './choice-list'
import { emit } from './events'
import { foundation } from './foundation'
import { icon } from './icons'
import './title-sample'
import { titleStyles } from './titles/styles'
import styles from './styles/tour-intro.css'

interface Option {
  readonly name: string
  readonly on: boolean
  readonly change: Partial<Intro>
}

/** The title that shows once when a tour starts. Its look folds away.
 *
 * @fires intro-change the new title, or null for none
 * @fires intro-toggle the title to switch on or off
 * @fires intro-typed when the text field is left. Focus that moves on within
 *   this element sends nothing out by itself.
 * @fires show-intro to play the title over the scene that is on
 */
export class TourIntro extends LitElement {
  static override styles = [...foundation, styles]
  static override properties = { tour: { attribute: false }, open: { type: Boolean, reflect: true } }
  declare tour: Tour
  /** Its look is unfolded. */
  declare open: boolean
  /** The look of the last title here. A text that was cleared comes back in it. */
  private look = plainLook

  constructor() {
    super()
    this.open = false
  }
  /** Show now, or the text while there is none to show. */
  override focus(options?: FocusOptions) {
    const preview = this.renderRoot.querySelector<HTMLButtonElement>('.preview')
    const target = preview ?? this.renderRoot.querySelector('input')
    target?.focus(options)
  }
  private get leadIn() {
    return this.tour.intro ?? this.tour.mutedIntro
  }
  protected override willUpdate(changes: PropertyValues<this>) {
    if (!changes.has('tour')) return
    const intro = this.leadIn
    if (intro) this.look = intro
    // Other scenes are another tour, which does not take the look of the last one.
    else if (changes.get('tour')?.cues !== this.tour.cues) this.look = plainLook
  }
  private change(change: Partial<Intro>) {
    const intro: Intro = { text: '', ...this.look, ...change }
    emit(this, 'intro-change', intro.text.trim() ? intro : null)
  }
  private async toggle() {
    const current = this.leadIn
    const title = current ?? readIntro({ ...this.look, text: this.tour.name })
    if (title) emit(this, 'intro-toggle', title)
    if (!current) {
      // The editor supplies the new draft. Select the suggested name for replacement.
      this.requestUpdate()
      await this.updateComplete
      const input = this.renderRoot.querySelector('input')
      input?.focus()
      input?.select()
    }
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
    // As viewers will see it, while the field keeps what is typed.
    const title = this.leadIn
    const intro = readIntro(title)
    const on = !!this.tour.intro
    const hint = on ? 'Switch off to skip the title. Saved and shared copies keep the text and style.'
      : intro ? 'Show this title once at the start of the tour.' : 'Use the tour name as the lead-in, or type your own.'
    const help = this.tour.mutedIntro ? 'Off for playback. Clear the text to remove it from saved and shared copies.'
      : 'Shows once when the tour starts. Clear the text to remove it.'
    return html`<div class="text">
        <button type="button" role="switch" aria-label="Tour lead-in" aria-checked=${on}
          data-tip=${hint} aria-description=${hint} @click=${this.toggle}>
          Lead-in <span aria-hidden="true">${on ? 'On' : 'Off'}</span>
        </button>
        <input type="text" aria-label="Intro text" maxlength=${maxIntro} placeholder="Intro text (optional)" autocomplete="off"
          data-tip=${help} aria-description=${help} .value=${title?.text ?? ''}
          @input=${(e: Event) => this.change({ text: (e.currentTarget as HTMLInputElement).value })}
          @blur=${() => emit(this, 'intro-typed', null)}></div>
      ${intro ? html`<button class="preview" type="button" @click=${() => emit(this, 'show-intro', intro)}>${icon('eye', 15)}Show now</button>
        <details ?open=${this.open} @toggle=${(e: Event) => { this.open = (e.currentTarget as HTMLDetailsElement).open }}>
          <summary aria-label=${`Title style: ${titleStyles[intro.style].name}`}>Style · <strong>${titleStyles[intro.style].name}</strong></summary>
          ${this.open ? this.looks(intro) : nothing}
        </details>` : nothing}`
  }
}
customElements.define('tour-intro', TourIntro)
