import { html, type ReactiveController, type ReactiveControllerHost } from 'lit'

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

/** The power switch is in the titlebar, but its sources stay in the face. This
 * names them. It goes when `--unused-routes` hides a row that has no source. */
export const bypassLabel = (used: boolean) =>
  html`<span part="bypass" style=${used ? '' : 'display:var(--unused-routes, inline)'}>Bypass</span>`
