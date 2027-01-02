import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, nothing, type LitElement, type ReactiveController } from 'lit'
import type { Request } from '@waterfallsim/studio/scene/input-source'
import { assignable } from '@waterfallsim/studio/scene/destinations'
import { isPictureLane, pictureTarget } from '@waterfallsim/studio/scene/scene-signals'
import { controls, type ChainLane, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'
import { editRoute, setConnection, sidechainConnection } from '@waterfallsim/studio/scene/routing'
import { slideHolds, slideIdles } from '@waterfallsim/studio/scene/rock-slide'
import { controlField, sidechainBankReady } from '@waterfallsim/studio/ui/events'
import { newConnection, signalName, targetLabel } from '@waterfallsim/studio/ui/input-routing'
import { ParameterRoutes } from '@waterfallsim/studio/ui/parameter-routes'

type Mapping = { valid?: () => boolean; name: string; connect: (key: Parameter) => void }
export type TargetMapping = Mapping & {
  button: HTMLButtonElement
  blocked: (key: Parameter) => string | undefined
  feedback: (cancel?: () => void) => void
  /** A host can opt into its own device addresses alongside Studio fields. */
  device?: (address: string) => string | undefined
}
type Source = (Mapping & { lane: ChainLane | 0 }) | TargetMapping
type Destination = { key: Parameter; control: HTMLElement } | { address: string; control: HTMLElement }

function destination(event: Event, devices: boolean): Destination | undefined {
  const path = event.composedPath().filter((node): node is HTMLElement => node instanceof HTMLElement)
  if (path.some(node => node.matches('app-preview,input-targets,sidechain-fields,route-amount,route-range,.pin,[inert]'))) return
  for (const control of path) {
    if (devices && control.dataset.mapTarget) return { address: control.dataset.mapTarget, control }
    const field = control instanceof ParameterRoutes ? control.param : controlField(control)
    if (field && Object.hasOwn(controls,field)) return { key: field as Parameter, control }
  }
}

/** The shell owns one pending gesture across windows. The scene owns every
 * completed connection, even if the source window closes during selection. */
export class ClickMapping implements ReactiveController {
  private pending?: Source & { owner: object; origin: HTMLElement }
  private replace?: { key: Parameter; control: HTMLElement; lane: number }
  private message = ''
  private highlight?: HTMLElement
  private down?: Destination & { x: number; y: number; value: string | undefined }
  private ignoreClick = false
  private listening?: AbortController
  constructor(private host: LitElement, private owner: () => object, private base: () => Settings,
    private commit: (patch: Partial<Settings>) => void, private inputMode: () => Request | undefined,
    private mapped: () => void) {
    host.addController(this)
    const arm = (e: Event) => {
      const origin = e.composedPath()[0] as HTMLElement
      this.clear()
      this.pending = { ...(e as CustomEvent<Source>).detail, owner:this.owner(), origin }
      if ('feedback' in this.pending) this.pending.feedback(this.cancel)
      this.listening = new AbortController()
      const options = { capture:true, passive:false, signal:this.listening.signal }
      inputDispatcher.register('mapping', event => {
        if (event.key === 'Escape') this.escape(event)
        else if (event.composedPath().includes(host)) this.capture(event)
      }, options.signal)
      // Choosing a different reading ends the old gesture. Keep focus on
      // the new choice and wait for its own Map click before capturing.
      host.addEventListener('select-signal', event => {
        if (!this.pending || !('lane' in this.pending) || this.pending.lane === (event as CustomEvent<number>).detail) return
        this.clear()
        this.host.requestUpdate()
      },options)
      for (const type of ['pointerdown','pointerup','pointercancel','touchstart','touchend','input','pointerover','pointerout','click','wheel'])
        host.addEventListener(type,this.capture,options)
      this.host.requestUpdate()
    }
    host.addEventListener('map-sidechain', arm)
    host.addEventListener('map-target', arm)
  }
  hostUpdate() {
    if (this.pending && (this.owner() !== this.pending.owner || this.pending.valid?.() === false)) this.clear()
    if (this.inspected && (this.inspected.owner !== this.owner() || !((this.base().routes[this.inspected.key] ?? 0) & 16))) this.clear()
  }
  hostDisconnected() { this.clear() }
  private escape = (event: KeyboardEvent) => {
    if (event.key !== 'Escape') return
    event.stopImmediatePropagation()
    event.preventDefault()
    this.cancel()
  }
  private clear() {
    this.listening?.abort()
    delete this.listening
    this.highlight?.removeAttribute('data-sc-target')
    delete this.highlight
    if (this.pending && 'feedback' in this.pending) this.pending.feedback()
    delete this.pending
    delete this.inspected
    delete this.replace
    delete this.down
    this.ignoreClick = false
    this.message = ''
  }
  private cancel = () => {
    const button = this.pending && 'button' in this.pending ? this.pending.button
      : this.pending?.origin.shadowRoot?.querySelector<HTMLButtonElement>('#add')
    this.clear()
    this.host.requestUpdate()
    button?.focus({preventScroll:true})
  }
  private capture = (event: Event) => {
    if (!this.pending) return
    if (event.type === 'pointerout') {
      this.highlight?.removeAttribute('data-sc-target')
      delete this.highlight
      return
    }
    const picked = destination(event, 'device' in this.pending && !!this.pending.device)
    if (event.type === 'pointerdown') {
      delete this.down
      this.ignoreClick = false
    }
    if (event.type === 'pointercancel') { this.ignoreClick = true; return }
    if (!picked) return
    const { control } = picked
    const key = 'address' in picked ? picked.address : picked.key
    const down = this.down && ('address' in this.down ? this.down.address : this.down.key)
    // A native thumb handles touch independently of pointerdown. Block
    // that default only on a range so the surrounding window still scrolls.
    const target = event.composedPath()[0]
    if (event.type === 'touchstart' && !(target instanceof HTMLInputElement && target.type === 'range')) return
    if (event.type === 'input') {
      if (!(target instanceof HTMLInputElement) || target.type !== 'range' || !this.down || down !== key) return
      if (this.down.value !== undefined) target.value = this.down.value
    }
    if (event.type === 'pointerover') {
      this.highlight = control
      control.setAttribute('data-sc-target','')
      return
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
      this.ignoreClick = !this.down || key !== down || Math.hypot(event.clientX-this.down.x,event.clientY-this.down.y) > 10 ||
        event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom
    }
    // Range inputs can consume a touch without producing a click. Finish
    // the tap once, suppressing any compatibility click on the newly
    // opened editor. Scrolling dispatches pointercancel and maps nothing.
    if (event.type === 'touchend' && !this.ignoreClick && down === key) this.choose(picked)
    if (event.type === 'click' && (!(event as MouseEvent).detail || !this.ignoreClick)) this.choose(picked)
    if (event instanceof KeyboardEvent && !event.repeat && (event.key === 'Enter' || event.key === ' ')) this.choose(picked)
  }
  private choose(picked: Destination, confirmed?: number) {
    const source = this.pending
    if (!source || source.owner !== this.owner() || source.valid?.() === false) return this.cancel()
    if ('address' in picked) {
      if (!('device' in source) || !source.device) return this.cancel()
      const reason = source.device(picked.address)
      if (reason) this.message = reason
      else this.clear()
      this.host.requestUpdate()
      return
    }
    const { key, control } = picked
    const base = this.base()
    const label = targetLabel(base,key)
    const active = !!((base.routes[key] ?? 0) & 16)
    const previous = base.chainLanes[key] ?? 0
    delete this.replace
    this.host.requestUpdate()
    if (!sidechainBankReady(control)) {
      this.message = 'Choose a dial on the active scene.'
      return
    }
    if (!assignable(key) || slideHolds(key,base) || slideIdles(key,base)) {
      this.message = label + ' cannot move here. Choose another control.'
      return
    }
    // Learning a sequencer target never changes the dial or replaces its SC source.
    if ('blocked' in source) {
      const blocked = source.blocked(key)
      if (blocked) {
        this.message = blocked
        return
      }
      this.clear()
      source.connect(key)
      return
    }
    if (isPictureLane(source.lane) && !pictureTarget(key)) {
      this.message = label + ' cannot use color. Choose a visual, water sound or effect.'
      return
    }
    if (active && previous !== source.lane && confirmed !== previous) {
      this.replace = { ...picked,lane:previous }
      this.message = label + ' uses ' + signalName(previous,this.inputMode()) + '.'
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
      const replace = this.replace
      return html`<div class="sc-mapping">
        <span role="status"><b>Mapping ${this.pending.name}</b> · ${this.message || 'Click a dial or slider in any app.'}</span>
        ${replace ? html`<button @click=${() => this.choose(replace,replace.lane)}>Replace</button>` : nothing}
        <button @click=${this.cancel}>Cancel</button>
      </div>`
    }
    // Some painted controls only expose their sockets in another view.
    const key = this.inspected?.key
    if (!key || this.inspected?.owner !== this.owner() || !((this.base().routes[key] ?? 0) & 16)) return nothing
    const base = this.base()
    return html`<div class="sc-mapping sc-inspect" @keydown=${inputDispatcher.focused((e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); this.close() }
    })}>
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
