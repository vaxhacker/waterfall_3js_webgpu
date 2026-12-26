import { html, LitElement, nothing } from 'lit'
import type { VideoFeed } from '../../../renderer/windows/video-monitor'
import { effectState, type MoonbeamKey, type MoonEffect, type MoonState, type MoonView } from '../../../simulation/sky/moon/moonlight'
import { controls, type Settings } from '../../../simulation/settings/settings'
import { advice } from '../../settings/advice'
import '../../controls/drag-target'
import type { Pull } from '../../controls/drag-target'
import { emit } from '../../controls/events'
import { glassLayout, opticAt, paintGuides, share, type Guides, type Spot } from './moon-guides'
import { glassPlan, opticFor, opticKeys, opticName, optics, spreadFor, trimName, type GlassPlan, type Optic } from './moon-optics'
import './moon-projection'
import type { MoonProjection } from './moon-projection'
import '../../controls/precise-value'
import { oneWay, PressDrag, snap } from '../../controls/press-drag'
import styles from './moon-glass.css'

export const trimText = (key: MoonbeamKey, value: number) => {
  const [, , , step, unit] = controls[key]
  return value.toFixed(String(step).split('.')[1]?.length ?? 0) + unit
}
const effects: Record<Optic, MoonEffect> = { light: 'light', beams: 'beams', mist: 'mist', bow: 'bow', glint: 'glint' }
/** A sideways pull changes a second setting of the same light. */
const across: Partial<Record<Optic, readonly [MoonbeamKey, number]>> = { light: ['moonCorona', .79], beams: ['moonBeamWidth', 1.07] }

/** The sight glass: an example waterfall under the enlarged moon, with a grip on
 * every light in it. Pull a grip to change the light, press it for the rest
 * of its settings, press its figure to type. The slot holds what the
 * instrument prints on the glass.
 *
 * @fires tune
 * @fires aim with the setting that a hand has just taken
 * @fires inspect with the setting whose grip was pressed
 * @fires clear for a press on clear glass */
export class MoonGlass extends LitElement {
  static override styles = styles
  static override properties = {
    settings: { attribute: false }, live: { attribute: false }, state: { attribute: false }, view: { attribute: false },
    watchVideo: { attribute: false }, wide: { type: Boolean, reflect: true }, active: {}, param: {}, open: { type: Boolean }, quiet: { type: Boolean }, summary: {},
    plan: { state: true }, near: { state: true }, held: { state: true }, pulled: { state: true },
  }
  declare settings: Settings
  declare live: Settings
  declare state: MoonState
  declare view?: MoonView | undefined
  declare watchVideo?: VideoFeed | undefined
  declare wide: boolean
  /** The optic in hand and the one of its settings on show. */
  declare active: Optic
  declare param: MoonbeamKey
  /** The console shows the settings of the optic in hand. */
  declare open: boolean
  /** The console shows something else, so no grip is lit. */
  declare quiet: boolean
  declare summary: string
  declare private plan: GlassPlan
  declare private near: Optic | ''
  declare private held: Optic | ''
  declare private pulled: Optic | ''
  private pull: { key: MoonbeamKey, optic: Optic, side: number, from: Settings, travel: ReturnType<typeof oneWay> } | undefined
  private drawn = ''
  private readonly bare = new PressDrag()
  private readonly resize = new ResizeObserver(entries => {
    const box = entries.at(-1)?.contentRect
    if (!box?.width || !box.height) return
    this.plan = this.wide ? glassPlan(1052, 586, false) : glassPlan(Math.round(box.width), Math.round(box.height), true)
  })

  constructor() {
    super()
    this.wide = true
    this.plan = glassPlan(1052, 586, false)
    this.active = 'beams'
    this.param = 'moonBeamWidth'
    this.open = this.quiet = false
    this.near = this.held = this.pulled = this.summary = ''
  }
  override connectedCallback() {
    super.connectedCallback()
    this.resize.observe(this)
  }
  override disconnectedCallback() {
    this.resize.disconnect()
    super.disconnectedCallback()
  }
  /** Draw this picture with other trims and the moon they give, for a preset. */
  readonly print = (canvas: HTMLCanvasElement, patch: Partial<Settings>, state: MoonState) =>
    this.renderRoot.querySelector<MoonProjection>('moon-projection')?.print(canvas, patch, state)

  /** The setting that a grip shows and moves. */
  private sight(id: Optic) { return id === this.active && (this.open || this.pulled) ? this.param : opticKeys[id][0] }
  private aim(param: MoonbeamKey) { emit(this, 'aim', param) }

