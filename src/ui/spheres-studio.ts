import { html, nothing, type PropertyValues } from 'lit'
import { controls, type Parameter, type Settings } from '../sim/settings'
import { sliderLabel } from './catalog'
import { type Field, SettingsPanel } from './fields'
import { KeepFocus } from './keep-focus'
import './maker-mark'
import './orb-stop'
import type { OrbStop } from './orb-stop'
import './preset-picker'
import './record-sleeve'
import type { RecordSleeve } from './record-sleeve'
import { revealSetting } from './reveal'
import { counted, pageOf, placeKeys, reach, type Sleeve, sleeve, type SphereFeed, sphereKeys, type SphereKey, spherePages, spheresChanged, type Spot, unreach, valueText } from './spheres-layout'
import { StopSeats } from './stop-seats'
import { sphereBank } from './suspended'
import styles from './styles/spheres-studio.css'

const anchors = sphereBank.groups!.find(({ fields }) => fields.includes('orbAnchor'))!.recipes as readonly { name: string; patch: Partial<Settings>; description: string }[]
const [, slowest, fastest] = controls.orbTether
/** Tether frequency runs along a short rule beside its orb. */
const rule = 58
const along = (hertz: number) => rule * Math.sqrt((hertz - slowest) / (fastest - slowest))
const hertz = (pixels: number) => slowest + (fastest - slowest) * (Math.min(rule, Math.max(0, pixels)) / rule) ** 2
/** Room for each name and value beside its stop. */
const cards = { stretch: { width: 157, height: 27 }, centre: { width: 173, height: 46 }, tether: { width: 180, height: 27 } }
const small = { stretch: { width: 142, height: 22 }, centre: { width: 156, height: 39 }, tether: { width: 163, height: 22 } }
const owned = (key: unknown): key is SphereKey => sphereKeys.includes(key as SphereKey)

/** Spheres: the scene's suspended cluster as liquid chrome on a record sleeve.
 * The orbs are the scene's own. Every stop, switch and rule is an ordinary
 * edit of one of its settings. */
export class SpheresStudio extends SettingsPanel {
  static override styles = [...super.styles, styles]
  static override properties = {
    live: { attribute: false, hasChanged: spheresChanged },
    running: { type: Boolean },
    preview: { type: Boolean, reflect: true },
    readSpheres: { attribute: false },
    page: { state: true },
    chosen: { state: true },
    size: { state: true },
  }
  declare live?: Settings
  declare running?: boolean
  declare preview?: boolean
  declare readSpheres?: SphereFeed
  /** The open line of the index. */
  declare page: number
  /** The setting on the strip: the last one touched or focused. */
  private declare chosen: SphereKey
  private declare size: string
  private layout: Sleeve = sleeve(640, 756)
  private readonly fit = new ResizeObserver(([entry]) => {
    if (!entry) return
    const { width, height } = entry.contentRect
    if (width && height) this.size = `${Math.round(width)} ${Math.round(height)}`
  })

  constructor() {
    super()
    this.page = 0
    this.chosen = 'orbCount'
    this.size = '640 756'
    new KeepFocus(this, () => this.renderRoot.querySelector<HTMLElement>('.sw button:enabled')?.focus({ preventScroll: true }))
  }
  override connectedCallback() {
    super.connectedCallback()
    if (this.hasUpdated) this.watchSize()
  }
  override disconnectedCallback() {
    this.fit.disconnect()
    super.disconnectedCallback()
  }
  protected override firstUpdated() { this.watchSize() }
  private watchSize() {
    const face = this.renderRoot.querySelector('article')
    if (face) this.fit.observe(face)
  }
  protected override shouldUpdate(changed: PropertyValues<this>) {
    // The picture reads the moving values itself. Only the strip prints one.
    const picture = this.renderRoot instanceof ShadowRoot ? this.renderRoot.querySelector<RecordSleeve>('record-sleeve') : undefined
    if (picture && this.live) picture.live = this.live
    const was = changed.get('live')
    if (this.hasUpdated && changed.size === 1 && was && this.live && was[this.chosen] === this.live[this.chosen]) return false
    return super.shouldUpdate(changed)
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    super.willUpdate(changed)
    const [width = 640, height = 756] = this.size.split(' ').map(Number)
    if (width !== this.layout.width || height !== this.layout.height) this.layout = sleeve(width, height)
  }
  protected override updated() {
    const picture = this.renderRoot.querySelector<RecordSleeve>('record-sleeve')
    if (!picture) return
    picture.live = this.live ?? this.settings
    picture.place = this.place
    picture.busy = this.busy
  }

