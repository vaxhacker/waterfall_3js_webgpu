import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { observeSize } from '@waterfallsim/studio/ui/observe-size'
import { html, type PropertyValues } from 'lit'
import type { BoulderShape } from '@waterfallsim/studio/scene/boulder-shapes'
import type { CascadeTransit } from '@waterfallsim/studio/scene/cascade'
import { riverFlow } from '@waterfallsim/studio/scene/discharge'
import { readRocks, type RockMaterial } from '@waterfallsim/studio/scene/placed-rocks'
import { rockProblem, RockViewer, type RockView, type StoneWater } from '@waterfallsim/studio/scene/rock-view'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Terrain } from '@waterfallsim/studio/scene/terrain'
import type { BoulderFalls, BoulderStatus, RocksChange } from '@waterfallsim/studio/ui/boulder-falls'
import type { CliffLook } from '@waterfallsim/studio/ui/boulder-painter'
import type { ShapeGrab } from '@waterfallsim/studio/ui/boulder-shelf'
import { boulderLayout, type BoulderLayout } from '@waterfallsim/studio/ui/boulder-view'
import { emit, SettingsPanel } from '@waterfallsim/studio/ui/fields'
import type { LineAction } from '@waterfallsim/studio/ui/say-line'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import styles from './styles/boulder-studio.css'
import '@waterfallsim/studio/ui/boulder-falls'
import '@waterfallsim/studio/ui/boulder-shelf'
import '@waterfallsim/studio/ui/maker-mark'
import '@waterfallsim/studio/ui/say-line'
import '@waterfallsim/studio/ui/stone-chips'

/** The scene whose first boulder turned Rock spray on, until someone moves
 * that setting. The window may be closed in between. */
let sprayed: string | undefined
const stillWater: readonly StoneWater[] = []
const counted = ['', 'One boulder', 'Two boulders', 'Three boulders', 'Four boulders', 'Five boulders', 'Six boulders', 'Seven boulders', 'All eight boulders']

// If switching off the river would still leave boulders hidden, name that
// obstacle first. A live frame may inherit settings from the base scene.
function placementHint(s: Settings) {
  if (!s.riverEnabled) return rockProblem(s)
  const spring = Object.assign(Object.create(s) as Settings, { riverEnabled: false })
  return rockProblem(spring) || 'Upstream river is on. Boulders at the foot of the falls need it off.'
}

/** Up to eight boulders at the foot of the falls.
 * The parts do the work. This only connects them to the scene. */
export class BoulderStudio extends SettingsPanel {
  static override styles = [...super.styles, styles]
  static override properties = {
    live: { attribute: false }, sceneName: {}, running: { type: Boolean }, preview: { type: Boolean },
    readTerrain: { attribute: false }, readTransit: { attribute: false },
    layout: { state: true }, status: { state: true },
    full: { state: true }, cleared: { state: true }, view: { state: true }, pictures: { state: true }, drawn: { state: true },
  }
  declare live?: Settings
  declare sceneName?: string | undefined
  declare running?: boolean
  declare preview?: boolean
  declare readTerrain?: () => Terrain | undefined
  declare readTransit?: () => CascadeTransit
  declare private layout: BoulderLayout
  declare private status: BoulderStatus
  /** Whether a tap has just found no free place. */
  declare private full: boolean
  /** The pile that Clear took away, until something else changes. */
  declare private cleared: string
  declare private view: RockView | undefined
  declare private pictures: ReadonlyMap<RockMaterial, HTMLCanvasElement> | undefined
  /** The window's own falls are complete, or somebody already reaches for a boulder. */
  declare private drawn: boolean
  private readonly viewer = new RockViewer()
  private fullTimer = 0
  /** The scene that is ready for its first boulder. */
  private ready: string | undefined

  constructor() {
    super()
    observeSize(this, () => this.measure())
    this.layout = boulderLayout(640, innerWidth, innerHeight)
    this.status = { count: 0, material: 'Slate', returning: false }
    this.full = this.drawn = false
    this.cleared = ''
    new VisibleMeter(this, 100, () => !this.preview && !!this.settings?.rocks, () => this.look())
  }
  override connectedCallback() {
    super.connectedCallback()
    addEventListener('resize', this.measure)
  }
  override disconnectedCallback() {
    removeEventListener('resize', this.measure)
    clearTimeout(this.fullTimer)
    this.full = false
    super.disconnectedCallback()
  }
  private readonly measure = () => {
    const width = this.clientWidth
    if (!width) return
    const layout = boulderLayout(width, innerWidth, innerHeight)
    if (JSON.stringify(layout) !== JSON.stringify(this.layout)) this.layout = layout
  }
  /** Which boulders the water reaches, from the renderer's own contacts. */
  private look() {
    const terrain = this.readTerrain?.(), transit = this.readTransit?.(), live = this.live ?? this.settings
    this.view = terrain && transit && live.rocks === this.settings.rocks ? this.viewer.read(live, terrain, transit) : undefined
  }

