import type { ReactiveController, ReactiveControllerHost } from 'lit'

type Host = ReactiveControllerHost & { scene?: object | undefined }

/** A captured pointer belongs to the loaded scene, even when the editor
 * survives a cut. Finish without rolling its old value into the new scene. */
export class SceneGesture implements ReactiveController {
  private readonly active = new Map<number, {
    owner: object | undefined
    stop: () => void
    refresh: () => void
    watch: AbortController
  }>()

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
    this.active.get(pointerId)?.watch.abort()
    const watch = new AbortController()
    const { signal } = watch
    let stale = false
    let released = false
    let shown = ''
    const clear = () => {
      if (signal.aborted) return
      watch.abort()
      this.active.delete(pointerId)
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
    window.addEventListener('blur', clear, { signal })
    const refresh = () => {
      if (stale && target instanceof HTMLInputElement) shown = target.value
    }
    const retire = () => {
      if (stale || released) return
      stale = true
      stop()
      if (target.hasPointerCapture(pointerId)) target.releasePointerCapture(pointerId)
      if (!(target instanceof HTMLInputElement)) return clear()
      target.addEventListener('input', e => {
        e.stopImmediatePropagation()
        target.value = shown
      }, { signal, capture: true })
      target.addEventListener('keydown', e => {
        if (released) return clear()
        if (e.key !== 'Escape') return
        e.stopImmediatePropagation()
        e.preventDefault()
      }, { signal, capture: true })
      target.addEventListener('pointerdown', clear, { signal, capture: true })
    }
    this.active.set(pointerId, { owner: this.host.scene, watch, stop: retire, refresh })
  }

  hostUpdate() {
    for (const gesture of this.active.values()) if (gesture.owner !== this.host.scene) gesture.stop()
  }

  hostUpdated() {
    for (const gesture of this.active.values()) gesture.refresh()
  }

  hostDisconnected() {
    for (const gesture of this.active.values()) gesture.watch.abort()
    this.active.clear()
  }
}
