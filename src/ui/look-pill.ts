import { html, LitElement } from 'lit'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { emit } from '@waterfallsim/studio/ui/events'
import '@waterfallsim/studio/ui/face-picker'
import type { FaceChoice } from '@waterfallsim/studio/ui/face-picker'
import { icon } from '@waterfallsim/studio/ui/icons'
import { matchesRecipe } from '@waterfallsim/studio/ui/preset-picker'
import styles from './styles/look-pill.css'

/** Ready-made looks in one pill: a list with a step back and forth beside it.
 * A look applies at once and can be undone like any other edit.
 * @fires tune
 * @fires recipe-applied with the name */
export class LookPill extends LitElement {
  static override styles = styles
  static override properties = { looks: { attribute: false }, settings: { attribute: false }, label: {} }
  declare looks: Readonly<Record<string, Partial<Settings>>>
  declare settings: Settings
  declare label: string
  /** The last look, to go on from after somebody changed it. */
  private last = -1

  constructor() {
    super()
    this.looks = {}
    this.label = 'Look'
  }
  private apply(index: number) {
    const [name, patch] = Object.entries(this.looks)[index] ?? []
    if (!name || !patch) return
    this.last = index
    emit(this, 'tune', { ...patch })
    emit(this, 'recipe-applied', name)
  }
  protected override render() {
    const names = Object.keys(this.looks), { length } = names, options = names.map((id): FaceChoice => ({ id, label: id }))
    const now = names.findIndex((name) => matchesRecipe(this.settings, this.looks[name]!)), from = now < 0 ? this.last : now
    const step = (way: 1 | -1) => this.apply(from < 0 ? way > 0 ? 0 : length - 1 : (from + way + length) % length)
    return html`<button type="button" aria-label=${`Previous ${this.label.toLowerCase()}`} @click=${() => step(-1)}>${icon('left', 16)}</button>
      <face-picker label=${this.label} placeholder="Your own" .value=${names[now]} .options=${options}
        @choose=${({ detail }: CustomEvent<string>) => this.apply(names.indexOf(detail))}></face-picker>
      <button type="button" aria-label=${`Next ${this.label.toLowerCase()}`} @click=${() => step(1)}>${icon('right', 16)}</button>`
  }
}
customElements.define('look-pill', LookPill)
