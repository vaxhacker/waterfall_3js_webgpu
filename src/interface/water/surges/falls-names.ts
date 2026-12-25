import { html, LitElement } from 'lit'
import { emit } from '../../controls/events'
import { heightAt } from './height-scale'
import styles from './falls-names.css'

export interface NamedFall { name: string, height: number }

/** The least room between two names, and beside the chosen one with its bar. */
const gap = 24, wider = 28

/** Names stand at their own height, given from the top down along a scale of
 * so many pixels. Where they would touch they make room. The chosen one only
 * moves when the names above it need all of the scale. */
export function placeNames(places: readonly number[], chosen: number, length: number) {
  const count = places.length, from = chosen < 0 ? count - 1 : chosen
  const least = Math.min(gap, (length + gap / 2) / Math.max(1, count))
  const room = (i: number) => i === chosen || i + 1 === chosen ? Math.min(wider, least * wider / gap) : least
  const at = [...places]
  for (let i = from - 1; i >= 0; i--) at[i] = Math.min(at[i] ?? 0, (at[i + 1] ?? 0) - room(i))
  let edge = 0
  return at.map((place, i) => {
    const top = Math.max(place, edge)
    edge = top + room(i)
    return top
  })
}

/** Real falls by name, beside the scale of heights. One tap makes the falls
 * like that one.
 * @fires choose with the name */
export class FallsNames extends LitElement {
  static override styles = styles
  static override properties = { falls: { attribute: false }, value: {}, room: { state: true } }
  /** The tallest first. */
  declare falls: readonly NamedFall[]
  /** The one that the scene is like now. */
  declare value: string
  /** How long the scale beside it is, in pixels. */
  declare private room: number
  private readonly resize = new ResizeObserver(([entry]) => { if (entry) this.room = entry.contentRect.height })

  constructor() {
    super()
    this.value = ''
    this.room = 400
  }
  override connectedCallback() {
    super.connectedCallback()
    void this.updateComplete.then(() => {
      const list = this.renderRoot.querySelector('div')
      if (list) this.resize.observe(list)
    })
  }
  override disconnectedCallback() {
    this.resize.disconnect()
    super.disconnectedCallback()
  }
  protected override render() {
    const { falls, value, room } = this
    const tops = placeNames(falls.map(({ height }) => room * (1 - heightAt(height))), falls.findIndex(({ name }) => name === value), room)
    // The word fall and what follows a comma are left to the full name.
    return html`<h3>Make it like</h3><div role="group" aria-label="Real falls">${falls.map(({ name, height }, i) => html`<button type="button"
      style="top:${Math.round(tops[i] ?? 0)}px" aria-label=${`${name}, ${Math.round(height)} meters`} aria-pressed=${name === value}
      @click=${() => emit(this, 'choose', name)}>${name.replace(/ Falls?$|,.*/, '')}</button>`)}</div>`
  }
}
customElements.define('falls-names', FallsNames)
