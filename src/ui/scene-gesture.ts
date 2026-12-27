import type { ReactiveController, ReactiveControllerHost } from 'lit'

type Host = ReactiveControllerHost & { scene?: object | undefined }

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
      if (!released) finish()
      if (target.hasPointerCapture(pointerId)) target.releasePointerCapture(pointerId)
      if (!input) return clear()
      const ignore = (e: Event) => {
        e.stopImmediatePropagation()
        input.value = shown
      }
      target.addEventListener('input', ignore, { signal, capture: true })
      target.addEventListener('change', ignore, { signal, capture: true })
      target.addEventListener('keydown', e => {
        if (released) return clear()
        if (e.key !== 'Escape' && !/^(Arrow|Page|Home$|End$)/.test(e.key)) return
        e.stopImmediatePropagation()
        e.preventDefault()
      }, { signal, capture: true })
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
