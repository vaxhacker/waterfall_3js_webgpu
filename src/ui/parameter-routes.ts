import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, LitElement, nothing, type PropertyDeclarations, type PropertyValues } from 'lit'
import { keyed } from 'lit/directives/keyed.js'
import { channelOf, firstChannels, laterChannels, lfoBit, lfosIn } from '@waterfallsim/studio/scene/lfo-sources'
import { assignable, type Channel } from '@waterfallsim/studio/scene/modulation'
import '@waterfallsim/studio/ui/route-amount'
import '@waterfallsim/studio/ui/sidechain-fields'
import type { SidechainFields, SidechainValue } from '@waterfallsim/studio/ui/sidechain-fields'
import { sidechainConnection, setConnection } from '@waterfallsim/studio/scene/routing'
import type { Sidechain } from '@waterfallsim/studio/scene/sidechain'
import { slideHolds, slideIdles, slideLeads, slideRests } from '@waterfallsim/studio/scene/rock-slide'
import { controls, defaults, type Parameter, type RouteRange, type Settings } from '@waterfallsim/studio/scene/settings'
import { emit, sidechainBankReady } from '@waterfallsim/studio/ui/events'
import { controlAvailable, revealBank } from '@waterfallsim/studio/ui/concealed'
import { ControlScene } from '@waterfallsim/studio/ui/control-scene'
import { GestureAxis } from '@waterfallsim/studio/ui/gesture-axis'
import { icon } from '@waterfallsim/studio/ui/icons'
import { retireWhenHidden } from '@waterfallsim/studio/ui/scene-gesture'
import '@waterfallsim/studio/ui/route-range'
import focus from './styles/focus.css'
import slider from './styles/slider.css'
import panel from './styles/route-panel.css'
import styles from './styles/parameter-routes.css'

export const lfoColors: Record<Channel, string> = {
  A: 'var(--aqua)',
  B: '#ffb471',
  C: '#c9a4ff',
  D: '#ffe675',
  E: '#86b9ff',
  F: '#a9e56f',
  G: '#ff8d78',
  H: '#dfe7ee',
}

/** Nine sources do not fit under a small dial. A row shows four LFOs and the
 * sidechain, and a narrow key turns it to the other four. */
const halves: readonly (readonly Channel[])[] = [firstChannels, laterChannels]
const banks = halves.map(ids => ({
  name: ids[0] + '–' + ids.at(-1),
  sockets: ids.map(id => ({ id, bit: lfoBit(id) })),
  mask: ids.reduce((mask, id) => mask | lfoBit(id), 0),
}))
const bankWith = (mask: number) => banks.findIndex(bank => bank.mask & mask)

export function routeSockets(s: Settings, key: Parameter, label: string, scene?: object, compact = false, pin: unknown = nothing) {
  return html`<parameter-routes .compact=${compact} .scene=${scene} .param=${key} .label=${label} .sources=${s}
    .mask=${s.routes[key] ?? 0} .amounts=${s.routeAmounts?.[key]}
    .ranges=${s.routeRanges?.[key]}>${pin}</parameter-routes>`
}

