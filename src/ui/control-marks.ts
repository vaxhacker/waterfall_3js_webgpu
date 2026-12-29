import type { ReactiveControllerHost } from 'lit'
import { emit } from '@waterfallsim/studio/ui/events'
import type { Field } from '@waterfallsim/studio/ui/fields'

const request = 'get-control-marks'

/** Lets a view add its own buttons beside every pin, however deep the panel
 * that draws it. Panels ask once when they connect, so nothing is passed down
 * through them. Without a view around them they draw exactly what they did. */
export class ControlMarks {
  private readonly panels = new Set<ReactiveControllerHost>()

  constructor(view: EventTarget, readonly draw: (field: Field, label: string) => unknown) {
    view.addEventListener(request, (event) => {
      event.stopPropagation()
      ;(event as CustomEvent<(marks: ControlMarks) => void>).detail(this)
    })
  }
  join(panel: ReactiveControllerHost) {
    this.panels.add(panel)
  }
  leave(panel: ReactiveControllerHost) {
    this.panels.delete(panel)
  }
  /** Draw again after something the marks show has changed. */
  refresh() {
    for (const panel of this.panels) panel.requestUpdate()
  }
}

export function findMarks(panel: Element) {
  let found: ControlMarks | undefined
  emit(panel, request, (marks: ControlMarks) => (found = marks))
  return found
}
