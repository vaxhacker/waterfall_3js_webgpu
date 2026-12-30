import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { focusedKey } from '@waterfallsim/sdk/input'
import { observeSize } from '@waterfallsim/studio/ui/observe-size'
import { appBanks } from '@waterfallsim/studio/ui/app-banks'
import '@waterfallsim/studio/ui/placement/map'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import type { PrepareTerrain } from '@waterfallsim/studio/placement/world'
import type { Terrain } from '@waterfallsim/studio/scene/terrain'
import { sphereBoard, sphereMoves, type Lift } from '@waterfallsim/studio/ui/placement/spheres'
import { floodLimit } from '@waterfallsim/studio/scene/flood-memory'
import { html, nothing, svg, type PropertyValues } from 'lit'
import type { CameraRig } from '@waterfallsim/studio/scene/camera'
import { draftFrame } from '@waterfallsim/studio/scene/frames'
import { controls, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'
import { suspension } from '@waterfallsim/studio/scene/suspended'
import { sliderLabel } from '@waterfallsim/studio/ui/catalog'
import { type Field, SettingsPanel } from '@waterfallsim/studio/ui/fields'
import { KeepFocus } from '@waterfallsim/studio/ui/keep-focus'
import '@waterfallsim/studio/ui/maker-mark'
import '@waterfallsim/studio/ui/orb-stop'
import type { OrbStop } from '@waterfallsim/studio/ui/orb-stop'
import { matchesRecipe } from '@waterfallsim/studio/ui/preset-picker'
import '@waterfallsim/studio/ui/record-sleeve'
import '@waterfallsim/studio/ui/sphere-inspector'
import type { SphereInspector } from '@waterfallsim/studio/ui/sphere-inspector'
import type { RecordSleeve } from '@waterfallsim/studio/ui/record-sleeve'
import { revealSetting } from '@waterfallsim/studio/ui/reveal'
import { counted, pageOf, type Sleeve, sleeve, type SphereFeed, sphereKeys, type SphereKey, spherePages, spheresChanged, type Spot, valueText } from '@waterfallsim/studio/ui/spheres-layout'
import { fitSpheres, flows, type Location, locations, motions, type Placement, placeSpheres, positions, shapes, upstream } from '@waterfallsim/studio/ui/sphere-choices'
import { StopSeats } from '@waterfallsim/studio/ui/stop-seats'
import { sphereBank } from '@waterfallsim/studio/ui/suspended'
import styles from './styles/spheres-studio.css'

const modes = ['Place', 'Shape', 'Motion', 'Drips', 'Inspect', 'Dials'] as const
type Mode = typeof modes[number]
type PositionKey = 'orbX' | 'orbY' | 'orbZ' | 'orbAlong' | 'orbAcross' | 'orbClear'
type Motion = keyof typeof motions
const motionNames = Object.keys(motions) as Motion[]
type FittedMotion = { name: Motion; patch: Partial<Settings> }
type Selection = Placement & { target: Placement['name']; fitted: FittedMotion | undefined }
const symbols = [
  'M2 19h20M12 1v5m0 8v4M3 10h5m8 0h5M5 10a7 7 0 1 0 14 0a7 7 0 1 0-14 0',
  'M12 1l2 6 6-3-3 6 6 2-6 2 3 6-6-3-2 6-2-6-6 3 3-6-6-2 6-2-3-6 6 3zM9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0',
  'M1 12c4-16 7 16 12 0s7-2 10 0M2 20h19m-4-3 4 3-4 3',
  'M12 2C10 6 5 11 5 15a7 7 0 1 0 14 0C19 11 14 6 12 2ZM9 15q0 3 3 3',
  'M2 4h20v16H2zM2 13h5l3-6 4 10 3-6 2 2h3',
  'M4 2v7m0 5v8M12 2v12m0 5v3M20 2v4m0 5v11M1 9h6v5H1zM9 14h6v5H9zM17 6h6v5h-6z',
]
const paths = [
  'M1 10H23', 'M1 12Q6 3 12 10T23 9', 'M1 10Q3 3 5 10T9 10Q13 -5 17 10T23 10',
  'M2 10H22M6 6L2 10L6 14M18 6L22 10L18 14', 'M12 1V19M8 5L12 1L16 5M8 15L12 19L16 15',
  'M3 5C12 -4 23 20 18 16C9 10 4 19 3 12S17 1 22 9',
  'M5 5A10 7 0 1 1 2 10M1 5H6V1', 'M19 5A10 7 0 1 0 22 10M23 5H18V1',
  'M2 6Q9 -1 11 10T22 12M2 15Q8 11 13 5T22 6',
]
const silhouettes = [
  'M3 10a9 9 0 1 0 18 0a9 9 0 1 0-18 0M7 9q1-4 5-4',
  'M1 10a11 7 0 1 0 22 0a11 7 0 1 0-22 0M7 9a5 2.5 0 1 0 10 0a5 2.5 0 1 0-10 0',
  'M2 10C2-4 20 15 22 10C22 24 4 5 2 10ZM2 10Q2 22 14 14M22 10Q22-2 10 6',
  'M12 0l2 6 6-3-3 5 6 2-6 2 3 5-6-3-2 6-2-6-6 3 3-5-6-2 6-2-3-5 6 3z',
  'M1 6l6 3 1-6 4 5 4-5 1 6 6-3-3 9Q12 19 4 15zM4 14Q12 10 20 14',
  'M2 7l5 1-2-6 5 4 2-5 2 5 5-4-2 6 5-1-4 6-6 6-6-6zM7 10l3 3m4 0 3-3',
]
const dots = [[4, 10], [12, 10], [20, 10], [12, 14], [12, 7], [12, 3], [7, 4], [14, 6], [19, 3]]
const hints = [
  'Over the left edge of the pool', 'Over open water in front of the falls', 'Over the right edge of the pool',
  'Low over the near water', 'Close to the splash zone', 'Above the spray',
  'Just above the shaped brink', 'At the first bend upstream', 'Near the head of the river',
]
const descriptions = {
  Place: 'Find a clear spot relative to the water and the current shot.',
  Shape: 'Open a ring, grow spikes or loop the motion.',
  Sphere: 'Retract the spikes, close the holes and stop the shape loop.',
  Torus: 'Open each main sphere into a smooth round ring.',
  Möbius: 'Flatten the ring into a ribbon with a half twist.',
  Spikes: 'Grow three staggered rows of sharp points on each main sphere.',
  Crown: 'Cover the outside of the ring in spines. Keep its centre open.',
  Alien: 'Pulse from smooth spheres to long spikes and back.',
  Motion: 'Change the path while keeping the liquid finish and drips.',
  Drips: 'Choose how drops form and leave the wet surface.',
  Inspect: 'Measure each form and trace its dimensions, position and shape over time.',
  Dials: 'Inspect all settings and adjust the shape and tether on the sleeve.',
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
} satisfies Record<Mode | keyof ReturnType<typeof shapes> | keyof typeof motions | keyof typeof flows, string>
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
    prepareTerrain: { attribute: false },
    adjusting: { state: true }, pending: { state: true }, feedback: { state: true },
    rig: { attribute: false },
    mode: { state: true }, mapping: { state: true }, lift: { state: true }, scene: { attribute: false },
    location: { state: true },
    blocked: { state: true }, requested: { state: true },
    page: { state: true },
    chosen: { state: true },
    size: { state: true },
  }
  declare live?: Settings
  declare running?: boolean
  declare preview?: boolean
  declare readSpheres?: SphereFeed
  declare rig?: CameraRig
  declare prepareTerrain?: PrepareTerrain
  private declare adjusting: boolean
  private declare pending: Location | undefined
  private declare feedback: string | undefined
  private declare requested: Placement['name'] | undefined
  private retryCount: number | undefined
  private attempt = 0
  /** Bridge the frame between accepting a new river and the renderer switching land. */
  private prepared: { from: Terrain | undefined, to: Terrain } | undefined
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

  constructor() {
    super()
    observeSize(this, ([entry]) => {
      if (!entry) return
      const { width, height } = entry.contentRect
      if (width && height) this.size = `${Math.round(width)} ${Math.round(height)}`
    }, 'article')
    this.mode = 'Place'
    this.mapping = false
    this.adjusting = false
    this.lift = 'Follow'
    new VisibleMeter(this, 80, () => this.mapping && this.mode === 'Place' && !!this.running)
    this.page = 0
    this.chosen = 'orbCount'
    this.size = '640 756'
    new KeepFocus(this, () => this.renderRoot.querySelector<HTMLElement>('.spine [aria-pressed=true]')?.focus({ preventScroll: true }))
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
    if (changed.has('settings') || changed.has('scene')) {
      this.cancelPlacement()
      this.blocked = this.requested = this.retryCount = this.feedback = undefined
      if (changed.has('scene')) this.location = undefined
      if (changed.has('scene') || !this.settings.riverEnabled) this.prepared = undefined
    }
    const [width = 640, height = 756] = this.size.split(' ').map(Number)
    if (width !== this.layout.width || height !== this.layout.height) this.layout = sleeve(width, height)
  }
  protected override updated() {
    const picture = this.renderRoot.querySelector<RecordSleeve>('record-sleeve')
    if (!picture) return
    picture.live = this.live ?? this.settings
    const inspector = this.renderRoot.querySelector<SphereInspector>('sphere-inspector')
    picture.inspect = inspector?.sample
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
    if (keys.length) this.cancelPlacement()
    if (keys.includes('orbAnchor') && event.target instanceof Element && event.target.localName === 'placement-map') {
      this.manual((event as CustomEvent<Partial<Settings>>).detail)
    }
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
      aria-description="Use Place and Adjust to move the group. Select this value to map or pin it." data-tip="Use Place and Adjust to move the group. Select this value to map or pin it."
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
  private manual(patch: Partial<Settings>) {
    const coordinates = { ...patch }
    delete coordinates.orbCount
    this.location = { name: 'Here', target: 'Here', patch: coordinates, cropped: false, outside: false, fitted: this.current()?.fitted }
  }
  private fitPath(motion?: Motion) {
    const patch: Partial<Settings> = motion ? { ...motions[motion] } : {}
    if (this.retryCount !== undefined) patch.orbCount = this.retryCount
    if (motion && this.settings.orbCount < .5) patch.orbCount = 1
    this.moveTo('Fit', patch, motion)
  }
  private cancelPlacement() {
    this.attempt++
    this.pending = undefined
  }
  override disconnectedCallback() {
    this.cancelPlacement()
    super.disconnectedCallback()
  }
  private terrain(active?: Terrain) {
    if (this.prepared && this.prepared.from !== active) this.prepared = undefined
    return this.prepared?.to ?? active
  }
  private async moveTo(place: Placement['name'] | 'Fit', extra: Partial<Settings> = {}, motion?: Motion) {
    this.cancelPlacement()
    const s = this.settings, owner = this.scene, id = this.attempt
    const scene = Object.assign(draftFrame(s), extra)
    if (place !== 'Fit' && s.orbCount < .5 && extra.orbCount === 1) scene.orbCount = 0
    const target = place === 'Fit' ? this.requested ?? this.current()?.target ?? 'Auto' : place
    let terrain = this.terrain(this.readSpheres?.().terrain)
    const build = (target === 'Bend' || target === 'Source') && !s.riverEnabled && this.prepareTerrain
    this.feedback = undefined
    if (build) {
      this.pending = target
      const current = () => id === this.attempt && this.isConnected && this.settings === s && this.scene === owner
      try {
        terrain = await build(Object.assign(draftFrame(scene), { riverEnabled: true }), current)
      } catch {
        terrain = undefined
      }
      if (!current()) return
      this.pending = undefined
      if (!terrain) {
        this.feedback = 'River unavailable. Try again.'
        return
      }
    }
    const previous = this.current()
    const keep = place !== 'Fit' && previous && (extra.orbCount !== undefined || motion)
    const result = place === 'Fit' ? fitSpheres(scene, terrain, this.rig, target)
      : placeSpheres(scene, keep ? 'Here' : target, terrain, this.rig)
    if (keep && result) result.name = previous.name
    if (!result) {
      // A requested path may have no valid position at full size. Leave
      // the scene intact and let one explicit press fit that same path.
      this.requested = target
      this.retryCount = extra.orbCount
      this.blocked = place === 'Fit' ? 'fit' : motion ?? 'spot'
      if (this.blocked === 'spot') this.mode = 'Place'
      return
    }
    if (build && terrain) this.prepared = { from: this.readSpheres?.().terrain, to: terrain }
    this.blocked = this.requested = this.retryCount = undefined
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
    this.location = { ...result, patch: coordinates, target, fitted }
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
  private shape(patch: Partial<Settings>) {
    if (this.empty()) this.moveTo('Auto', patch)
    else this.tune(patch)
    if (patch.orbMorphHz) this.chosen = 'orbMorphHz'
    else this.chosen = patch.orbSpikes ? 'orbSpikes' : 'orbMorph'
  }

  private shapeControls() {
    const s = this.settings, programs = shapes(s), loop = s.orbMorphHz > 0
    const names = Object.keys(programs) as (keyof typeof programs)[]
    const toggle = () => {
      const plain = !s.orbSpikes && !Math.round(s.orbRibbons)
      const target = plain ? programs.Torus : {}
      this.shape(loop ? { orbMorphHz: 0 } : { ...target, orbMorph: s.orbMorph || 100, orbMorphHz: .15 })
      this.chosen = 'orbMorphHz'
    }
    return html`<div class="quick" role="group" aria-label="Shape" data-pair>
      <header><h2>Shape</h2><button type="button" class="auto" aria-pressed=${loop}
          aria-description="Cycle from a sphere to the chosen form and back." @click=${toggle}>Loop</button></header>
      <div class="choices">${names.map((name, i) => html`<button type="button" aria-label=${name}
        aria-pressed=${matchesRecipe(s, programs[name])} aria-description=${descriptions[name]} data-tip=${descriptions[name]}
        @click=${() => this.shape(programs[name])}>
        <svg viewBox="0 0 24 20" aria-hidden="true"><path d=${silhouettes[i]} /></svg><span>${name}</span></button>`)}</div>
      <section aria-label="Shape controls">${this.row('orbMorph')}${this.row('orbSpikes')}</section>
    </div>`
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
  private adjust(key: PositionKey, input: HTMLInputElement) {
    this.cancelPlacement()
    const s = this.settings, sim = this.readSpheres?.(), terrain = this.terrain(sim?.terrain)
    const value = input.valueAsNumber
    const reject = (message: string) => {
      input.value = String(s[key])
      this.feedback = message
    }
    if (!terrain) return reject('Waiting for terrain.')
    if (!input.validity.valid || !Number.isFinite(value)) return reject(`Use ${input.min} to ${input.max}.`)
    const next = Object.assign(draftFrame(s), { [key]: value })
    const moves = sphereMoves(s, terrain, 'Follow', sim?.riverTravel)
    const along = key === 'orbAlong' ? value : s.orbAnchor === 2 && s.riverEnabled ? Math.min(s.orbAlong, moves.length) : 0
    const move = s.orbAnchor >= 1
      ? moves.river(along, next.orbAcross, key === 'orbClear' ? value : undefined)
      : moves.pool(next.orbX, next.orbZ, key === 'orbY' ? value : undefined)
    if (!move) {
      if (key === 'orbClear') {
        const { minimum } = moves.site(along, next.orbAcross / 200)
        if (minimum <= 12) return reject(`Lift needs at least ${minimum.toFixed(2)} m here.`)
      }
      return reject('Blocked. Try another position.')
    }
    this.chosen = key
    this.feedback = this.requested = this.blocked = this.retryCount = undefined
    this.manual(move.value)
    this.tune(move.value)
  }
  private adjustments() {
    const s = this.settings
    const axis = (key: PositionKey, label: string) => {
      const [, min, limit, step, unit] = controls[key]
      const max = key === 'orbAlong' ? Math.min(s.riverLength, limit) : limit
      const value = key === 'orbAlong' && (s.orbAnchor === 1 || !s.riverEnabled) ? 0 : Math.min(max, s[key])
      const disabled = key === 'orbAlong' && !s.riverEnabled
      const change = (e: Event) => this.adjust(key, e.target as HTMLInputElement)
      return html`<div class="axis" data-key=${key}>
        <label for=${key}>${label}</label>
        <input id=${key} type="range" min=${min} max=${max} step=${step} ?disabled=${disabled}
          aria-valuetext=${valueText(key, value)} .value=${String(value)} @input=${change}>
        <input type="number" aria-label=${label + ' value'} min=${min} max=${max} step=${step} ?disabled=${disabled}
          .value=${String(value)} @change=${change} @keydown=${focusedKey((e: KeyboardEvent) => {
            if (e.key === 'Enter') (e.target as HTMLInputElement).blur()
          })}><span>${unit}</span>
      </div>`
    }
    return html`<div class="adjustments" role="group" aria-label="Adjust position">
      ${s.orbAnchor >= 1 ? html`${axis('orbAlong', 'Upstream')}${axis('orbAcross', 'Across')}${axis('orbClear', 'Lift')}`
        : html`${axis('orbX', 'Left / right')}${axis('orbZ', 'Depth')}${axis('orbY', 'Height')}`}
    </div>`
  }
  private placementMessage(here: Selection | undefined, retry: Motion | undefined, fine: boolean) {
    const s = this.settings
    const at = here?.name === 'Auto' || here?.name === 'Here' ? undefined : here?.name
    if (this.pending) return `Checking ${this.pending}…`
    if (this.feedback) return this.feedback
    if (retry) return 'Path needs room.'
    if (this.blocked === 'fit') return 'Doesn’t fit. Try a wider view.'
    if (this.blocked === 'spot') {
      if (this.retryCount !== undefined) return 'Group needs more room.'
      if (this.requested === 'Auto') return 'No clear spot in view.'
      return `${this.requested} blocked.${at ? ' Still at ' + at + '.' : ''}`
    }
    if (fine) {
      if (s.orbAnchor < 1) return 'More depth moves toward the pool.'
      return s.riverEnabled ? 'Lift is height above the river.' : 'Choose Bend to turn on the river.'
    }
    if (here?.outside) return `${at ?? 'Group'} is out of view.`
    if (here?.cropped) return `${at ?? 'Group'} partly out of view.`
    if (here?.patch.orbWidth !== undefined) return 'Group sized to fit this view.'
    if (this.mode !== 'Place') return 'Keeps the finish and drips.'
    if (here?.patch.orbRadius) return 'First sphere sized to fit this view.'
    if (here?.target === 'Auto') return at ? `Auto chose ${at}.` : 'Auto found space in this view.'
    if (this.mapping) return 'Drag to move. Stripes mark blocked spots.'
    if (at) return `${at} · ${hints[locations.indexOf(at)]}`
    if (here?.target === 'Here') return s.orbAnchor >= 1
      ? `${valueText('orbAlong', s.orbAlong)} upstream · ${valueText('orbClear', s.orbClear)} above water`
      : `Custom position · ${valueText('orbY', s.orbY)} high`
    return s.riverEnabled ? 'Auto place finds space in this view.' : 'Auto place finds room in view. Bend and Source start the river.'
  }
  private choices() {
    const { mode, settings: s } = this, here = this.current()
    if (mode === 'Inspect') return html`<sphere-inspector .scene=${this.scene}></sphere-inspector>`
    if (mode === 'Shape') return this.shapeControls()
    const places = mode === 'Place', dripping = mode === 'Drips'
    const programs: Record<string, Partial<Settings>> = dripping ? flows : motions
    const names = places ? locations : Object.keys(programs)
    const active = places ? here?.target : dripping ? names.find(name => matchesRecipe(s, programs[name]!)) : this.activeMotion()
    const retry = mode === 'Motion' && this.blocked !== 'spot' && this.blocked !== 'fit' ? this.blocked : undefined
    const fine = places && this.adjusting
    const offerFit = !dripping && !fine && !this.pending && !this.feedback && this.blocked !== 'fit' && (!!retry ||
      (s.orbCount >= .5 && (this.blocked === 'spot' || !!here?.cropped || (!places && !here))))
    const message = this.placementMessage(here, retry, fine)
    return html`<div class="quick" role="group" aria-label=${mode} ?data-pair=${dripping}>
      <header>${places ? html`<button type="button" class="adjust"
          aria-description=${fine ? 'Return to the nine locations.' : 'Move the group with sliders or type an exact position.'}
          @click=${() => { this.adjusting = !this.adjusting; this.feedback = undefined }}>${fine ? 'Places' : 'Adjust'}</button>
        <button type="button" class="map-switch" aria-pressed=${this.mapping}
          aria-description="Switch between the sphere preview and a map inside Spheres."
          @click=${() => { this.mapping = !this.mapping; this.feedback = undefined }}>◎ Map</button>` : html`<h2>${dripping ? 'Dripping' : 'Movement'}</h2>` }
        ${places ? html`<button type="button" class="auto" data-tip="Find a clear spot in this view. Only a new first sphere can shrink." aria-description="Find room in this shot. A new first sphere can be sized to fit." aria-pressed=${here?.target === 'Auto'} @click=${() => this.moveTo('Auto')}>Auto place</button>`
          : html`<span>${active ?? 'Custom'}</span>`}</header>
      ${fine ? this.adjustments() : html`<div class="choices">${names.map((name, i) => {
        const enable = places && upstream(name as Location) && !s.riverEnabled
        const tip = places ? hints[i] + (enable ? ' · Turns on the river' : '') : descriptions[name as keyof typeof descriptions]
        return html`<button type="button" aria-label=${name} aria-description=${tip} data-tip=${tip}
          aria-pressed=${name === active} @click=${() => places ? this.moveTo(name as Location) : this.apply(programs[name]!, dripping ? undefined : name as Motion)}>
          ${this.diagram(i)}<span>${name}${enable ? ' +' : ''}</span></button>`
      })}</div>`}
      ${dripping ? html`<section aria-label="Drop controls">${this.row('orbDrip')}${this.row('orbDripRadius')}</section>`
        : html`<div class="status"><p role="status">${message}</p>
          ${offerFit ? html`<button type="button" class="fit" @click=${() => this.fitPath(retry)}
            aria-description="Fit the group and its path in this view. A chosen landmark stays selected. The group may shrink.">Fit ${retry ?? 'group'}</button>` : nothing}</div>`}
    </div>`
  }
  private map() {
    if (this.preview || !this.mapping || this.mode !== 'Place') return nothing
    const sim = this.readSpheres?.(), s = this.settings
    if (!sim) return nothing
    const terrain = this.terrain(sim.terrain)
    if (!terrain) return nothing
    const board = sphereBoard(s, { terrain, time: sim.time, spheres: sim.spheres, riverTravel: sim.riverTravel, bodies: sim.bodies }, this.lift, this.scene)
    if (!board) return nothing
    const water = floodLimit(s) + (s.orreryEnabled && !s.hardFloor ? s.orreryTide : 0)
    const offset = this.lift === 'Water' ? water : 0
    const anchored = s.orbAnchor >= 1
    const key = anchored ? 'orbClear' : 'orbY'
    return html`<div class="plan">
      <placement-map .board=${board} @placement-blocked=${() => { this.feedback = 'Blocked. Try an unstriped spot.' }}></placement-map>
      <label><select aria-label="Height reference" .value=${this.lift}
        @change=${(e: Event) => { this.lift = (e.target as HTMLSelectElement).value as Lift }}>
        ${(['Follow', 'Fixed', 'Water'] as const).map(m => html`<option ?selected=${this.lift === m}>${m}</option>`)}
      </select>
      <input aria-label="Group elevation" type="range" min=${controls[key][1]} max=${controls[key][2]} step=".01"
        .value=${String(s[key])} @input=${(e: Event) => this.adjust(key, e.target as HTMLInputElement)}>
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
    return html`<article aria-label=${appTitles.spheres} ?inert=${preview} ?data-phone=${layout.phone} ?data-empty=${empty} ?data-dials=${dials}
      style=${`--spine:${layout.spine}px;--grid-left:${layout.gridLeft}px;--side:${layout.side}px;--cell:${layout.cell}px`}
      @focusin=${this.take} @pointerup=${this.take} @tune=${this.take}>
      <record-sleeve .layout=${layout} .settings=${s} .readSpheres=${this.readSpheres} .preview=${!!preview}></record-sleeve>
      <h1>${appTitles.spheres}</h1>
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
    return html`<div class="presets"><span>Preset</span><preset-picker instant .bank=${appBanks.spheres} .settings=${this.settings} subject=${sphereBank.title}></preset-picker></div>`
  }
}
customElements.define('spheres-studio', SpheresStudio)
