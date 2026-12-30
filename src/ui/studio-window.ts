import { html, nothing } from 'lit'
import { definitionOf } from '@waterfallsim/studio/ui/apps'
import type { InstrumentView } from '@waterfallsim/studio/ui/instrument-view'
import { icon } from '@waterfallsim/studio/ui/icons'
import { trackName } from '@waterfallsim/studio/scene/insert-design'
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

  private get instrument() {
    const view = this.querySelector<InstrumentView>(':scope > instrument-view')
    return view?.app === this.id ? view : undefined
  }

  protected override headingActions() {
    const app = definitionOf(this.id)
    if (!app?.bus) return null
    const track = trackName(app.bus)
    const mixer = `Open ${track} in Mixer`
    const expanded = !this.folded && !!this.instrument?.chainOpen
    const chain = app.console ? mixer : `${expanded ? 'Hide' : 'Show'} the ${track} channel strip and effects`
    return html`<div class="chain-actions">
      <button type="button" class="chain" aria-label=${app.console ? 'Chain in Mixer' : 'Chain'}
        aria-expanded=${app.console ? nothing : expanded} title=${chain} @click=${() => this.channel(false)}>
        ${icon('link', 15)}Chain${app.console ? ' ↗' : ''}
      </button>
      ${app.console ? null : html`<button type="button" class="to-mixer" aria-label="Open in Mixer" title=${mixer}
        @click=${() => this.channel(true)}>${icon('sliders', 16)}<span>Mixer ↗</span></button>`}
    </div>`
  }

  private async channel(mixer: boolean) {
    const view = this.instrument
    if (!view) return
    if (this.folded) await this.expand()
    else if (!mixer && view.chainOpen) {
      view.chainOpen = false
      this.requestUpdate()
      return
    }
    if (!this.isConnected || this.hidden || this.folded || this.instrument !== view) return
    await view.showChannel(mixer)
    this.requestUpdate()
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
