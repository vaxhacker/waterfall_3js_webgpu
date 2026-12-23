import { html, nothing, type PropertyValues } from 'lit'
import type { VideoFeed } from '../gpu/video-monitor'
import { brand } from '../brand'
import type { CameraRig } from '../sim/camera'
import { assignable } from '../sim/modulation'
import {
  effectState, moonBlocked, moonbeamKeys, moonbeamPrograms, moonState, moonView, plainMoonlight,
  type MoonbeamKey, type MoonState, type MoonView,
} from '../sim/moonlight'
import { controls, type Settings } from '../sim/settings'
import { advice } from './advice'
import './company-seal'
import { emit } from './events'
import type { Field } from './fields'
import './key-rack'
import type { RackKey } from './key-rack'
import { LivePanel } from './live-panel'
import './moon-glass'
import { trimText, type MoonGlass } from './moon-glass'
import { glyph, moonEmblem, moonLogo, type Glyph } from './moon-marks'
import { moonName, opticFor, opticKeys, opticName, trimName, type Optic } from './moon-optics'
import { paintDiagram } from './optic-diagram'
import { pathFor } from './paths'
import { pathWindow } from './control-path'
import './precise-value'
import type { PreciseValue } from './precise-value'
import { matchesRecipe } from './preset-picker'
import './preset-strip'
import type { StripPreset } from './preset-strip'
import { revealSetting } from './reveal'
import './route-rack'
import { routeName } from './route-rack'
import './trim-wheel'
import { VisibleMeter } from './visible-meter'
import styles from './styles/moonbeamz.css'

const watched = [
  ...moonbeamKeys, 'moon', 'moonX', 'moonY', 'moonPhase', 'moonSpeed', 'moonType', 'worldSunHeight', 'ringTilt', 'orreryEnabled',
  'orreryPhaseLock', 'orreryMoonRadius', 'sky', 'haloRadius', 'mist', 'spray', 'flow', 'ripple', 'bowGain', 'lunarRadius', 'liquid',
] as const satisfies readonly (keyof Settings)[]

/** What the lower strip shows. Empty is the instrument at rest. */
type Page = '' | 'detail' | 'map' | 'linked' | 'orrery' | 'presets' | 'session'
const icons: Record<MoonbeamKey, Glyph> = {
  moonLight: 'light', moonWarmth: 'tone', moonCorona: 'glow', moonRing: 'ring', moonShafts: 'beams', moonBeamWidth: 'width',
  moonBeamSoftness: 'softness', moonBeamReach: 'reach', moonBeamShade: 'shade', moonBeamMist: 'mist', bowMoon: 'bow', moonGlint: 'glint',
}
const presets: readonly StripPreset[] = Object.entries(moonbeamPrograms).map(([name, patch], i) => ({ name, patch, number: i + 1 }))
const neighbors: Record<Optic, string> = { light: 'Celestial light', beams: 'Orrery', mist: 'Atmosphere', bow: 'Rainbows', glint: 'Water light' }
/** One set of trims, kept until the page is reloaded. */
let kept: Partial<Settings> | undefined
const degree = (n: number) => n.toFixed(1) + '°'

/** Moonbeamz: moonlight on a sight glass. The falls stay in view, and every
 * answer appears in the strip below them. */
export class MoonbeamzStudio extends LivePanel {
  static override properties = {
    ...super.properties, rig: { attribute: false }, watchVideo: { attribute: false },
    page: { state: true }, optic: { state: true }, param: { state: true }, bit: { state: true }, wide: { type: Boolean, reflect: true },
  }
  static override styles = [...super.styles, styles]
  declare rig?: CameraRig | undefined
  declare watchVideo?: VideoFeed | undefined
  declare private page: Page
  declare private optic: Optic
  declare private param: MoonbeamKey
  /** The route whose amount is on the meter. */
  declare private bit: number
  declare wide: boolean
  private state!: MoonState
  private view: MoonView | undefined
  private opener: HTMLElement | undefined
  private readonly resize = new ResizeObserver(entries => {
    const width = entries.at(-1)?.contentRect.width
    if (!width) return
    this.wide = width >= 700
    this.style.setProperty('--u', (this.wide ? width / 1100 : 1) + 'px')
  })

