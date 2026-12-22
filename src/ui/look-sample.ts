import { html, LitElement, nothing } from 'lit'
import type { MacroLook } from '../sim/macro-look'
import { controlShape } from './control-face'
import './label-strip'
import './panel-surface'
import styles from './styles/look-sample.css'

/** Whoever holds the names lists them again each time it draws. A moving fader
 * draws its panel on every frame, so compare the words and not the list. */
export const nameList = {
  attribute: false,
  hasChanged: (now?: readonly string[], before?: readonly string[]) => now?.join('\n') !== before?.join('\n'),
}

/** A small panel made of the same parts as the real one, so it is always a
 * true preview. It can also show only one part on the wallpaper. */
/** The width of a whole sample at its natural size, as in look-sample.css. */
export const sampleWidth = 264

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
    const shape = controlShape(look.control)
    const name = (text: string, tone: number) => look.label === 'Plain' ? html`<b>${text}</b>`
      : html`<label-strip .kind=${look.label} .text=${text} .seed=${`${roll}/${text}`} .roll=${roll} .tone=${tone}
          .room=${shape === 'level' ? 178 : 116}></label-strip>`
    const control = (tone: number) => {
      const place = `--at:${tone ? 0.32 : 0.7}`
      return look.control === 'Slider' ? html`<i style=${place}></i>`
        : html`<control-face .kind=${look.control} .tone=${tone} style=${place}></control-face>`
    }
    return html`<panel-surface .kind=${look.wallpaper} ?bare=${only && only !== 'wallpaper'} class=${shape}>${
      only === 'wallpaper' ? nothing
        : only === 'control' ? control(0)
        : only === 'label' ? name(names[0] ?? '', 0)
        : names.map((text, tone) => html`<div>${name(text, tone)}${control(tone)}</div>`)
    }</panel-surface>`
  }
}
customElements.define('look-sample', LookSample)