  private grab(key: MoonbeamKey, side = 1) {
    const optic = opticFor(key) ?? 'beams'
    this.pull = { key, optic, side, from: this.settings, travel: oneWay() }
    this.pulled = optic
    this.aim(key)
  }
  private set(key: MoonbeamKey, value: number) {
    const [, min, max, step] = controls[key], next = snap(value, min, max, step)
    return next === this.settings[key] ? {} : { [key]: next }
  }
  /** Travel is a share of the whole range. */
  private moved(key: MoonbeamKey, travel: number) {
    const from = this.pull?.from[key] ?? this.settings[key], [, min, max] = controls[key]
    return this.set(key, key === 'moonBeamWidth' ? spreadFor(share(key, from) + travel) : from + travel * (max - min))
  }
  private draw({ across: right, up }: Pull) {
    const { pull, plan } = this
    if (!pull) return
    const reach = (this.clientWidth / plan.width || 1) * (plan.phone ? 168 : 232), x = right / reach, y = up / reach
    const level = opticKeys[pull.optic][0], side = across[pull.optic]
    let patch: Partial<Settings>
    if (side && (pull.key === level || pull.key === side[0])) {
      // A pull that is nearly straight stays on its own axis.
      const flat = Math.abs(up) < Math.max(4, Math.abs(right) * .16), upright = Math.abs(right) < Math.max(4, Math.abs(up) * .16)
      patch = { ...this.moved(level, flat ? 0 : y), ...this.moved(side[0], upright ? 0 : x * pull.side * side[1]) }
      this.aim(Math.abs(right) > Math.abs(up) ? side[0] : level)
    } else patch = this.moved(pull.key, pull.travel(right, -up) / reach)
    if (Object.keys(patch).length) emit(this, 'tune', patch)
  }
  private readonly drop = () => {
    this.pull = undefined
    this.pulled = ''
  }
  private step(id: Optic, { across: right, up }: Pull, key = this.sight(id)) {
    const side = across[id], target = right && side && key === opticKeys[id][0] ? side[0] : key
    this.aim(target)
    const patch = this.set(target, this.settings[target] + (right || up) * controls[target][3])
    if (Object.keys(patch).length) emit(this, 'tune', patch)
  }
  private at(event: PointerEvent): Spot {
    const box = this.getBoundingClientRect(), { width, height } = this.plan
    return [(event.clientX - box.left) * width / box.width, (event.clientY - box.top) * height / box.height]
  }
  private readonly take = (event: PointerEvent) => {
    const spot = this.at(event), key = opticAt(this.plan, ...spot)
    this.bare.start(event, {
      press: () => emit(this, 'clear', undefined),
      begin: () => this.grab(opticFor(key) === this.active && this.open ? this.param : key, spot[0] < this.plan.moon.x ? -1 : 1),
      move: (right, down) => this.draw({ across: right, up: -down }),
      end: this.drop,
    })
  }
  private readonly hover = (event: PointerEvent) => {
    this.bare.move(event)
    if (event.pointerType === 'touch' || this.pull) return
    const [x, y] = this.at(event), { moon, phone } = this.plan, { beams, grips } = glassLayout(this.plan, this.settings)
    let near: Optic | '' = '', reach = phone ? 50 : 94
    const spots = [...beams.map(spot => ['beams', spot] as const), ...Object.entries(grips) as [Optic, Spot][]]
    for (const [id, spot] of spots) {
      const d = Math.hypot(x - spot[0], y - spot[1])
      if (d < reach) {
        reach = d
        near = id
      }
    }
    if (!near && Math.hypot(x - moon.x, y - moon.y) < moon.radius + 38) near = 'light'
    this.near = near
  }
  private readonly leave = () => { this.near = '' }

  protected override updated() {
    const canvas = this.renderRoot.querySelector<HTMLCanvasElement>('.guide'), c = canvas?.getContext('2d'), { plan, active } = this
    if (!canvas || !c) return
    const guides = { active: this.quiet ? undefined : active, open: this.open, sight: {}, level: {} } as Guides
    for (const id of optics) {
      guides.sight[id] = this.sight(id)
      guides.level[id] = this.pulled === id || this.near === id || this.held === id ? 1 : this.open && id === active ? .67 : 0
    }
    const drawn = JSON.stringify([plan, guides, optics.map(id => this.settings[guides.sight[id]]), this.settings.moonBeamWidth])
    if (drawn === this.drawn) return
    this.drawn = drawn
    if (canvas.width !== plan.width * 2) canvas.width = plan.width * 2
    if (canvas.height !== plan.height * 2) canvas.height = plan.height * 2
    c.setTransform(2, 0, 0, 2, 0, 0)
    paintGuides(c, plan, glassLayout(plan, this.settings), this.settings, guides)
  }
  private place([x, y]: Spot) { return `left:${x / this.plan.width * 100}%;top:${y / this.plan.height * 100}%` }