  private get falls() { return this.renderRoot.querySelector<BoulderFalls>('boulder-falls') }

  private readonly change = ({ detail: { rocks } }: CustomEvent<RocksChange>) => {
    const patch: Partial<Settings> = { rocks }, scene = this.sceneName ?? ''
    // The first boulder turns on the setting that makes water break on it,
    // and the last one to leave turns it off again.
    if (rocks && !this.settings.rocks && !this.settings.rockSpray) {
      patch.rockSpray = 1
      sprayed = scene
    } else if (!rocks) {
      if (sprayed === scene && this.settings.rockSpray === 1) patch.rockSpray = 0
      sprayed = undefined
    }
    this.cleared = ''
    this.full = false
    this.view = undefined
    if (rocks !== this.settings.rocks) this.tune(patch)
  }
  private readonly go = () => { this.drawn = true }
  private readonly told = ({ detail }: CustomEvent<BoulderStatus>) => { this.status = detail }
  private readonly add = (event: CustomEvent<BoulderShape>) => {
    if (this.falls?.add(event.detail) !== false) return
    this.full = true
    clearTimeout(this.fullTimer)
    this.fullTimer = window.setTimeout(() => { this.full = false }, 2600)
  }
  private readonly act = ({ detail: id }: CustomEvent<string>) => {
    const { falls } = this
    if (id === 'turn') falls?.turn()
    if (id === 'back') falls?.putBack()
    if (id === 'spray') this.tune({ rockSpray: 1 })
    if (id === 'undo') falls?.bringBack(this.cleared)
    if (id === 'clear') {
      const { rocks } = this.settings
      falls?.clear()
      this.cleared = rocks
    }
  }

  protected override willUpdate(changed: PropertyValues<this>) {
    super.willUpdate(changed)
    const before = changed.get('settings'), now = this.settings
    if ((before && (before.rocks !== now.rocks || before.rockSpray !== now.rockSpray)) || changed.has('sceneName')) this.view = undefined
    if (before?.rockSpray === 1 && now.rockSpray !== 1) sprayed = undefined
    // Bring back is for the scene the boulders came from, until something else
    // changes. Rock spray may have left with them.
    const other = (key: string) => {
      const [was, is] = [before?.[key as keyof Settings], now[key as keyof Settings]]
      return key !== 'rocks' && key !== 'rockSpray' && typeof is !== 'object' && was !== is
    }
    if (this.cleared && before && Object.keys(before).some(other)) this.cleared = ''
  }
  protected override updated(changed: PropertyValues<this>) {
    super.updated(changed)
    // Another scene can need other shaders, and one without boulders none.
    // The graphics process builds one thing after another, so the window's own drawing goes first.
    const ready = this.preview || !this.drawn || rockProblem(this.live ?? this.settings) ? undefined : this.sceneName ?? ''
    if (ready !== undefined && ready !== this.ready) emit(this, 'prepare-rocks', undefined)
    this.ready = ready
  }

