import { html, nothing, type PropertyValues } from 'lit'
import type { CascadeTransit } from '../sim/cascade'
import { riverFlow } from '../sim/discharge'
import { fitRock, readRocks, rockLimit, rockRanges, writeRocks, type Rock, type RockMaterial, type RockSound } from '../sim/placed-rocks'
import { rockNote, rockNotes } from '../sim/rock-sound'
import type { RockShape } from '../sim/rock-shapes'
import { fallsEdges, openSpot, rockProblem, RockViewer, type RockView } from '../sim/rock-view'
import type { Settings } from '../sim/settings'
import type { Terrain } from '../sim/terrain'
import { emit, SettingsPanel } from './fields'
import type { CliffLook } from './rock-painter'
import { RockFalls, type RockPatch } from './rock-falls'
import type { ShapeDrag } from './rock-shelf'
import { VisibleMeter } from './visible-meter'
import styles from './styles/bouncer-studio.css'
import './hewn-title'
import './maker-mark'
import './rock-formation-controls'
import './rock-list'
import './rock-shelf'
import './rock-sound'
import './stone-slab'
import './water-slider'

const dials = [['x', 'Across', ' m', 2], ['size', 'Size', ' m', 2], ['y', 'Height', ' m', 2], ['tilt', 'Tilt', '°', 0]] as const
type Page = 'rocks' | 'cliffs'
let page: Page = 'rocks'

/** Up to eight rocks to stand in the falls, and the cliffs around them. */
export class BouncerStudio extends SettingsPanel {
  static override styles = [...super.styles, styles]
  static override properties = {
    live: { attribute: false }, running: { type: Boolean }, preview: { type: Boolean }, audible: { type: Boolean },
    readTerrain: { attribute: false }, readTransit: { attribute: false },
    page: { state: true }, pick: { state: true }, armed: { state: true }, stone: { state: true }, ghost: { state: true }, cleared: { state: true },
  }
  declare live?: Settings
  declare running?: boolean
  declare preview?: boolean
  /** Whether the scene can be heard. */
  declare audible?: boolean
  declare readTerrain?: () => Terrain | undefined
  declare readTransit?: () => CascadeTransit
  declare private page: Page
  declare private pick: number
  /** A shape chosen on the shelf that waits for a tap on the falls. */
  declare private armed: RockShape | undefined
  /** What the next rock is cut from when none is picked. */
  declare private stone: RockMaterial
  declare private ghost: Rock | undefined
  /** The rocks that Clear all took away, until the next change. */
  declare private cleared: string
  private readonly viewer = new RockViewer()
  private view: RockView | undefined
  private read: { text: string; rocks: readonly Rock[] } = { text: '', rocks: [] }
  private edges: ReturnType<typeof fallsEdges> | undefined

  constructor() {
    super()
    this.compactSliders = true
    this.page = page
    this.pick = 0
    this.stone = 'Slate'
    this.cleared = ''
    new VisibleMeter(this, 250, () => !this.preview, () => this.look())
  }
  /** Which rocks the water reaches, from the renderer's own contacts. */
  private look() {
    const terrain = this.readTerrain?.(), transit = this.readTransit?.()
    const view = terrain && transit ? this.viewer.read(this.live ?? this.settings, terrain, transit) : undefined
    if (view === this.view) return
    this.view = view
    this.requestUpdate()
  }