  constructor() {
    super()
    this.page = ''
    this.optic = 'beams'
    this.param = 'moonBeamWidth'
    this.bit = 0
    this.wide = true
    new VisibleMeter(this, 160, () => {
      const s = this.shown
      return !!this.rig || !!this.running && !!(s.orreryEnabled ? s.orreryRate : s.moonSpeed)
    })
  }
  override connectedCallback() {
    super.connectedCallback()
    this.resize.observe(this)
  }
  override disconnectedCallback() {
    this.resize.disconnect()
    super.disconnectedCallback()
  }
  protected override shouldUpdate(changes: PropertyValues<this>) {
    if (!super.shouldUpdate(changes)) return false
    const previous = changes.get('live'), live = this.live
    if (!previous || !live || changes.size !== 1) return true
    return !this.running && live.orreryEnabled || watched.some(key => previous[key] !== live[key])
  }
  protected override willUpdate() {
    const s = this.shown, camera = this.rig?.camera, m = camera?.matrixWorld.elements
    this.state = moonState(s, this.readTime?.() ?? 0)
    this.view = camera && m
      ? moonView(s, this.state, { forward: [-m[8], -m[9], -m[10]], fov: camera.fov, aspect: camera.aspect }) : undefined
  }
  protected override updated(changes: PropertyValues<this>) {
    const c = this.renderRoot.querySelector<HTMLCanvasElement>('.meter canvas')?.getContext('2d')
    if (c) paintDiagram(c, this.param, key => this.settings[key])
    // A key that led to another page is gone. Keep the keyboard in the strip.
    if ((changes as Map<string, unknown>).has('page') && this.opener && !this.shadowRoot?.activeElement)
      this.renderRoot.querySelector<HTMLElement>('.detail')?.focus({ preventScroll: true })
  }

  /** Bring one setting to the front, for a jump from search. */
  async reveal(field: Field) {
    const optic = opticFor(field)
    if (!optic) return false
    this.optic = optic
    this.param = field as MoonbeamKey
    this.page = 'detail'
    await this.updateComplete
    return revealSetting(this, field)
  }
  private get tuning() { return this.page === 'detail' || this.page === 'map' }
  private go(page: Page, event?: Event) {
    const from = event?.composedPath()[0]
    if (!this.page && from instanceof HTMLElement) this.opener = from
    this.page = page
    this.bit = 0
  }
  private readonly back = (event: Event) => {
    if (!this.page) this.go('detail', event)
    else this.go(this.page === 'map' || this.page === 'linked' ? 'detail' : this.page === 'session' ? 'presets' : '')
  }
  private readonly escape = (event: KeyboardEvent) => {
    if (event.key !== 'Escape' || !this.page) return
    event.preventDefault()
    event.stopPropagation()
    this.go('')
    const { opener } = this
    this.opener = undefined
    void this.updateComplete.then(() => { if (opener?.isConnected) opener.focus({ preventScroll: true }) })
  }
  private readonly aim = ({ detail: key }: CustomEvent<MoonbeamKey>) => {
    const optic = opticFor(key) ?? this.optic
    if (this.page && (!this.tuning || optic !== this.optic)) this.go(this.tuning ? 'detail' : '')
    this.optic = optic
    this.param = key
  }
  private readonly inspect = (event: CustomEvent<MoonbeamKey>) => {
    const key = event.detail, optic = opticFor(key) ?? this.optic
    // The same grip again puts the strip away. The halo grip has its own setting.
    if (this.tuning && optic === this.optic && (key !== 'moonRing' || this.param === key)) return this.go('')
    this.optic = optic
    this.param = key
    this.go('detail', event)
  }
  private set(value: number) { this.tune({ [this.param]: value }) }
  private readonly type = () => { void this.renderRoot.querySelector<PreciseValue>('.meter precise-value')?.edit() }
  private open(field: Field) { emit(this, `open-${pathWindow(pathFor(field)) ?? 'section'}`, field) }