  private grip(id: Optic, spot: Spot, name: string, options: { side?: number, key?: MoonbeamKey, press?: MoonbeamKey } = {}) {
    const key = options.key ?? this.sight(id), [, min, max] = controls[key]
    const sideways = across[id] && !options.key ? ` Pull ${id === 'beams' ? 'outward for spread' : 'sideways for glow'}.` : ''
    return html`<drag-target class="grip" data-grip=${options.key ?? id} style=${this.place(spot)} .label=${name}
      .value=${this.settings[key]} .min=${min} .max=${max} .text=${`${trimName[key]} ${trimText(key, this.settings[key])}`}
      .hint=${`${advice[key] ?? ''} Pull up for more.${sideways} Press for its settings.`} .expanded=${this.open && this.active === id}
      @pull-start=${() => this.grab(key, options.side)} @pull=${(e: CustomEvent<Pull>) => this.draw(e.detail)} @pull-end=${this.drop}
      @step=${(e: CustomEvent<Pull>) => this.step(id, e.detail, key)} @press=${() => emit(this, 'inspect', options.press ?? opticKeys[id][0])}
      @focusin=${() => { this.held = id }} @focusout=${() => { this.held = '' }}></drag-target>`
  }
  private name(id: Optic, spot: Spot) {
    const key = this.sight(id), { reason } = effectState(this.live, this.state, effects[id], this.view)
    const lit = id === this.active && !this.quiet, near = this.near === id || this.held === id
    const right = this.plan.phone && (id === 'light' || id === 'bow')
    return html`<div class="name" data-optic=${id} style=${this.place(spot)} ?data-active=${lit} ?data-near=${near} ?data-right=${right}
      ?data-idle=${!!reason} ?data-muted=${(this.quiet || this.open) && !lit && !near}>
      <drag-target quiet .hint=${reason ? `${opticName[id]} · ${reason}` : ''} .label=${opticName[id]} @press=${() => emit(this, 'inspect', opticKeys[id][0])}
        @pull-start=${() => this.grab(key)} @pull=${(e: CustomEvent<Pull>) => this.draw(e.detail)} @pull-end=${this.drop}
        @step=${(e: CustomEvent<Pull>) => this.step(id, e.detail)}>${trimName[key]}</drag-target>
      ${lit || near ? html`<precise-value .param=${key} .label=${controls[key][0]} .value=${this.settings[key]} .text=${trimText(key, this.settings[key])}
        @focusin=${() => { this.held = id; this.aim(key) }} @focusout=${() => { this.held = '' }}></precise-value>` : nothing}
    </div>`
  }
  protected override render() {
    const { plan } = this, { beams, grips, halo, names } = glassLayout(plan, this.settings), { x, y, radius } = plan.moon
    return html`<div class="glass" @pointermove=${this.hover} @pointerleave=${this.leave}>
      <moon-projection .settings=${this.live} .state=${this.state} .plan=${plan} .watchVideo=${this.watchVideo} .label=${this.summary}></moon-projection>
      <canvas class="guide" aria-hidden="true"></canvas>
      <div class="bare" @pointerdown=${this.take} @pointerup=${this.bare.end} @pointercancel=${this.bare.cancel}></div>
      <drag-target quiet class="disc" .label=${'Moonlight'} style=${`${this.place([x - radius, y - radius])};width:${radius * 2 / plan.width * 100}%`}
        @pull-start=${() => this.grab(this.sight('light'))} @pull=${(e: CustomEvent<Pull>) => this.draw(e.detail)} @pull-end=${this.drop}
        @step=${(e: CustomEvent<Pull>) => this.step('light', e.detail)} @press=${() => emit(this, 'inspect', 'moonLight')}></drag-target>
      ${optics.map(id => this.name(id, names[id]))}
      ${this.grip('light', grips.light, 'Moonlight')}
      ${this.open && this.active === 'light' ? this.grip('light', halo, 'Lunar halo', { key: 'moonRing', press: 'moonRing' }) : nothing}
      ${this.grip('beams', beams[0]!, 'Moon beams, left', { side: -1, press: 'moonBeamWidth' })}
      ${this.grip('beams', beams[1]!, 'Moon beams, right', { press: 'moonBeamWidth' })}
      ${this.grip('mist', grips.mist, 'Moonlit mist')}${this.grip('bow', grips.bow, 'Moonbow')}${this.grip('glint', grips.glint, 'Silver glint')}
      <slot></slot>
    </div>`
  }
}
customElements.define('moon-glass', MoonGlass)
