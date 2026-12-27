import { html, LitElement, nothing, type PropertyDeclarations, type PropertyValues } from 'lit'
import { assignable, channels, type Channel } from '../sim/modulation'
import './route-amount'
import { slideHolds, slideIdles, slideLeads, slideRests } from '../sim/rock-slide'
import { controls, type Parameter, type RouteRange, type Settings } from '../sim/settings'
import { emit } from './events'
import { ControlScene } from './control-scene'
import { GestureAxis } from './gesture-axis'
import { icon } from './icons'
import { retireWhenHidden } from './scene-gesture'
import './route-range'
import focus from './styles/focus.css'
import slider from './styles/slider.css'
import panel from './styles/route-panel.css'
import styles from './styles/parameter-routes.css'

export const lfoColors: Record<Channel, string> = {
  A: 'var(--aqua)',
  B: '#ffb471',
  C: '#c9a4ff',
  D: '#ffe675',
}
/** The route strip also works on its own below a field, plot or VST-style dial.
 * Hold and keyboard access use the same popover without moving other controls. */
export class ParameterRoutes extends LitElement {
  static override styles = [focus, slider, panel, styles]
  static override properties: PropertyDeclarations = {
    scene: { attribute: false },
    mask: { type: Number },
    param: { type: String },
    value: { type: Number },
    label: {},
    compact: { type: Boolean },
    mapping: { type: Boolean, reflect: true },
    amounts: { attribute: false },
    ranges: { attribute: false },
    sources: { attribute: false },
    editing: { state: true },
  }
  declare mask: number
  declare scene?: object | undefined
  private leaveScene: (() => void) | undefined
  declare param: Parameter
  declare value: number
  declare label: string | undefined
  declare compact: boolean
  declare mapping: boolean
  declare amounts?: Partial<Record<number, number>>
  declare ranges?: Partial<Record<number, RouteRange>>
  declare sources?: Settings
  declare protected editing: number
  /** The amount editor opens in the row's own place instead of above the page. */
  protected get docked() { return false }
  private stopPositioning?: () => void
  private hold = 0
  private held = false

