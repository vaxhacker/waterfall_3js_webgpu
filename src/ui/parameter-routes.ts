import { html, LitElement, nothing, type PropertyDeclarations, type PropertyValues } from 'lit'
import { assignable, channels, type Channel } from '../sim/modulation'
import { firstSceneLane, scoreSource } from '../sim/scene-signals'
import { slideHolds, slideIdles, slideLeads, slideRests } from '../sim/rock-slide'
import { controls, type Parameter, type RouteRange, type Settings } from '../sim/settings'
import type { Sidechain } from '../sim/sidechain'
import { sensorRoute } from './sensor-layout'
import { emit } from './events'
import { ExactText } from './exact-text'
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
const sidechainColor = '#fa91bc'
/** Every source as its bit in a route mask. */
export const sourceBits = [1, 2, 4, 8, 16] as const
const colorOf = (bit: number) => bit === 16 ? sidechainColor : lfoColors[channels[Math.log2(bit)]!]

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
    editing: { state: true },
    choice: { type: Boolean },
    details: { state: true },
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
  /** It belongs to a list of choices, where a number says nothing. */
  declare choice?: boolean
  /** A finger has the details open. */
  private declare details: boolean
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
    this.listenOutside(!!this.editing)
    this.linkSource(!!this.mapping || this.editing === 16)
  }
  override disconnectedCallback() {
    this.cancelHold()
    this.linkSource(false)
    this.listenOutside(false)
    this.editing = 0
    super.disconnectedCallback()
  }
  async openAmount(bit: number) {
    this.cancelHold()
    this.editing = bit
    await this.updateComplete
    const box = this.renderRoot.querySelector<HTMLElement>('.amount')
    const target = this.renderRoot.querySelector<HTMLElement>(`[data-bit="${bit}"]`)
    if (!box || !target || !this.isConnected || this.editing !== bit) return
    // Auto popovers dismiss on the very pointerup that ends a long hold.
    // Keep the top layer and close on the next outside interaction instead.
    if (box.showPopover && !this.docked) {
      if(!box.matches(':popover-open'))box.showPopover()
      const { left, bottom, top } = target.getBoundingClientRect()
      const x = Math.min(window.innerWidth - box.offsetWidth - 8, left - 20)
      const ceiling = window.innerHeight - box.offsetHeight - 8
      const y = bottom + 6 <= ceiling ? bottom + 6 : Math.min(ceiling, top - box.offsetHeight - 6)
      box.style.left = Math.max(8, x) + 'px'
      box.style.top = Math.max(8, y) + 'px'
      box.style.maxHeight = window.innerHeight - Math.max(8, y) - 8 + 'px'
    }
    box.querySelector<HTMLInputElement>('input')?.focus({ preventScroll: true })
  }
  protected closeAmount() {
    this.renderRoot.querySelector<HTMLButtonElement>(`[data-bit="${this.editing}"]`)?.focus({ preventScroll: true })
    this.editing = 0
  }
  protected routeButton(label: string, bit: number, channel?: Channel, inline = false) {
    const name = channel ? 'LFO ' + channel : 'Sidechain'
    const color = colorOf(bit)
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
      aria-description=${rests ? `${rests}${active ? ' Click to disconnect.' : ''}` : `Amount ${amount}%. Click to ${active ? 'disconnect' : 'connect'}. Hold or press ↓ to edit ${edit}.`}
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
        this.editing = 0
        emit(this, 'map-lfo', { key: this.param, bit })
      }}
    >
      ${channel ?? (inline ? 'SC' : '●')}
    </button>`
  }
  protected amountEditor(label: string) {
    const bit = this.editing
    const lane = this.sources?.chainLanes[this.param] ?? 0
    const name = bit === 16 ? 'Sidechain' : 'LFO ' + channels[Math.log2(bit)]
    const value = Math.round((this.amounts?.[bit] ?? 1) * 100)
    return html`<div
      class="amount" popover=${this.docked ? nothing : 'manual'} role="group" aria-label=${name + ' mapping · ' + label}
      @toggle=${(event: ToggleEvent) => {
        if (event.newState === 'closed' && this.editing === bit) this.editing = 0
      }}
      @keydown=${(e: KeyboardEvent) => {
        e.stopPropagation()
        if (e.key === 'Escape' || (e.key === 'Enter' && e.composedPath()[0] instanceof HTMLInputElement)) {
          e.preventDefault()
          this.closeAmount()
        }
      }}
    >
      <div class="row">
        <label for="amt">${name} amount <output>${value}%</output></label>
        <button class="map" aria-label="Close amount" aria-description="Return to the source button and keep your edits."
          @click=${this.closeAmount}>${icon('close', 14)}</button>
      </div>
      <input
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
      ${bit === 16
        ? html`<chain-lane
            .label=${label}
            .lane=${this.sources?.chainLanes[this.param]}
            @lane-change=${(e: CustomEvent<number>) =>
              emit(this, 'route-amount', { key: this.param, bit, amount: this.amounts?.[bit] ?? 1, lane: e.detail })}
          ></chain-lane>`
        : nothing}
      <route-range
        .param=${this.param}
        .range=${this.ranges?.[bit]}
        .mic=${bit === 16}
        .depth=${bit !== 16 ? this.sources?.[`depth${channels[Math.log2(bit)]!}`]
          : scoreSource(lane) ? 100 : lane >= firstSceneLane ? this.sources?.sceneDepth : this.sources?.chainDepth}
        @edit-range=${(e: CustomEvent<RouteRange | null>) => emit(this, 'route-amount', { key: this.param, bit, amount: this.amounts?.[bit] ?? 1, range: e.detail })}
      >
      </route-range>
      ${bit === 16 ? this.inputLink(label) : nothing}
    </div>`
  }

  private inputLink(label: string) {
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
  /** The connected sources, where the letters give way to a finger. */
  protected dots() {
    return this.mask ? html`<span class="dots" aria-hidden="true">${sourceBits.filter(bit => this.mask & bit)
      .map(bit => html`<i style=${`--signal:${colorOf(bit)}`}></i>`)}</span>` : nothing
  }
  /** Whether the value of the setting is nearby. It opens the same details. */
  private get valued() {
    const values = (this.getRootNode() as ParentNode).querySelectorAll<HTMLElement & { param?: Parameter }>('precise-value')
    return [...values].some(({ param }) => param === this.param)
  }
  // fields.ts loads setting-card, which is built on this element.
  protected override render() {
    const label = this.label ?? controls[this.param][0]
    return html`<div class="routes">${assignable(this.param) ? this.routeRow(label, true) : nothing}
        ${this.valued ? nothing : html`<button type="button" class="more" aria-label=${`Details · ${label}`} aria-haspopup="dialog" aria-expanded=${!!this.details}
          @click=${() => { this.details = !this.details }}>${this.dots()}${icon('sliders', 18)}</button>`}<slot></slot></div>
      ${this.editing ? this.amountEditor(label) : nothing}
      ${this.details ? html`<setting-card .param=${this.param} .label=${label} .exact=${new ExactText(this.param)} .bare=${this.choice} .anchor=${this}
        @card-close=${() => { this.details = false }}></setting-card>` : nothing}`
  }
}
customElements.define('parameter-routes', ParameterRoutes)
