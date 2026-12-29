import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, LitElement, nothing } from 'lit'
import styles from './styles/setting-spotlight.css'

const life = 5200
// Words take longer to read than a ring takes to find.
const reading = 9000
const fade = 400
const gap = 7
const edge = 4

/** The element the composed tree puts around this one. */
const around = (el: Element): Element | null => {
  if (el.assignedSlot) return el.assignedSlot
  if (el.parentElement) return el.parentElement
  const root = el.getRootNode()
  return root instanceof ShadowRoot ? root.host : null
}

/** A ring around any element, to show where a jump went. It sits above the
 * page and follows the element through scrolling, dragging and resizing. It
 * takes no focus or pointer, and leaves by itself after a few seconds or when
 * someone presses a key or a button. */
export class SettingSpotlight extends LitElement {
  static override styles = styles
  static override properties = { note: { attribute: false } }
  /** What to do here, when the control is a way in to the setting. */
  declare note: string
  private control: Element | undefined
  private frame = 0
  private timer: ReturnType<typeof setTimeout> | undefined
  private clips: readonly Element[] = []
  private drawn = ''
  private stopKeys?: () => void

  /** Ring this element. */
  show(control: Element) {
    this.control = control
    const clips: Element[] = []
    for (let el = around(control); el; el = around(el)) {
      // An element without a box of its own clips nothing.
      const { overflow, display } = getComputedStyle(el)
      if (overflow !== 'visible' && display !== 'contents') clips.push(el)
    }
    this.clips = clips
    this.setAttribute('aria-hidden', 'true')
    this.popover = 'manual'
    document.body.append(this)
    this.showPopover()
    this.follow()
    this.timer = setTimeout(this.leave, life - fade)
    window.addEventListener('pointerdown', this.leave, { capture: true, passive: true })
    this.stopKeys = inputDispatcher.register('observe', this.leave)
  }
  say(note: string) {
    if (this.hasAttribute('leaving')) return
    this.note = note
    clearTimeout(this.timer)
    this.timer = setTimeout(this.leave, reading - fade)
  }
  protected override render() {
    return this.note ? html`<span>${this.note}</span>` : nothing
  }
  private readonly leave = () => {
    if (this.hasAttribute('leaving')) return
    this.toggleAttribute('leaving', true)
    clearTimeout(this.timer)
    this.timer = setTimeout(() => this.remove(), fade)
  }
  override disconnectedCallback() {
    super.disconnectedCallback()
    cancelAnimationFrame(this.frame)
    clearTimeout(this.timer)
    window.removeEventListener('pointerdown', this.leave, { capture: true })
    this.stopKeys?.()
    this.control = undefined
    this.clips = []
  }

  private readonly follow = () => {
    const { control } = this
    if (!control?.isConnected) return this.remove()
    this.frame = requestAnimationFrame(this.follow)
    const { left, top, right, bottom } = control.getBoundingClientRect()
    const x = (left + right) / 2
    const y = (top + bottom) / 2
    // A control that scrolled away or folded up has nothing to ring.
    const seen = right > left && bottom > top && this.clips.every((clip) => {
      const box = clip.getBoundingClientRect()
      return x >= box.left && x <= box.right && y >= box.top && y <= box.bottom
    })
    const from = [Math.max(edge, left - gap), Math.max(edge, top - gap)] as const
    const width = Math.min(innerWidth - edge, right + gap) - from[0]
    const height = Math.min(innerHeight - edge, bottom + gap) - from[1]
    const place = seen && width > 0 && height > 0
      ? `translate:${from[0]}px ${from[1]}px;width:${width}px;height:${height}px` : 'visibility:hidden'
    if (place === this.drawn) return
    this.style.cssText = this.drawn = place
    this.toggleAttribute('above', from[1] + height + 90 > innerHeight)
    this.toggleAttribute('leftward', from[0] + 270 > innerWidth)
  }
}
customElements.define('setting-spotlight', SettingSpotlight)

let wanted = false
/** Only a jump from Explorer gets a ring. */
export function ringJump(fromExplorer: boolean) {
  wanted = fromExplorer
}
/** Explorer's own controls are where a jump starts, not where it ends. */
function inExplorer(control: Element): boolean {
  if (control.closest('settings-explorer')) return true
  const root = control.getRootNode()
  return root instanceof ShadowRoot && inExplorer(root.host)
}
/** Move the one ring to this element. */
export function spotlight(control: Element) {
  document.querySelector('setting-spotlight')?.remove()
  if (wanted && !inExplorer(control)) new SettingSpotlight().show(control)
}
/** Put words beside the ring, if there is one. A window may cover the place
 * where the app announces them. */
export function explain(note: string) {
  document.querySelector<SettingSpotlight>('setting-spotlight')?.say(note)
}