  private get rocks() {
    const text = this.settings.rocks
    if (this.read.text !== text) this.read = { text, rocks: readRocks(text) }
    return this.read.rocks
  }
  private write(rocks: readonly Rock[], pick = this.pick) {
    const patch: Partial<Settings> = { rocks: writeRocks(rocks) }
    // The first rock turns on the setting that makes water break on it.
    if (!this.rocks.length && rocks.length && !this.settings.rockSpray) patch.rockSpray = 1
    this.cleared = ''
    this.pick = Math.max(0, Math.min(rocks.length - 1, pick))
    this.tune(patch)
  }
  private alter(patch: Partial<Rock>) {
    this.write(this.rocks.map((rock, i) => i === this.pick ? fitRock({ ...rock, ...patch }) : rock))
  }
  /** The next rock: the shape waiting on the shelf, or one like the picked rock. */
  private next(shape = this.armed): Rock {
    const like = this.rocks[this.pick]
    return { shape: shape ?? like?.shape ?? 'Cobble', material: like?.material ?? this.stone, x: -.6, y: 1.6, size: like?.size ?? .7, tilt: shape ? 0 : like?.tilt ?? 0, note: 0, sound: 'Off' }
  }
  private put(rock: Rock) {
    if (this.rocks.length >= rockLimit) return
    this.armed = undefined
    this.write([...this.rocks, fitRock(rock)], this.rocks.length)
  }
  private readonly add = () => this.put(openSpot(this.settings, this.rocks, this.next()))
  private readonly copy = () => {
    const rock = this.rocks[this.pick]
    if (rock) this.put({ ...openSpot(this.settings, this.rocks, rock) })
  }
  private readonly takeOut = () => this.write(this.rocks.filter((_, i) => i !== this.pick))
  private readonly drop = (event: CustomEvent<{ x: number; y: number }>) => this.put({ ...this.next(), ...event.detail })
  private readonly choose = (event: CustomEvent<number>) => {
    this.pick = event.detail
    this.armed = undefined
  }
  private readonly edit = (event: CustomEvent<RockPatch>) => this.alter(event.detail)
  private readonly shape = (event: CustomEvent<RockShape>) => {
    this.armed = this.armed === event.detail ? undefined : event.detail
  }
  private readonly material = (event: CustomEvent<RockMaterial>) => {
    this.stone = event.detail
    if (this.rocks[this.pick]) this.alter({ material: event.detail })
  }
  private readonly carry = (event: CustomEvent<ShapeDrag>) => {
    const { shape, x, y, stage } = event.detail
    const at = this.renderRoot.querySelector<RockFalls>('rock-falls')?.meters(x, y), rock = at && fitRock({ ...this.next(shape), ...at })
    this.ghost = stage === 'move' ? rock : undefined
    if (stage === 'drop' && rock) this.put(rock)
  }
  private readonly clear = () => {
    const { rocks } = this.settings
    this.write([])
    this.cleared = rocks
  }
  private readonly restore = () => { if (this.cleared) this.write(readRocks(this.cleared), 0) }
  private readonly turn = (next: Page) => {
    this.page = page = next
  }

  protected override willUpdate(changed: PropertyValues<this>) {
    super.willUpdate(changed)
    // Moving a rock leaves the falls where they are.
    const before = changed.get('settings')
    // Undo is for the scene the rocks came from, until something else changes.
    if (this.cleared && before && !before.rocks && Object.keys(before).some(key => before[key as keyof Settings] !== this.settings[key as keyof Settings])) this.cleared = ''
    if (!this.edges || (changed.has('settings') && before?.rocks === this.settings.rocks)) this.edges = fallsEdges(this.settings, 7, RockFalls.top)
    if (this.pick >= this.rocks.length) this.pick = Math.max(0, this.rocks.length - 1)
  }

  protected override firstUpdated(changed: PropertyValues<this>) {
    super.firstUpdated(changed)
    if (!this.preview) emit(this, 'prepare-rocks', undefined)
  }

  private notice(problem: string) {
    const { rocks, armed, settings: s } = this, line = (text: unknown, button: unknown = nothing, warn = true) =>
      html`<p class="notice" ?data-warn=${warn} role="status"><span>${text}</span>${button}</p>`
    if (problem) return line(`${problem}${rocks.length ? ' Your rocks are kept, but not shown.' : ''}`)
    if (armed) {
      const rock = rocks[this.pick]
      return line(rocks.length >= rockLimit ? 'Eight rocks are in the falls. Remove one to make room.' : `Tap the falls to place a ${armed}.`,
        rock && rock.shape !== armed ? html`<button type="button" @click=${() => { this.armed = undefined; this.alter({ shape: armed }) }}>Change rock ${this.pick + 1} to it</button>` : nothing, false)
    }
    if (!rocks.length && this.cleared) return line('The rocks are gone.', html`<button type="button" @click=${this.restore}>Undo</button>`, false)
    if (!rocks.length) return line('Drag a rock from the shelf onto the falls.', nothing, false)
    if (!s.rockSpray) return line('Rock spray is off, so the falls pass through the rocks.',
      html`<button type="button" @click=${() => this.tune({ rockSpray: 1 })}>Turn it on</button>`)
    if (riverFlow(this.live ?? s) <= 0) return line('No water is falling.')
    const wet = this.view?.wet
    if (wet?.length === rocks.length && wet[this.pick]! < .02) return line(`No water reaches rock ${this.pick + 1}. Move it under the falls.`)
    if (this.audible === false && rocks[this.pick]!.sound !== 'Off') return line('Sound is off.',
      html`<button type="button" @click=${() => emit(this, 'toggle-audio', null)}>Turn it on</button>`, false)
    return nothing
  }

