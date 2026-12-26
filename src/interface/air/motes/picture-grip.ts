import { html, LitElement, svg } from 'lit'
import { brassDefs, dot, glowDefs, line, times } from './brass-art'
import { emit } from '../../controls/events'
import { PressDrag } from '../../controls/press-drag'
import focus from '../../controls/focus.css'
import styles from './picture-grip.css'

/** Client pixels. */
export interface GripPlace { readonly x: number; readonly y: number }

/** A jewelled handle to lay over a picture. It only reports: `grip-grab` and
 * `grip-move` carry the pointer, `grip-end` closes the drag, `grip-cancel`
 * asks for the start back, `grip-step` carries arrow keys as -1, 0 or 1 to
 * the right and up, and `grip-tap` is a press without travel. Its owner
 * decides what a place on the picture means. */
export class PictureGrip extends LitElement {
  static override properties = {
    label: {}, text: {}, hue: {}, ways: { reflect: true }, asleep: { type: Boolean, reflect: true }, large: { type: Boolean, reflect: true },
  }
  static override styles = [focus, styles]
  declare label: string
  /** The values in hand, for a screen reader. */
  declare text: string
  declare hue: string
  /** `all` moves over the picture, `side` is a smaller one for a width. */
  declare ways: 'all' | 'side'
  declare asleep: boolean
  declare large: boolean

  constructor() {
    super()
    this.label = this.text = ''
    this.hue = '#c294ff'
    this.ways = 'all'
    this.asleep = this.large = false
  }
  private readonly drag = new PressDrag()
  private readonly press = () => { emit(this, 'grip-tap', undefined) }
  private readonly start = (event: PointerEvent) => {
    const { clientX: x, clientY: y } = event
    this.drag.start(event, {
      press: this.press,
      begin: () => emit<GripPlace>(this, 'grip-grab', { x, y }),
      move: (across, down) => emit<GripPlace>(this, 'grip-move', { x: x + across, y: y + down }),
      undo: () => emit(this, 'grip-cancel', undefined),
      end: () => emit(this, 'grip-end', undefined),
    })
  }
  private readonly keyPress = (event: MouseEvent) => { if (!event.detail) this.press() }
  private readonly keys = (event: KeyboardEvent) => {
    if (this.drag.escape(event)) return
    const x = Number(event.key === 'ArrowRight') - Number(event.key === 'ArrowLeft'), y = Number(event.key === 'ArrowUp') - Number(event.key === 'ArrowDown')
    if (!x && !y) return
    event.preventDefault()
    const by = event.shiftKey ? 10 : 1
    emit<GripPlace>(this, 'grip-step', { x: x * by, y: y * by })
  }
  override focus() {
    this.renderRoot.querySelector('button')?.focus({ preventScroll: true })
  }
  protected override render() {
    const { drag } = this, side = this.ways === 'side', r = side ? 9.6 : this.large ? 15.8 : 12.8
    return html`<button type="button" aria-label=${this.label} aria-describedby="how"
      @pointerdown=${this.start} @pointermove=${drag.move} @pointerup=${drag.end} @pointercancel=${drag.cancel}
      @click=${this.keyPress} @keydown=${this.keys}>
      <svg aria-hidden="true" viewBox="-21 -21 42 42"><defs>${brassDefs}${glowDefs(this.hue)}
        <radialGradient id="enamel" cx=".38" cy=".24" r=".78"><stop stop-color="#fff4eb"/><stop offset=".38" stop-color=${this.hue}/>
          <stop offset=".8" stop-color=${this.hue} stop-opacity=".27"/><stop offset="1" stop-color=${this.hue}/></radialGradient></defs>
        ${dot(0, 0.5, r + 1.5, '#0e0a15d8', '#fce4ba96', 0.7)}${dot(0, 0, r, 'url(#rim)', '#fff2ce', 0.9)}${dot(0, 0, r - 2, '#10091b')}
        ${dot(0, 0, r - 3, side ? 'url(#ivory)' : 'url(#enamel)')}
        ${side ? line('M-5 0H5M-2-3L-5 0l3 3M2-3L5 0 2 3', '#251128', 1.35)
          : svg`<g class="arrows">${times(4, i => line('M0-2.7V-8M-2.7-5.5L0-8l2.7 2.5', '#fff6e6', 1.45, `rotate(${i * 90})`))}</g>`}</svg>
    </button><span id="how" hidden>${this.text} Drag it, or use the arrow keys. Hold Shift to drag finely.</span>`
  }
}
customElements.define('picture-grip', PictureGrip)
