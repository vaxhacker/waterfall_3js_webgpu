import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, LitElement, nothing } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import { emit } from '@waterfallsim/studio/ui/events'
import { keyStyles } from '@waterfallsim/studio/ui/control-styles'
import { icon } from '@waterfallsim/studio/ui/icons'
import styles from './styles/tag-chips.css'

/** A row of tags. Press one to pick it, or to take it off when `removable`.
 * With `chosen` the tags are switches, and the arrow keys move along them.
 *
 * @fires pick-tag the tag
 * @fires remove-tag the tag, when removable
 */
export class TagChips extends LitElement {
  static override properties = {
    tags: { attribute: false },
    removable: { type: Boolean },
    label: {},
    verb: {},
    chosen: { attribute: false },
    counts: { attribute: false },
    few: { type: Number },
    named: { attribute: false },
    all: { state: true },
    stop: { state: true },
  }
  static override styles = [...keyStyles, styles]
  declare tags: readonly string[]
  declare removable: boolean
  /** Names the group for assistive technology. */
  declare label: string
  /** What picking a tag does, such as “Show settings tagged”. */
  declare verb: string
  /** The tags that are on. */
  declare chosen?: ReadonlySet<string> | undefined
  /** With `chosen`: how much each tag would leave. One that leaves nothing is off. */
  declare counts?: ReadonlyMap<string, number> | undefined
  /** With `chosen`: how many to show before the key for the rest. */
  declare few?: number | undefined
  /** With `chosen`: how a tag is written. */
  declare named?: ((tag: string) => string) | undefined
  declare private all: boolean
  /** The one that Tab reaches. */
  declare private stop: string

  constructor() {
    super()
    this.tags = []
    this.removable = false
    this.label = 'Tags'
    this.verb = 'Choose'
    this.all = false
    this.stop = ''
  }
  private readonly along = (event: KeyboardEvent) => {
    const keys = [...this.renderRoot.querySelectorAll<HTMLButtonElement>('button:enabled')]
    const at = keys.indexOf(event.target as HTMLButtonElement)
    const to = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: keys.length - 1 }[event.key]
    if (to === undefined) return
    event.preventDefault()
    const next = keys[(to + keys.length) % keys.length]
    this.stop = next?.value ?? ''
    next?.focus()
  }
  private switches(chosen: ReadonlySet<string>) {
    const { tags, counts, few = tags.length, named = String } = this
    const useful = (tag: string) => chosen.has(tag) || !counts || !!counts.get(tag)
    const first = tags.filter((tag, i) => i < few || chosen.has(tag))
    const shown = this.all ? tags : first
    const stop = shown.includes(this.stop) && useful(this.stop) ? this.stop : shown.find(useful)
    return html`<div role="toolbar" aria-label=${this.label} @keydown=${inputDispatcher.focused(this.along)}>${repeat(shown, (tag) => tag, (tag) => html`<button
      type="button" part=${chosen.has(tag) ? 'chip chosen' : 'chip'} value=${tag} aria-pressed=${chosen.has(tag)} ?disabled=${!useful(tag)}
      tabindex=${tag === stop ? 0 : -1} @click=${() => { this.stop = tag; emit(this, 'pick-tag', tag) }}><span>${named(tag)}</span></button>`)}${
      first.length < tags.length ? html`<button type="button" part="chip more" class="more" aria-expanded=${this.all} tabindex=${stop ? -1 : 0}
        @click=${() => { this.all = !this.all }}>${this.all ? 'Fewer' : 'More'} ${this.label.toLowerCase()}</button>` : nothing}</div>`
  }
  protected override render() {
    if (!this.tags.length) return nothing
    if (this.chosen) return this.switches(this.chosen)
    const { removable } = this
    return html`<div role="group" aria-label=${this.label}>${repeat(this.tags, (tag) => tag, (tag) => html`<button
      type="button" aria-label=${`${removable ? 'Remove' : this.verb} ${tag}`}
      @click=${() => emit(this, removable ? 'remove-tag' : 'pick-tag', tag)}><span>${tag}</span>${removable ? icon('close', 12) : nothing}</button>`)}</div>`
  }
}
customElements.define('tag-chips', TagChips)
