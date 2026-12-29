import { LitElement } from 'lit'
import { controlField } from '@waterfallsim/studio/ui/events'
import type { Field } from '@waterfallsim/studio/ui/fields'
import { wholeControl } from '@waterfallsim/studio/ui/reveal'
import styles from './styles/setting-frame.css'

/** How long the size has to rest before a control that is missing is looked for again. */
const pause = 100
/** The outline needs this much room above the first control. */
const edge = 1

/** On show and still for this setting. What is in a closed fold keeps its
 * size, so a size alone says little. */
const shows = (el: HTMLElement | undefined, field: Field): el is HTMLElement =>
  !!el?.isConnected && controlField(el) === field && el.checkVisibility()

/** The first control of a setting that shows in here, however deep. */
function controlOf(field: Field, root: ParentNode): HTMLElement | undefined {
  for (const el of root.querySelectorAll('*')) {
    if (el instanceof HTMLElement && shows(el, field)) return el
    const inside = el.shadowRoot && controlOf(field, el.shadowRoot)
    if (inside) return inside
  }
  return
}

/** A box that stays on the control of one setting, to show which one is being
 * described elsewhere. It lies in the positioned element that holds the
 * controls, so it scrolls with them, and takes no room, focus or pointer.
 * A jump ends with a setting-spotlight instead, which leaves by itself. */
export class SettingFrame extends LitElement {
  static override styles = styles
  static override properties = { field: {}, used: { attribute: false }, view: { attribute: false } }
  /** The setting to frame, if any. */
  declare field: Field | undefined
  /** The control someone used last. A setting can have several in one view. */
  declare used: HTMLElement | undefined
  /** What the element around it shows. Another value looks for the control again. */
  declare view: unknown

  /** The control that was found, and all of it that someone sees. */
  private found: HTMLElement | undefined
  private control: HTMLElement | undefined

  private frame = 0
  private timer: ReturnType<typeof setTimeout> | undefined
  // Growing lists, folds and columns all change the size of one of the two.
  private readonly sizes = new ResizeObserver(() => this.resized())

  override connectedCallback() {
    super.connectedCallback()
    this.setAttribute('aria-hidden', 'true')
    if (this.parentElement) this.sizes.observe(this.parentElement)
  }
  override disconnectedCallback() {
    super.disconnectedCallback()
    cancelAnimationFrame(this.frame)
    clearTimeout(this.timer)
    this.sizes.disconnect()
    this.found = this.control = undefined
  }
  protected override updated() {
    // The controls beside it may still be on their way.
    cancelAnimationFrame(this.frame)
    this.frame = requestAnimationFrame(this.look)
  }

  private resized() {
    const { field } = this
    if (!field) return
    if (shows(this.found, field)) this.place()
    // A control that was on show may just have been drawn anew.
    else if (this.hasAttribute('shown')) this.look()
    else {
      // Looking through a long list is too slow for every step of a drag.
      clearTimeout(this.timer)
      this.timer = setTimeout(this.look, pause)
    }
  }
  /** Find the control: the one in use, the one framed so far, or the first. */
  private readonly look = () => {
    const { field, used, found, parentElement: area } = this
    clearTimeout(this.timer)
    const next = !field || !area ? undefined
      : shows(used, field) ? used
        : shows(found, field) ? found : controlOf(field, area)
    const control = next && field && next.dataset.setting === field ? wholeControl(next, field) : next
    this.found = next
    if (control !== this.control) {
      if (this.control) this.sizes.unobserve(this.control)
      this.control = control
      if (control) this.sizes.observe(control)
    }
    this.place()
  }
  private place() {
    const { control, parentElement: area } = this
    this.toggleAttribute('shown', !!control)
    if (!control || !area) return
    const { left, top } = area.getBoundingClientRect()
    const box = control.getBoundingClientRect()
    const y = Math.max(edge, box.top - top)
    Object.assign(this.style, { left: `${box.left - left}px`, top: `${y}px`, width: `${box.width}px`, height: `${box.bottom - top - y}px` })
  }
}
customElements.define('setting-frame', SettingFrame)