  private readonly dismiss = (event: Event) => {
    if (!event.composedPath().includes(this)) this.editing = 0
  }
  private outside = false
  private listenOutside(active: boolean) {
    if (this.outside===active) return
    this.outside=active
    for(const name of ['pointerdown','focusin']) {
      if(active) document.addEventListener(name,this.dismiss,true)
      else document.removeEventListener(name,this.dismiss,true)
    }
  }
  private cancelHold(event?: PointerEvent) {
    if (event && this.scrub?.id !== event.pointerId) return
    clearTimeout(this.hold)
  }
  protected override shouldUpdate(changed: PropertyValues<this>) {
    // Sliders receive the whole scene for the open amount editor and
    // macro hints. The value, route mask, ranges and amounts have their
    // own bindings. Keep the latest sources without redrawing idle knobs.
    return changed.size !== 1 || !changed.has('sources') || !!this.editing || !!this.mapping || this.rests !== this.rested
  }
  private rested?: string
  /** Why no source can move this setting in this scene, or nothing. */
  private get rests() {
    if (!this.sources) return ''
    if (slideIdles(this.param, this.sources)) return slideLeads
    return slideHolds(this.param, this.sources) ? slideRests : ''
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    this.rested = this.rests
    // Lit can reuse this slider for another LFO channel or EQ band.
    // Close the previous destination's editor before displaying the new one.
    if (changed.get('param') || (this.hasUpdated && changed.has('scene'))) {
      this.retireSocket()
      this.mapping = false
      this.editing = 0
    } else if (changed.has('mask')) {
      // Writing an amount also connects the route. A scrub must not
      // resurrect a cable another editor has just disconnected.
      const removed = (changed.get('mask') ?? 0) & ~this.mask
      if (this.scrub && (removed & this.scrub.bit)) this.retireSocket()
      if (removed & this.editing) this.editing = 0
    }
    if (!this.editing || this.docked) this.stopPositioning?.()
    this.listenOutside(!!this.editing)
  }
  override connectedCallback() {
    super.connectedCallback()
    if (!this.scene) this.leaveScene = ControlScene.find(this)?.follow(this)
  }
  override disconnectedCallback() {
    this.leaveScene?.()
    this.leaveScene = undefined
    this.retireSocket()
    this.listenOutside(false)
    this.stopPositioning?.()
    this.editing = 0
    super.disconnectedCallback()
  }
  async openAmount(bit: number) {
    this.cancelHold()
    if (bit === 16) {
      this.editing = 0
      // The shell handles a sidechain socket as a jump, never a route toggle.
      emit(this, 'map-lfo', { key: this.param, bit })
      return
    }
    this.editing = bit
    await this.updateComplete
    const box = this.renderRoot.querySelector<HTMLElement>('.amount')
    const target = this.renderRoot.querySelector<HTMLElement>(`[data-bit="${bit}"]`)
    if (!box || !target || !this.isConnected || this.editing !== bit) return
    // Auto popovers dismiss on the very pointerup that ends a long hold.
    // Keep the top layer and close on the next outside interaction instead.
    if (box.showPopover && !this.docked) {
      if(!box.matches(':popover-open'))box.showPopover()
      // Reposition when the player expands the range editor.
      this.stopPositioning?.()
      const place = () => {
        const { left, bottom, top } = target.getBoundingClientRect()
        const x = Math.min(window.innerWidth - box.offsetWidth - 8, left - 20)
        const ceiling = window.innerHeight - box.offsetHeight - 8
        const y = bottom + 6 <= ceiling ? bottom + 6 : Math.min(ceiling, top - box.offsetHeight - 6)
        box.style.left = Math.max(8, x) + 'px'
        box.style.top = Math.max(8, y) + 'px'
      }
      const size = new ResizeObserver(place)
      size.observe(box)
      window.addEventListener('resize', place)
      this.stopPositioning = () => {
        size.disconnect()
        window.removeEventListener('resize', place)
        delete this.stopPositioning
      }
      place()
    }
    if (!this.scrub?.moved) box.querySelector<HTMLElement>('route-amount')?.focus()
  }
  protected closeAmount() {
    this.renderRoot.querySelector<HTMLButtonElement>(`[data-bit="${this.editing}"]`)?.focus({ preventScroll: true })
    this.editing = 0
  }
  private scrub?: {
    id: number; button: HTMLElement; bit: number; x: number
    axis: GestureAxis | undefined; moved: boolean; watch: AbortController
  }
  private readonly retireSocket = () => {
    this.held = true
    if (this.editing === this.scrub?.bit) this.editing = 0
    this.releaseDrag()
  }
  private releaseDrag(event?: PointerEvent) {
    const drag = this.scrub
    if (!drag || (event && drag.id !== event.pointerId)) return
    delete this.scrub
    drag.watch.abort()
    this.cancelHold()
    if (drag.moved) this.editing = 0
    if (drag.button.hasPointerCapture(drag.id)) drag.button.releasePointerCapture(drag.id)
  }
  private readonly escapeDrag = (e: KeyboardEvent) => {
    if (e.key !== 'Escape' || !this.scrub?.moved) return
    e.preventDefault()
    e.stopPropagation()
    this.interrupt()
  }
  private readonly interrupt = () => {
    const drag = this.scrub
    this.retireSocket()
    if (!drag?.moved || !drag.axis || !(this.mask & drag.bit)) return
    const current = this.amounts?.[drag.bit] ?? 1
    const before = drag.axis.cancel(current)
    if (before !== current) this.setAmount(drag.bit, before)
  }
  private setAmount(bit: number, amount: number) {
    emit(this, 'route-amount', { key: this.param, bit, amount })
  }
  private move = (e: PointerEvent) => {
    const drag = this.scrub
    if (!drag?.axis || drag.id !== e.pointerId) return
    if (!(this.mask & drag.bit)) return this.retireSocket()
    const distance = e.clientX - drag.x
    if (!drag.moved) {
      if (Math.abs(distance) < 6) return
      drag.moved = this.held = true
      void this.openAmount(drag.bit)
    }
    const current = this.amounts?.[drag.bit] ?? 1
    const amount = Math.max(-100, Math.min(100, Math.round(drag.axis.start * 100 + distance))) / 100
    const next = drag.axis.move(amount, current)
    if (next !== current) this.setAmount(drag.bit, next)
  }

