import { html, nothing, type LitElement, type ReactiveController } from 'lit'
import type { Request } from '../sim/input-source'
import { assignable } from '../sim/destinations'
import { isPictureLane, pictureTarget } from '../sim/scene-signals'
import { controls, type ChainLane, type Parameter, type Settings } from '../sim/settings'
import { editRoute, setConnection, sidechainConnection } from '../sim/routing'
import { slideHolds, slideIdles } from '../sim/rock-slide'
import { controlField, sidechainBankReady } from './events'
import { newConnection, predict, signalName, targetLabel } from './input-routing'
import { ParameterRoutes } from './parameter-routes'

type Mapping = {
  valid?: (() => boolean) | undefined
  name: string
  connect: (key: Parameter) => void
  feedback: (cancel?: () => void, target?: string) => void
}
export type MappingSource = Mapping & { lane: ChainLane | 0 }
/** A second owner may borrow the gesture without creating an SC route. */
export type TargetMapping = Mapping & {
  button: HTMLElement
  blocked: (key: Parameter) => string | undefined
}
type Source = MappingSource | TargetMapping
type Destination = { key: Parameter; control: HTMLElement }

function destination(event: Event): Destination | undefined {
  const path = event.composedPath().filter((node): node is HTMLElement => node instanceof HTMLElement)
  if (path.some(node => node.matches('app-preview,quick-source,route-picker,input-targets,sidechain-fields,route-amount,route-range,.pin,[inert]'))) return
  for (const control of path) {
    const field = control instanceof ParameterRoutes ? control.param : controlField(control)
    if (field && Object.hasOwn(controls,field)) return { key: field as Parameter, control }
  }
}

/** The shell owns one pending gesture across windows. The scene owns every
 * completed connection, even if the source window closes during selection. */