interface Socket {
  visit: object | undefined
  key: Parameter
  bit: number
  connected: boolean
  button: HTMLElement
  watch: AbortController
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
    turned: { state: true },
  }
  declare mask: number
  declare scene?: object | undefined
  declare param: Parameter
  declare value: number
  declare label: string | undefined
  declare compact: boolean
  declare mapping: boolean
  /** Which four LFOs the row shows, 0 or 1. */
  protected declare turned: number
  declare amounts?: Partial<Record<number, number>>
  declare ranges?: Partial<Record<number, RouteRange>>
  declare sources?: Settings
  declare protected editing: number
  /** The amount editor opens in the row's own place instead of above the page. */
  protected get docked() { return false }
  private chain?: Sidechain
  private editor?: Socket
  private opening?: object
  private hold = 0
  private held = false

  private socket(button: HTMLElement, bit: number): Socket {
    return { button, bit, visit: this.scene, key: this.param, connected: !!(this.mask & bit), watch: new AbortController() }
  }
  // Blur and native range events can precede both Lit and the fold observer.
  private current(socket: Socket) {
    return socket.visit === this.scene && socket.key === this.param &&
      (!socket.connected || !!(this.mask & socket.bit)) && controlAvailable(socket.button)
  }
  private readonly retireEditor = () => {
    delete this.opening
    this.editing = 0
    delete this.chain
    this.editor?.watch.abort()
    delete this.editor
  }
  private readonly dismiss = (event: Event) => {
    if (!event.composedPath().includes(this)) this.retireEditor()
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
    // Open on the four that hold a connection. After that the player turns it.
    if (!this.hasUpdated || changed.has('param') || changed.has('scene'))
      this.turned = Math.max(0, bankWith(this.mask))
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
      if (this.editor && (this.mask & this.editor.bit)) this.editor.connected = true
    }
    if (this.editor && !this.editing) this.retireEditor()
  }
  constructor() {
    super()
    ControlScene.connect(this)
  }
  override disconnectedCallback() {
    this.retireSocket()
    this.retireEditor()
    super.disconnectedCallback()
  }
  async openAmount(bit: number) {
    revealBank(this)
    this.cancelHold()
    this.retireEditor()
    if (bit === 16) {
      if (!sidechainBankReady(this)) return
      if (this.compact && !this.hasAttribute('rotary')) {
        // Map can target a collapsed slider. Its SC socket exists only after
        // the strip renders. A new visit, unlink or second request wins.
        const { scene, param, mask } = this
        const opening = {}
        this.opening = opening
        this.mapping = true
        await this.updateComplete
        if (this.opening !== opening) return
        delete this.opening
        if (!this.mapping || this.scene !== scene || this.param !== param || ((mask & bit) && !(this.mask & bit))) return
      }
    }
    const turned = bankWith(bit)
    if (turned >= 0 && turned !== this.turned) {
      this.turned = turned
      await this.updateComplete
    }
    const target = this.renderRoot.querySelector<HTMLElement>(`[data-bit="${bit}"]`)
    if (!target || !controlAvailable(target)) return
    if (bit === 16) emit(this, 'get-chain', (chain: Sidechain) => { this.chain = chain })
    const editor = this.socket(target, bit)
    this.editor = editor
    const { signal } = editor.watch
    // Keyboard and long-press editors outlive the pointer that opened them.
    retireWhenHidden(target, signal, this.retireEditor)
    for (const name of ['pointerdown', 'focusin'])
      document.addEventListener(name, this.dismiss, { capture: true, signal })
    this.editing = bit
    await this.updateComplete
    if (this.editor !== editor) return
    const box = this.renderRoot.querySelector<HTMLElement>('.amount')
    if (!box || !this.current(editor)) return this.retireEditor()
    // Auto popovers dismiss on the very pointerup that ends a long hold.
    // Keep the top layer and close on the next outside interaction instead.
    if (box.showPopover && !this.docked) {
      if(!box.matches(':popover-open'))box.showPopover()
      // Reposition when the player expands the range editor.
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
      window.addEventListener('resize', place, { signal })
      signal.addEventListener('abort', () => size.disconnect(), { once: true })
      place()
    }
    if (bit === 16) await box.querySelector<SidechainFields>('sidechain-fields')?.focusAmount()
    else if (!this.scrub?.moved) box.querySelector<HTMLElement>('route-amount')?.focus()
  }
  protected closeAmount() {
    this.renderRoot.querySelector<HTMLButtonElement>(`[data-bit="${this.editing}"]`)?.focus({ preventScroll: true })
    this.editing = 0
  }
  private scrub?: Socket & {
    id: number; x: number
    axis: GestureAxis | undefined; moved: boolean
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
    if (!drag?.moved || !drag.axis || !this.current(drag)) return
    const current = this.amounts?.[drag.bit] ?? 1
    const before = drag.axis.cancel(current)
    if (before !== current) this.setAmount(drag, before)
  }
  private setAmount({ key, bit }: Socket, amount: number) {
    emit(this, 'route-amount', { key, bit, amount })
  }
  private move = (e: PointerEvent) => {
    const drag = this.scrub
    if (!drag?.axis || drag.id !== e.pointerId) return
    if (!this.current(drag)) return this.retireSocket()
    const distance = e.clientX - drag.x
    if (!drag.moved) {
      if (Math.abs(distance) < 6) return
      drag.moved = this.held = true
      void this.openAmount(drag.bit)
    }
    const current = this.amounts?.[drag.bit] ?? 1
    const amount = Math.max(-100, Math.min(100, Math.round(drag.axis.start * 100 + distance))) / 100
    const next = drag.axis.move(amount, current)
    if (next !== current) this.setAmount(drag, next)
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
        if (e.button !== 0 || !e.isPrimary || idle || (this.scrub && this.scrub.id !== e.pointerId)) return
        this.held = false
        if (!channel) return
        this.releaseDrag()
        const button = e.currentTarget as HTMLElement
        const socket = this.socket(button, bit)
        const { signal } = socket.watch
        const axis = socket.connected ? new GestureAxis(this.amounts?.[bit] ?? 1) : undefined
        this.scrub = { ...socket, id: e.pointerId, x: e.clientX, axis, moved: false }
        retireWhenHidden(button, signal, this.retireSocket)
        window.addEventListener('blur', this.interrupt, { signal })
        window.addEventListener('pointerup', up => this.releaseDrag(up), { capture: true, signal })
        window.addEventListener('pointercancel', cancel => {
          if (cancel.pointerId === e.pointerId) this.interrupt()
        }, { capture: true, signal })
        if (axis) {
          button.setPointerCapture(e.pointerId)
          inputDispatcher.register('drag', this.escapeDrag, signal)
        }
        this.hold = window.setTimeout(() => {
          this.held = true
          if (this.current(socket)) void this.openAmount(bit)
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
      @keydown=${inputDispatcher.focused((e: KeyboardEvent) => {
        if (e.key !== 'ArrowDown') return
        e.preventDefault()
        e.stopPropagation()
        if (!idle) void this.openAmount(bit)
      })}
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
  /** The LFOs of this bank. A source in the other one lights the key. */
  protected get bank() { return banks[this.turned]!.sockets }
  protected lfoButtons(label: string) {
    const other = banks[1 - this.turned]!, [hidden] = lfosIn(this.mask & other.mask)
    return html`${this.bank.map(({ id, bit }) => this.routeButton(label, bit, id))}
      <button type="button" class="turn" part="turn" ?data-lit=${!!hidden}
        style=${hidden ? '--signal:' + lfoColors[hidden] : nothing}
        aria-label=${'LFO ' + other.name + ' · ' + label} data-tip=${'LFO ' + other.name}
        @click=${() => {
          this.retireSocket()
          this.editing = 0
          this.turned = 1 - this.turned
        }}>${this.turned ? '‹' : '›'}</button>`
  }
  protected amountEditor(label: string) {
    const editor = this.editor
    if (!editor) return nothing
    const { key, bit } = editor
    const active = () => this.editor === editor && this.editing === bit && this.current(editor)
    const sc = bit === 16
    const channel = channelOf(bit)
    const name = sc ? 'SC' : 'LFO ' + channel
    const base = this.chain?.base?.() ?? this.sources ?? defaults
    const amount = this.amounts?.[bit] ?? 1
    const depth = channel ? this.sources?.[`depth${channel}`] : undefined
    return keyed(editor, html`<div class="amount route-panel" popover=${this.docked ? nothing : 'manual'} role="group"
      aria-label=${name + ' mapping · ' + label}
      @keydown=${inputDispatcher.focused((e: KeyboardEvent) => {
        e.stopPropagation()
        if (e.key === 'Escape' || (e.key === 'Enter' && e.composedPath()[0] instanceof HTMLInputElement)) {
          e.preventDefault()
          if (active()) this.closeAmount()
        }
      })}>
      <div class="row route-title">
        <b style=${'--signal:' + (channel ? lfoColors[channel] : '#fa91bc')}>${name}</b>
        <strong>${label}</strong>
        <button class="map route-key" aria-label="Close amount" @click=${() => { if (active()) this.closeAmount() }}>${icon('close', 14)}</button>
      </div>
      ${sc ? html`<sidechain-fields .base=${base} .param=${this.param} .label=${label}
        .active=${!!(this.mask & bit)} .value=${sidechainConnection(base, this.param)}
        @tune=${(event: Event) => { if (!active() || !sidechainBankReady(this)) event.stopPropagation() }}
        @sc-edit=${({ detail }: CustomEvent<SidechainValue>) => {
          if (active() && sidechainBankReady(this)) emit(this, 'route-amount', {
            key: this.param, bit, lane: detail.lane, amount: detail.amount, range: detail.range ?? null,
          })
        }}></sidechain-fields>
        ${this.mask & bit ? html`<div class="row links"><button class="route-key remove" @click=${() => {
          if (!active() || !sidechainBankReady(this)) return
          this.closeAmount()
          emit(this, 'tune', setConnection(base, this.param, bit, false))
        }}>Disconnect</button></div>` : nothing}` : html`
      <route-amount .label=${name + ' amount · ' + label} .amount=${amount}
        @edit-amount=${(e: CustomEvent<number>) => { if (active()) this.setAmount(editor, e.detail) }}></route-amount>
      <route-range .param=${key} .range=${this.ranges?.[bit]} .depth=${depth}
        @edit-range=${(e: CustomEvent<RouteRange | null>) => {
          if (active()) emit(this, 'route-amount', { key, bit, amount: this.amounts?.[bit] ?? 1, range: e.detail })
        }}></route-range>
      <div class="row links">
        <small>${depth === undefined ? '' : 'Shared depth ' + depth + '%'}</small>
        <button class="link-toggle route-key" @click=${() => {
          if (!active()) return
          this.closeAmount()
          if (this.current(editor)) emit(this, 'map-lfo', { key, bit })
        }}>${this.mask & bit ? 'Disconnect' : 'Connect'}</button>
      </div>`}
    </div>`)
  }
  protected mapButton(label: string) {
    const mapped = [...lfosIn(this.mask), ...(this.mask & 16 ? ['Sidechain'] : [])].join(', ')
    return html`<button
      class=${mapped ? 'map active' : 'map'}
      aria-label=${'Map LFO · ' + label}
      aria-expanded=${!!this.mapping}
      aria-description=${
        (mapped ? 'Mapped to ' + mapped + '. ' : '') +
        'Choose A–H for an oscillator. Drag a connected letter for amount or click to edit. SC shows the source, amount and range here.'
      }
      @click=${() => {
        this.mapping = !this.mapping
        this.editing = 0
      }}
    >
      ${icon('math', 17)}
    </button>`
  }
  override connectedCallback() {
    super.connectedCallback()
    if (this.hasUpdated) this.announceRoutes()
  }
  protected override firstUpdated() { this.announceRoutes() }
  private announceRoutes() {
    if (this.renderRoot.querySelector('[part=sockets]')) emit(this, 'routes-available', null)
  }
  protected routeRow(label: string, inline = false) {
    return html`<div part="sockets" ?data-unused=${!this.mask && !this.editing && !this.mapping}
      class="channels ${inline ? 'letters' : this.compact ? 'routing' : ''}" aria-label=${'Modulation · ' + label} role="group">
      ${!inline && this.compact ? 'LFO' : nothing}
      ${this.lfoButtons(label)}
      ${this.routeButton(label, 16)}
    </div>`
  }
  protected override render() {
    const label = this.label ?? controls[this.param][0]
    const mappable = assignable(this.param)
    return html`<div class="routes">
        ${!mappable ? nothing : this.compact ? this.mapButton(label) : this.routeRow(label, true)}
        <slot></slot>
      </div>
      ${mappable && this.compact && this.mapping ? this.routeRow(label, true) : nothing}
      ${this.editing ? this.amountEditor(label) : nothing}`
  }
}
customElements.define('parameter-routes', ParameterRoutes)
