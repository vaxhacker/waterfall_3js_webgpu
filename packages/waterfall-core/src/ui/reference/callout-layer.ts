import { html, LitElement, svg } from 'lit'
import { emit } from '@waterfallsim/studio/ui/events'
import focus from '../styles/focus.css'
import styles from '../styles/callout-layer.css'

export interface Callout {
  id: string
  name: string
  /** The part being named, and where its label sits, in plate units. */
  at: readonly [x: number, y: number]
  tag: readonly [x: number, y: number]
}

/** Printed labels with leader lines. Pointing at one or tabbing to it picks
 * it out, and its words go in the caption below. */
export class CalloutLayer extends LitElement {
  static override styles = [focus, styles]
  static override properties = {
    items: { attribute: false },
    chosen: {},
    width: { type: Number },
    height: { type: Number },
  }
  declare items: readonly Callout[]
  declare chosen?: string
  declare width: number
  declare height: number

  constructor() {
    super()
    this.items = []
    this.width = 640
    this.height = 400
  }
  private readonly pick = (event: Event) => {
    const id = (event.currentTarget as HTMLElement).dataset.id!
    if (id !== this.chosen) emit(this, 'callout', id)
  }
  protected override render() {
    const { width, height } = this
    const place = ([x, y]: readonly [number, number]) => `left:${(100 * x) / width}%;top:${(100 * y) / height}%`
    return html`<svg viewBox=${`0 0 ${width} ${height}`} preserveAspectRatio="none" aria-hidden="true">
        ${this.items.map(({ id, at, tag }) => {
          const path = `M${tag[0]} ${tag[1]}L${at[0]} ${at[1]}`
          return svg`<g class=${id === this.chosen ? 'chosen' : ''}><path class="edge" d=${path} /><path d=${path} /></g>`
        })}
      </svg>
      ${this.items.map(({ id, at }) => html`<i class=${id === this.chosen ? 'chosen' : ''} style=${place(at)}></i>`)}
      <ol>
        ${this.items.map(({ id, name, tag }, i) => html`<li style=${place(tag)}>
          <button
            type="button"
            data-id=${id}
            aria-pressed=${id === this.chosen}
            data-tip="Explains this part in the caption"
            @pointerenter=${(e: PointerEvent) => e.pointerType === 'mouse' && this.pick(e)}
            @focus=${this.pick}
            @click=${this.pick}
          ><b>${i + 1}</b><span>${name}</span></button>
        </li>`)}
      </ol>`
  }
}
customElements.define('callout-layer', CalloutLayer)