  /** Search opens the right line of the index first. */
  async reveal(field: Field) {
    const page = pageOf(field)
    if (page < 0 || !owned(field)) return false
    this.page = page
    this.chosen = field
    await this.updateComplete
    return revealSetting(this, field)
  }
  /** River at the end of the scale means the river, as its button does. */
  private moors(patch: Partial<Settings>) { return patch.orbAnchor === 2 && !patch.riverEnabled && !this.settings.riverEnabled }
  private readonly take = (event: Event) => {
    if (event.type === 'tune' && this.moors((event as CustomEvent<Partial<Settings>>).detail)) {
      event.stopPropagation()
      this.tune({ orbAnchor: 2, riverEnabled: true })
      this.chosen = 'orbAnchor'
      return
    }
    const keys = event.type === 'tune' ? Object.keys((event as CustomEvent<object>).detail) : []
    const key = keys.length ? keys.length === 1 ? keys[0] : undefined
      : event.composedPath().find((el): el is HTMLElement => el instanceof HTMLElement && !!el.dataset.key)?.dataset.key
    if (owned(key)) this.chosen = key
  }

  /** Keep the stops around the middle orb, off the liquid and on the sleeve. */
  private readonly place = (spots: readonly Spot[]) => {
    const [orb] = spots, { spine, side, phone, width } = this.layout
    if (!orb) return
    const room = { left: spine, right: width, bottom: side, inset: phone ? 16 : 18, gap: phone ? 14 : 15 }, taken: Parameters<StopSeats['seat']>[3] = []
    if (!phone) taken.push({ x: spine, y: side - 34, width: 130, height: 34 })
    for (const name of ['stretch', 'centre', 'tether'] as const) {
      const stop = this.renderRoot.querySelector<OrbStop>(`orb-stop.${name}`)
      if (!stop) return
      const card = !phone ? cards[name] : stop.matches('[data-chosen], :focus-within') ? small[name] : undefined
      const run = name === 'tether' ? along(this.settings.orbTether) : 0
      const seat = this.seats.seat(name, orb, spots, taken, room, card, { top: name === 'stretch', run, hold: stop.held })
      const move = `translate(${seat.x.toFixed(1)}px,${seat.y.toFixed(1)}px)`
      if (stop.style.transform !== move) stop.style.transform = move
      if (stop.dataset.lean !== seat.lean) stop.dataset.lean = seat.lean
      if (!run) continue
      this.way = seat.way
      stop.style.setProperty('--run', `${run.toFixed(1)}px`)
      stop.toggleAttribute('data-back', seat.way < 0)
    }
  }
  private readonly busy = () => [...this.renderRoot.querySelectorAll<OrbStop>('orb-stop')].some(stop => stop.held)
  private readonly seats = new StopSeats()
  private way = 1
  private readonly pull: Record<'stretch' | 'centre' | 'tether', NonNullable<OrbStop['haul']>> = {
    stretch: ([from = 1], _dx, dy) => {
      const height = this.height()
      return [from * Math.max(.05, (height - dy) / height)]
    },
    centre: ([x = 0, y = 0], dx, dy) => {
      const [across, up] = placeKeys(this.settings), unit = this.layout.side / 480
      return [unreach(across, reach(across, x) + dx / unit), unreach(up, reach(up, y) + dy / unit)]
    },
    tether: ([from = 1], dx) => [hertz(along(from) + this.way * dx)],
  }
  private tall = 0
  /** Half height of the middle orb when the pull began. */
  private height() { return Math.max(20, this.tall) }
  private readonly measure = () => {
    const picture = this.renderRoot.querySelector<RecordSleeve>('record-sleeve')
    this.tall = picture?.spot?.h ?? 0
  }

  private step(key: SphereKey, by: number) {
    const [, min, max] = controls[key], value = Math.min(max, Math.max(min, Math.round(this.settings[key]) + by))
    if (value !== this.settings[key]) this.tune({ [key]: value })
  }
  private row(key: SphereKey) {
    const label = sliderLabel(key), value = this.settings[key], [, min, max] = controls[key], switches = counted.has(key)
    return html`<flow-slider class=${switches ? 'count' : nothing} data-key=${key} ?data-mapped=${!!this.settings.routes[key]}
      .param=${key} .label=${label} .compact=${true} .direct=${true} .mask=${0} .value=${value}>${switches ? html`<span class="sw">
        <button type="button" tabindex="-1" aria-label=${`Fewer · ${label}`} ?disabled=${value <= min} @click=${() => this.step(key, -1)}></button>
        <button type="button" aria-label=${`More · ${label}`} ?disabled=${value >= max} @click=${() => this.step(key, 1)}></button></span>` : nothing}
    </flow-slider>`
  }
  private stop(name: 'stretch' | 'centre' | 'tether', way: OrbStop['way'], keys: readonly Parameter[], hint: string) {
    return html`<orb-stop class=${name} way=${way} data-key=${keys[0]!} ?data-chosen=${keys.includes(this.chosen)} .keys=${keys} .settings=${this.settings}
      .hint=${hint} .haul=${this.pull[name]} @pointerdown=${this.measure}></orb-stop>`
  }

