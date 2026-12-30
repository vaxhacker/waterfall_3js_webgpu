import { html, LitElement, nothing } from 'lit'
import { createRef, ref } from 'lit/directives/ref.js'
import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { emit } from '@waterfallsim/studio/ui/events'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { icon } from '@waterfallsim/studio/ui/icons'
import { corners, type Corner, type Edge, type ToolbarConfig, type ToolbarLayout } from '@waterfallsim/studio/ui/toolbar-config'
import '@waterfallsim/studio/ui/toolbar-layouts'
import styles from './styles/toolbar-arranger.css'

export interface ArrangementTarget {
  readonly name: string
  readonly visible: boolean
  dock(edge: Edge, x?: number): void
  reset(): void
}

/** A placement menu for mounted controls. The host owns the workspace
 * and handles launcher movement, customization and the global reset. */
export class ToolbarArranger extends LitElement {
  static override styles = [...foundation, styles]
  static override properties = {
    config: { attribute: false }, current: { attribute: false },
    selection: { state: true },
  }
  declare config: ToolbarConfig | undefined
  declare current: ToolbarLayout | undefined
  declare private selection: ArrangementTarget | undefined
  private targets: readonly ArrangementTarget[] | undefined
  private readonly popup = createRef<HTMLDivElement>()

  async show(targets: readonly ArrangementTarget[]) {
    // A drag can update the position without rendering the host.
    this.current = this.config?.current
    this.targets = targets.filter(bar => bar.visible)
    this.selection = undefined
    this.requestUpdate()
    await this.updateComplete
    const popup = this.popup.value
    if (!popup?.isConnected) return
    popup.showPopover()
    popup.scrollTop = 0
    const list = popup.querySelector('select')!
    list.selectedIndex = 0
    list.focus({ preventScroll: true })
  }

  override disconnectedCallback() {
    super.disconnectedCallback()
    this.targets = undefined
    this.selection = undefined
  }

  private close() {
    this.popup.value?.hidePopover()
    emit(this, 'arrange-close', undefined)
  }

  private move(corner: Corner) {
    this.close()
    if (this.selection) this.selection.dock(corner.startsWith('top') ? 'top' : 'bottom', corner.endsWith('left') ? 0 : 1)
    else emit(this, 'place-orb', corner)
  }

  protected override render() {
    // The picker and its layout diagrams are only needed after the first open.
    if (!this.targets) return nothing
    const current = this.selection
    const side = (edge: Edge) => html`<button aria-label=${'Dock ' + edge} title=${'Dock ' + edge}
      @click=${() => { this.close(); current?.dock(edge) }}>
      ${icon(edge === 'top' ? 'up' : edge === 'bottom' ? 'down' : edge, 16)}</button>`
    return html`<div ${ref(this.popup)} class="glass arrange-panel" popover="auto" role="dialog" aria-label="Arrange controls"
      @keydown=${inputDispatcher.focused((event: KeyboardEvent) => event.stopPropagation())}>
      <div class="arrange-head"><strong>Arrange controls</strong>
        <button aria-label="Close arrangement" @click=${this.close}>${icon('close', 16)}</button>
      </div>
      ${this.config ? html`<toolbar-layouts .config=${this.config} .current=${this.current}></toolbar-layouts>` : nothing}
      <strong>Move one control</strong>
      <select aria-label="Control to move" @change=${(event: Event) => {
        this.selection = this.targets?.[(event.currentTarget as HTMLSelectElement).selectedIndex - 1]
      }}>
        <option ?selected=${!current}>Apps orb</option>
        ${this.targets.map(bar => html`<option ?selected=${bar === current}>${bar.name}</option>`)}
      </select>
      <div class="corner-options">
        ${corners.map(corner => html`<button class=${corner}
          aria-pressed=${!current && this.current?.orb === corner}
          @click=${() => this.move(corner)}>
          ${icon('open', 18)}${cornerLabel(corner)}</button>`)}
      </div>
      ${current ? html`<div class="edge-options">${side('left')}${side('top')}${side('bottom')}${side('right')}</div>
        <button class="return-control" @click=${() => {
          this.close()
          emit(this, 'customize-bar', current)
        }}>${icon('plus', 15)} Customize bar</button>` : nothing}
      <button class="return-control" @click=${() => {
        this.close()
        if (current) current.reset()
        else emit(this, 'place-orb', undefined)
      }}>${icon('reset', 15)}${current ? 'Reset position' : 'Return to Utilities'}</button>
      <button class="reset-layout" @click=${() => {
        this.close()
        emit(this, 'reset-toolbars', undefined)
      }}>Reset all toolbars</button>
    </div>`
  }
}

export const cornerLabel = (corner: Corner) => corner[0]!.toUpperCase() + corner.slice(1).replace('-', ' ')
customElements.define('toolbar-arranger', ToolbarArranger)
