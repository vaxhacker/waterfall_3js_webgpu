import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import type { Origin } from '@waterfallsim/studio/scene/edit-history'

const places: Readonly<Record<string, string>> = {
  'scene-crossfader': 'A/B mix', 'live-math': 'Live math', 'volume-panel': 'Volume',
  'preset-browser': 'Scene library', 'tour-library': 'Tours', 'scene-studio': 'Scene tools', 'scene-sharing': 'Share or open',
  'scene-probe': 'Probe', canvas: 'Waterfall', header: 'Toolbar',
}
function placeOf(path: readonly EventTarget[]) {
  for (const node of path) {
    if (!(node instanceof HTMLElement)) continue
    if (node.localName === 'studio-window') return (node as HTMLElement & { heading?: string }).heading
    // A window has a header and a canvas of its own. Only those of the shell count.
    if ((node.localName === 'canvas' || node.localName === 'header') &&
      (node.getRootNode() as ShadowRoot).host?.localName !== 'cascade-lab') continue
    if (node.classList.contains('dock')) return 'Dock'
    const place = places[node.localName]
    if (place) return place
  }
  return
}
/** What a button says, or what a menu is set to once a choice is made. */
function control(path: readonly EventTarget[]) {
  const node = path.find((el) => el instanceof HTMLButtonElement || el instanceof HTMLSelectElement ||
    (el instanceof HTMLElement && el.getAttribute('role') === 'option'))
  if (!(node instanceof HTMLElement)) return () => undefined
  const words = (text: string | null | undefined) => {
    const line = text?.replace(/\s+/g, ' ').trim()
    return line && line.length <= 60 ? line : undefined
  }
  if (node instanceof HTMLSelectElement) return () => words(node.selectedOptions[0]?.textContent)
  const said = words(node.getAttribute('aria-label')) ?? words(node.textContent)
  return () => said
}

const nudges = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'PageUp', 'PageDown', 'Home', 'End'])

/** How long a press can still be the reason for a change, in milliseconds. */
const memory = 2000

/** Follows presses and keys anywhere in the app, so everything one gesture
 * changes can become one step. It never touches the events. */
export class GestureWatch {
  private readonly pointers = new Set<number>()
  private listeners: AbortController | undefined
  private pending: (() => void) | undefined
  private began = 0
  private from = { x: 0, y: 0 }
  private dragged = false
  private place: string | undefined
  private input: Origin['input']
  private read: () => string | undefined = () => undefined
  private at = 0
  /** Counts what someone did. Arrow keys and the wheel nudge one value, so a
   * run of them counts once. */
  serial = 0
  cancelled = false

  /** Called after release, before the next gesture or by the next frame. */
  constructor(private readonly ended: () => void) {}

  get held() {
    return this.pointers.size > 0
  }
  /** Where a change came from. Empty for one that nobody has just made. */
  get origin(): Origin {
    if (!this.held && performance.now() - this.at > memory) return {}
    const { place, input, dragged } = this
    const said = dragged ? undefined : this.read()
    return {
      ...(place ? { place } : {}),
      ...(said ? { control: said } : {}),
      ...(input ? { input: dragged ? 'Drag' : input } : {}),
      ...(dragged ? { lasted: Math.round(performance.now() - this.began) } : {}),
    }
  }
  /** What comes next has nothing to do with this press. */
  forget() {
    this.cancelled = false
    this.at = -memory
    this.serial++
  }

  connect() {
    this.listeners = new AbortController()
    const quiet = { capture: true, passive: true, signal: this.listeners.signal }
    window.addEventListener('pointerdown', this.down, quiet)
    window.addEventListener('pointermove', this.move, quiet)
    window.addEventListener('pointerup', this.up, quiet)
    window.addEventListener('pointercancel', this.up, quiet)
    inputDispatcher.register('observe', this.key, quiet.signal)
    window.addEventListener('wheel', this.wheel, quiet)
    // Element focus also changes on pointerdown. Only losing the window
    // can end a drag here.
    window.addEventListener('blur', this.blur, { signal: this.listeners.signal })
  }
  disconnect() {
    this.listeners?.abort()
    this.pointers.clear()
  }

  /** Settle a released gesture without ending a press still in progress. */
  flush() {
    this.pending?.()
  }

  private start(event: Event, input: Origin['input'], nudge = false) {
    this.flush()
    this.cancelled = false
    const path = event.composedPath()
    if (!nudge || input !== this.input) this.serial++
    this.place = placeOf(path)
    this.read = control(path)
    this.input = input
    this.dragged = false
    this.began = this.at = performance.now()
  }
  private readonly down = (event: PointerEvent) => {
    // The release of an earlier press never arrived. This one replaces it.
    if (event.isPrimary) this.release()
    if (!this.held) {
      this.start(event, event.pointerType === 'touch' ? 'Tap' : 'Click')
      this.from = { x: event.clientX, y: event.clientY }
    }
    this.pointers.add(event.pointerId)
  }
  private readonly move = (event: PointerEvent) => {
    if (!this.held) return
    if (event.pointerType === 'mouse' && !event.buttons) return this.release()
    if (Math.hypot(event.clientX - this.from.x, event.clientY - this.from.y) > 4) this.dragged = true
  }
  private readonly up = (event: PointerEvent) => {
    if (event.type === 'pointercancel' && this.pointers.has(event.pointerId)) this.cancelled = true
    if (!this.pointers.delete(event.pointerId) || this.held) return
    this.afterRelease()
  }
  private readonly blur = () => {
    if (!this.held) return
    this.cancelled = true
    this.pointers.clear()
    this.afterRelease()
  }
  private afterRelease() {
    this.at = performance.now()
    // Allow a click after release, or a control's rollback on cancel or blur.
    const finish = () => {
      if (this.pending !== finish) return
      this.pending = undefined
      this.ended()
    }
    this.pending = finish
    requestAnimationFrame(finish)
  }
  private readonly release = () => {
    if (!this.held) return
    this.pointers.clear()
    this.at = performance.now()
    this.ended()
  }
  private readonly key = (event: KeyboardEvent) => {
    if (this.held && event.key === 'Escape') this.cancelled = true
    if (this.held || event.ctrlKey || event.metaKey || ['Shift', 'Alt', 'Tab'].includes(event.key)) return
    this.start(event, 'Keyboard', event.repeat || nudges.has(event.key))
    // Any other key on a focused button is a shortcut, not that button.
    if (event.key !== 'Enter' && event.key !== ' ' && event.composedPath()[0] instanceof HTMLButtonElement) {
      this.place = undefined
      this.read = () => undefined
    }
  }
  private readonly wheel = (event: WheelEvent) => {
    if (!this.held) this.start(event, 'Wheel', true)
  }
}
