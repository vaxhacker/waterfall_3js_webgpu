import { html, nothing, type ReactiveController, type ReactiveControllerHost } from 'lit'
import { BackButton } from './back-button'
import { emit } from './events'
import { icon } from './icons'
import { layout } from './layout'
import { SheetStart } from './sheet-start'
import { windowDesk, type Docked } from './window-desk'
import { opensWhole, startsAtPicture, type Place } from './window-places'

type WindowHost = HTMLElement & ReactiveControllerHost & { folded: boolean }

interface Drag {
  readonly pointer: number
  readonly x: number
  readonly y: number
  readonly height: number
  lastY: number
  lastTime: number
  /** Pixels per millisecond, down is positive. */
  speed: number
}

/** A drag shorter than this is a tap, or a hand that trembles. */
const slack = 6
/** A panel comes off its edge after this much. */
const pull = 24
/** Fast enough for the next size, however short the way. */
const flick = .5

/** Holds a window at the edge of a touch screen. `dock` on the element names
 * the place, `tall` a sheet over the whole screen. CSS does the rest. */
export class WindowDock implements ReactiveController, Docked {
  place: Place | undefined
  moving = false
  private drag: Drag | undefined
  private leave: (() => void) | undefined
  private opening: SheetStart | undefined
  private settled = false
  private canUndo = false
  private readonly back = new BackButton(() => emit(this.host, 'dismiss', null))

  constructor(readonly host: WindowHost, private readonly release: () => void) {
    host.addController(this)
  }
  hostConnected() {
    const { parentNode: root } = this.host
    // Not the sample in UI Settings.
    if (!(root instanceof ShadowRoot)) return
    this.settled = false
    this.leave = windowDesk(root).add(this)
    this.host.addEventListener('pointerdown', this.touched, { capture: true })
  }
  hostDisconnected() {
    this.host.removeEventListener('pointerdown', this.touched, { capture: true })
    this.leave?.()
    this.leave = undefined
    this.end()
    this.opening?.stop()
    this.back.stop()
    // It asks for a place again when it comes back.
    this.place = undefined
    this.host.removeAttribute('dock')
  }
  private get desk() {
    return windowDesk(this.host.getRootNode() as ShadowRoot)
  }
  private readonly touched = () => this.desk.use(this)

  /** On a phone. A tablet has panels. */
  get sheet() {
    return this.place === 'sheet' || this.place === 'side'
  }
  get tall() {
    return this.host.hasAttribute('tall')
  }
  private set tall(tall: boolean) {
    if (tall === this.tall) return
    this.host.toggleAttribute('tall', tall)
    this.host.requestUpdate()
  }
  get undoable() {
    return this.canUndo
  }
  set undoable(possible: boolean) {
    if (possible === this.canUndo) return
    this.canUndo = possible
    if (this.sheet) this.host.requestUpdate()
  }
  private get body() {
    return this.host.shadowRoot?.getElementById('content') ?? undefined
  }
  get scrolled() {
    return this.body?.scrollTop ?? 0
  }

  stand(place: Place | undefined, scrolled?: number) {
    const { host, settled } = this
    this.settled = true
    if (place === this.place && (settled || !place)) return
    this.place = place
    if (place) {
      this.release()
      host.setAttribute('dock', place)
    } else host.removeAttribute('dock')
    if (!this.sheet) this.tall = false
    else if (!settled) this.tall = opensWhole(host.id)
    if (this.sheet) this.back.start()
    else this.back.stop()
    host.requestUpdate()
    this.opening?.stop()
    this.opening = undefined
    // Turning the phone leaves the sheet where it was scrolled to.
    if (!this.sheet || settled || (scrolled === undefined && (this.tall || startsAtPicture(host.id)))) return
    void host.updateComplete.then(() => {
      const { body } = this
      if (body && this.sheet && host.isConnected) this.opening = new SheetStart(body, [...host.children], scrolled)
    })
  }