export class ClickMapping implements ReactiveController {
  private pending?: Source & { owner: object; origin: HTMLElement }
  private message = ''
  private highlight?: Destination
  private down?: Destination & { x: number; y: number; value: string | undefined }
  private ignoreClick = false
  private listening?: AbortController
  constructor(private host: LitElement, private owner: () => object, private base: () => Settings,
    private commit: (patch: Partial<Settings>) => void, private inputMode: () => Request | undefined,
    private mapped: () => void) {
    host.addController(this)
    host.addEventListener('map-sidechain', this.arm)
    host.addEventListener('map-target', this.arm)
  }
  private arm = (e: Event) => {
    const host = this.host
    const origin = e.composedPath()[0] as HTMLElement
    this.clear()
    this.pending = { ...(e as CustomEvent<Source>).detail, owner:this.owner(), origin }
    this.pending.feedback(this.cancel)
    host.setAttribute('data-sc-map', 'lane' in this.pending ? isPictureLane(this.pending.lane) ? 'picture' : 'all' : 'target')
    this.listening = new AbortController()
    const options = { capture:true, signal:this.listening.signal }
    window.addEventListener('keydown',this.escape,options)
    // Choosing a different reading ends the old gesture. Keep focus on
    // the new choice and wait for its own Map click before capturing.
    host.addEventListener('select-signal', event => {
      if (!this.pending || !('lane' in this.pending) || this.pending.lane === (event as CustomEvent<number>).detail) return
      this.clear()
      this.host.requestUpdate()
    },options)
    // Focus events between siblings can stop at their common shadow host.
    // Follow the keyboard into the nested instrument for the next Tab.
    const seen = new WeakSet<ShadowRoot>()
    const enter = (event: Event) => {
      for (const root of event.composedPath()) {
        if (!(root instanceof ShadowRoot) || seen.has(root)) continue
        seen.add(root)
        root.addEventListener('focusin', enter, options)
      }
      this.aim(destination(event))
    }
    host.shadowRoot?.addEventListener('focusin', enter, options)
    for (const type of ['pointerdown','pointerup','pointercancel','touchstart','touchend','input','pointermove','pointerout','click','wheel','keydown'])
      host.addEventListener(type,this.capture,options)
    this.host.requestUpdate()
  }
  hostUpdate() {
    if (this.pending && (this.owner() !== this.pending.owner || this.pending.valid?.() === false)) this.clear()
    if (this.inspected && (this.inspected.owner !== this.owner() || !((this.base().routes[this.inspected.key] ?? 0) & 16))) this.clear()
  }
  hostDisconnected() { this.clear() }
  private escape = (event: KeyboardEvent) => {
    if (event.key !== 'Escape' || event.composedPath().some(node => node instanceof Element && node.matches('route-picker'))) return
    event.stopImmediatePropagation()
    event.preventDefault()
    this.cancel()
  }
  private clear() {
    this.listening?.abort()
    delete this.listening
    this.host.removeAttribute('data-sc-map')
    this.pending?.feedback()
    this.unmark()
    delete this.pending
    delete this.inspected
    delete this.down
    this.ignoreClick = false
    this.message = ''
  }
  private cancel = () => {
    const button = this.pending && 'button' in this.pending ? this.pending.button : this.pending?.origin.shadowRoot?.querySelector<HTMLButtonElement>('#add')
    this.clear()
    this.host.requestUpdate()
    button?.focus({preventScroll:true})
  }
  private unmark() {
    this.highlight?.control.removeAttribute('data-sc-target')
    if (this.highlight?.control instanceof ParameterRoutes) this.highlight.control.previewTravel()
    delete this.highlight
  }
  private aim(picked?: Destination) {
    const source = this.pending
    if (!source || (this.highlight?.control === picked?.control && this.highlight?.key === picked?.key)) return
    this.unmark()
    if (picked) {
      const { key, control } = picked
      const base = this.base()
      this.highlight = picked
      if ('blocked' in source) {
        const reason = source.blocked(key)
        control.setAttribute('data-sc-target', reason ? 'blocked' : 'target')
        this.message = targetLabel(base, key) + (reason ? ' · ' + reason : '')
        source.feedback(this.cancel, this.message)
        this.host.requestUpdate()
        return
      }
      const occupied = !!((base.routes[key] ?? 0) & 16)
      const allowed = assignable(key) && !slideHolds(key, base) && !slideIdles(key, base) &&
        (!isPictureLane(source.lane) || pictureTarget(key))
      control.setAttribute('data-sc-target', !allowed ? 'blocked' : occupied ? 'occupied' : 'free')
      if (allowed && !occupied && control instanceof ParameterRoutes) {
        const { amount, range } = newConnection(base, key, source.lane)
        const { quiet, peak } = predict(base, key, source.lane, amount, range)
        control.previewTravel(quiet, peak)
      }
      this.message = targetLabel(base, key) + (!allowed ? ' · Unavailable' :
        occupied ? ' · ' + signalName(base.chainLanes[key] ?? 0, this.inputMode()) : '')
    } else this.message = ''
    source.feedback(this.cancel, this.message)
    this.host.requestUpdate()
  }
  private capture = (event: Event) => {
    if (!this.pending) return
    if (event.type === 'pointerout') return this.aim()
    const picked = destination(event)
    if (event.type === 'pointermove') return this.aim(picked)
    if (event.type === 'pointerdown') {
      delete this.down
      this.ignoreClick = false
    }
    if (event.type === 'pointercancel') { this.ignoreClick = true; return }
    if (!picked) return
    const { key, control } = picked
    // A native thumb handles touch independently of pointerdown. Block
    // that default only on a range so the surrounding window still scrolls.
    const target = event.composedPath()[0]
    if (event.type === 'touchstart' && !(target instanceof HTMLInputElement && target.type === 'range')) return
    if (event.type === 'input') {
      if (!(target instanceof HTMLInputElement) || target.type !== 'range' || this.down?.key !== key) return
      if (this.down.value !== undefined) target.value = this.down.value
    }
    if (event instanceof KeyboardEvent && !['Enter',' ','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Home','End','PageUp','PageDown'].includes(event.key)) return
    if (event instanceof MouseEvent && event.button !== 0 && event.type !== 'wheel') return
    event.stopImmediatePropagation()
    // A native range changes on press. Cancel that default before any
    // instrument sees the press, then assign only on completed activation.
    if (event.type !== 'wheel') event.preventDefault()
    if (event.type === 'pointerdown' && event instanceof PointerEvent)
      this.down = { ...picked, x:event.clientX, y:event.clientY, value:target instanceof HTMLInputElement ? target.value : undefined }
    if (event.type === 'pointerup' && event instanceof PointerEvent) {
      const rect = control.getBoundingClientRect()
      this.ignoreClick = key !== this.down?.key || Math.hypot(event.clientX-this.down.x,event.clientY-this.down.y) > 10 ||
        event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom
    }
    // Range inputs can consume a touch without producing a click. Finish
    // the tap once, suppressing any compatibility click on the newly
    // opened editor. Scrolling dispatches pointercancel and maps nothing.
    if (event.type === 'touchend' && !this.ignoreClick && this.down?.key === key) this.choose(picked)
    if (event.type === 'click' && (!(event as MouseEvent).detail || !this.ignoreClick)) this.choose(picked)
    if (event instanceof KeyboardEvent && !event.repeat && (event.key === 'Enter' || event.key === ' ')) this.choose(picked)
  }
  private choose(picked: Destination) {
    const source = this.pending
    if (!source || source.owner !== this.owner() || source.valid?.() === false) return this.cancel()
    const { key, control } = picked
    const base = this.base()
    const label = targetLabel(base,key)
    const active = !!((base.routes[key] ?? 0) & 16)
    const previous = base.chainLanes[key] ?? 0
    this.host.requestUpdate()
    if (!sidechainBankReady(control)) {
      this.message = 'Choose a dial on the active scene.'
      return
    }
    if ('blocked' in source) {
      const reason = source.blocked(key)
      if (reason) {
        this.message = label + ' · ' + reason
        return
      }
      this.clear()
      source.connect(key)
      return
    }
    if (!assignable(key) || slideHolds(key,base) || slideIdles(key,base)) {
      this.message = label + ' cannot move here. Choose another control.'
      return
    }
    if (isPictureLane(source.lane) && !pictureTarget(key)) {
      this.message = label + ' cannot use color. Choose a visual, water sound or effect.'
      return
    }
    this.clear()
    if (!active || previous !== source.lane) {
      if (source.origin.isConnected) source.connect(key)
      else {
        const { lane,amount,range } = newConnection(base,key,source.lane)
        this.commit(editRoute(base,{ key,bit:16,lane,amount,range:range ?? null }))
      }
      const current = this.base()
      if (this.owner() === source.owner && ((current.routes[key] ?? 0) & 16) &&
          (current.chainLanes[key] ?? 0) === source.lane) this.mapped()
    }
    // Allow Lit to propagate the new mask through nested instrument panels.
    requestAnimationFrame(() => {
      if (!this.host.isConnected || this.owner() !== source.owner || !((this.base().routes[key] ?? 0) & 16)) return
      const row = control instanceof ParameterRoutes ? control
        : control.parentElement?.querySelector<ParameterRoutes>('parameter-routes')
      if (row?.isConnected && row.param === key && (row.mask & 16)) {
        void row.openAmount(16)
      } else {
        this.inspected = { key, owner:source.owner }
        this.host.requestUpdate()
        void this.host.updateComplete.then(() =>
          this.host.shadowRoot?.querySelector<HTMLButtonElement>('.sc-inspect button')?.focus({preventScroll:true}))
      }
    })
  }
  private inspected?: { key: Parameter; owner: object }
  render() {
    if (this.pending) {
      return html`<div class="sc-mapping">
        <span role="status"><b>Mapping ${this.pending.name}</b> → ${this.message || 'Dial or slider'}</span>
        <button @click=${this.cancel}>Cancel</button>
      </div>`
    }
    // Some painted controls only expose their sockets in another view.
    const key = this.inspected?.key
    if (!key || this.inspected?.owner !== this.owner() || !((this.base().routes[key] ?? 0) & 16)) return nothing
    const base = this.base()
    return html`<div class="sc-mapping sc-inspect" @keydown=${(e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); this.close() }
    }}>
      <b>${targetLabel(base,key)}</b><button @click=${this.close}>Done</button>
      <sidechain-fields active .param=${key} .base=${base} .label=${targetLabel(base,key)}
        .value=${sidechainConnection(base,key)}
        @tune=${(e:CustomEvent<Partial<Settings>>) => this.commit(e.detail)}
        @sc-edit=${(e:CustomEvent<ReturnType<typeof sidechainConnection>>) => {
          const { lane,amount,range } = e.detail
          this.commit(editRoute(this.base(),{key,bit:16,lane,amount,range:range ?? null}))
        }}></sidechain-fields>
      <button @click=${() => {
        this.commit(setConnection(this.base(),key,16,false))
        this.close()
      }}>Disconnect</button>
    </div>`
  }
  private close = () => { delete this.inspected; this.host.requestUpdate() }
}
