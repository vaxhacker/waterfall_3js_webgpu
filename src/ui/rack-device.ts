import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, LitElement, nothing } from 'lit'
import type { MeterId, MeterReader, MeterStage } from '@waterfallsim/studio/scene/mixer'
import { icon } from '@waterfallsim/studio/ui/icons'
import { emit } from '@waterfallsim/studio/ui/events'
import '@waterfallsim/studio/ui/stereo-meter'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { RouteView } from '@waterfallsim/studio/ui/used-routes'
import routeStyles from './styles/used-routes.css'
import styles from './styles/rack-device.css'

/** An instrument stays mounted when folded. Only its owner remembers
 * the view state, independently from power, presets and the signal graph. */
export class RackDevice extends LitElement {
  static override properties = {
    offset: { type: Number },
    length: { type: Number },
    heading: {}, track: {}, stage: {}, reader: { attribute: false },
    number: { type: Number },
    folded: { type: Boolean, reflect: true },
  }
  static override styles = [...foundation, styles, routeStyles]
  private readonly routeView = new RouteView(this)
  declare offset?: number
  declare length?: number
  declare heading: string
  declare track?: MeterId
  declare stage?: MeterStage
  declare reader?: MeterReader

  private drag?: {
    pointer: number; from: number; to: number; origin: number; y: number
    /** Set when devices stand side by side. */
    across?: { origin: number; x: number }
    pane: Element | undefined; target?: RackDevice | undefined; frame?: number
    stopKeys: () => void
  }

  private shift(to: number) {
    if (this.offset === undefined || to === this.offset || to < 0 || to >= (this.length ?? 0)) return
    const focus = this.renderRoot.querySelector<HTMLElement>(':focus')
    emit(this, 'move-device', to)
    // Keyed Lit rows may have been detached and reconnected by the move.
    requestAnimationFrame(() => {
      if (!this.isConnected) return
      focus?.focus({ preventScroll: true })
      this.renderRoot.querySelector('header')?.scrollIntoView({ block: 'nearest' })
    })
  }
  private begin(e: PointerEvent) {
    if (this.drag || !e.isPrimary || e.button !== 0 || this.offset === undefined || (this.length ?? 0) < 2) return
    const target = e.target as Element
    if (target.closest('button') || (e.pointerType === 'touch' && !target.closest('.grip'))) return
    let pane: Element | undefined = this.parentElement ?? undefined
    while (pane && (pane.scrollHeight <= pane.clientHeight || !/auto|scroll/.test(getComputedStyle(pane).overflowY))) {
      const root = pane.getRootNode()
      pane = pane.assignedSlot ?? pane.parentElement ?? (root instanceof ShadowRoot ? root.host : undefined)
    }
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    const stopKeys = inputDispatcher.register('drag', this.escape)
    this.drag = { pointer: e.pointerId, from: this.offset, to: this.offset, origin: e.clientY, y: e.clientY, pane, stopKeys }
    const beside = (row: HTMLElement) => row.offsetLeft !== this.offsetLeft
    if (Array.from(this.parentElement!.querySelectorAll<RackDevice>(':scope > rack-device')).some(beside))
      this.drag.across = { origin: e.clientX, x: e.clientX }
    window.addEventListener('blur', this.cancel)
  }
  private over(e: PointerEvent) {
    const drag = this.drag
    if (!drag || drag.pointer !== e.pointerId) return
    drag.y = e.clientY
    const { across } = drag
    if (across) across.x = e.clientX
    if (!this.hasAttribute('data-dragging') && Math.abs(drag.y - drag.origin) < 4 &&
      (!across || Math.abs(across.x - across.origin) < 4)) return
    this.setAttribute('data-dragging', '')
    if (!drag.frame) this.place()
  }
  private readonly place = () => {
    const drag = this.drag
    if (!drag) return
    delete drag.frame
    // Snap through the gaps too. A long unfolded unit need only be
    // entered, never traversed to its midpoint.
    let distance = Infinity, next: RackDevice | undefined
    for (const row of this.parentElement!.querySelectorAll<RackDevice>(':scope > rack-device')) {
      if (row.offset === undefined) continue
      const { top, bottom, left, right } = row.getBoundingClientRect()
      const x = drag.across?.x ?? left
      const d = Math.hypot(Math.max(left - x, x - right, 0), Math.max(top - drag.y, drag.y - bottom, 0))
      if (d < distance) {
        distance = d
        next = row
      }
    }
    if (next !== drag.target) {
      drag.target?.removeAttribute('data-placement')
      drag.target = next
      drag.to = next?.offset ?? drag.from
      if (drag.to !== drag.from) next?.setAttribute('data-placement', drag.to < drag.from ? 'before' : 'after')
      next?.toggleAttribute('data-across', !!drag.across)
    }
    const pane = drag.pane
    if (!pane) return
    const { top, bottom } = pane.getBoundingClientRect()
    const step = Math.min(0, drag.y - top - 38) || Math.max(0, drag.y - bottom + 38)
    if (!step) return
    const previous = pane.scrollTop
    pane.scrollTop += Math.sign(step) * Math.min(16, Math.ceil(Math.abs(step) / 2))
    if (pane.scrollTop !== previous) drag.frame = requestAnimationFrame(this.place)
  }
  private readonly escape = (e: KeyboardEvent) => {
    if (e.key !== 'Escape') return
    e.preventDefault()
    e.stopPropagation()
    this.cancel()
  }
  private readonly cancel = () => {
    if (!this.drag) return
    const { target, frame, pointer, stopKeys } = this.drag
    delete this.drag
    if (frame) cancelAnimationFrame(frame)
    target?.removeAttribute('data-placement')
    target?.removeAttribute('data-across')
    this.removeAttribute('data-dragging')
    const header = this.renderRoot.querySelector('header')
    if (header?.hasPointerCapture(pointer)) header.releasePointerCapture(pointer)
    stopKeys()
    window.removeEventListener('blur', this.cancel)
  }
  private end(e: PointerEvent) {
    if (!this.drag || e.pointerId !== this.drag.pointer) return
    const { to } = this.drag
    this.cancel()
    if (e.type === 'pointerup') this.shift(to)
  }
  override disconnectedCallback() {
    this.cancel()
    super.disconnectedCallback()
  }
  private step(direction: 'up' | 'down') {
    const to = (this.offset ?? 0) + (direction === 'up' ? -1 : 1)
    const name = `Move ${this.heading} ${direction}`
    return html`<button class="step" type="button" title=${name} aria-label=${name}
      aria-disabled=${to < 0 || to >= (this.length ?? 0)} @click=${() => this.shift(to)}>${icon(direction, 17)}</button>`
  }
  declare number: number
  declare folded: boolean