  private get preset() { return presets.find(({ patch }) => matchesRecipe(this.settings, patch)) }
  private get presetName() {
    if (this.preset) return this.preset.name
    if (kept && matchesRecipe(this.settings, kept)) return 'My optics'
    return matchesRecipe(this.settings, plainMoonlight) ? 'Plain moonlight' : 'Custom'
  }
  private readonly print = (canvas: HTMLCanvasElement, patch: Partial<Settings>) =>
    this.renderRoot.querySelector<MoonGlass>('moon-glass')?.print(canvas, patch)

  /** Why a light is missing from the scene, for the one in hand. */
  private notice() {
    const s = this.shown, blocked = moonBlocked(s, this.state)
    if (blocked) return blocked + ' · lunar effects idle'
    const { value, reason } = effectState(s, this.state, this.optic, this.view)
    return value && reason ? `${opticName[this.optic]} · ${reason}` : ''
  }
  private header() {
    const { state } = this, open = this.page === 'orrery', set = !state.radius || state.altitude <= 0
    const eclipse = state.eclipse > .001 && !set, notice = this.notice(), { preset } = this, choosing = this.page === 'presets' || this.page === 'session'
    return html`<button type="button" class="presets" aria-label=${`Preset · ${this.presetName}`} aria-expanded=${choosing}
        @click=${(e: Event) => this.go(choosing ? '' : 'presets', e)}>
        <span class="bank">${preset ? '0' + preset.number : '–'}</span><span>${this.presetName}</span>
        <svg viewBox="0 0 12 8" aria-hidden="true"><path d="m1 1 5 5 5-5"/></svg></button>
      <button type="button" class="orrery" aria-label="Moon from Orrery" aria-expanded=${open} @click=${(e: Event) => this.go(open ? '' : 'orrery', e)}>
        <span class="link"><i class="lamp" ?data-off=${set}></i>Orrery <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 13 13 3M4 3h9v9"/></svg></span>
        <span class="phase">${moonName(state)} <b>${eclipse ? `${(state.eclipse * 100).toFixed(1)}%` : state.radius ? `${(state.phase * 100).toFixed(1)}%` : ''}</b></span>
        ${open && this.wide ? html`<span class="position">ALT ${degree(state.altitude)} AZ ${degree((state.azimuth % 360 + 360) % 360)}</span>` : nothing}</button>
      <p class="notice" role="status">${notice}</p>`
  }