  protected routeButton(label: string, bit: number, channel?: Channel) {
    const active = !!(this.mask & bit)
    const amount = Math.round((this.amounts?.[bit] ?? 1) * 100)
    const idle = !!this.rests && !active
    const help = this.rests || (!channel
      ? (active ? 'Connected · ' + amount + '%. ' : '') + 'Open this destination in the Sens0R matrix.'
      : active ? 'Amount ' + amount + '%. Drag sideways to adjust. Click to edit or disconnect.'
      : 'Click to connect. Hold or press ↓ for amount and range.')
    return html`<button
      class=${channel ? '' : 'sidechain'}
      style=${'--signal:' + (channel ? lfoColors[channel] : '#fa91bc')}
      part=${active ? 'socket connected' : 'socket'}
      data-bit=${bit} data-tip=${help}
      aria-label=${(channel ? 'LFO ' + channel : 'Sidechain') + ' · ' + label}
      aria-keyshortcuts="ArrowDown"
      aria-expanded=${channel ? this.editing === bit : nothing}
      aria-pressed=${active}
      aria-disabled=${idle ? 'true' : nothing}
      ?data-idle=${!!this.rests}
      aria-description=${help}
      @pointerdown=${(e: PointerEvent) => {
        if (e.button !== 0 || !e.isPrimary || idle || (this.scrub && this.scrub.id !== e.pointerId)) return
        this.held = false
        if (!channel) return
        this.releaseDrag()
        const button = e.currentTarget as HTMLElement
        const watch = new AbortController()
        const { signal } = watch
        const axis = active ? new GestureAxis(this.amounts?.[bit] ?? 1) : undefined
        this.scrub = { id: e.pointerId, button, bit, x: e.clientX, axis, moved: false, watch }
        retireWhenHidden(button, signal, this.retireSocket)
        window.addEventListener('blur', this.interrupt, { signal })
        window.addEventListener('pointerup', up => this.releaseDrag(up), { capture: true, signal })
        window.addEventListener('pointercancel', cancel => {
          if (cancel.pointerId === e.pointerId) this.interrupt()
        }, { capture: true, signal })
        if (active) {
          button.setPointerCapture(e.pointerId)
          window.addEventListener('keydown', this.escapeDrag, { capture: true, signal })
        }
        this.hold = window.setTimeout(() => {
          this.held = true
          void this.openAmount(bit)
        }, 440)
      }}
      @pointermove=${this.move}
      @pointerleave=${this.cancelHold}
      @lostpointercapture=${this.releaseDrag}
      @contextmenu=${(e: Event) => {
        e.preventDefault()
        if (idle || this.scrub?.moved) return
        this.held = true
        void this.openAmount(bit)
      }}
      @keydown=${(e: KeyboardEvent) => {
        if (e.key !== 'ArrowDown') return
        e.preventDefault()
        e.stopPropagation()
        if (!idle) void this.openAmount(bit)
      }}
      @click=${(e: MouseEvent) => {
        if (idle || (this.held && e.detail)) return
        if (!channel || active) void this.openAmount(bit)
        else {
          this.editing = 0
          emit(this, 'map-lfo', { key: this.param, bit })
        }
      }}
    >${channel ?? 'SC'}</button>`
  }
  protected amountEditor(label: string) {
    const bit = this.editing
    const channel = channels[Math.log2(bit)]!
    const name = 'LFO ' + channel
    const amount = this.amounts?.[bit] ?? 1
    const depth = this.sources?.[`depth${channel}`]
    return html`<div class="amount route-panel" popover=${this.docked ? nothing : 'manual'} role="group"
      aria-label=${name + ' mapping · ' + label}
      @keydown=${(e: KeyboardEvent) => {
        e.stopPropagation()
        if (e.key === 'Escape' || (e.key === 'Enter' && e.composedPath()[0] instanceof HTMLInputElement)) {
          e.preventDefault()
          this.closeAmount()
        }
      }}>
      <div class="row route-title">
        <b style=${'--signal:' + lfoColors[channel]}>${name}</b>
        <strong>${label}</strong>
        <button class="map route-key" aria-label="Close amount" @click=${this.closeAmount}>${icon('close', 14)}</button>
      </div>
      <route-amount .label=${name + ' amount · ' + label} .amount=${amount}
        @edit-amount=${(e: CustomEvent<number>) => this.setAmount(bit, e.detail)}></route-amount>
      <route-range .param=${this.param} .range=${this.ranges?.[bit]} .depth=${depth}
        @edit-range=${(e: CustomEvent<RouteRange | null>) =>
          emit(this, 'route-amount', { key: this.param, bit, amount, range: e.detail })}></route-range>
      <div class="row links">
        <small>${depth === undefined ? '' : 'Shared depth ' + depth + '%'}</small>
        <button class="link-toggle route-key" @click=${() => {
          this.closeAmount()
          emit(this, 'map-lfo', { key: this.param, bit })
        }}>${this.mask & bit ? 'Disconnect' : 'Connect'}</button>
      </div>
    </div>`
  }
  protected routeRow(label: string, inline = false) {
    return html`<div part="sockets" class="channels ${inline ? 'letters' : this.compact ? 'routing' : ''}" aria-label=${'Modulation · ' + label} role="group">
      ${!inline && this.compact ? 'LFO' : nothing}
      ${channels.map((letter, i) => this.routeButton(label, 1 << i, letter))}
      ${this.routeButton(label, 16)}
    </div>`
  }
  protected override render() {
    const label = this.label ?? controls[this.param][0]
    return html`<div class="routes">${assignable(this.param) ? this.routeRow(label, true) : nothing}<slot></slot></div>
      ${this.editing ? this.amountEditor(label) : nothing}`
  }
}
customElements.define('parameter-routes', ParameterRoutes)