  private rocksPage(rocks: readonly Rock[]) {
    const rock = rocks[this.pick]
    return html`<rock-shelf .shape=${this.armed ?? rock?.shape} .material=${rock?.material ?? this.stone} .full=${rocks.length >= rockLimit}
        @shape-pick=${this.shape} @shape-drag=${this.carry} @material-pick=${this.material}></rock-shelf>
      <rock-list .rocks=${rocks} .pick=${this.pick} @rock-pick=${this.choose} @rock-copy=${this.copy} @rock-remove=${this.takeOut}></rock-list>
      <div class="dials" role="group" aria-label="This rock">${dials.map(([key, label, unit, digits]) => html`<water-slider data-dial=${key}
        label=${label} unit=${unit} .digits=${digits} .range=${rockRanges[key]} .value=${rock?.[key] ?? rockRanges[key][0]} .disabled=${!rock}
        @slide=${(e: CustomEvent<number>) => this.alter({ [key]: e.detail })}></water-slider>`)}
        <rock-sound .sound=${rock?.sound ?? 'Off'} .disabled=${!rock} @sound-pick=${(e: CustomEvent<RockSound>) => this.alter({ sound: e.detail })}></rock-sound>
        <water-slider label="Note" .digits=${0} lowest=${`${rock ? rockNote({ ...rock, note: 0 }) : ''}, from size`} .range=${[0, rockNotes, 1]} .value=${Math.min(rockNotes, rock?.note ?? 0)}
          .disabled=${!rock || rock.sound === 'Off'} @slide=${(e: CustomEvent<number>) => this.alter({ note: e.detail })}></water-slider></div>`
  }

  protected override render() {
    const s = this.settings, now = this.live ?? s, problem = rockProblem(now), { rocks } = this
    const cliff: CliffLook = [s.rockHeight, s.rockWidth, s.rockTilt, s.strata, s.terrainSeed]
    const tab = (id: Page, label: string) => html`<button type="button" role="tab" aria-selected=${this.page === id} @click=${() => this.turn(id)}>${label}</button>`
    return html`<section class="bouncer" aria-label="Bouncer" data-setting="rocks">
      <div class="stage">
        <rock-falls .rocks=${problem ? [] : rocks} .pick=${this.pick} .edges=${this.edges} .cliff=${cliff} .ghost=${this.ghost}
          .flow=${riverFlow(now) > 0 ? 1 : 0} .breaks=${s.rockSpray > 0} .running=${!!this.running} .still=${!!this.preview || !!problem}
          @rock-pick=${this.choose} @rock-edit=${this.edit} @rock-add=${this.drop} @rock-remove=${this.takeOut}></rock-falls>
        <hewn-title></hewn-title>
        <div class="more"><button type="button" class="add" ?disabled=${!!problem || rocks.length >= rockLimit} @click=${this.add}><b aria-hidden="true">+</b> Add rock</button>
          <output>${rocks.length} of ${rockLimit}</output></div>
        ${this.notice(problem)}
      </div>
      <stone-slab>
        <nav><div role="tablist" aria-label="Bouncer pages">${tab('rocks', 'Rocks')}${tab('cliffs', 'Cliffs & minerals')}</div>
          ${this.page === 'rocks' && rocks.length > 1 ? html`<button type="button" class="clear" @click=${this.clear}>Clear all</button>` : nothing}
          <maker-mark></maker-mark></nav>
        ${this.page === 'rocks' ? this.rocksPage(rocks)
          : html`<rock-formation-controls .settings=${s} .pins=${this.pins} compactSliders></rock-formation-controls>`}
      </stone-slab>
    </section>`
  }
}
customElements.define('bouncer-studio', BouncerStudio)
