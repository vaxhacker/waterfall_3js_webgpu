import { html, LitElement, svg } from 'lit'
import jack from './styles/patch-jack.css'
import cords from './styles/patch-cords.css'

/** A metal socket and the end of an inserted plug. The parent supplies
 * a button for patch points and a plain label for fixed connections. */
export class PatchJack extends LitElement {
  static override styles = jack
  override render() {
    return html`<i></i>`
  }
}
customElements.define('patch-jack', PatchJack)

type Point = readonly [x: number, y: number]
export type Lead = readonly [from: number, to: number, colour: string, drop: number]

/** Slot one item per terminal in order. Coordinates are local CSS pixels.
 * Measure the sockets only on layout changes, never on a modulation tick. */
export class PatchCords extends LitElement {
  static override styles = cords
  static override properties = {
    leads: { attribute: false },
    loose: { attribute: false },
  }
  declare leads: readonly Lead[]
  declare loose?: Point
  private points: Point[] = []

  /** Convert viewport coordinates to this socket board's pixels. A floating
   * window or a scaled app preview can change the size of a CSS pixel. */
  localPoint(x: number, y: number, bounds = this.getBoundingClientRect()): Point {
    return [(x - bounds.left) * this.clientWidth / bounds.width, (y - bounds.top) * this.clientHeight / bounds.height]
  }

  private readonly measure = () => {
    const bounds = this.getBoundingClientRect()
    if (!bounds.width || !bounds.height) return
    this.points = Array.from(this.querySelectorAll('patch-jack'), jack => {
      const rect = jack.getBoundingClientRect()
      return this.localPoint(rect.left + rect.width / 2, rect.top + rect.height / 2, bounds)
    })
    this.requestUpdate()
  }
  private readonly observer = new ResizeObserver(this.measure)
  override connectedCallback() {
    super.connectedCallback()
    this.observer.observe(this)
  }
  override disconnectedCallback() {
    this.observer.disconnect()
    super.disconnectedCallback()
  }
  private cable([from, to, colour, drop]: Lead) {
    const a = this.points[from], b = to < 0 ? this.loose : this.points[to]
    if (!a || !b) return
    const [x, y] = a, [u, v] = b
    const side = y > this.clientHeight / 2 ? -1 : 1
    const end = v > this.clientHeight / 2 ? -1 : 1
    const distance = Math.min(Math.abs(x - u) * .23, 40)
    const offset = Math.sign(x - u) * Math.min(7, distance / 2)
    // Short leads spring out of the strain relief. Longer ones hang
    // asymmetrically under their weight. Cross-row cords run between rows.
    const sag = side === end ? drop : Math.abs(y - v) * .64
    const d = `M${x} ${y} C${x + offset} ${y + side * sag * 1.47} ${u - offset} ${v + end * sag * 1.17} ${u} ${v}`
    const tilt = Math.sign(x - u) * 5
    return svg`<g style=${'--rubber:' + colour}>
      <path class="shadow" d=${d} transform="translate(1.5 4)"/>
      <path class="edge" d=${d}/>
      <path class="jacket" d=${d} transform="translate(0 -.65)"/>
      <path class="shine" d=${d} transform="translate(0 -2)"/>
      ${[[x, y, (side === 1 ? 0 : 180) - tilt], [u, v, (end === 1 ? 0 : 180) + tilt]].map(
        ([cx, cy, angle]) => svg`<path class="boot" transform="translate(${cx} ${cy}) rotate(${angle})" d="M-6 1L-4 14H4L6 1Z"/>
          <path class="ribs" transform="translate(${cx} ${cy}) rotate(${angle})" d="M-5 6H5 M-4.5 9H4.5 M-4 12H4"/>`
      )}
    </g>`
  }
  protected override render() {
    return html`<slot @slotchange=${this.measure}></slot>
      <svg aria-hidden="true">${this.leads?.map(lead => this.cable(lead))}</svg>`
  }
}
customElements.define('patch-cords', PatchCords)
