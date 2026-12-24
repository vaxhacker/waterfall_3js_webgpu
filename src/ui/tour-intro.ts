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
 * @fires intro-typed when the text field is left. Focus that moves on within
 *   this element sends nothing out by itself.
 * @fires show-intro to play the title over the scene that is on
 */
export class TourIntro extends LitElement {
  static override styles = [...foundation, styles]
  static override properties = { tour: { attribute: false }, label: {}, open: { type: Boolean, reflect: true } }
  declare tour: Tour
  /** The name of the text field. */
  declare label: string
  /** Its look is unfolded. */
  declare open: boolean
  /** The look of the last title here. A text that was cleared comes back in it. */
  private look = plainLook

  constructor() {
    super()
    this.label = 'Intro text'
    this.open = false
  }
  /** Show now, or the text while there is none to show. */
  override focus(options?: FocusOptions) {
    const { renderRoot } = this;
    (renderRoot.querySelector('button') ?? renderRoot.querySelector('input'))?.focus(options)
  }
  protected override willUpdate(changes: PropertyValues<this>) {
    if (!changes.has('tour')) return
    const { intro, cues } = this.tour
    if (intro) this.look = intro
    // Other scenes are another tour, which does not take the look of the last one.
    else if (changes.get('tour')?.cues !== cues) this.look = plainLook
  }
  private change(change: Partial<Intro>) {
    const intro: Intro = { text: '', ...this.look, ...change }
    emit(this, 'intro-change', intro.text.trim() ? intro : null)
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
    const intro = readIntro(this.tour.intro)
    return html`<label class="text" data-tip="Shows once when the tour starts. Leave it empty for none.">${this.label}
        <input type="text" maxlength=${maxIntro} placeholder="None" autocomplete="off" .value=${this.tour.intro?.text ?? ''}
          @input=${(e: Event) => this.change({ text: (e.currentTarget as HTMLInputElement).value })}
          @blur=${() => emit(this, 'intro-typed', null)}></label>
      ${intro ? html`<button type="button" @click=${() => emit(this, 'show-intro', intro)}>${icon('eye', 15)}Show now</button>
        <details ?open=${this.open} @toggle=${(e: Event) => { this.open = (e.currentTarget as HTMLDetailsElement).open }}>
          <summary aria-label=${`Title style: ${titleStyles[intro.style].name}`}>${titleStyles[intro.style].name}</summary>
          ${this.open ? this.looks(intro) : nothing}
        </details>` : nothing}`
  }
}
customElements.define('tour-intro', TourIntro)