  /** The seal already carries the name for a screen reader. */
  private maker(trade?: unknown) {
    return html`<p class="maker"><company-seal></company-seal><span aria-hidden="true">${brand.company}${trade}</span></p>`
  }
  private brand() {
    return html`<div class="brand"><h2 aria-label="Moonbeamz">${moonEmblem}${moonLogo}</h2>
      ${this.maker(html`<span class="trade"> / Lunar optics</span>`)}</div><i class="divider"></i>`
  }
  private optics() {
    const keys = opticKeys[this.optic], [level] = keys
    const rack: RackKey[] = keys.map(key => {
      const [name, min, max, step] = controls[key], value = this.settings[key]
      return {
        id: key, label: key === level ? 'Level' : trimName[key], name, icon: glyph(icons[key]), text: trimText(key, value), hint: advice[key] ?? '',
        range: { value, min, max, step }, setting: key,
      }
    })
    if (this.optic === 'light') rack.push({ id: 'source', label: 'Source', icon: glyph('source'), away: true, hint: 'What Moonlight takes from other apps.' })
    const { reason } = effectState(this.shown, this.state, this.optic, this.view)
    return html`<key-rack class=${keys.length === 1 ? 'single' : ''} .label=${opticName[this.optic]} .keys=${rack} .chosen=${this.param}
        @pick=${(e: CustomEvent<string>) => {
          if (e.detail === 'source') this.go('linked')
          else if (e.detail === this.param) this.go('')
          else this.param = e.detail as MoonbeamKey
        }} @adjust=${(e: CustomEvent<{ id: MoonbeamKey, value: number }>) => {
          this.param = e.detail.id
          this.tune({ [e.detail.id]: e.detail.value })
        }}></key-rack>
      ${keys.length === 1 ? html`<button type="button" class="jump" @click=${() => this.go('linked')}>${neighbors[this.optic]}<small>${reason || 'In the picture'}</small>
        <svg viewBox="0 0 18 18" aria-hidden="true"><path d="M3 15 15 3M4 3h11v11"/></svg></button>` : nothing}`
  }
  private mapping() {
    const { param, settings: s, bit } = this, pinned = !!this.pins?.includes(param)
    const keys: RackKey[] = [
      bit === 16 ? { id: 'lfo', label: 'Input', icon: glyph('wave'), away: true, hint: 'Choose what the sidechain listens to.' }
        : { id: 'lfo', label: 'LFO', icon: glyph('wave'), away: true, hint: `Open ${bit ? routeName(bit) : 'LFO A'} in LFO Studio.` },
    ]
    if (this.pins) keys.push({ id: 'pin', label: 'Pin', icon: glyph('pin'), on: pinned, hint: pinned ? 'Remove this control from Pinned.' : 'Keep this control in Pinned.' })
    return html`<route-rack .param=${param} .label=${controls[param][0]} .mask=${s.routes[param] ?? 0} .amounts=${s.routeAmounts[param]} .chosen=${bit}
        @route-chosen=${(e: CustomEvent<number>) => { this.bit = e.detail }}></route-rack>
      <key-rack class="aux" .label=${'More for ' + controls[param][0]} .keys=${keys} .chosen=${''} @pick=${(e: CustomEvent<string>) => {
        if (e.detail === 'pin') emit(this, 'pin-setting', param)
        else if (bit === 16) emit(this, 'open-input', { target: param })
        else emit(this, 'open-apps', `rate${'ABCD'[bit ? Math.log2(bit) : 0]}`)
      }}></key-rack>`
  }
  /** Settings of other apps that decide how this light looks. */
  private links(): readonly (readonly [string, string, Field])[] {
    const s = this.shown, spray = `${s.spray.toFixed(0)}%`
    const status = effectState(s, this.state, this.optic, this.view).reason || 'In the picture'
    if (this.optic === 'mist') return [['Air mist', `${s.mist.toFixed(0)}%`, 'mist'], ['Spray', spray, 'spray'], ['Moonlit mist', status, 'moonBeamMist']]
    if (this.optic === 'bow') return [['Spray rainbow', `${s.bowGain.toFixed(2)}×`, 'bowGain'], ['Spray', spray, 'spray'], ['Moonbow', status, 'bowMoon']]
    if (this.optic === 'glint') return [['Flow', `${s.flow.toFixed(1)} m³/s`, 'flow'], ['Ripples', `${s.ripple.toFixed(0)}%`, 'ripple'], ['At water', this.water, 'moonLight']]
    return [['Sky', s.sky, 'sky'], ['Halo angle', degree(s.haloRadius), 'haloRadius'], ['Great Moon', s.lunarRadius ? 'On' : 'Off', 'lunarRadius'], ['At water', this.water, 'moonLight']]
  }
  private get water() { return (moonBlocked(this.shown, this.state) ? 0 : this.state.bounce).toFixed(3) + '×' }
  private linked() {
    return html`<div class="inset data">${this.links().map(([name, value, field]) => {
      const own = opticFor(field)
      return html`<button type="button" data-tip=${own ? nothing : `Set in ${pathFor(field)}.`} aria-label=${`${name} · ${value}`}
        @click=${() => { if (own) void this.reveal(field); else this.open(field) }}><small>${name}</small>${value}</button>`
    })}</div><button type="button" class="key" @click=${() => this.go('orrery')}>Orrery ↗</button>`
  }
  private orbit() {
    const { state } = this, s = this.shown, orbit = s.orreryEnabled
    const place: Field = orbit ? 'orreryMoonMean' : 'moonY'
    const figures: readonly (readonly [string, string, Field])[] = [
      ['Phase', `${(state.phase * 100).toFixed(0)}%`, orbit && !s.orreryPhaseLock ? 'orreryMoonMean' : 'moonPhase'],
      [this.wide ? 'Altitude' : 'Alt', degree(state.altitude), place],
      ['Bearing', degree((state.azimuth % 360 + 360) % 360), orbit ? 'orreryMoonNode' : 'moonX'],
      ['Size', degree(state.radius), orbit ? 'orreryMoonRadius' : 'moon'],
      ['Eclipse', state.orbital ? `${(state.eclipse * 100).toFixed(0)}%` : 'None', 'orreryShadow'],
    ]
    const water: readonly (readonly [string, string, Field, Glyph])[] = [['Flow', s.flow.toFixed(1), 'flow', 'pool'], ['Spray', `${s.spray.toFixed(0)}%`, 'spray', 'spray']]
    const jump = (list: readonly (readonly [string, string, Field, ...unknown[]])[]) => (e: CustomEvent<string>) => {
      const field = list.find(([name]) => name === e.detail)?.[2]
      if (field) this.open(field)
    }
    return html`<key-rack class="figures" label="Moon from Orrery" .chosen=${''} @pick=${jump(figures)} .keys=${figures.map(([name, value, field]) => ({
        id: name, label: name, text: value, away: true, icon: html`<b class="figure">${value}</b>`, hint: `Set in ${pathFor(field)}.`,
      }))}></key-rack>
      <div class="inset orbital" role="status"><b>${orbit ? s.orreryPhaseLock ? 'ORRERY, PHASE BY HAND' : 'ORRERY ORBIT' : 'SET BY HAND'}</b><span>AT WATER ${this.water}</span></div>
      <key-rack class="water" label="Water under the moon" .chosen=${''} @pick=${jump(water)} .keys=${water.map(([name, value, field, icon]) => ({
        id: name, label: `${name} ${value}`, away: true, icon: glyph(icon), hint: `Set in ${pathFor(field)}.`,
      }))}></key-rack>`
  }
  private shelf() {
    if (this.page === 'presets') return html`<preset-strip label="Moonlight presets" .presets=${presets} .settings=${this.settings} .paint=${this.print}></preset-strip>
      <button type="button" class="key session" @click=${() => this.go('session')}>Session</button>`
    const mine: readonly StripPreset[] = kept ? [{ name: 'My optics', number: 5, patch: kept }] : []
    return html`${kept ? html`<preset-strip label="Session preset" .presets=${mine} .settings=${this.settings} .paint=${this.print}></preset-strip>`
        : html`<p class="slot"><small>05 Session</small>Empty slot</p>`}
      <button type="button" class="key" aria-label=${(kept ? 'Update' : 'Store') + ' optics'} data-tip="Keep these trims until the page is reloaded." @click=${() => {
        kept = Object.fromEntries(moonbeamKeys.map(key => [key, this.settings[key]]))
        this.requestUpdate()
      }}>${kept ? 'Update' : 'Store'}${this.wide ? ' optics' : ''}</button>
      <button type="button" class="key" data-tip="Return every trim to rest. Moonlight keeps its level." @click=${() => this.tune({ ...plainMoonlight })}>Plain</button>
      <div class="inset data amber"><p><small>Live</small>${this.presetName}</p><p><small>Beams</small>${trimText('moonShafts', this.settings.moonShafts)}</p>
        <p><small>Spread</small>${trimText('moonBeamWidth', this.settings.moonBeamWidth)}</p></div>`
  }
  private meter() {
    const { param, settings: s, bit, page } = this, [name, min, max, step] = controls[param], value = s[param], live = this.shown[param]
    const route = page === 'map' && bit, text = trimText(param, value), hint = advice[param] ?? ''
    const amount = Math.round((s.routeAmounts[param]?.[bit] ?? 1) * 100)
    return html`<div class="inset meter" @click=${(e: Event) => { if (e.target === e.currentTarget && !route) this.type() }}>
        <canvas width="164" height="98" aria-hidden="true"></canvas>
        <span class="mode">${route ? routeName(bit) : trimName[param]}</span>
        ${route ? html`<output class="big">${amount > 0 ? '+' : ''}${amount}%</output>`
          : html`<precise-value class="big" .param=${param} .label=${name} .value=${value} .text=${text}></precise-value>`}
        ${live !== value && !route ? html`<output class="live" aria-live="off" aria-label=${`${name}, live`}>${trimText(param, live)}</output>` : nothing}
      </div>
      ${page === 'map' ? nothing : html`<trim-wheel .label=${name + ' wheel'} .value=${value} .min=${min} .max=${max} .step=${step} .text=${text} .hint=${hint}
        .low=${param === 'moonWarmth' ? 'Cool' : ''} .high=${param === 'moonWarmth' ? 'Warm' : ''}
        @adjust=${(e: CustomEvent<number>) => this.set(e.detail)} @press=${this.type}></trim-wheel>`}`
  }
  protected override render() {
    const { page, state } = this, open = !!page, mapped = !!this.settings.routes[this.param] || !!this.pins?.includes(this.param)
    const summary = `The falls under the moon, live. ${moonName(state)}, altitude ${degree(state.altitude)}, ${Math.round(state.phase * 100)}% lit.`
    return html`<article data-page=${page || 'rest'} ?data-open=${open} @keydown=${this.escape}>
      <div class="collar"></div>
      <moon-glass .settings=${this.settings} .live=${this.shown} .state=${state} .view=${this.view} .rig=${this.rig} .watchVideo=${this.watchVideo}
        .wide=${this.wide} .active=${this.optic} .param=${this.param} .open=${this.tuning} .quiet=${open && !this.tuning} .summary=${summary}
        @aim=${this.aim} @inspect=${this.inspect} @clear=${() => this.go('')}>${this.header()}</moon-glass>
      <div class="deck">
        <i class="bolt"></i><i class="bolt"></i>
        ${open ? html`<div class="choices">${page === 'detail' ? this.optics() : page === 'map' ? this.mapping() : page === 'linked' ? this.linked()
          : page === 'orrery' ? this.orbit() : this.shelf()}</div>
          ${this.maker()}` : this.brand()}
        ${!open || this.tuning ? this.meter() : nothing}
        ${this.tuning && assignable(this.param) ? html`<button type="button" class="key map" aria-expanded=${page === 'map'} ?data-mapped=${mapped}
          aria-label=${`Map ${controls[this.param][0]}`} @click=${() => this.go(page === 'map' ? 'detail' : 'map')}>
          <svg viewBox="0 0 24 20" aria-hidden="true"><path d="M5 14v-3c0-4 5-3 5-5V4M5 11c0-3 13 0 13-5V4"/><circle cx="5" cy="16" r="2.4"/><circle cx="10" cy="3" r="2.3"/><circle cx="18" cy="3" r="2.3"/></svg>Map</button>` : nothing}
        <button type="button" class="key orange detail" aria-expanded=${open} @click=${this.back}>
          <svg viewBox="0 0 24 20" aria-hidden="true"><path d=${open ? 'M22 10H3M11 2l-8 8 8 8' : 'M1 4h5m4 0h13M1 10h12m4 0h6M1 16h6m4 0h12M8 1v6M9 13v6M15 7v6'}/></svg>${open ? 'Back' : 'Detail'}</button>
      </div>
    </article>`
  }
}
customElements.define('moonbeamz-studio', MoonbeamzStudio)
