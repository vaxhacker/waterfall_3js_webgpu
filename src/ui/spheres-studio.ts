import './placement/map'
import { VisibleMeter } from './visible-meter'
import './placement/dial'
import './placement/memory'
import { sphereFits, sphereBoard, type Lift } from './placement/spheres'
import { floodLimit } from '../sim/flood-memory'
import { html, nothing, svg, type PropertyValues } from 'lit'
import type { CameraRig } from '../sim/camera'
import { draftFrame } from '../sim/frames'
import { controls, type Parameter, type Settings } from '../sim/settings'
import { suspension } from '../sim/suspended'
import { sliderLabel } from './catalog'
import { type Field, SettingsPanel } from './fields'
import { KeepFocus } from './keep-focus'
import './maker-mark'
import './orb-stop'
import type { OrbStop } from './orb-stop'
import { matchesRecipe } from './preset-picker'
import './record-sleeve'
import type { RecordSleeve } from './record-sleeve'
import { revealSetting } from './reveal'
import { counted, pageOf, type Sleeve, sleeve, type SphereFeed, sphereKeys, type SphereKey, spherePages, spheresChanged, type Spot, valueText } from './spheres-layout'
import { fitSpheres, flows, type Location, locations, motions, type Placement, placeSpheres, positions, upstream } from './sphere-choices'
import { StopSeats } from './stop-seats'
import { sphereBank } from './suspended'
import styles from './styles/spheres-studio.css'

