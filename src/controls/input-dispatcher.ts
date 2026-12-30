import type { AppHandlers, FocusedApp, Scope } from '@waterfallsim/studio/controls/app-bindings'
import type { Devices } from '@waterfallsim/studio/controls/devices'
import { claimed, focusedKey, type KeyHandler as Handler } from '@waterfallsim/sdk/input/focus'
import { keySource } from '@waterfallsim/sdk/input/names'

export interface InputHost {
  devices: Devices
  clear: () => void
  blocked: () => boolean
  busy: () => boolean
  advance: (dt: number) => void
  modal: () => boolean
  popup: () => 'help' | 'presets' | 'tours' | null
  copy: () => boolean
  history: (event: KeyboardEvent, target: EventTarget | undefined) => void
  escape: () => void
  help: () => void
  probe: () => { canvas: HTMLElement; panel: Element | null | undefined; key: Handler } | undefined
  cues: () => number | undefined
  hold: () => void
  jump: (index: number) => void
  step: (direction: -1 | 1) => void
  browse: (direction: -1 | 1) => boolean
}

const priority = ['learn', 'drag', 'mapping', 'popover', 'preview'] as const
type Mode = typeof priority[number] | 'observe' | 'release'
type Entry = { mode: Mode; run: Handler }

function editable(field: EventTarget | undefined) {
  return field instanceof HTMLTextAreaElement || field instanceof HTMLElement && field.isContentEditable ||
    field instanceof HTMLInputElement && !['range', 'checkbox', 'radio', 'color', 'button', 'submit'].includes(field.type)
}

const navigation = /^(Arrow|PageUp$|PageDown$|Home$|End$)/
const widget = '[role="slider"], [role="listbox"], [role="tablist"], [role="spinbutton"], [role="tree"], [role="menu"], [role="grid"]'

/** One input boundary per simulator page. Capture is reserved for temporary
 * owners. The native composed path then visits the focused control and its
 * ancestors, innermost first. Only unclaimed presses reach the simulator. */
export class InputDispatcher {
  private readonly entries = new Set<Entry>()
  private readonly apps = new Map<HTMLElement, FocusedApp>()
  private readonly dialogs = new Set<HTMLDialogElement>()
  readonly focused = focusedKey
  private host: InputHost | undefined
  private listening = false
  private clicked: EventTarget | undefined
  private pressTarget: HTMLElement | undefined
  private typing: { field: HTMLElement; at: number } | undefined
  private cancelLearn: (() => void) | undefined

  // App dialogs can be several shadow roots away from the shell. A pad
  // has no event path, and removing a dialog need not fire a close event.
  showModal(dialog: HTMLDialogElement) {
    dialog.showModal()
    this.dialogs.add(dialog)
    this.host?.clear()
  }
  private get appModal() {
    for (const dialog of this.dialogs) if (!dialog.open || !dialog.isConnected) this.dialogs.delete(dialog)
    return this.dialogs.size > 0
  }

  connect(host: InputHost) {
    if (this.host === host) return
    if (this.host) this.disconnect(this.host)
    this.host = host
    this.listen()
    window.addEventListener('pointerdown', this.pointer, true)
    window.addEventListener('blur', this.reset)
    document.addEventListener('visibilitychange', this.reset)
  }
  disconnect(host: InputHost) {
    if (this.host !== host) return
    this.reset()
    host.devices.midi?.disconnect()
    this.host = undefined
    window.removeEventListener('pointerdown', this.pointer, { capture: true })
    window.removeEventListener('blur', this.reset)
    document.removeEventListener('visibilitychange', this.reset)
    this.listen()
  }
  private listen() {
    const active = !!this.host || this.entries.size > 0
    if (this.listening === active) return
    this.listening = active
    if (active) {
      window.addEventListener('keydown', this.capture, true)
      window.addEventListener('keydown', this.bubble)
      window.addEventListener('keyup', this.release, true)
    } else {
      window.removeEventListener('keydown', this.capture, { capture: true })
      window.removeEventListener('keydown', this.bubble)
      window.removeEventListener('keyup', this.release, { capture: true })
    }
  }

