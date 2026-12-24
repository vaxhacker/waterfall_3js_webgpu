import { LitElement } from 'lit'
import { controlField } from './events'
import type { Field } from './fields'
import { wholeControl } from './reveal'
import styles from './styles/setting-frame.css'

/** The control of a setting in here, however deep. One that is folded away
 * only counts if no other shows. */
function controlOf(field: Field, root: ParentNode): HTMLElement | undefined {
  let folded: HTMLElement | undefined
  for (const el of root.querySelectorAll<HTMLElement>('*')) {
    const own = el instanceof HTMLElement && controlField(el) === field
    const found = own ? el : el.shadowRoot ? controlOf(field, el.shadowRoot) : undefined
    if (!found) continue
    if (found.getClientRects().length) return found.dataset.setting === field ? wholeControl(found, field) : found
    folded ??= found
  }
  return folded
}

/** A box that stays on the control of one setting, to show which one is being
 * described elsewhere. It lies in the positioned element that holds the
 * controls, so it scrolls with them, and takes no room, focus or pointer.
 * A jump ends with a setting-spotlight instead, which leaves by itself. */
export class SettingFrame extends LitElement {
  static override styles = styles
  static override properties = { field: {}, view: { attribute: false } }
  /** The setting to frame, if any. */
  declare field: Field | undefined
  /** What the element around it shows. Another value looks for the control again. */
  declare view: unknown
  private control: HTMLElement | undefined
  private frame = 0
  // Growing lists, folds and columns all change the size of one of the two.
  private readonly sizes = new ResizeObserver(() => this.place())

  override connectedCallback() {
    super.connectedCallback()
    this.setAttribute('aria-hidden', 'true')
    if (this.parentElement) this.sizes.observe(this.parentElement)
  }
  override disconnectedCallback() {
    super.disconnectedCallback()
    cancelAnimationFrame(this.frame)
    this.sizes.disconnect()
    this.control = undefined
  }
  protected override updated() {
    this.watch(undefined)
    // The controls beside it may still be on their way.
    cancelAnimationFrame(this.frame)
    this.frame = requestAnimationFrame(() => this.place())
  }
  private watch(control: HTMLElement | undefined) {
    if (control === this.control) return
    if (this.control) this.sizes.unobserve(this.control)
    this.control = control
    if (control) this.sizes.observe(control)
  }
  private place() {
    const { field, parentElement: area } = this
    if (!area) return
    // A control that was folded away has only now got its size.
    if (!this.hasAttribute('shown') || !this.control?.getClientRects().length) this.watch(field && controlOf(field, area))
    const box = this.control?.getBoundingClientRect()
    this.toggleAttribute('shown', !!box?.width)
    if (!box?.width) return
    const { left, top } = area.getBoundingClientRect()
    Object.assign(this.style, { left: `${box.left - left}px`, top: `${box.top - top}px`, width: `${box.width}px`, height: `${box.height}px` })
  }
}
customElements.define('setting-frame', SettingFrame)
