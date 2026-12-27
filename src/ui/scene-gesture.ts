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
    stops: Set<() => void>
    watch: AbortController
  }>()

  private readonly keys = new Map<AbortSignal, { owner?: object | undefined; stop: () => void }>()

  watchKey(signal: AbortSignal, stop: () => void) {
    if (this.keys.has(signal)) return
    this.keys.set(signal, { owner: this.host.scene, stop })
    signal.addEventListener('abort', () => this.keys.delete(signal), { once: true })
  }

  constructor(private readonly host: Host) {
    host.addController(this)
  }

  capture(event: PointerEvent, stop: () => void) {
    const target = event.currentTarget as HTMLElement
    target.setPointerCapture(event.pointerId)
    this.watch(event, stop)
  }

  watch(event: PointerEvent, stop: () => void) {
    const { pointerId } = event
    const target = event.currentTarget as HTMLElement
    const previous = this.active.get(pointerId)
    if (previous?.event === event) {
      previous.stops.add(stop)
      return
    }
    previous?.watch.abort()
    const stops = new Set([stop])
    const finish = () => { for (const release of stops) release() }
    const watch = new AbortController()
    const { signal } = watch
    let stale = false
    let released = false
    let shown = ''
    const clear = () => {
      if (signal.aborted) return
      watch.abort()
      if (this.active.get(pointerId)?.watch === watch) this.active.delete(pointerId)
    }
    const end = (e: PointerEvent) => {
      if (e.pointerId !== pointerId) return
      released = true
      // Firefox may deliver one more input after mouseup.
      if (stale) setTimeout(clear, 0)
      else clear()
    }
    window.addEventListener('pointerup', end, { signal, capture: true })
    window.addEventListener('pointercancel', end, { signal, capture: true })
    window.addEventListener('blur', () => {
      if (!stale) finish()
      clear()
    }, { signal })
    const refresh = () => {
      if (stale && target instanceof HTMLInputElement) shown = target.value
    }
    const retire = () => {
      if (stale || released) return
      stale = true
      finish()
      if (target.hasPointerCapture(pointerId)) target.releasePointerCapture(pointerId)
      if (!(target instanceof HTMLInputElement)) return clear()
      const ignore = (e: Event) => {
        e.stopImmediatePropagation()
        target.value = shown
      }
      target.addEventListener('input', ignore, { signal, capture: true })
      target.addEventListener('change', ignore, { signal, capture: true })
      target.addEventListener('keydown', e => {
        if (released) return clear()
        if (e.key !== 'Escape') return
        e.stopImmediatePropagation()
        e.preventDefault()
      }, { signal, capture: true })
      target.addEventListener('pointerdown', clear, { signal, capture: true })
    }
    this.active.set(pointerId, { event, stops, owner: this.host.scene, watch, stop: retire, refresh })
  }

  hostUpdate() {
    for (const gesture of this.keys.values()) if (gesture.owner !== this.host.scene) gesture.stop()
    for (const gesture of this.active.values()) if (gesture.owner !== this.host.scene) gesture.stop()
  }

  hostUpdated() {
    for (const gesture of this.active.values()) gesture.refresh()
  }

  hostDisconnected() {
    for (const gesture of this.keys.values()) gesture.stop()
    this.keys.clear()
    for (const gesture of this.active.values()) {
      gesture.stop()
      gesture.watch.abort()
    }
    this.active.clear()
  }
}