  /** Abort with the gesture or view. The most recently entered owner of
   * the same kind gets first refusal, even if an older one is still open. */
  register(mode: Mode, run: Handler, signal?: AbortSignal) {
    const entry = { mode, run }
    const remove = () => {
      signal?.removeEventListener('abort', remove)
      this.entries.delete(entry)
      this.listen()
    }
    if (!signal?.aborted) {
      this.entries.add(entry)
      this.listen()
      signal?.addEventListener('abort', remove, { once: true })
    }
    return remove
  }

  registerApp<S extends Scope>(element: HTMLElement, scope: S, handlers: AppHandlers<S>, enabled = () => true) {
    const app = { scope, handlers, enabled }
    this.apps.set(element, app)
    return () => {
      if (this.apps.get(element) === app) this.apps.delete(element)
    }
  }

  // Follow actual focus through open shadow roots. Only the innermost
  // registered instance may run, even if another instance is visible.
  private focusedApp() {
    if (!this.apps.size) return
    let app: FocusedApp | undefined
    let field = document.activeElement
    while (field) {
      if (field instanceof HTMLElement) {
        if (field.inert || field.hidden || field.matches('dialog[open]')) return
        app = this.apps.get(field) ?? app
      }
      const child = field.shadowRoot?.activeElement
      if (!child) break
      field = child
    }
    if (!field || editable(field) || field instanceof HTMLSelectElement || !app?.enabled()) return
    return app
  }

  /** Editors that contain unhandled keys call this before stopPropagation.
   * All other apps use the window fallback after child controls have run. */
  appKey(e: KeyboardEvent) {
    const host = this.host
    if (!host || claimed(e) || !this.apps.size || this.appModal) return false
    const source = keySource(e)
    if (!source || editable(e.composedPath()[0])) return false
    const app = this.focusedApp()
    if (!app || host.blocked()) return false
    const { devices } = host
    const action = devices.apps.lookup(app.scope, source)
    if (!action || devices.learn || devices.owner && !devices.testing) return false
    e.preventDefault()
    if (devices.testing) devices.press(e)
    else if (!e.repeat) app.handlers[action]?.()
    return true
  }

  learn(devices: Devices, visible: () => boolean, capture: (source: string) => void, cancel: () => void, signal: AbortSignal, port?: number) {
    this.cancelLearn?.()
    this.cancelLearn = cancel
    devices.clear()
    devices.learnPort = port
    devices.learn = capture
    let loneShift = false
    signal.addEventListener('abort', () => {
      if (this.cancelLearn === cancel) this.cancelLearn = undefined
      if (devices.learn === capture) {
        devices.learnPort = undefined
        devices.learn = undefined
        devices.clear()
      }
    }, { once: true })
    // A chord still consumes Shift when the second key belongs to an IME
    // or cannot be assigned. Observe it before claimed keys are filtered.
    this.register('observe', e => {
      if (e.key !== 'Shift') loneShift = false
    }, signal)
    this.register('learn', e => {
      const [field] = e.composedPath()
      if (!visible() || e.key === 'Tab' || editable(field) || field instanceof HTMLInputElement ||
          field instanceof HTMLSelectElement) return cancel()
      if (e.ctrlKey || e.metaKey || e.altKey) return
      e.preventDefault()
      e.stopImmediatePropagation()
      if (e.key === 'Escape') return cancel()
      const id = keySource(e)
      if (!id || e.repeat) return
      if (id === 'key:shift') loneShift = true
      else capture(id)
    }, signal)
    this.register('release', e => {
      if (loneShift && e.key === 'Shift' && visible()) capture('key:shift')
    }, signal)
  }

  private readonly reset = () => {
    this.leaveTarget()
    this.clicked = this.typing = undefined
    this.cancelLearn?.()
    this.host?.clear()
  }
  private readonly pointer = (e: PointerEvent) => {
    const path = e.composedPath()
    this.clicked = path.find(node => node instanceof HTMLButtonElement)
    if (e.isPrimary && !e.button && this.typing && !path.includes(this.typing.field)) this.typing = undefined
  }
  // A focus change inside one shadow root never reaches window. Watch the
  // actual key target so a held key cannot keep steering another editor.
  private readonly leaveTarget = () => {
    if (!this.pressTarget) return
    this.pressTarget.removeEventListener('blur', this.leaveTarget)
    this.pressTarget = undefined
    this.host?.devices.releaseKeys()
    this.host?.devices.owner?.controls.device.releaseKeys()
  }
  private readonly capture = (e: KeyboardEvent) => {
    if (e.key === 'Tab') this.clicked = undefined
    const entries = [...this.entries].reverse()
    for (const entry of entries) if (entry.mode === 'observe') entry.run(e)
    if (claimed(e)) return
    for (const mode of priority) for (const entry of entries) {
      if (entry.mode !== mode || !this.entries.has(entry)) continue
      entry.run(e)
      if (claimed(e)) return
    }
  }