const modes = ['Place', 'Motion', 'Drips', 'Dials'] as const
type Mode = typeof modes[number]
type Motion = keyof typeof motions
const motionNames = Object.keys(motions) as Motion[]
// Auto can choose a different landmark when the next path needs more space.
type FittedMotion = { name: Motion; patch: Partial<Settings> }
type Selection = Placement & { target: Placement['name']; fitted: FittedMotion | undefined }
const symbols = [
  'M2 19h20M12 1v5m0 8v4M3 10h5m8 0h5M5 10a7 7 0 1 0 14 0a7 7 0 1 0-14 0',
  'M1 12c4-16 7 16 12 0s7-2 10 0M2 20h19m-4-3 4 3-4 3',
  'M12 2C10 6 5 11 5 15a7 7 0 1 0 14 0C19 11 14 6 12 2ZM9 15q0 3 3 3',
  'M4 2v7m0 5v8M12 2v12m0 5v3M20 2v4m0 5v11M1 9h6v5H1zM9 14h6v5H9zM17 6h6v5h-6z',
]
const paths = [
  'M1 10H23', 'M1 12Q6 3 12 10T23 9', 'M1 10Q3 3 5 10T9 10Q13 -5 17 10T23 10',
  'M2 10H22M6 6L2 10L6 14M18 6L22 10L18 14', 'M12 1V19M8 5L12 1L16 5M8 15L12 19L16 15',
  'M3 5C12 -4 23 20 18 16C9 10 4 19 3 12S17 1 22 9',
  'M5 5A10 7 0 1 1 2 10M1 5H6V1', 'M19 5A10 7 0 1 0 22 10M23 5H18V1',
  'M2 6Q9 -1 11 10T22 12M2 15Q8 11 13 5T22 6',
]
const dots = [[4, 10], [12, 10], [20, 10], [12, 14], [12, 7], [12, 3], [7, 4], [14, 6], [19, 3]]
const hints = [
  'Over the left edge of the pool', 'Over open water in front of the falls', 'Over the right edge of the pool',
  'Low over the near water', 'Close to the splash zone', 'Above the spray',
  'Just above the shaped brink', 'At the first bend upstream', 'Near the head of the river',
]
const descriptions = {
  Place: 'Find a clear spot relative to the water and the current shot.',
  Motion: 'Change the path while keeping the liquid finish and drips.',
  Drips: 'Choose how drops form and leave the wet surface.',
  Dials: 'Inspect all 79 settings and adjust the shape and tether on the sleeve.',
  Still: 'Stop the programmed movement. Impacts can still move the surface.',
  Float: 'Drift slowly in three dimensions.',
  Breathe: 'Gently swell and shrink in place.',
  Sway: 'Sweep from side to side on a low, wide path.',
  Bob: 'Rise and fall on a narrow path.',
  Tumble: 'Tilt the orbit into depth and turn the ribbons.',
  Orbit: 'Follow an oval around the chosen spot.',
  Reverse: 'Follow the oval in the opposite direction.',
  Swarm: 'Scatter the group and add an uneven drift.',
  Off: 'Stop new drips. Falling drops finish their journey.',
  Dew: 'Gather a small bead every few seconds.',
  Drops: 'Release distinct drops from a pair of wet spots.',
  Threads: 'Draw out a long, tapering thread before release.',
  Rain: 'Scatter small drops across the wet surfaces.',
  Pour: 'Feed a steady stream from the low point of each form.',
} satisfies Record<Mode | keyof typeof motions | keyof typeof flows, string>
const [, slowest, fastest] = controls.orbTether
/** Tether frequency runs along a short rule beside its orb. */
const rule = 58
const along = (hertz: number) => rule * Math.sqrt((hertz - slowest) / (fastest - slowest))
const hertz = (pixels: number) => slowest + (fastest - slowest) * (Math.min(rule, Math.max(0, pixels)) / rule) ** 2
/** Room for each name and value beside its stop. */
const cards = { stretch: { width: 157, height: 27 }, tether: { width: 180, height: 27 } }
const small = { stretch: { width: 142, height: 22 }, tether: { width: 163, height: 22 } }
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
    rig: { attribute: false },
    mode: { state: true }, mapping: { state: true }, lift: { state: true }, scene: { attribute: false },
    location: { state: true },
    blocked: { state: true },
    page: { state: true },
    chosen: { state: true },
    size: { state: true },
  }
  declare live?: Settings
  declare running?: boolean
  declare preview?: boolean
  declare readSpheres?: SphereFeed
  declare rig?: CameraRig
  private declare mapping: boolean
  private declare lift: Lift
  declare scene?: object
  private declare mode: Mode
  private declare location: Selection | undefined
  private declare blocked: 'spot' | 'fit' | Motion | undefined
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
    this.mode = 'Place'
    this.mapping = false
    this.lift = 'Follow'
    new VisibleMeter(this, 80, () => this.mapping && this.mode === 'Place' && !!this.running)
    this.page = 0
    this.chosen = 'orbCount'
    this.size = '640 756'
    new KeepFocus(this, () => this.renderRoot.querySelector<HTMLElement>('.spine [aria-pressed=true]')?.focus({ preventScroll: true }))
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
    // The picture reads the moving values itself. Only the strip prints one,
    // and the first sphere to arrive takes the empty sleeve's message away.
    const picture = this.renderRoot instanceof ShadowRoot ? this.renderRoot.querySelector<RecordSleeve>('record-sleeve') : undefined
    if (picture && this.live) picture.live = this.live
    const was = changed.get('live')
    if (this.hasUpdated && changed.size === 1 && was && this.live && was[this.chosen] === this.live[this.chosen] &&
        this.empty(was) === this.empty(this.live)) return false
    return super.shouldUpdate(changed)
  }
  /** Neither set nor modulated into the scene. */
  private empty(live = this.live) { return this.settings.orbCount < .5 && (live?.orbCount ?? 0) < .5 }
  protected override willUpdate(changed: PropertyValues<this>) {
    super.willUpdate(changed)
    if (changed.has('settings')) this.blocked = undefined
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
    this.mode = 'Dials'
    this.page = page
    this.chosen = field
    await this.updateComplete
    return revealSetting(this, field)
  }
  private readonly take = (event: Event) => {
    const keys = event.type === 'tune' ? Object.keys((event as CustomEvent<object>).detail) : []
    const key = keys.length ? keys.length === 1 ? keys[0] : undefined
      : event.composedPath().find((el): el is HTMLElement => el instanceof HTMLElement && !!el.dataset.key)?.dataset.key
    if (owned(key)) this.chosen = key
    if (key === 'orbCount' && keys.length && (this.empty() || this.current())) {
      const count = (event as CustomEvent<Settings>).detail.orbCount
      if (count > 0) {
        event.stopPropagation()
        this.moveTo(this.current()?.target ?? 'Auto', { orbCount: count })
        this.chosen = 'orbCount'
      }
    }
  }

  /** Keep the stops around the middle orb, off the liquid and on the sleeve. */
  private readonly place = (spots: readonly Spot[]) => {
    const [orb] = spots, { spine, side, phone, width } = this.layout
    if (!orb || this.mode !== 'Dials') return
    const room = { left: spine, right: width, bottom: side, inset: phone ? 22 : 18, gap: phone ? 14 : 15 }, taken: Parameters<StopSeats['seat']>[3] = []
    if (!phone) taken.push({ x: spine, y: side - 34, width: 130, height: 34 })
    for (const name of ['stretch', 'tether'] as const) {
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
  private readonly pull: Record<'stretch' | 'tether', NonNullable<OrbStop['haul']>> = {
    stretch: ([from = 1], _dx, dy) => {
      const height = this.height()
      return [from * Math.max(.05, (height - dy) / height)]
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
    if (value === this.settings[key]) return
    this.chosen = key
    if (key === 'orbCount' && value > 0 && (this.empty() || this.current())) {
      this.moveTo(this.current()?.target ?? 'Auto', { orbCount: value })
      this.chosen = key
    } else this.tune({ [key]: value })
  }
  private row(key: SphereKey) {
    const label = sliderLabel(key), value = this.settings[key], [, min, max] = controls[key], switches = counted.has(key)
    if (positions.has(key)) return html`<button type="button" class="coordinate" data-key=${key} data-setting=${key}
      aria-label=${`${label} · ${valueText(key, value)}`} aria-pressed=${this.chosen === key}
      aria-description="Choose a location in Place. Select this value to map or pin it." data-tip="Choose a location in Place. Select this value to map or pin it."
      @click=${() => { this.chosen = key }}>${label}<b>${valueText(key, value)}</b></button>`
    return html`<flow-slider class=${switches ? 'count' : nothing} data-key=${key} ?data-mapped=${!!this.settings.routes[key]}
      .param=${key} .label=${label} .compact=${true} .direct=${true} .mask=${0} .value=${value}>${switches ? html`<span class="sw">
        <button type="button" aria-label=${`Fewer · ${label}`} aria-description=${suspension.advice[key]} ?disabled=${value <= min} @click=${() => this.step(key, -1)}></button>
        <button type="button" aria-label=${`More · ${label}`} aria-description=${suspension.advice[key]} ?disabled=${value >= max} @click=${() => this.step(key, 1)}></button></span>` : nothing}
    </flow-slider>`
  }
  private stop(name: 'stretch' | 'tether', way: OrbStop['way'], keys: readonly Parameter[], hint: string) {
    return html`<orb-stop class=${name} way=${way} data-key=${keys[0]!} ?data-chosen=${keys.includes(this.chosen)} .keys=${keys} .settings=${this.settings}
      .hint=${hint} .haul=${this.pull[name]} @pointerdown=${this.measure}></orb-stop>`
  }

  private spine() {
    const count = Math.round(this.settings.orbCount)
    return html`<div class="spine">
      <div role="group" aria-label="Spheres controls" class="modes">
        ${modes.map((name, i) => html`<button type="button" aria-pressed=${this.mode === name} aria-description=${descriptions[name]}
          @click=${() => { this.mode = name }}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d=${symbols[i]} /></svg>${name}</button>`)}
      </div>
      <div class="quantity" role="group" aria-label="Sphere count">
        <button type="button" aria-label="Add sphere" aria-description="Add one form to this group." ?disabled=${count >= controls.orbCount[2]} @click=${() => this.step('orbCount', 1)}>+</button>
        <output aria-label="Sphere count">${String(count).padStart(2, '0')}</output><small>Orbs</small>
        <button type="button" aria-label="Remove sphere" aria-description="Remove one form. Zero clears the group." ?disabled=${!count} @click=${() => this.step('orbCount', -1)}>−</button>
      </div>
    </div>`
  }
  private current() {
    const here = this.location
    if (this.empty() || (here?.patch.orbAnchor === 2 && !this.settings.riverEnabled)) return
    return here && matchesRecipe(this.settings, here.patch) ? here : undefined
  }
  private activeMotion() {
    const here = this.current()
    if (here?.fitted && matchesRecipe(this.settings, here.fitted.patch)) return here.fitted.name
    return motionNames.find(name => matchesRecipe(this.settings, motions[name]))
  }
  private fitPath(motion?: Motion) {
    const patch: Partial<Settings> = motion ? { ...motions[motion] } : {}
    if (motion && this.settings.orbCount < .5) patch.orbCount = 1
    this.moveTo('Fit', patch, motion)
  }
  private moveTo(place: Location | 'Auto' | 'Fit', extra: Partial<Settings> = {}, motion?: Motion) {
    const s = this.settings, sim = this.readSpheres?.()
    const scene = Object.assign(draftFrame(s), extra)
    if (place !== 'Fit' && s.orbCount < .5 && extra.orbCount === 1) scene.orbCount = 0
    const result = place === 'Fit' ? fitSpheres(scene, sim?.terrain, this.rig) : placeSpheres(scene, place, sim?.terrain, this.rig)
    if (!result) {
      // A requested path may have no valid position at full size. Leave
      // the scene intact and let one explicit press fit that same path.
      this.blocked = place === 'Fit' ? 'fit' : motion ?? 'spot'
      if (this.blocked === 'spot') this.mode = 'Place'
      return
    }
    this.blocked = undefined
    const coordinates = { ...result.patch }
    delete coordinates.orbCount
    // Moving a fitted orbit changes its coordinates, not its scaled path.
    // Compare only the dials the motion owns so a real path edit reads Custom.
    let fitted = motion ? undefined : this.current()?.fitted
    const name = place === 'Fit' ? motion ?? this.activeMotion() : undefined
    if (name) {
      const patch: Partial<Settings> = { ...motions[name] }
      for (const key of ['orbWidth', 'orbHeight', 'orbDepth', 'orbDrift'] as const) {
        if (key in patch) patch[key] = coordinates[key] ?? scene[key]
      }
      fitted = { name, patch }
    }
    this.location = { ...result, patch: coordinates, target: place === 'Fit' ? 'Auto' : place, fitted }
    this.chosen = s.orbCount < .5 ? 'orbCount' : result.patch.orbAnchor ? 'orbClear' : 'orbY'
    this.tune({ ...extra, ...result.patch })
  }
  private apply(patch: Partial<Settings>, motion?: Motion) {
    const here = this.current()
    if (this.empty() && patch.orbDrip !== 0) this.moveTo('Auto', patch, motion)
    else if (here && motion) this.moveTo(here.target, patch, motion)
    else this.tune(patch)
    this.chosen = this.mode === 'Drips' ? 'orbDrip' : patch.orbOrbit ? 'orbOrbit' : patch.orbPulse ? 'orbPulse' : 'orbDrift'
  }
  private diagram(i: number) {
    if (this.mode === 'Motion') return html`<svg viewBox="0 0 24 20" aria-hidden="true"><path d=${paths[i]} /></svg>`
    if (this.mode === 'Drips') return html`<svg viewBox="0 0 24 20" aria-hidden="true">
      <path d="M3 3h18" />${i ? Array.from({ length: i === 4 ? 3 : i === 5 ? 2 : 1 }, (_, j) => {
        const x = i === 4 ? 5 + j * 7 : i === 5 ? 9 + j * 6 : 12
        return html`<svg x=${x - 4} y="3" width="8" height="17" viewBox="0 0 8 17">
          <path d=${i === 1 ? 'M4 0V3' : i === 3 || i === 5 ? 'M4 0V13' : 'M4 0V5M4 10v3'} />
          <circle cx="4" cy=${i === 1 ? 5 : 13 - j * 2} r=${i === 4 ? 1.6 : 2.5} /></svg>`
      }) : svg`<path d="M6 7l12 10M6 17L18 7" />`}</svg>`
    const [x, y] = dots[i]!
    return html`<svg viewBox="0 0 24 20" aria-hidden="true"><path d=${i < 6 ? 'M1 14q3 5 11 5t11-5' : 'M2 18V9H9Q16 11 22 6'}/>
      <circle cx=${x} cy=${y} r="3.3"/></svg>`
  }
  private choices() {
    const { mode, settings: s } = this, here = this.current()
    const places = mode === 'Place', dripping = mode === 'Drips'
    const programs: Record<string, Partial<Settings>> = dripping ? flows : motions
    const names = places ? locations : Object.keys(programs)
    const active = places ? here?.target : dripping ? names.find(name => matchesRecipe(s, programs[name]!)) : this.activeMotion()
    const retry = mode === 'Motion' && this.blocked !== 'spot' && this.blocked !== 'fit' ? this.blocked : undefined
    const offerFit = !dripping && this.blocked !== 'fit' && (!!retry ||
      (s.orbCount >= .5 && (this.blocked === 'spot' || !!here?.cropped || (!places && !here))))
    const message = retry ? 'Path needs room.'
      : this.blocked === 'spot' || this.blocked === 'fit' ? offerFit ? 'No clear spot.' : 'No clear spot. Try a wider view.'
      : here?.outside ? 'Out of view.' : here?.cropped ? 'Tight view.'
      : here?.patch.orbWidth !== undefined ? 'Group sized to fit this view.'
      : !places ? 'Keeps the finish and drips.'
      : here?.patch.orbRadius ? 'First sphere sized to fit this view.'
      : here?.target === 'Auto' && here.name !== 'Auto' ? `Auto chose ${here.name}.`
      : !s.riverEnabled ? 'Bend and Source turn on the river.' : 'Follows the shape of the falls.'
    return html`<div class="quick" role="group" aria-label=${mode} ?data-drips=${dripping} ?data-tight=${offerFit}>
      <header>${places ? html`<button type="button" class="map-switch" aria-pressed=${this.mapping}
          @click=${() => { this.mapping = !this.mapping }}>◎ Map</button>` : html`<h2>${dripping ? 'Dripping' : 'Movement'}</h2>` }
        ${places ? html`<button type="button" class="auto" aria-description="Find room in this shot. A new first sphere can be sized to fit." aria-pressed=${here?.target === 'Auto'} @click=${() => this.moveTo('Auto')}>Auto place</button>`
          : html`<span>${active ?? 'Custom'}</span>`}</header>
      <div class="choices">${names.map((name, i) => {
        const enable = places && upstream(name as Location) && !s.riverEnabled
        const tip = places ? hints[i] + (enable ? ' · Turns on the river' : '') : descriptions[name as keyof typeof descriptions]
        return html`<button type="button" aria-label=${name} aria-description=${tip}
          aria-pressed=${name === active} @click=${() => places ? this.moveTo(name as Location) : this.apply(programs[name]!, dripping ? undefined : name as Motion)}>
          ${this.diagram(i)}<span>${name}${enable ? ' +' : ''}</span></button>`
      })}</div>
      ${dripping ? html`<section aria-label="Drop controls">${this.row('orbDrip')}${this.row('orbDripRadius')}</section>`
        : html`<div class="status"><p role="status">${places && this.mapping ? nothing : message}</p>
          ${offerFit ? html`<button type="button" class="fit" @click=${() => this.fitPath(retry)}
            aria-description="Find a clear spot in this view and shrink the group and its path if needed.">Fit ${retry ?? 'group'}</button>` : nothing}</div>`}
    </div>`
  }
  private map() {
    if (this.preview || !this.mapping || this.mode !== 'Place') return nothing
    const sim = this.readSpheres?.(), s = this.settings
    if (!sim) return nothing
    const board = sphereBoard(s, sim, this.lift, this.scene)
    if (!board) return nothing
    const water = floodLimit(s) + (s.orreryEnabled && !s.hardFloor ? s.orreryTide : 0)
    const offset = this.lift === 'Water' ? water : 0
    const anchored = s.orbAnchor > 0
    const key = anchored ? 'orbClear' : 'orbY'
    const layout = { ...board.start, orbYaw: s.orbYaw, orbPhase: s.orbPhase }
    const recall = (input: Record<string, number>) => {
      const patch: Partial<Settings> = {}
      for (const field of Object.keys(layout) as Parameter[]) {
        const value = input[field], [, min, max] = controls[field]
        if (value === undefined || !Number.isFinite(value) || value < min || value > max) return false
        patch[field] = value
      }
      if (patch.orbAnchor === 2 && !s.riverEnabled || !sphereFits({ ...s, ...patch }, sim)) return false
      this.tune(patch)
      return true
    }
    const adjust = (key: 'orbYaw' | 'orbPhase' | 'orbY' | 'orbClear', value: number) => {
      const valid = sphereFits({ ...s, [key]: value }, sim)
      this.renderRoot.querySelector('.plan')?.toggleAttribute('data-stop', !valid)
      if (valid && value !== s[key]) this.tune({ [key]: value })
      return valid
    }
    return html`<div class="plan" @pointerup=${(e: Event) => (e.currentTarget as Element).removeAttribute('data-stop')}>
      <placement-map .board=${board}></placement-map>
      <div class="wheels">
        <placement-dial label="Turn" unit="°" .owner=${this.scene} .value=${s.orbYaw} min="-180" max="180" step="1" notch="45"
          .turn=${(v: number) => adjust('orbYaw',v)}></placement-dial>
        <placement-dial label="Phase" unit="°" .owner=${this.scene} .value=${s.orbPhase} min="0" max="360" step="1" notch="45"
          .turn=${(v: number) => adjust('orbPhase',v)}></placement-dial>
        <placement-memory bank="orbit" .read=${() => layout} .recall=${recall}></placement-memory>
      </div>
      <label><select aria-label="Height reference" .value=${this.lift}
        @change=${(e: Event) => { this.lift = (e.target as HTMLSelectElement).value as Lift }}>
        ${(['Follow', 'Fixed', 'Water'] as const).map(m => html`<option ?selected=${this.lift === m}>${m}</option>`)}
      </select>
      <input aria-label="Group elevation" type="range" min=${controls[key][1]} max=${controls[key][2]} step=".01"
        .value=${String(s[key])} @input=${(e: Event) => {
          const input = e.target as HTMLInputElement
          if (!adjust(key, input.valueAsNumber)) input.valueAsNumber = s[key]
        }}>
      <output>${(s[key] - (anchored ? 0 : offset)).toFixed(2)} m</output></label>
    </div>`
  }

  private strip() {
    const { chosen, settings: s, live } = this, label = sliderLabel(chosen), now = live && valueText(chosen, live[chosen])
    return html`<div class="strip" role="group" aria-label=${`Mapping and pin for ${label}`}>
      <strong>${label}${now && now !== valueText(chosen, s[chosen]) ? html` <span>now ${now}</span>` : nothing}</strong>${this.routing(chosen, label)}</div>`
  }

  protected override render() {
    const { settings: s, layout, preview, page } = this, { title, fields } = spherePages[page]!
    const empty = this.empty(), dials = this.mode === 'Dials'
    return html`<article aria-label="Spheres" ?inert=${preview} ?data-phone=${layout.phone} ?data-empty=${empty} ?data-dials=${dials}
      style=${`--spine:${layout.spine}px;--side:${layout.side}px;--cell:${layout.cell}px`}
      @focusin=${this.take} @pointerup=${this.take} @tune=${this.take}>
      <record-sleeve .layout=${layout} .settings=${s} .readSpheres=${this.readSpheres} .preview=${!!preview}></record-sleeve>
      <h1>Spheres</h1>
      ${this.spine()}
      ${empty ? html`<div class="empty"><p>No spheres in this scene</p>
        <button type="button" aria-description="Finds a clear position for one sphere." @click=${() => this.moveTo('Auto')}>Add the first sphere</button></div>` : !dials ? nothing : html`
      ${this.stop('stretch', 'y', ['orbStretch'], 'Pull up to stretch every orb, down to flatten it.')}
      ${this.stop('tether', 'x', ['orbTether'], 'Pull away from the orb for a quicker return after a hit.')}
      `}
      <maker-mark></maker-mark>
      ${this.map()}
      ${!dials ? this.choices() : html`
      ${layout.phone ? html`<label class="pick"><span>${title}</span><em>${fields.length} of ${sphereKeys.length}</em>
        <svg viewBox="0 0 14 14" aria-hidden="true"><path d="M2 4.5l5 5 5-5"/></svg>
        <select aria-label="Index" aria-description="Choose which group of settings to show below." @change=${(e: Event) => { this.page = (e.target as HTMLSelectElement).selectedIndex }}>
          ${spherePages.map((entry, i) => html`<option .selected=${i === page}>${entry.title} · ${entry.fields.length}</option>`)}</select></label>`
        : html`<nav aria-label="Index">${spherePages.map((entry, i) => html`<button type="button" aria-current=${i === page ? 'true' : nothing}
          aria-label=${entry.title} aria-description=${`${entry.fields.length} settings including ${sliderLabel(entry.fields[0]!)} and ${sliderLabel(entry.fields[1]!)}.`}
          @click=${() => { this.page = i }}>${entry.title}<i></i><b>${entry.fields.length}</b></button>`)}</nav>`}
      <section aria-label=${title} ?data-dense=${fields.filter(key => !counted.has(key)).length > 6}>
        ${fields.map(key => this.row(key))}
      </section>`}
      ${this.presets()}
      ${this.strip()}
    </article>`
  }
  private presets() {
    return html`<div class="presets"><span>Preset</span><preset-picker instant .recipes=${sphereBank.recipes!} .base=${sphereBank.base} .settings=${this.settings} subject=${sphereBank.title}></preset-picker></div>`
  }
}
customElements.define('spheres-studio', SpheresStudio)
