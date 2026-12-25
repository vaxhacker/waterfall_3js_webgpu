import { html, LitElement, nothing, type PropertyDeclarations, type PropertyValues } from 'lit'
import { assignable, channels, type Channel } from '../sim/modulation'
import type { SidechainFields, SidechainValue } from './sidechain-fields'
import './sidechain-fields'
import { slideHolds, slideIdles, slideLeads, slideRests } from '../sim/rock-slide'
import { controls, defaults, type Parameter, type RouteRange, type Settings } from '../sim/settings'
import type { Sidechain } from '../sim/sidechain'
import { sensorRoute } from './sensor-layout'
import { emit } from './events'
import { icon } from './icons'
import './route-range'
import './chain-lane'
import focus from './styles/focus.css'
import slider from './styles/slider.css'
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
  static override styles = [focus,slider,styles]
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
    editing: { state: true }, previewLink: { state: true },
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
  declare private previewLink?: SidechainValue | undefined
  /** The amount editor opens in the row's own place instead of above the page. */
  protected get docked() { return false }
  private chain: Sidechain | undefined
  private readonly status = () => this.requestUpdate()
  private linkSource(visible: boolean) {
    if (visible && !this.chain) {
      emit(this, 'get-chain', (chain: Sidechain) => {
        this.chain = chain
        chain.addEventListener('status', this.status)
      })
    } else if (!visible && this.chain) {
      this.chain.removeEventListener('status', this.status)
      this.chain = undefined
    }
  }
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
    this.rested = this.rests
    // Lit can reuse this slider for another LFO channel or EQ band.
    // Close the previous destination's editor before displaying the new one.
    if (changed.get('param')) {
      this.cancelHold()
      this.held = false
      this.mapping = false
      this.editing = 0
    }
    if (this.editing !== 16 || (this.mask & 16)) this.previewLink = undefined
    if (!this.editing || this.docked) this.stopPositioning?.()
    this.listenOutside(!!this.editing)
    this.linkSource(!!this.mapping || this.editing === 16)
  }
  override disconnectedCallback() {
    this.cancelHold()
    this.linkSource(false)
    this.listenOutside(false)
    this.stopPositioning?.()
    this.editing = 0
    this.previewLink = undefined
    super.disconnectedCallback()
  }
  async openAmount(bit: number) {
    this.cancelHold()
    this.editing = bit
    await this.updateComplete
    const box = this.renderRoot.querySelector<HTMLElement>('.amount')
    const sc = box?.querySelector<SidechainFields>('sidechain-fields')
    if (sc) await sc.updateComplete
    const target = this.renderRoot.querySelector<HTMLElement>(`[data-bit="${bit}"]`)
    if (!box || !target || !this.isConnected || this.editing !== bit) return
    // Auto popovers dismiss on the very pointerup that ends a long hold.
    // Keep the top layer and close on the next outside interaction instead.
    if (box.showPopover && !this.docked) {
      if(!box.matches(':popover-open'))box.showPopover()
      // The source hint and range editor can grow after the first paint.
      // Position the whole panel again so Connect stays within the window.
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
    if (sc) await sc.focusAmount()
    else box.querySelector<HTMLInputElement>('input')?.focus({ preventScroll: true })
  }
  protected closeAmount() {
    this.renderRoot.querySelector<HTMLButtonElement>(`[data-bit="${this.editing}"]`)?.focus({ preventScroll: true })
    this.editing = 0
  }
  protected routeButton(label: string, bit: number, channel?: Channel, _inline = false) {
    const name = channel ? 'LFO ' + channel : 'Sidechain'
    const color = channel ? lfoColors[channel] : '#fa91bc'
    const amount = Math.round((this.amounts?.[bit] ?? 1) * 100)
    const active = !!(this.mask & bit)
    const edit = channel ? 'amount and range' : 'source, amount and range', { rests } = this
    // It can still be disconnected, and its hint says why it rests.
    const idle = !!rests && !active
    return html`<button
      class=${channel ? '' : 'sidechain'}
      style=${'--signal:' + color}
      part=${active ? 'socket connected' : 'socket'}
      data-bit=${bit}
      aria-label=${name + ' · ' + label}
      aria-keyshortcuts="ArrowDown"
      aria-expanded=${this.editing === bit}
      aria-pressed=${active}
      aria-disabled=${idle ? 'true' : nothing}
      ?data-idle=${!!rests}
      aria-description=${rests ? `${rests}${active ? channel ? ' Click to disconnect.' : ' Open SC to disconnect.' : ''}` : !channel
        ? `${active ? 'Connected' : 'Off'}. Click to view the source, amount and range. Opening settings keeps the connection as it is.`
        : `Amount ${amount}%. Click to ${active ? 'disconnect' : 'connect'}. Hold or press ↓ to edit ${edit}.`}
      @pointerdown=${(e: PointerEvent) => {
        this.cancelHold()
        this.held = false
        if (e.button === 0 && e.isPrimary && !idle)
          this.hold = window.setTimeout(() => {
            this.held = true
            void this.openAmount(bit)
          }, 440)
      }}
      @pointerup=${this.cancelHold}
      @pointerleave=${this.cancelHold}
      @pointercancel=${this.cancelHold}
      @contextmenu=${(e: Event) => {
        e.preventDefault()
        if (idle) return
        this.held = true
        void this.openAmount(bit)
      }}
      @keydown=${(e: KeyboardEvent) => {
        if (e.key === 'ArrowDown') {
          e.preventDefault()
          e.stopPropagation()
          if (!idle) void this.openAmount(bit)
        }
      }}
      @click=${(e: MouseEvent) => {
        this.cancelHold()
        if (idle || (this.held && e.detail)) return
        if (bit === 16) {
          if (this.editing === bit) this.closeAmount()
          else void this.openAmount(bit)
          return
        }
        this.editing = 0
        emit(this, 'map-lfo', { key: this.param, bit })
      }}
    >
      ${channel ?? 'SC'}
    </button>`
  }
  private sidechainEditor(label: string) {
    const key = this.param
    const connected = !!(this.mask & 16)
    const value = this.previewLink ?? {
      lane: this.sources?.chainLanes[key] ?? 0,
      amount: this.amounts?.[16] ?? 1,
      range: this.ranges?.[16],
    }
    const commit = (v: SidechainValue) => emit(this, 'route-amount', { key, bit: 16, ...v, range: v.range ?? null })
    return html`<sidechain-fields .param=${key} .label=${label} .value=${value} .base=${this.sources ?? defaults}
        @sc-edit=${(e: CustomEvent<SidechainValue>) => {
          if (connected) commit(e.detail)
          else this.previewLink = e.detail
        }}></sidechain-fields>
      <div class="row links">
        <button type="button" class="link-toggle" aria-label=${(connected ? 'Remove ' : 'Add ') + label + ' connection'}
          @click=${() => {
            if (!connected && this.previewLink) commit(this.previewLink)
            else emit(this, 'map-lfo', { key, bit: 16 })
            this.closeAmount()
          }}>${connected ? 'Disconnect' : 'Connect'}</button>
        ${this.inputLink(label)}
      </div>`
  }

  protected amountEditor(label: string) {
    const bit = this.editing
    const name = bit === 16 ? 'Sidechain' : 'LFO ' + channels[Math.log2(bit)]
    const value = Math.round((this.amounts?.[bit] ?? 1) * 100)
    return html`<div
      class="amount" popover=${this.docked ? nothing : 'manual'} role="group" aria-label=${name + ' mapping · ' + label}
      @toggle=${(event: ToggleEvent) => {
        if (event.newState === 'closed' && this.editing === bit) this.editing = 0
      }}
      @keydown=${(e: KeyboardEvent) => {
        e.stopPropagation()
        if (e.key === 'Escape' || (bit !== 16 && e.key === 'Enter' && e.composedPath()[0] instanceof HTMLInputElement)) {
          e.preventDefault()
          this.closeAmount()
        }
      }}
    >
      <div class="row">
        ${bit === 16 ? html`<strong>${label} · ${this.mask & bit ? 'Connected' : 'Preview'}</strong>`
          : html`<label for="amt">${name} amount <output>${value}%</output></label>`}
        <button class="map" aria-label="Close amount" aria-description=${bit === 16 && !(this.mask & bit) ? 'Discard this preview and return to SC.' : 'Return to the source button and keep your edits.'}
          @click=${this.closeAmount}>${icon('close', 14)}</button>
      </div>
      ${bit === 16 ? this.sidechainEditor(label) : html`<input
        id="amt"
        type="range"
        min="-100"
        max="100"
        step="1"
        .value=${String(value)}
        aria-description="Editing connects this route. Zero stops its effect and negative values reverse it. Escape closes the editor and keeps your changes."
        aria-label=${name + ' amount · ' + label}
        aria-valuetext=${value + '%'}
        style="--fill:${(value + 100) / 2}%"
        @input=${(e: Event) =>
          emit(this, 'route-amount', {
            key: this.param,
            bit,
            amount: (e.currentTarget as HTMLInputElement).valueAsNumber / 100,
          })}
      />
      <route-range
        .param=${this.param}
        .range=${this.ranges?.[bit]}
        .mic=${false}
        .depth=${this.sources?.[`depth${channels[Math.log2(bit)]!}`]}
        @edit-range=${(e: CustomEvent<RouteRange | null>) => emit(this, 'route-amount', { key: this.param, bit, amount: this.amounts?.[bit] ?? 1, range: e.detail })}
      >
      </route-range>`}
    </div>`
  }

  private inputLink(label: string) {
    // The destination window reads saved routes. Keep unsaved choices here until Connect.
    if (this.previewLink) return nothing
    const app = sensorRoute(this.sources?.chainLanes?.[this.param] ?? 0, this.chain?.mode === 'Water') ? 'Sens0R' : 'Input'
    return html`<button part="source" class="input-link" type="button" aria-label=${'Open ' + app + ' for ' + label}
      aria-description="Edit this connection in ${app} without changing the route."
      @click=${() => {
        this.editing = 0
        emit(this, 'open-input', { target: this.param })
      }}>${app} ↗</button>`
  }
  protected routeRow(label: string, inline = false) {
    return html`<div part="sockets" class="channels ${inline ? 'letters' : this.compact ? 'routing' : ''}" aria-label=${'Modulation · ' + label} role="group">
      ${!inline && this.compact ? 'LFO' : nothing}
      ${channels.map((letter, i) => this.routeButton(label, 1 << i, letter))}
      ${this.routeButton(label, 16, undefined, inline)}
      ${!inline && this.compact && !this.editing ? this.inputLink(label) : nothing}
    </div>`
  }
  protected override render() {
    const label = this.label ?? controls[this.param][0]
    return html`<div class="routes">${assignable(this.param) ? this.routeRow(label, true) : nothing}<slot></slot></div>
      ${this.editing ? this.amountEditor(label) : nothing}`
  }
}
customElements.define('parameter-routes', ParameterRoutes)