  private readonly release = (e: KeyboardEvent) => {
    // Focus or even the owner may have changed since the press.
    this.host?.devices.release(e)
    this.host?.devices.owner?.controls.device.release(e)
    for (const entry of [...this.entries]) if (entry.mode === 'release' && this.entries.has(entry)) entry.run(e)
  }
  private readonly bubble = (e: KeyboardEvent) => {
    if (this.host) this.dispatch(this.host, e)
  }

  private interrupted(e: KeyboardEvent, field: EventTarget | undefined) {
    if (field instanceof HTMLTextAreaElement || field instanceof HTMLInputElement && ['text', 'search'].includes(field.type)) {
      this.typing = field instanceof HTMLInputElement && e.key === 'Enter' ? undefined : { field, at: e.timeStamp }
    } else if (this.typing?.field.isConnected) this.typing = undefined
    else if (this.typing && e.timeStamp - this.typing.at < 1000 && e.key.length === 1) {
      // A tour can remove the field in the middle of a word.
      this.typing.at = e.timeStamp
      return true
    }
    return false
  }

  dispatch(host: InputHost, e: KeyboardEvent) {
    if (claimed(e) || e.altKey || host.modal() || this.appModal) return
    const path = e.composedPath()
    const field = path.find(node => node instanceof HTMLSelectElement) ?? path[0]
    const key = e.key
    const popup = host.popup()
    if (this.interrupted(e, field) || editable(field) && !(popup && key === 'Escape')) return
    const input = field instanceof HTMLInputElement
    const select = field instanceof HTMLSelectElement
    if (e.ctrlKey || e.metaKey) {
      // A native dialog can be nested inside an extension the shell cannot see.
      if (path.some(node => node instanceof HTMLElement && node.matches('dialog[open], [inert]'))) return
      if (!popup && !select && key.toLowerCase() === 'c' && !e.shiftKey &&
          (!input || field.type === 'range') && document.getSelection()?.isCollapsed !== false) {
        if (e.repeat || host.copy()) e.preventDefault()
      } else if (!popup && (/^z$/i.test(key) || !e.shiftKey && /^y$/i.test(key))) host.history(e, field)
      return
    }
    if (popup) {
      if (key === 'Escape' && !select) {
        e.preventDefault()
        // Explicitly leaving a search is not an interruption mid-word.
        this.typing = undefined
        if (!e.repeat) host.escape()
      } else if (popup === 'help' && key === '?') e.preventDefault()
      return
    }
    const probe = host.probe()
    if (select) {
      if (key === 'Escape' && probe?.panel && path.includes(probe.panel) && !field.matches(':open')) {
        e.preventDefault()
        if (!e.repeat) host.escape()
      }
      return
    }
    if (path.some(node => node instanceof HTMLElement && node.matches('scene-studio, clip-recorder, instant-replay, dialog[open], [inert]'))) return
    if (input && (field.type !== 'range' || navigation.test(key))) return
    if (key === ' ' && field instanceof HTMLButtonElement && field !== this.clicked) return
    const inWidget = path.some(node => node instanceof HTMLElement && node.matches(widget))
    if (inWidget && navigation.test(key)) return

    const { devices } = host
    if (devices.learn) return
    if (field instanceof HTMLElement && this.pressTarget !== field) {
      this.leaveTarget()
      this.pressTarget = field
      field.addEventListener('blur', this.leaveTarget)
    }
    if (devices.testing && keySource(e)) {
      if (!input && !(key === ' ' && field instanceof HTMLButtonElement)) {
        devices.press(e)
        e.preventDefault()
      }
      return
    }
    const owner = devices.owner
    // Range navigation stayed with the slider above. Other pilot keys
    // still belong to the flight, including while testing its controls.
    if (owner && !devices.testing && !host.blocked() && owner.key(e)) {
      e.preventDefault()
      return
    }
    if (!owner && this.appKey(e)) return
    if (probe && field === probe.canvas) {
      probe.key(e)
      if (claimed(e)) return
      if (key.startsWith('Arrow') || key === 'Home') {
        e.preventDefault()
        return
      }
    }
    if (key === 'Escape' || key === '?') {
      e.preventDefault()
      if (!e.repeat) {
        if (key === 'Escape') host.escape()
        else host.help()
      }
      return
    }
    const local = input || inWidget || path.some(node => node instanceof HTMLElement && node.matches('studio-window, scene-probe'))
    const arrow = key.startsWith('Arrow')
    if (local && arrow) return
    const count = host.cues()
    if (!local && count !== undefined && !devices.testing) {
      const direction = key === 'ArrowLeft' || key === 'PageUp' ? -1 : key === 'ArrowRight' || key === 'PageDown' ? 1 : 0
      if (direction || key === 'Home' || key === 'End' || key.toLowerCase() === 't') {
        e.preventDefault()
        if (!e.repeat) {
          if (direction) host.step(direction)
          else if (key === 'Home' || key === 'End') host.jump(key === 'Home' ? 0 : count - 1)
          else host.hold()
        }
        return
      }
    }
    if (devices.press(e)) e.preventDefault()
    else if (count === undefined && (key === 'ArrowLeft' || key === 'ArrowRight') &&
      (e.repeat || host.browse(key === 'ArrowLeft' ? -1 : 1))) e.preventDefault()
  }