  private spine() {
    const s = this.settings, at = Math.min(2, Math.max(0, s.orbAnchor))
    return html`<div class="spine" role="group" aria-label="Anchor">
      <flow-slider class="anchor" data-key="orbAnchor" ?data-mapped=${!!s.routes.orbAnchor} .param=${'orbAnchor'} .label=${sliderLabel('orbAnchor')}
        .compact=${true} .direct=${true} .mask=${0} .value=${s.orbAnchor}></flow-slider>
      <div class="rail"><i style=${`top:${at * 50}%`}></i>
        ${anchors.map(({ name, patch, description }, i) => html`<button type="button" style=${`top:${i * 50}%`} aria-pressed=${s.orbAnchor === i}
          aria-description=${description} data-tip=${description} @click=${() => this.tune(patch)}>${name}</button>`)}
        ${s.riverEnabled ? nothing : html`<small>+ channel</small>`}</div>
    </div>`
  }
  private strip() {
    const { chosen, settings: s, live } = this, label = sliderLabel(chosen), now = live && valueText(chosen, live[chosen])
    return html`<div class="strip" role="group" aria-label=${`Mapping and pin for ${label}`}>
      <strong>${label}${now && now !== valueText(chosen, s[chosen]) ? html` <span>now ${now}</span>` : nothing}</strong>${this.routing(chosen, label)}</div>`
  }

  protected override render() {
    const { settings: s, layout, preview, page } = this, { title, fields } = spherePages[page]!, [across, up] = placeKeys(s)
    const empty = s.orbCount < .5 && (this.live?.orbCount ?? 0) < .5, moored = s.orbAnchor >= 1
    return html`<article aria-label="Spheres" ?inert=${preview} ?data-phone=${layout.phone} ?data-empty=${empty}
      style=${`--spine:${layout.spine}px;--side:${layout.side}px;--cell:${layout.cell}px`}
      @focusin=${this.take} @pointerup=${this.take} @tune=${this.take}>
      <record-sleeve .layout=${layout} .settings=${s} .readSpheres=${this.readSpheres} .preview=${!!preview}></record-sleeve>
      <h1>Spheres</h1>
      ${this.spine()}
      ${empty ? html`<div class="empty"><p>No spheres in this scene</p>
        <button type="button" aria-description="Sets Suspended spheres to 1." @click=${() => this.tune({ orbCount: 1 })}>Add the first sphere</button></div>` : html`
      ${this.stop('stretch', 'y', ['orbStretch'], 'Pull up to stretch every orb, down to flatten it.')}
      ${this.stop('tether', 'x', ['orbTether'], 'Pull away from the orb for a quicker return after a hit.')}
      ${this.stop('centre', 'xy', [across, up], moored
        ? 'Drag the group across the channel, or higher over its water.' : 'Drag the group from bank to bank, or higher over the pool.')}`}
      <maker-mark></maker-mark>
      ${layout.phone ? html`<label class="pick"><span>${title}</span><em>${fields.length} of ${sphereKeys.length}</em>
        <svg viewBox="0 0 14 14" aria-hidden="true"><path d="M2 4.5l5 5 5-5"/></svg>
        <select aria-label="Index" @change=${(e: Event) => { this.page = (e.target as HTMLSelectElement).selectedIndex }}>
          ${spherePages.map((entry, i) => html`<option .selected=${i === page}>${entry.title} · ${entry.fields.length}</option>`)}</select></label>`
        : html`<nav aria-label="Index">${spherePages.map((entry, i) => html`<button type="button" aria-current=${i === page ? 'true' : nothing}
          @click=${() => { this.page = i }}>${entry.title}<i></i><b>${entry.fields.length}</b></button>`)}</nav>`}
      <section aria-label=${title} ?data-dense=${fields.filter(key => !counted.has(key)).length > 6}>
        ${fields.map(key => this.row(key))}
        ${fields.includes('orbAnchor') && !s.riverEnabled ? html`<small>River, at 2.00, also turns the river channel on.</small>` : nothing}
        ${layout.phone ? this.presets() : nothing}
      </section>
      ${layout.phone ? nothing : this.presets()}
      ${this.strip()}
    </article>`
  }
  private presets() {
    return html`<div class="presets"><span>Preset</span><preset-picker instant .recipes=${sphereBank.recipes!} .base=${sphereBank.base} .settings=${this.settings} subject=${sphereBank.title}></preset-picker></div>`
  }
}
customElements.define('spheres-studio', SpheresStudio)
