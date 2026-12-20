import { icon } from './icons'
import { html, nothing, type ReactiveController, type ReactiveControllerHost } from 'lit'
import { emit } from './events'
import styles from './styles/window-motion.css'

type WindowHost=HTMLElement & ReactiveControllerHost & {folded: boolean}

interface Grab {
  readonly pointer: number
  readonly x: number
  readonly y: number
}

/** Shared title-bar movement. CSS owns the initial position and the restored dock. */
export class WindowMotion implements ReactiveController {
  static readonly styles = styles
  private grab: Grab | undefined
  private readonly observer = new ResizeObserver(() => this.fit())
  private readonly host: WindowHost

  constructor(host: WindowHost) {
    this.host = host
    host.addController(this)
  }

  hostConnected() {
    window.addEventListener('resize', this.fit)
    this.observer.observe(this.host)
  }
  hostDisconnected() {
    window.removeEventListener('resize', this.fit)
    this.observer.disconnect()
    this.grab = undefined
  }
  focus() {
    this.host.shadowRoot?.querySelector<HTMLElement>('.handle')?.focus({ preventScroll: true })
  }
  private place(x: number, y: number) {
    const host = this.host
    const space = 8
    host.style.left = Math.max(space, Math.min(x, innerWidth - host.offsetWidth - space)) + 'px'
    host.style.top = Math.max(space, Math.min(y, innerHeight - host.offsetHeight - space)) + 'px'
  }
  private readonly fit = () => {
    const host = this.host
    if (!host.offsetWidth || !host.offsetHeight) return
    if (host.hasAttribute('floating')) this.place(host.offsetLeft, host.offsetTop)
    else {
      // An automatic dock follows the viewport and CSS breakpoints. Never
      // pin the left edge just because a child changed its content height.
      const ceiling = innerHeight - host.offsetHeight - 8
      const y = host.offsetTop
      if (y > ceiling) host.style.top = Math.max(8, ceiling) + 'px'
    }
  }
  private readonly dock = () => {
    const host = this.host
    this.grab = undefined
    host.style.removeProperty('left')
    host.style.removeProperty('top')
    if (host.hasAttribute('floating')) {
      host.removeAttribute('floating')
      emit(host, 'dock-change', true)
    }
    this.fit()
  }
  private float(x: number, y: number) {
    const host = this.host
    const first = !host.hasAttribute('floating')
    host.setAttribute('floating', '')
    this.place(x, y)
    if (first) emit(host, 'dock-change', false)
  }
  private readonly begin = (event: PointerEvent) => {
    if (!event.isPrimary || event.button !== 0) return
    const element = event.currentTarget as HTMLElement
    element.setPointerCapture(event.pointerId)
    this.grab = {
      pointer: event.pointerId,
      x: event.clientX - this.host.offsetLeft,
      y: event.clientY - this.host.offsetTop,
    }
  }
  private readonly move = (event: PointerEvent) => {
    if (this.grab?.pointer !== event.pointerId) return
    this.float(event.clientX - this.grab.x, event.clientY - this.grab.y)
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
    const host = this.host
    this.float(host.offsetLeft + step[0] * px, host.offsetTop + step[1] * px)
  }
  readonly toggle = (event?: MouseEvent) => {
    if (event?.composedPath().some((node) => node instanceof HTMLButtonElement || node instanceof HTMLInputElement)) return
    this.grab = undefined
    this.host.folded = !this.host.folded
  }
  foldControl(label:string, content?: string) {
    const folded = this.host.folded
    return html`<button type="button" class="square" aria-label=${(folded ? 'Expand ' : 'Fold ') + label}
       aria-expanded=${!folded} aria-controls=${content ?? nothing}
       aria-description=${folded ? 'Show the controls again.' : 'Hide the controls and keep the title bar in place.'}
       @click=${() => this.toggle()}>${icon(folded ? 'down' : 'minus',17)}</button>`
  }
  handle(label: string, content: unknown) {
    const hint =
      'Drag or use arrow keys to move. Hold Shift for larger steps. Double-click the title to fold or expand. Home docks the window.'
    return html`<span class="handle" role="group" aria-label=${'Move ' + label} tabindex="0"
      aria-description=${hint} data-tip=${hint} @pointerdown=${this.begin} @pointermove=${this.move}
      @lostpointercapture=${() => {
        this.grab = undefined
      }} @keydown=${this.keys}>
      <span class="grip" aria-hidden="true"></span>${content}
    </span>`
  }
}