  reveal(block: ScrollLogicalPosition = 'nearest') {
    this.scrollIntoView({ block, inline: 'nearest', behavior: 'instant' })
    this.renderRoot.querySelector<HTMLButtonElement>('button')?.focus({ preventScroll: true })
  }

  private toggle() {
    emit(this, 'fold-device', !this.folded)
  }

  protected override render() {
    const point = `${this.heading} output${this.track === 'Master' ? '' : ' before fader'}`
    return html`<header ?data-fixed=${this.offset === undefined} ?data-movable=${(this.length ?? 0) > 1} @pointerdown=${this.begin} @pointermove=${this.over}
      @pointerup=${this.end} @pointercancel=${this.end} @lostpointercapture=${this.end} @dblclick=${(
        event: MouseEvent,
      ) => {
        if (!(event.target as Element).closest('button')) this.toggle()
      }}>
      <button type="button" aria-controls="face" aria-expanded=${!this.folded}
        aria-label=${(this.folded ? 'Expand ' : 'Fold ') + this.heading}
        @click=${(event: MouseEvent) => {
          if (event.detail <= 1) this.toggle()
        }}>
        <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
          <path d="m3 5 4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.7"/>
        </svg>
      </button>
      <span>${String(this.number).padStart(2, '0')}</span>
      <div class="heading">
        <h3>${this.heading}</h3><small class="role">${this.offset === undefined ? 'Fixed' : 'Insert'}</small>
        ${this.track===undefined ?html`<slot name="status"></slot>`:html`<stereo-meter compact .bus=${this.track} .stage=${this.stage} .reader=${this.reader}
          .label=${point} title=${`${point} · L/R peak in dBFS`}></stereo-meter>`}
      </div>
      <div class="tools">${this.track===undefined?nothing:this.routeView.button(this.heading)}${
        this.offset === undefined
          ? nothing
          : html`
        ${
          (this.length ?? 0) > 1
            ? html`${this.step('up')}${this.step('down')}
        <span class="grip" tabindex="0" role="slider"
          aria-label=${'Position of ' + this.heading} aria-valuenow=${this.offset + 1} aria-valuemin="1"
          aria-valuemax=${this.length} aria-orientation="vertical"
          title="Drag to reorder, or use the up and down keys."
          @keydown=${inputDispatcher.focused((e: KeyboardEvent) => {
            const i = this.offset ?? 0
            const to = new Map([
              ['ArrowUp', i - 1],
              ['ArrowDown', i + 1],
              ['Home', 0],
              ['End', (this.length ?? 1) - 1],
            ]).get(e.key)
            if (to === undefined) return
            e.preventDefault()
            e.stopPropagation()
            this.shift(to)
          })}>⠿</span>`
            : nothing
        }
        <button class="remove" type="button" aria-label=${'Remove ' + this.heading}
          title=${'Remove ' + this.heading + ' from the chain. Keeps its settings.'}
          @click=${() => emit(this, 'remove-device', this.heading)}>−</button>`
      }</div>
    </header>
    <div id="face" ?hidden=${this.folded}><slot></slot></div>`
  }
}
customElements.define('rack-device', RackDevice)
