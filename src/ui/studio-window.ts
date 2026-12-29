import { definitionOf } from '@waterfallsim/studio/ui/apps'
import { isInstrument } from '@waterfallsim/studio/ui/instrument-catalog'
import { appIcon } from '@waterfallsim/studio/ui/app-activity'
import { DesktopWindow } from '@waterfallsim/studio/ui/desktop-window'
import instruments from './styles/instrument-windows.css'

/** Add the registered instrument's layout and icon to the shared frame. */
export class StudioWindow extends DesktopWindow {
  static override styles = [...DesktopWindow.styles, instruments]

  protected override headingIcon() {
    return isInstrument(this.id) ? appIcon(this.id, 16) : null
  }

  // Like WindowSize, resolve from the permanent id when the frame connects.
  // Editors opened outside the main shell use the same layout.
  override connectedCallback() {
    super.connectedCallback()
    const layout = definitionOf(this.id)?.windowLayout
    if (layout) this.setAttribute('data-layout', layout)
    else this.removeAttribute('data-layout')
  }

  protected override firstUpdated() {
    // Allocate once. Closing an earlier editor must never move the rest,
    // including a window currently being dragged or folded.
    if (!this.hasAttribute('tool') || !this.parentNode) return
    const used = new Set<number>()
    for (const sibling of this.parentNode.querySelectorAll<StudioWindow>('studio-window[tool]')) {
      const slot = sibling.style.getPropertyValue('--tool-slot')
      if (slot) used.add(Number(slot))
    }
    let slot = 0
    while (used.has(slot)) slot++
    this.style.setProperty('--tool-slot', String(slot))
  }
}
customElements.define('studio-window', StudioWindow)
