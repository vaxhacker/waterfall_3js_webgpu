// Ring positions choose a mode. With a soft key held, changes stay on the
// display until release. The original pad jumps at the top of the circle.
type Drag = { angle?: number; held?: Hold }
type Hold = { pointer: number; key: number; delta: number }
type Gesture = { hold?: Hold; pointers: Map<number, Drag> }
const gestures = new WeakMap<object, Gesture>()

export function releaseWheel(panel: object) {
  gestures.delete(panel)
}

export function wheel(
  panel: object,
  count: number,
  select: (mode: number) => void,
  edit: (key: number, delta: number) => void,
  refresh: () => void,
) {
  const gesture: Gesture = gestures.get(panel) ?? { pointers: new Map<number, Drag>() }
  gestures.set(panel, gesture)

  function ringFor(event: PointerEvent) {
    const target = event.currentTarget as HTMLElement
    return target.matches('music-mode-wheel')
      ? target
      : target.closest('[data-wheel-area]')?.querySelector('music-mode-wheel')
  }

  function move(event: PointerEvent) {
    const drag = gesture.pointers.get(event.pointerId)
    if (!drag) return
    const ring = ringFor(event)
    if (!ring || getComputedStyle(ring).display === 'grid') return
    const rect = ring.getBoundingClientRect()
    const x = event.clientX - rect.left - rect.width / 2
    const y = event.clientY - rect.top - rect.height / 2
    const radius = Math.hypot(x, y) / rect.width
    // Keys sit inside the glass. Only start counting detents once a
    // finger reaches the actual rim, even if a tap wobbles near a sector.
    if (radius < 0.34 || radius > 0.55) return
    const angle = (Math.atan2(x, -y) / (2 * Math.PI) + 1) % 1
    if (!drag.held) {
      select(Math.round(angle * count) % count)
    } else if (drag.angle !== undefined) {
      const delta = Math.round(angle * 50) - Math.round(drag.angle * 50)
      if (delta) {
        drag.held.delta += delta
        refresh()
      }
    }
    drag.angle = angle
  }

  function start(event: PointerEvent, key?: number) {
    const target = event.currentTarget as HTMLElement
    const path = event.composedPath()
    if (event.button !== 0 || path.some(el => el instanceof Element && el.matches('.adjust'))) return
    const ring = ringFor(event)
    if (!ring || (key === undefined && getComputedStyle(ring).display === 'grid')) return
    if (key !== undefined) {
      gesture.pointers.clear()
      gesture.hold = { pointer: event.pointerId, key, delta: 0 }
    }
    const drag: Drag = gesture.hold ? { held: gesture.hold } : {}
    gesture.pointers.set(event.pointerId, drag)
    // Capture a soft key on its native button. Capturing its host would
    // retarget click to music-key, which forwards it as a second keyboard click.
    const captor = key !== undefined && path[0] instanceof HTMLElement ? path[0] : target
    captor.setPointerCapture(event.pointerId)
    if (key !== undefined) return
    const sector = path.find(el => el instanceof HTMLElement && el.hasAttribute('data-sector'))
    if (!drag.held && sector instanceof HTMLElement) select(Number(sector.dataset.sector))
    else move(event)
  }

  function cancel(event: PointerEvent) {
    if (!gesture.pointers.delete(event.pointerId)) return
    if (gesture.hold) {
      gesture.pointers.clear()
      delete gesture.hold
    }
    refresh()
  }

  function up(event: PointerEvent) {
    if (!gesture.pointers.delete(event.pointerId)) return
    const held = gesture.hold
    if (held?.pointer !== event.pointerId) return
    gesture.pointers.clear()
    delete gesture.hold
    edit(held.key, held.delta)
    refresh()
  }

  function step(delta: number) {
    if (!gesture.hold) return false
    gesture.hold.delta = delta
    refresh()
    return true
  }

  return { start, move, up, cancel, step, pending: gesture.hold }
}
