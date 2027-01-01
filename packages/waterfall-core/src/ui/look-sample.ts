import { html, LitElement, nothing } from 'lit'
import type { MacroLook } from '@waterfallsim/studio/scene/macro-look'
import { isKnob } from '@waterfallsim/studio/ui/control-face'
import '@waterfallsim/studio/ui/tape-label'
import '@waterfallsim/studio/ui/panel-surface'
import styles from './styles/look-sample.css'

/** Whoever holds the names lists them again each time it draws. A moving fader
 * draws its panel on every frame, so compare the words and not the list. */
export const nameList = {
  attribute: false,
  hasChanged: (now?: readonly string[], before?: readonly string[]) => now?.join('\n') !== before?.join('\n'),
}

/** The width of a whole sample at its natural size, as in look-sample.css. */
export const sampleWidth = 264

/** A small panel made of the same parts as the real one, so it is always a
 * true preview. It can also show only one part on the wallpaper. */
export class LookSample extends LitElement {
  static override styles = styles
  static override properties = {
    look: { attribute: false },
    names: nameList,
    roll: {},
    only: { reflect: true },
  }
  declare look: MacroLook
  /** One name for each group of the panel. */
  declare names: readonly string[]
  declare roll?: string
  declare only?: 'wallpaper' | 'control' | 'label'

  override connectedCallback() {
    super.connectedCallback()
    this.setAttribute('aria-hidden', 'true')
  }
  protected override render() {
    const { look, names, roll = '', only } = this
    const name = (text: string) => look.label === 'Masking tape'
      ? html`<tape-label .text=${text} .seed=${`${roll}/${text}`}></tape-label>` : html`<b class=${look.label}>${text}</b>`
    const control = (at: number) => isKnob(look.control)
      ? html`<control-face .kind=${look.control} .wall=${look.wallpaper} .at=${at}></control-face>` : html`<i style=${`--at:${at}`}></i>`
    return html`<panel-surface .kind=${look.wallpaper} ?bare=${only && only !== 'wallpaper'}>${
      only === 'wallpaper' ? nothing
        : only === 'control' ? control(0.7)
        : only === 'label' ? name(names[0] ?? '')
        : [html`<hr/>`, ...names.map((text, i) => html`<div>${name(text)}${control(i ? 0.32 : 0.7)}</div>`)]
    }</panel-surface>`
  }
}
customElements.define('look-sample', LookSample)