  /** True if the title bar is held here and not by a floating window. */
  begin(event: PointerEvent) {
    if (!event.isPrimary || event.button !== 0) return !!this.place
    this.drag = {
      pointer: event.pointerId, x: event.clientX, y: event.clientY,
      // From here to the bottom of the screen. The title alone stands above the tools.
      height: innerHeight - this.host.getBoundingClientRect().top,
      lastY: event.clientY, lastTime: event.timeStamp, speed: 0,
    }
    if (this.place) (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
    return !!this.place
  }
  /** False once a panel has come off, so the drag goes on as a floating window. */
  move(event: PointerEvent) {
    const { drag } = this
    if (!this.place) return false
    if (drag?.pointer !== event.pointerId) return true
    const dx = event.clientX - drag.x, dy = event.clientY - drag.y
    if (!this.sheet) return Math.hypot(dx, dy) < pull || !this.pullOff()
    if (!this.moving && Math.hypot(dx, dy) < slack) return true
    this.moving = true
    const elapsed = event.timeStamp - drag.lastTime
    if (elapsed > 0) {
      drag.speed = .6 * drag.speed + .4 * (event.clientY - drag.lastY) / elapsed
      drag.lastY = event.clientY
      drag.lastTime = event.timeStamp
    }
    if (this.place !== 'sheet') return true
    const height = drag.height - dy
    if (this.host.folded && height > drag.height + slack) this.host.folded = false
    this.host.style.setProperty('--sheet-drag', Math.round(Math.max(60, height)) + 'px')
    return true
  }
  /** The finger was lifted. */
  drop(event: PointerEvent) {
    const { drag, moving } = this
    if (drag?.pointer !== event.pointerId) return
    const dx = event.clientX - drag.x, dy = event.clientY - drag.y
    this.end()
    if (!this.place && Math.hypot(dx, dy) > pull) this.land(event.clientX)
    if (!this.sheet) return
    if (!moving) this.toggle()
    else if (this.place === 'side') {
      if (Math.abs(dx) > Math.abs(dy)) {
        if (Math.abs(dx) > pull) this.size(dx < 0 ? 'full' : 'half')
      } else if (Math.abs(dy) > pull) this.host.folded = dy < 0
    } else {
      const full = innerHeight, half = Math.min(480, Math.max(320, full / 2))
      const height = drag.height - dy
      // Someone held still before letting go.
      if (event.timeStamp - drag.lastTime > 80) drag.speed = 0
      if (drag.speed > flick) this.size(height > half ? 'half' : 'bar')
      else if (drag.speed < -flick) this.size(height < half ? 'half' : 'full')
      else this.size(height < .55 * half ? 'bar' : height < (half + full) / 2 ? 'half' : 'full')
    }
  }
  end() {
    this.drag = undefined
    this.moving = false
    this.host.style.removeProperty('--sheet-drag')
  }
  private size(size: 'bar' | 'half' | 'full') {
    this.host.folded = size === 'bar'
    if (size !== 'bar') this.tall = size === 'full'
    this.desk.arrange()
  }
  /** Between half and full, or back from the title bar alone. */
  readonly toggle = () => {
    this.size(this.host.folded ? this.tall ? 'full' : 'half' : this.tall ? 'half' : 'full')
  }
  private float() {
    const { host } = this
    this.place = undefined
    host.removeAttribute('dock')
    host.setAttribute('floating', '')
    host.requestUpdate()
    this.desk.arrange()
  }
  private pullOff() {
    const { host, drag } = this
    if (!drag) return false
    const before = host.getBoundingClientRect()
    this.float()
    // The window is as wide as on a desktop now. The finger keeps its place on
    // the title bar, and clear of the buttons at its end.
    const { width } = host.getBoundingClientRect()
    this.grip = { x: (drag.x - before.left) / before.width * width, y: drag.y - before.top }
    return true
  }
  /** Where the finger holds a window that has just come off. */
  grip: { x: number, y: number } | undefined

  /** A floating window was let go. At the edge of a tablet it docks again. */
  private land(x: number) {
    const near = 48
    if (layout() === 'tablet' && (x < near || x > innerWidth - near)) this.desk.dockAt(this, x < near ? 'left' : 'right')
  }

  /** Keys on the title bar. False if they move the window instead. */
  key(event: KeyboardEvent) {
    if (!this.sheet) {
      if (this.place && event.key.startsWith('Arrow')) this.float()
      return false
    }
    const { folded } = this.host, open = this.tall ? 'full' : 'half'
    const sizes: Record<string, 'bar' | 'half' | 'full'> = this.place === 'side'
      ? { ArrowLeft: 'full', ArrowRight: 'half', ArrowUp: 'bar', ArrowDown: open, Home: 'half' }
      : { ArrowUp: folded ? 'half' : 'full', ArrowDown: this.tall && !folded ? 'half' : 'bar', Home: 'half' }
    const size = sizes[event.key]
    if (size) this.size(size)
    else if (event.key === 'Enter' || event.key === ' ') this.toggle()
    else return false
    event.preventDefault()
    event.stopPropagation()
    return true
  }
  get hint() {
    return this.place === 'side' ? 'Tap for the whole screen or half of it. Drag up to leave only the title.'
      : this.place === 'sheet' ? 'Tap for the whole screen or half of it. Drag down to leave only the title.'
      : 'Drag to pull the window off its edge. Drop it at the left or right edge to dock it.'
  }

  /** A sheet covers the row of tools, where Undo is otherwise. */
  controls(label: string) {
    const { host, tall } = this, open = tall && !host.folded
    if (!this.sheet) return nothing
    return html`<button type="button" class="undo" aria-label="Undo" aria-disabled=${!this.canUndo}
        @click=${() => { if (this.canUndo) emit(host, 'undo-edit', null) }}>${icon('undo', 19)}</button>
      <button type="button" class="square" aria-label=${(open ? 'Show the falls above ' : host.folded ? 'Expand ' : 'Whole screen for ') + label}
        aria-expanded=${open} aria-controls="content" @click=${this.toggle}>${icon(open ? 'down' : 'up', 19)}</button>`
  }
  /** Puts a floating window back at the edge of a tablet. */
  dockControl(label: string) {
    if (this.place || !this.host.hasAttribute('floating') || layout() !== 'tablet') return nothing
    return html`<button type="button" class="undo" aria-label="Dock ${label} at the edge" @click=${() => this.desk.dockAt(this)}>${icon('end', 17)}</button>`
  }
}
