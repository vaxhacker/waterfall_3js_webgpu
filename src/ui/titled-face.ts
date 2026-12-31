import type { ReactiveController, ReactiveControllerHost } from 'lit'

/** The nearest element around this one that matches, through any number of shadow roots. */
export function closestAround(from: Element, selector: string): Element | undefined {
  for (let node: Element | null = from; node;) {
    const found = node.closest(selector)
    if (found) return found
    const root = node.getRootNode()
    node = root instanceof ShadowRoot ? root.host : null
  }
  return undefined
}

/** Some hosts put a titlebar with the power, the presets and Reset over a
 * face. They mark the element around the face with `data-titled`. A part of the
 * face that would show one of those again asks here and leaves it out. */
export class TitledFace implements ReactiveController {
  on = false
  constructor(private readonly host: ReactiveControllerHost & Element) {
    host.addController(this)
  }
  hostConnected() {
    const on = !!closestAround(this.host, '[data-titled]')
    if (on === this.on) return
    this.on = on
    this.host.requestUpdate()
  }
}
