import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import type { Bounds } from '@waterfallsim/studio/ui/window-regions'
import { magneticPosition, neighbors } from '@waterfallsim/studio/ui/dock-layout'
import { watchStack } from '@waterfallsim/studio/ui/window-stack'
import { titleStripes } from '@waterfallsim/studio/ui/title-stripes'
import { icon } from '@waterfallsim/studio/ui/icons'
import { html, nothing, type ReactiveController, type ReactiveControllerHost } from 'lit'
import { emit, focusWindow } from '@waterfallsim/studio/ui/events'
import styles from './styles/window-motion.css'

type WindowHost = HTMLElement & ReactiveControllerHost & { folded: boolean }

interface Grab {
  readonly pointer: number
  readonly composite: boolean
  readonly x: number
  readonly y: number
  limits?: { viewWidth: number; viewHeight: number; width: number; height: number }
  neighbors?: ReturnType<typeof neighbors>
  free?: boolean
}

/** Shared title-bar movement. CSS owns the initial position and the restored dock. */
export class WindowMotion implements ReactiveController {
  static readonly styles = styles
  private grab: Grab | undefined
  private slide: { left: number; top: number } | undefined
  private readonly observer = new ResizeObserver(changes => {
    if (this.bounds && changes.some(change => change.target === this.bounds)) this.follow()
    else this.fit()
  })
  private readonly host: WindowHost
  private readonly stripes: ReturnType<typeof titleStripes>

  private panel: HTMLElement | undefined
  private bounds: HTMLElement | undefined
  /** The top to go back to on expanding, while a folded window is held
   * below the Apps button. */
  private held: string | undefined
  private leaveStack: (() => void) | undefined

  constructor(
    host: WindowHost,
    private readonly panelSelector?: string,
  ) {
    this.host = host
    this.stripes = titleStripes(host)
    host.addController(this)
  }