  /** Read the pad once per frame through the active adapter. The other
   * monitor can display those readings but cannot fire its bindings. */
  frame(host: InputHost, dt: number) {
    const { devices } = host
    const mode = devices.owner
    const exclusive = mode && !devices.testing && !devices.learn
    if (this.appModal || mode && host.blocked()) return host.clear()
    const owner = exclusive ? mode.controls.device : devices
    const pads = devices.enabled ? owner.gamepads() : undefined
    if (!mode && !devices.midi?.waiting && !devices.busy && !host.busy() && !devices.hasPad && !pads?.some(Boolean)) return
    if (!mode && host.blocked()) return host.clear()
    if (exclusive) {
      devices.midi?.clear()
      devices.syncOutputs(pads ?? [])
      return mode.update(dt, pads ?? [], devices.enabled, devices.deadZone)
    }
    mode?.suspend()
    const app = !devices.testing && !devices.learn && devices.apps.hasPad() && this.focusedApp()
    const focus = app && devices.apps.hasPad(app.scope) ? app : undefined
    if (pads) devices.poll(pads, focus)
    // Without a pad poll, a held MIDI note still has to notice a focus change.
    if (devices.midi && (!pads || devices.midi.waiting)) devices.pollMidi(focus)
    host.advance(dt)
  }
}

export const inputDispatcher = new InputDispatcher()

/** Connect a standalone keyboard/controller host to the same dispatch,
 * release, focus, Learn and Test path used by WaterfallSim. One per page. */
export function connectControllers(devices: Devices, options: Partial<Pick<InputHost,
  'blocked' | 'modal' | 'popup' | 'history' | 'escape' | 'help'>> = {}) {
  if (!devices.host) throw Error('Use a Devices instance with a controller host')
  const noop = () => {}
  const host: InputHost = {
    devices, clear: () => devices.clear(),
    blocked: () => document.hidden || !document.hasFocus(), busy: () => devices.controllerBusy,
    advance: dt => devices.advanceHost(dt), modal: () => false, popup: () => null,
    copy: () => false, history: noop, escape: noop, help: noop, probe: () => undefined,
    cues: () => undefined, hold: noop, jump: noop, step: noop, browse: () => false, ...options,
  }
  let last = performance.now()
  let frame = 0
  const tick = (now: number) => {
    frame = requestAnimationFrame(tick)
    const dt = Math.max(0, Math.min(.1, (now - last) / 1000))
    last = now
    inputDispatcher.frame(host, dt)
  }
  inputDispatcher.connect(host)
  frame = requestAnimationFrame(tick)
  return () => {
    cancelAnimationFrame(frame)
    inputDispatcher.disconnect(host)
    devices.ports.sync([])
    void devices.triggers.disconnect()
  }
}