  /** The words under the stones, and the buttons that go with them. */
  private words(): { text: string; note?: string | undefined; actions: LineAction[] } {
    const { status: { chosen, count, returning }, settings: s } = this, actions: LineAction[] = []
    if (this.status.cancelling) return { text: 'Release to cancel', actions }
    if (this.status.replacing) return { text: `Replace ${this.status.replacing} on release`, actions }
    if (returning) return { text: 'Let go to put it back', actions }
    if (this.full) return { text: 'No free place left', actions }
    const live = this.live ?? s
    const passes = count && !live.rockSpray ? 'Rock spray is off' : riverFlow(live) <= 0 ? 'No water is falling' : undefined
    if (chosen) {
      const wet = this.view?.wet, dry = wet?.length === count && wet[chosen.before]! < .02
      const water = this.view?.water[chosen.before], left = water?.left
      const direction = chosen.shape === 'Wedge' && left !== undefined
        ? left > .55 ? 'Runs left' : left < .45 ? 'Runs right' : 'Both sides' : undefined
      const note = water && water.level >= 1 ? 'Under water' : dry ? 'Dry in this scene' : direction
      actions.push({ id: 'turn', label: 'Turn' }, { id: 'back', label: 'Put back' })
      return { text: `${chosen.shape}, ${chosen.material.toLowerCase()}`, note: passes ?? note, actions }
    }
    if (!count) {
      if (this.cleared) actions.push({ id: 'undo', label: 'Bring back' })
      return { text: 'Drag a boulder into the falls.', note: passes, actions }
    }
    if (!s.rockSpray) actions.push({ id: 'spray', label: 'Turn it on' })
    actions.push({ id: 'clear', label: 'Clear' })
    return { text: counted[count]!, note: passes ?? 'Material applies to all', actions }
  }
  /** The stone that the chosen boulder, or every one of them, is cut from. */
  private get stone() {
    const { chosen, material } = this.status
    if (chosen) return chosen.material
    const kinds = new Set(readRocks(this.settings.rocks).flatMap(b => b?.material ?? []))
    return kinds.size > 1 ? undefined : [...kinds][0] ?? material
  }
  private get cliffLook(): CliffLook {
    const s = this.settings
    return {
      height: s.rockHeight, width: s.rockWidth, tilt: s.rockTilt, layers: s.strata, streaks: s.efflorescence, crystals: Math.max(.25, Math.min(3, s.crystalScale)),
      // Crystals grow where the white streaks do, and up to this many meters.
      reach: s.efflorescence > 0 ? s.mineralHeight / 4.4 : 0, glint: s.mineralGlint, seed: s.terrainSeed % 97,
    }
  }

  private bouldersLine() {
    const { text, note, actions } = this.words()
    const scope = this.status.chosen ? 'selected boulder' : this.status.count ? 'all boulders' : 'next boulder'
    return html`<stone-chips .scope=${scope} .value=${this.stone} .pictures=${this.pictures} @stone-pick=${(e: CustomEvent<RockMaterial>) => this.falls?.recut(e.detail)}></stone-chips>
      <say-line .text=${text} .note=${note} .actions=${actions} @line-act=${this.act}></say-line>`
  }

  protected override render() {
    const s = this.settings, live = this.live ?? s, problem = placementHint(live), { layout } = this
    // Until the renderer catches up, never paint the previous rock's runoff.
    const fallback = this.readTerrain && !this.preview ? stillWater : undefined
    const water = problem || !live.rockSpray ? stillWater : this.view?.water ?? fallback
    return html`<section class=${`boulder${layout.phone ? ' phone' : ''}${layout.side ? ' side' : ''}`} aria-label=${appTitles.boulder}
      style="height:${layout.h}px;--right:${layout.right}px;--lower:${layout.lower}px">
      <boulder-falls .layout=${layout} .rocks=${problem ? '' : s.rocks} .cliffs=${this.cliffLook} .closed=${!!problem}
        .water=${water} .flowing=${!problem && riverFlow(live) > 0}
        .running=${!!this.running} .preview=${!!this.preview} @rocks-change=${this.change} @shape-tap=${this.add} @boulder-status=${this.told}
        @falls-drawn=${this.go} @stones-drawn=${(e: CustomEvent<ReadonlyMap<RockMaterial, HTMLCanvasElement>>) => { this.pictures = e.detail }}></boulder-falls>
      ${problem ? html`<p class="why">${problem}${s.rocks ? ' Your boulders are kept, but not shown.' : ''}</p>`
        : html`<boulder-shelf .layout=${layout} @pointerover=${this.go} @focusin=${this.go} @shape-tap=${this.add}
          @shape-grab=${({ detail: { event, shape } }: CustomEvent<ShapeGrab>) => this.falls?.fetch(event, shape)}></boulder-shelf>
        <div class="lower">${this.bouldersLine()}</div>`}
    </section>
    <footer>
      <button type="button" @click=${() => emit(this, 'open-instrument', 'cliffz')}
        aria-label="Open ${appTitles.cliffz} to shape the banks">${appTitles.cliffz} ↗ <small>Shape the banks</small></button>
      <button class="cinematic" type="button" title="Open Cinematic in Performance"
        @click=${() => emit(this, 'open-cinematic', undefined)}>Cinematic ↗</button>
      <maker-mark></maker-mark>
    </footer>`
  }
}
customElements.define('boulder-studio', BoulderStudio)
