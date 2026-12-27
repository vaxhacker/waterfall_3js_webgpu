import { html, LitElement, nothing, type PropertyDeclarations, type PropertyValues } from 'lit'
import { logarithmicDial } from '../sim/dials'
import { pictureTarget } from '../sim/scene-signals'
import { assignable, channels, type Channel } from '../sim/modulation'
import './route-amount'
import './sidechain-fields'
import type { SidechainFields, SidechainValue } from './sidechain-fields'
import { sidechainConnection, setConnection } from '../sim/routing'
import type { Sidechain } from '../sim/sidechain'
import { slideHolds, slideIdles, slideLeads, slideRests } from '../sim/rock-slide'
import { controls, defaults, type Parameter, type RouteRange, type Settings } from '../sim/settings'
import { emit, sidechainBankReady } from './events'
import { quickSource } from './quick-source'
import { icon } from './icons'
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
  private chain?: Sidechain
  private hold = 0
  private held = false

  /** Paint only the predicted span. The saved setting and native thumb stay put. */
  previewTravel(quiet?: number, peak?: number) {
    if (quiet === undefined || peak === undefined) {
      this.style.removeProperty('--sc-low')
      this.style.removeProperty('--sc-high')
      return
    }
    const [, min, max] = controls[this.param]
    const at = (v: number) => 100 * (logarithmicDial(this.param) ?
      Math.log(v / min) / Math.log(max / min) : (v - min) / (max - min))
    this.style.setProperty('--sc-low', at(Math.min(quiet, peak)) + '%')
    this.style.setProperty('--sc-high', at(Math.max(quiet, peak)) + '%')
  }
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
  private cancelHold() {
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
    const rests = this.rests
    if (changed.has('param') || changed.has('mask') || this.rested !== rests) {
      if (rests || !assignable(this.param)) this.removeAttribute('data-sc-socket')
      else this.setAttribute('data-sc-socket', (this.mask & 16 ? 'occupied' : 'free') + (pictureTarget(this.param) ? ' picture' : ''))
    }
    this.rested = rests
    // Lit can reuse this slider for another LFO channel or EQ band.
    // Close the previous destination's editor before displaying the new one.
    if (changed.get('param')) {
      this.cancelHold()
      this.releaseDrag()
      this.mapping = false
      this.editing = 0
    }
    if (!this.editing || this.docked) this.stopPositioning?.()
    this.listenOutside(!!this.editing)
  }
  override disconnectedCallback() {
    this.cancelHold()
    this.releaseDrag()
    this.listenOutside(false)
    this.stopPositioning?.()
    this.editing = 0
    delete this.chain
    super.disconnectedCallback()
  }
  async openAmount(bit: number) {
    this.cancelHold()
    if (bit === 16) {
      if (!sidechainBankReady(this)) return
      if (this.compact && !this.hasAttribute('rotary')) this.mapping = true
      emit(this, 'get-chain', (chain: Sidechain) => { this.chain = chain })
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
    if (bit === 16) await box.querySelector<SidechainFields>('sidechain-fields')?.focusAmount()
    else if (!this.scrub?.moved) box.querySelector<HTMLElement>('route-amount')?.focus()
  }
  protected closeAmount() {
    this.renderRoot.querySelector<HTMLButtonElement>(`[data-bit="${this.editing}"]`)?.focus({ preventScroll: true })
    this.editing = 0
  }
  private scrub?: { id: number; button: HTMLElement; bit: number; x: number; start: number; moved: boolean }
  private releaseDrag() {
    const drag = this.scrub
    delete this.scrub
    this.cancelHold()
    if (!drag) return
    if (drag.moved) this.editing = 0
    if (drag.button.hasPointerCapture(drag.id)) drag.button.releasePointerCapture(drag.id)
    window.removeEventListener('blur', this.interrupt)
    window.removeEventListener('keydown', this.escapeDrag, true)
  }
  private readonly escapeDrag = (e: KeyboardEvent) => {
    if (e.key !== 'Escape' || !this.scrub?.moved) return
    e.preventDefault()
    e.stopPropagation()
    this.interrupt()
  }
  private readonly interrupt = () => {
    const drag = this.scrub
    this.releaseDrag()
    if (drag?.moved && this.mask & drag.bit) this.setAmount(drag.bit, drag.start)
  }
  private setAmount(bit: number, amount: number) {
    emit(this, 'route-amount', { key: this.param, bit, amount })
  }
  private move = (e: PointerEvent) => {
    const drag = this.scrub
    if (!drag || drag.id !== e.pointerId) return
    const distance = e.clientX - drag.x
    if (!drag.moved) {
      if (Math.abs(distance) < 6) return
      drag.moved = this.held = true
      void this.openAmount(drag.bit)
    }
    const amount = Math.max(-100, Math.min(100, Math.round(drag.start * 100 + distance))) / 100
    if (amount !== this.amounts?.[drag.bit]) this.setAmount(drag.bit, amount)
  }

  protected routeButton(label: string, bit: number, channel?: Channel) {
    const active = !!(this.mask & bit)
    const amount = Math.round((this.amounts?.[bit] ?? 1) * 100)
    const idle = !!this.rests && !active
    const help = this.rests || (!channel
      ? active ? 'Edit this sidechain · ' + amount + '%.' : 'No sidechain attached. Click to choose a source.'
      : active ? 'Amount ' + amount + '%. Drag sideways to adjust. Click to edit or disconnect.'
      : 'Click to connect. Hold or press ↓ for amount and range.')
    return html`<button
      class=${channel ? '' : 'sidechain'}
      style=${'--signal:' + (channel ? lfoColors[channel] : '#fa91bc')}
      part=${active ? 'socket connected' : 'socket'}
      data-bit=${bit} data-tip=${help}
      aria-label=${(channel ? 'LFO ' + channel : 'Sidechain') + ' · ' + label}
      aria-keyshortcuts="ArrowDown"
      aria-expanded=${this.editing === bit}
      aria-pressed=${active}
      aria-disabled=${idle ? 'true' : nothing}
      ?data-idle=${!!this.rests}
      aria-description=${help}
      @pointerdown=${(e: PointerEvent) => {
        if (e.button !== 0 || !e.isPrimary || idle) return
        this.held = false
        if (!channel) return
        this.releaseDrag()
        if (active) {
          const button = e.currentTarget as HTMLElement
          button.setPointerCapture(e.pointerId)
          this.scrub = { id: e.pointerId, button, bit, x: e.clientX, start: this.amounts?.[bit] ?? 1, moved: false }
          window.addEventListener('blur', this.interrupt)
          window.addEventListener('keydown', this.escapeDrag, true)
        }
        this.hold = window.setTimeout(() => {
          this.held = true
          void this.openAmount(bit)
        }, 440)
      }}
      @pointermove=${this.move}
      @pointerup=${() => this.releaseDrag()}
      @pointerleave=${this.cancelHold}
      @pointercancel=${this.interrupt}
      @lostpointercapture=${() => this.releaseDrag()}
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
    const sc = bit === 16
    const channel = sc ? undefined : channels[Math.log2(bit)]
    const name = sc ? 'SC' : 'LFO ' + channel
    const base = this.chain?.base?.() ?? this.sources ?? defaults
    const amount = this.amounts?.[bit] ?? 1
    const depth = channel ? this.sources?.[`depth${channel}`] : undefined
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
        <b style=${'--signal:' + (channel ? lfoColors[channel] : '#fa91bc')}>${name}</b>
        <strong>${label}</strong>
        <button class="map route-key" aria-label="Close amount" @click=${this.closeAmount}>${icon('close', 14)}</button>
      </div>
      ${sc ? html`<sidechain-fields .shortcut=${!this.compact || this.hasAttribute('rotary')} .base=${base} .param=${this.param} .label=${label}
        .active=${!!(this.mask & bit)} .value=${sidechainConnection(base, this.param)}
        @tune=${(event: Event) => { if (!sidechainBankReady(this)) event.stopPropagation() }}
        @sc-edit=${({ detail }: CustomEvent<SidechainValue>) => {
          if (sidechainBankReady(this)) emit(this, 'route-amount', {
            key: this.param, bit, lane: detail.lane, amount: detail.amount, range: detail.range ?? null,
          })
        }}></sidechain-fields>
        ${this.mask & bit ? html`<div class="row links"><button class="route-key remove" @click=${() => {
          if (!sidechainBankReady(this)) return
          this.closeAmount()
          emit(this, 'tune', setConnection(base, this.param, bit, false))
        }}>Disconnect</button></div>` : nothing}` : html`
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
      </div>`}
    </div>`
  }
  protected routeRow(label: string, inline = false) {
    return html`<div part="sockets" class="channels ${inline ? 'letters' : this.compact ? 'routing' : ''}" aria-label=${'Modulation · ' + label} role="group">
      ${!inline && this.compact ? 'LFO' : nothing}
      ${channels.map((letter, i) => this.routeButton(label, 1 << i, letter))}
      ${this.routeButton(label, 16)}
      ${!inline && this.compact && this.sources && !this.rests ? quickSource(this.param,label,this.sources) : nothing}
    </div>`
  }
  protected override render() {
    const label = this.label ?? controls[this.param][0]
    return html`<div class="routes">${assignable(this.param) ? this.routeRow(label, true) : nothing}<slot></slot></div>
      ${this.editing ? this.amountEditor(label) : nothing}`
  }
}
customElements.define('parameter-routes', ParameterRoutes)