  hostConnected() {
    window.addEventListener('resize', this.follow)
    window.addEventListener('window-floor', this.follow)
    // The windows share the desktop backdrop.
    // A movable part inside another control (the probe) owns no glass.
    if (this.panelSelector) this.hostUpdated()
    else {
      this.leaveStack = watchStack(this.host)
      this.bind(this.host)
    }
  }
  private bind(panel?: HTMLElement) {
    if (panel === this.panel) return
    this.observer.disconnect()
    this.finishDrag()
    this.panel = panel
    // Ordinary fixed windows use the viewport. An embedded desktop can
    // position its windows absolutely inside a local containing block.
    // A pinned probe keeps its own viewport-based positioning contract.
    const parent = this.panelSelector ? null : panel?.offsetParent
    this.bounds = parent instanceof HTMLElement && parent !== document.body && parent !== document.documentElement
      ? parent : undefined
    if (panel) this.observer.observe(panel, { box: 'border-box' })
    if (this.bounds) this.observer.observe(this.bounds)
  }
  private get width() {
    return this.bounds?.clientWidth ?? innerWidth
  }
  /** A desk with a bar along its bottom edge sets --window-floor to the room
   * it takes, and sends window-floor when that changes. */
  private get height() {
    const floor = this.panel && !this.panelSelector
      ? parseFloat(getComputedStyle(this.panel).getPropertyValue('--window-floor')) || 0 : 0
    return (this.bounds?.clientHeight ?? innerHeight) - floor
  }
  /** Translate a viewport measurement once, before calculating a drag
   * offset. Pointer moves can then keep using cached local limits. */
  private local(rect: Bounds) {
    const parent = this.bounds
    if (!parent) return rect
    const frame = parent.getBoundingClientRect()
    const x = frame.left + parent.clientLeft - parent.scrollLeft
    const y = frame.top + parent.clientTop - parent.scrollTop
    return { left: rect.left - x, right: rect.right - x, top: rect.top - y, bottom: rect.bottom - y }
  }
  hostUpdated() {
    if (this.panelSelector)
      this.bind(this.host.shadowRoot?.querySelector<HTMLElement>(this.panelSelector) ?? undefined)
  }
  hostDisconnected() {
    window.removeEventListener('resize', this.follow)
    window.removeEventListener('window-floor', this.follow)
    this.leaveStack?.()
    this.leaveStack = undefined
    this.bind()
  }
  focus() {
    const handle = this.host.shadowRoot?.querySelector<HTMLElement>('.handle')
    if (handle) focusWindow(handle)
  }
  private place(x: number, y: number, grab?: Grab) {
    const host = this.panel
    if (!host) return
    const space = 8
    // Going from docked to floating can change the size. Measure once
    // after that switch, then let resize notifications expire the limits.
    // Reading offsetWidth after every pointer move forces layout between
    // consecutive samples even when the browser hasn't painted yet.
    const limits = grab?.limits ?? {
      viewWidth: this.width, viewHeight: this.height,
      width: host.offsetWidth, height: host.offsetHeight,
    }
    if (grab) grab.limits = limits
    const { viewWidth, viewHeight, width, height } = limits
    const right = viewWidth - width - space, bottom = viewHeight - height - space
    if (grab && !grab.free && !this.panelSelector) {
      // Embedded desktops share the same local origin for snapping and clamping.
      grab.neighbors ??= this.bounds ? neighbors(host).map(box => this.local(box)) : neighbors(host)
      const point = magneticPosition(x, y, width, height, viewWidth, viewHeight, grab.neighbors)
      x = point.x
      y = point.y
    }
    const left = Math.max(space, Math.min(x, right)), top = Math.max(space, Math.min(y, bottom))
    const clear = this.belowApps(left, top)
    const yOnScreen = clear ?? top
    this.held = clear === undefined ? undefined : `${top}px`
    // Keep the drawn surface for the length of the gesture. Moving a
    // fractional layout edge otherwise rasterizes the entire editor again.
    if (grab?.composite) {
      if (!this.slide) {
        host.setAttribute('dragging', '')
        host.style.left = '0px'
        host.style.top = '0px'
      }
      this.slide = { left, top: yOnScreen }
      host.style.transform = `translate(${left}px, ${yOnScreen}px)`
    } else {
      this.commitPosition()
      host.style.left = `${left}px`
      host.style.top = `${yOnScreen}px`
    }
  }
  // Fixed menus use the viewport again as soon as the drag ends.
  private commitPosition() {
    const host = this.panel
    if (!host || !this.slide) return
    host.style.left = `${this.slide.left}px`
    host.style.top = `${this.slide.top}px`
    host.style.removeProperty('transform')
    host.removeAttribute('dragging')
    this.slide = undefined
  }
  /** Where a folded window goes if its title bar would cover the Apps
   * button. An open window may use the whole height of a short screen. */
  private belowApps(left: number, top: number) {
    const host = this.panel
    if (!host || this.panelSelector || !this.host.folded) return
    const root = host.getRootNode()
    const rect = root instanceof ShadowRoot ? root.querySelector('.utilities instrument-menu')?.getBoundingClientRect() : undefined
    if (!rect?.width) return
    const button = this.local(rect)
    if (left >= button.right || left + host.offsetWidth <= button.left) return
    if (top >= button.bottom || top + host.offsetHeight <= button.top) return
    const below = Math.ceil(button.bottom) + 8
    return below + host.offsetHeight <= this.height - 8 ? below : Math.max(8, Math.floor(button.top) - host.offsetHeight - 8)
  }
  /** A docked window that a small screen pushed up comes back down with the room. */
  private readonly follow = () => {
    const host = this.panel
    if (host && !this.panelSelector && !host.hasAttribute('floating')) {
      host.style.removeProperty('top')
      this.held = undefined
    }
    this.fit()
  }
  private readonly fit = () => {
    const host = this.panel
    if (!host) return
    this.commitPosition()
    if (this.grab) {
      delete this.grab.limits
      delete this.grab.neighbors
    }
    if (!host.offsetWidth || !host.offsetHeight) return
    if (this.held !== undefined) {
      host.style.top = this.held
      this.held = undefined
    }
    if (host.hasAttribute('floating')) this.place(host.offsetLeft, host.offsetTop)
    else if (!this.panelSelector) {
      // An automatic dock follows the viewport and CSS breakpoints. Never
      // pin the left edge just because a child changed its content height.
      const ceiling = this.height - host.offsetHeight - 8
      const y = host.offsetTop
      if (y > ceiling) host.style.top = Math.max(8, ceiling) + 'px'
      const clear = this.belowApps(host.offsetLeft, Math.min(y, Math.max(8, ceiling)))
      if (clear !== undefined) {
        this.held = host.style.top
        host.style.top = clear + 'px'
      }
    }
  }
  private readonly dock = () => {
    const host = this.panel
    if (!host) return
    this.finishDrag()
    this.held = undefined
    host.removeAttribute('beside')
    host.style.removeProperty('--beside-room')
    host.style.removeProperty('left')
    host.style.removeProperty('top')
    if (host.hasAttribute('floating')) {
      host.removeAttribute('floating')
      emit(host, 'dock-change', true)
    }
    this.fit()
  }
  /** Inverse of restorePosition, including embedded desks and their transport floor. */
  position() {
    const panel = this.panel
    if (!panel?.hasAttribute('floating')) return
    const { left, top } = this.local(panel.getBoundingClientRect())
    const fraction = (at: number, room: number) => Math.max(0, Math.min(1, at / Math.max(1, room)))
    return { x: fraction(left, this.width - panel.offsetWidth), y: fraction(top, this.height - panel.offsetHeight) }
  }
  restorePosition(x: number, y: number) {
    const panel = this.panel
    if (panel) this.float(x * (this.width - panel.offsetWidth), y * (this.height - panel.offsetHeight))
  }
  private float(x: number, y: number, grab?: Grab) {
    const host = this.panel
    if (!host) return
    const first = !host.hasAttribute('floating')
    if (first) host.setAttribute('floating', '')
    this.place(x, y, grab)
    if (first) emit(host, 'dock-change', false)
  }
  /** Move off another window, to the side with more room. The part of the
   * other window nearest that edge is covered only if both cannot fit. */
  beside(other: DOMRect) {
    const host = this.panel
    const clear = ({ left, top, right, bottom, width }: DOMRect) =>
      !width || left >= other.right || right <= other.left || top >= other.bottom || bottom <= other.top
    if (!host || clear(host.getBoundingClientRect())) return
    // A window that is wider where it stands alone gives that width back.
    const neighbor = this.local(other)
    const gap = 8, right = this.width - neighbor.right
    const after = right >= neighbor.left
    host.style.setProperty('--beside-room', Math.floor(Math.max(right, neighbor.left) - 2 * gap) + 'px')
    host.setAttribute('beside', '')
    const box = host.getBoundingClientRect()
    if (clear(box)) return
    const left = after ? Math.min(neighbor.right + gap, this.width - box.width - gap)
      : Math.max(gap, neighbor.left - box.width - gap)
    this.float(left, this.local(box).top)
  }
  private readonly begin = (event: PointerEvent) => {
    if (this.grab || !this.panel || !event.isPrimary || event.button !== 0) return
    const { left, top } = this.local(this.panel.getBoundingClientRect())
    const element = event.currentTarget as HTMLElement
    element.setPointerCapture(event.pointerId)
    this.grab = {
      pointer: event.pointerId,
      // The probe and any host with its own transform keep layout positioning.
      composite: !this.panelSelector && !this.panel.style.transform && getComputedStyle(this.panel).transform === 'none',
      x: event.clientX - left,
      y: event.clientY - top,
    }
  }
  private finishDrag() {
    this.commitPosition()
    this.grab = undefined
  }
  private readonly end = (event: PointerEvent) => {
    if (this.grab?.pointer === event.pointerId) this.finishDrag()
  }
  private readonly move = (event: PointerEvent) => {
    if (this.grab?.pointer !== event.pointerId) return
    this.grab.free = event.altKey
    this.float(event.clientX - this.grab.x, event.clientY - this.grab.y, this.grab)
  }
  private readonly keys = (event: KeyboardEvent) => {
    if (event.altKey || event.metaKey || event.ctrlKey) return
    const steps: Record<string, [number, number]> = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
    }
    const step = steps[event.key]
    if (!step && event.key !== 'Home') return
    event.preventDefault()
    event.stopPropagation()
    if (!step) return this.dock()
    const px = event.shiftKey ? 48 : 8
    const host = this.panel
    if (!host) return
    const { left, top } = this.local(host.getBoundingClientRect())
    this.float(left + step[0] * px, top + step[1] * px)
  }
  readonly toggle = (event?: MouseEvent) => {
    if (
      event
        ?.composedPath()
        .some((node) => node instanceof HTMLButtonElement || node instanceof HTMLInputElement)
    )
      return
    this.finishDrag()
    this.host.folded = !this.host.folded
  }
  foldControl(label: string, content?: string) {
    const folded = this.host.folded
    return html`<button type="button" class="square" part="window-button fold" aria-label=${(folded ? 'Expand ' : 'Fold ') + label}
       aria-expanded=${!folded} aria-controls=${content ?? nothing}
       aria-description=${folded ? 'Show the controls again.' : 'Hide the controls and keep the title bar in place.'}
       @click=${() => this.toggle()}>${icon(folded ? 'down' : 'minus', 17)}</button>`
  }
  handle(label: string, content: unknown) {
    const hint =
      'Drag or use arrow keys to move. Alt-drag skips snapping. Hold Shift for larger steps. Double-click the title to fold or expand. Home docks the window.'
    return html`<span class="handle" part="handle" ${this.stripes} role="group" aria-label=${'Move ' + label} tabindex="0"
      aria-description=${hint} data-tip=${label + ' · ' + hint} @pointerdown=${this.begin} @pointermove=${this.move}
      @pointerup=${this.end} @pointercancel=${this.end} @lostpointercapture=${this.end}
      @keydown=${inputDispatcher.focused(this.keys)}>
      <span class="grip" part="grip" aria-hidden="true"></span>${content}
    </span>`
  }
}
