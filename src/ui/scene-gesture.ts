import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import type { ReactiveController, ReactiveControllerHost } from 'lit'

type Host = ReactiveControllerHost & { scene?: object | undefined }

// Folded windows and tab panels stay connected. Follow only the ancestors
// of an active control, including the slot that actually displays it. An
// X/Y pad and its pointer capture share this one observer until release.
const active = new WeakMap<Element, { stops: Set<() => void>; close(): void }>()
export function retireWhenHidden(target: EventTarget | null, signal: AbortSignal, stop: () => void) {
  if (signal.aborted || typeof MutationObserver === 'undefined' || typeof Element === 'undefined' || !(target instanceof Element)) return
  let watch = active.get(target)
  if (!watch) {
    const stops = new Set<() => void>()
    const retire = () => { for (const end of [...stops]) end() }
    const page = target.ownerDocument
    const visible = () => { if (page.hidden) retire() }
    const changes = new MutationObserver(records => {
      if (records.some(({ target, attributeName }) => {
        const element = target as Element
        if (attributeName === 'aria-disabled') return element.getAttribute(attributeName) === 'true'
        return attributeName === 'open' ? element.localName === 'details' && !element.hasAttribute('open')
          : !!attributeName && element.hasAttribute(attributeName)
      })) retire()
    })
    const attributeFilter = ['hidden', 'inert', 'disabled', 'aria-disabled', 'folded', 'open']
    for (let node: Element | null = target; node;) {
      changes.observe(node, { attributes: true, attributeFilter })
      const root = node.getRootNode()
      node = node.assignedSlot ?? node.parentElement ?? (root instanceof ShadowRoot ? root.host : null)
    }
    page.addEventListener('visibilitychange', visible)
    watch = { stops, close() {
      changes.disconnect()
      page.removeEventListener('visibilitychange', visible)
      active.delete(target)
    } }
    active.set(target, watch)
  }
  const entry = watch
  entry.stops.add(stop)
  signal.addEventListener('abort', () => {
    entry.stops.delete(stop)
    if (!entry.stops.size) entry.close()
  }, { once: true })
}

/** A captured pointer belongs to the loaded scene, even when the editor
 * survives a cut. Finish without rolling its old value into the new scene. */
export class SceneGesture implements ReactiveController {
  private readonly active = new Map<number, {
    owner: object | undefined
    stop: () => void
    refresh: () => void
    event: PointerEvent
    stops: Map<() => void, () => void>
    clear: () => void
  }>()

  private readonly keys = new Map<AbortSignal, { owner?: object | undefined; stop: () => void }>()

  watchKey(signal: AbortSignal, stop: () => void) {
    if (signal.aborted || this.keys.has(signal)) return
    this.keys.set(signal, { owner: this.host.scene, stop })
    signal.addEventListener('abort', () => this.keys.delete(signal), { once: true })
  }

  constructor(private readonly host: Host) {
    host.addController(this)
  }

  /** A window blur can cancel a drag in its own scene. A cut or detach
   * only retires the hand. Using separate window listeners for these two
   * paths makes rollback depend on which listener happened to run first. */
  capture(event: PointerEvent, stop: () => void, onBlur = stop) {
    const target = event.currentTarget as HTMLElement
    target.setPointerCapture(event.pointerId)
    this.watch(event, stop, onBlur)
  }

  watch(event: PointerEvent, stop: () => void, onBlur = stop) {
    const { pointerId } = event
    const target = event.currentTarget as HTMLElement
    const previous = this.active.get(pointerId)
    // Some drawn axes first move well after pointerdown. Add their
    // releases to the original capture instead of losing its cleanup.
    if (previous && (previous.event === event || event.type === 'pointermove')) {
      previous.stops.set(stop, onBlur)
      return
    }
    previous?.clear()
    const owner = this.host.scene
    const stops = new Map([[stop, onBlur]])
    const finish = (blur = false) => {
      for (const [release, cancel] of stops) {
        if (blur && owner === this.host.scene) cancel()
        else release()
      }
    }
    const watch = new AbortController()
    const { signal } = watch
    let stale = false
    let released = false
    const input = target instanceof HTMLInputElement ? target : undefined
    let shown = input?.value ?? ''
    const clear = () => {
      if (signal.aborted) return
      watch.abort()
      if (this.active.get(pointerId)?.clear === clear) this.active.delete(pointerId)
    }
    const end = (e: PointerEvent) => {
      if (e.pointerId !== pointerId || released) return
      released = true
      // A handoff can take place in pointerup itself, before Firefox
      // delivers a last native input. Keep the range until the next task.
      if (input) setTimeout(clear, 0)
      else clear()
    }
    window.addEventListener('pointerup', end, { signal, capture: true })
    window.addEventListener('pointercancel', end, { signal, capture: true })
    window.addEventListener('blur', () => {
      const active = !stale && !released
      clear()
      if (active) finish(true)
    }, { signal })
    const refresh = () => {
      if (stale && input) shown = input.value
    }
    const retire = () => {
      if (stale) return
      stale = true
      if (input) shown = input.value
      if (!released) finish()
      if (target.hasPointerCapture(pointerId)) target.releasePointerCapture(pointerId)
      if (!input) return clear()
      // A background tab can miss pointerup altogether. Keep the last
      // input guard only for this turn in that case.
      if (!released && input.ownerDocument?.hidden) {
        released = true
        setTimeout(clear, 0)
      }
      const ignore = (e: Event) => {
        e.stopImmediatePropagation()
        input.value = shown
      }
      target.addEventListener('input', ignore, { signal, capture: true })
      target.addEventListener('change', ignore, { signal, capture: true })
      target.addEventListener('keydown', inputDispatcher.focused(e => {
        if (released) return clear()
        if (e.key !== 'Escape' && !/^(Arrow|Page|Home$|End$)/.test(e.key)) return
        e.stopImmediatePropagation()
        e.preventDefault()
      }), { signal, capture: true })
      target.addEventListener('pointerdown', e => {
        if (!e.button && !e.ctrlKey) clear()
      }, { signal, capture: true })
    }
    target.addEventListener('lostpointercapture', e => {
      if (e.pointerId !== pointerId || released || stale) return
      finish()
      end(e)
    }, { signal })
    this.active.set(pointerId, { event, stops, owner, clear, stop: retire, refresh })
    retireWhenHidden(target, signal, retire)
  }

  /** A playing tour can carry a pressed range onto the next cue. Leave
   * other pointers, key repeats and the guards on retired inputs alone. */
  follow(pointer: number, visit: object) {
    const gesture = this.active.get(pointer)
    if (gesture) gesture.owner = visit
    return !!gesture
  }

  /** Lit can reuse the same range for a different parameter in this visit. */
  retire() {
    for (const gesture of this.keys.values()) gesture.stop()
    for (const gesture of this.active.values()) gesture.stop()
  }

  hostUpdate() {
    for (const gesture of this.keys.values()) if (gesture.owner !== this.host.scene) gesture.stop()
    for (const gesture of this.active.values()) if (gesture.owner !== this.host.scene) gesture.stop()
  }

  hostUpdated() {
    for (const gesture of this.active.values()) gesture.refresh()
  }

  hostDisconnected() {
    this.retire()
    this.keys.clear()
    for (const gesture of this.active.values()) gesture.clear()
  }
}
