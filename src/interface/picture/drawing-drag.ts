import { type Gesture, PressDrag } from '../controls/press-drag'

/** A drag on a drawing that never has the keyboard itself. Escape still puts
 * the start back, wherever the focus is, and does nothing else then. */
export class DrawingDrag extends PressDrag {
  override start(event: PointerEvent, gesture: Gesture) {
    super.start(event, gesture)
    const over = new AbortController(), { signal } = over
    const up = ({ pointerId }: PointerEvent) => { if (pointerId === event.pointerId) over.abort() }
    window.addEventListener('keydown', (key) => { if (this.escape(key)) over.abort() }, { capture: true, signal })
    window.addEventListener('pointerup', up, { signal })
    window.addEventListener('pointercancel', up, { signal })
  }
}
