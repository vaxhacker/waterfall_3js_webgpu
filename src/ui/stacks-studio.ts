import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { html, nothing, type PropertyValues } from 'lit'
import type { VideoFeed } from '@waterfallsim/studio/graphics/video-monitor'
import type { CameraRig } from '@waterfallsim/studio/scene/camera'
import { askedTime, calmTime, clockSpeed } from '@waterfallsim/studio/scene/nappe'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { surgeKinds, surgesArePlain } from '@waterfallsim/studio/scene/surge-kinds'
import { calmRepeat } from '@waterfallsim/studio/scene/surge-pattern'
import '@waterfallsim/studio/ui/company-seal'
import '@waterfallsim/studio/ui/falls-names'
import { emit, type Field, SettingsPanel } from '@waterfallsim/studio/ui/fields'
import '@waterfallsim/studio/ui/height-scale'
import '@waterfallsim/studio/ui/ink-button'
import '@waterfallsim/studio/ui/kind-list'
import '@waterfallsim/studio/ui/pattern-tools'
import { layPattern, type PatternName } from '@waterfallsim/studio/ui/push-pattern'
import { revealSetting } from '@waterfallsim/studio/ui/reveal'
import '@waterfallsim/studio/ui/stacks-picture'
import styles from './styles/stacks-studio.css'
import '@waterfallsim/studio/ui/surge-bar'
import { leastFallTime, type SurgeKey, surgeKeys } from '@waterfallsim/studio/ui/surge-drawings'
import { calmPatch, fallPatch, fullLip, type HeldPace, type HeldShape, keptSurges, kindPatch, likeWhich, namedFalls, roundPatch, shapePatch, surprisePatch } from '@waterfallsim/studio/ui/surge-patches'
import { surgeStop } from '@waterfallsim/studio/ui/surge-start'
import '@waterfallsim/studio/ui/surge-word'
import type { TimeSpan } from '@waterfallsim/studio/ui/time-span'

/** What a small window opens over the falls when asked. A wide one has room for all of it. */
type Fold = 'shape' | 'falls'

/** Stacks: heavy pushes of water, sent over the lip by hand, in every kind
 * that real falls have. The parts do the work. This only lays them out and
 * connects them to the scene. */
export class StacksStudio extends SettingsPanel {
  static override styles = [...super.styles, styles]
  static override properties = {
    live: { attribute: false }, sceneName: {}, scene: { attribute: false }, running: { type: Boolean }, preview: { type: Boolean, reflect: true }, rig: { attribute: false }, watchVideo: { attribute: false }, readTurn: { attribute: false },
    fold: { state: true }, placing: { state: true },
  }
  declare live?: Settings
  declare sceneName?: string | undefined
  /** Another object for every scene that is loaded, also under the same name. */
  declare scene?: object | undefined
  declare running?: boolean
  declare preview?: boolean
  declare rig?: CameraRig | undefined
  declare watchVideo?: VideoFeed | undefined
  /** Rounds that the repeating pushes have made. */
  declare readTurn?: (() => number) | undefined
  declare private fold: Fold | undefined
  /** The board stays open while its last push is taken away. */
  declare private placing: boolean
  /** The scene, and what its falls wait for, that shaders were prepared for. */
  private ready?: string | undefined
  /** What this window has changed in the scene, as it was before. */
  private original: Partial<Settings> = {}
  /** The widths that named falls found and left, each with the width without a
   * thin one. A width set anywhere else is not among them. */
  private widths = new Map<number, number>()
  /** Set while the falls keep a slower pace than the one pulled here. */
  private held?: HeldPace | undefined
  /** The same for a tail and a size that would flicker. */
  private heldShape?: HeldShape | undefined
  /** The pushes as they were laid, and as a shorter round moved them. */
  private laid = { placed: '', moved: '' }
  /** What Repeat brings back after it was off. */
  private last = ''
  /** An edit that has been looked at. */
  private passed?: Partial<Settings>

  constructor() {
    super()
    this.placing = false
    this.addEventListener('tune', event => this.edit(event as CustomEvent<Partial<Settings>>))
  }
  /** Every edit of this window passes here on its way out. One that would make
   * the surges flicker goes on with the nearest calm pace, tail and size, in the
   * same step. */
  private edit(event: CustomEvent<Partial<Settings>>) {
    const { detail: patch } = event, { settings: s } = this
    if (patch !== this.passed) {
      const calm = calmPatch(s, patch, this.asked())
      if ('surgeRate' in calm.patch) this.held = calm.held
      const shape = shapePatch(s, calm.patch, this.heldShape)
      this.heldShape = shape.held
      if (shape.patch !== patch) return this.instead(event, shape.patch)
      if (s.surgePattern && patch.surgeRound !== undefined && patch.surgePattern === undefined) {
        const placed = this.laid.moved === s.surgePattern ? this.laid.placed : s.surgePattern, next = roundPatch(placed, patch.surgeRound, clockSpeed(s))
        this.laid = { placed, moved: next.surgePattern }
        return this.instead(event, next)
      }
    }
    if (patch.surgePattern === '') this.placing = true
    const keys = Object.keys(patch) as (keyof Settings)[]
    this.original = { ...Object.fromEntries(keys.map(key => [key, s[key]])), ...this.original }
  }
  private instead(event: Event, patch: Partial<Settings>) {
    event.stopImmediatePropagation()
    this.passed = patch
    this.requestUpdate()
    this.tune(patch)
  }
  /** The pace as it was pulled here. Changed anywhere else it is what it is. */
  private asked() {
    const { held, settings: { surgeRate } } = this
    return held?.kept === surgeRate ? held.asked : surgeRate
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    super.willUpdate(changed)
    if (!changed.has('sceneName') && !changed.has('scene')) return
    this.original = {}
    this.widths.clear()
    this.held = this.heldShape = undefined
    this.laid = { placed: '', moved: '' }
    this.placing = false
    this.last = ''
  }
  protected override updated(changed: PropertyValues<this>) {
    super.updated(changed)
    this.prepare()
  }
  /** The first surges take a while to compile, and so does the first other
   * kind. Started now, they come soon after they are asked for. */
  private prepare() {
    const { settings: s } = this, live = this.live ?? s
    const stop = this.preview ? undefined : surgeStop(s, live)
    const kinds = !this.preview && !stop && surgesArePlain(s)
    const ready = stop ? `${this.sceneName} ${stop.text}` : kinds ? `${this.sceneName} kinds` : undefined
    if (ready && ready !== this.ready) emit(this, 'prepare-surges', stop ? stop.patch : { surgeKind: surgeKinds.find(kind => kind !== s.surgeKind) })
    this.ready = ready
  }
  async reveal(field: Field) {
    if (field !== 'surgePattern' && field !== 'surgeRound') return false
    const stop = surgeStop(this.settings, this.live)
    if (!stop) return false
    const found = await revealSetting(this, 'surgePattern')
    return found && `${stop.text} ${stop.label} to use Repeat.`
  }

  /** Called by a jump that wants the control of a setting on show. A small
   * window keeps most of them folded away. */
  openSetting(field: Field) {
    const always = field === 'surgeSize' || field === 'surgeRate', bar = field === 'realPace' || surgeKeys.includes(field as SurgeKey)
    if (field === 'surgeRound') this.placing = true
    else if (bar) this.fold = always && !this.repeating ? this.fold : 'shape'
    // Shape covers the word, and the names cover Repeat.
    else if (field === 'realSurges' || field === 'surgePattern') this.fold = undefined
  }
  private readonly open = (fold: Fold) => { this.fold = this.fold === fold ? undefined : fold }
  /** The width of the falls without the thin ones among the real falls. A
   * window that was closed in between does not remember it. */
  private get lip() {
    const { widths, settings: s } = this
    return widths.get(s.lip) ?? (widths.size ? s.lip : fullLip(s, this.asked()))
  }
  /** Lay a patch that sets the width too. */
  private widen(patch: (lip: number) => Partial<Settings>) {
    const { lip } = this, next = patch(lip)
    this.widths.set(this.settings.lip, lip).set(next.lip ?? lip, lip)
    this.tune(next)
  }
  /** The same list until one of the times changes, so that its bar can rest. */
  private span(s: Settings): TimeSpan {
    const next: TimeSpan = [askedTime({ ...s, realPace: 0 }), askedTime({ ...s, realPace: 1 }), leastFallTime, calmTime(s)]
    if (next.some((time, i) => time !== this.times?.[i])) this.times = next
    return this.times ?? next
  }
  private times?: TimeSpan
  private get repeating() { return this.placing || !!this.settings.surgePattern }
  /** Off takes the pushes away, and on brings them back. It begins with a zigzag. */
  private readonly repeat = () => {
    const { surgePattern } = this.settings
    if (!this.repeating) return this.tune({ surgePattern: this.last || this.pattern('Zigzag') })
    this.last = surgePattern
    if (surgePattern) this.tune({ surgePattern: '' })
    this.placing = false
  }
  private pattern(name: PatternName) { return layPattern(name, this.readTurn?.() ?? 0, this.settings.surgeRound / clockSpeed(this.settings)) }
  private readonly make = ({ detail: name }: CustomEvent<string>) => {
    this.fold = undefined
    this.widen(lip => fallPatch(this.settings, name, this.live, lip))
  }
  private readonly startOver = () => {
    const back = this.original
    this.held = this.heldShape = undefined
    // Back exactly as it was, whatever pace that is.
    this.passed = back
    if (Object.keys(back).length) this.tune(back)
    this.original = {}
    this.widths.clear()
    this.placing = false
  }

  protected override render() {
    const { settings: s, repeating } = this, live = this.live ?? s, stop = surgeStop(s, live), board = repeating && !stop, kept = keptSurges(s)
    // The names and the board need the same place.
    const fold = board && this.fold === 'falls' ? undefined : this.fold
    return html`<article aria-label=${appTitles.stacks} ?data-stopped=${!!stop} data-fold=${fold ?? nothing} ?data-board=${board}>
      <stacks-picture data-no-tips .settings=${live} .running=${!!this.running} .shut=${!!stop} .board=${board} .rig=${this.rig} .watchVideo=${this.watchVideo} .readTurn=${this.readTurn}></stacks-picture>
      <ink-button class="repeat" data-setting=${stop ? nothing : 'surgePattern'} label="Repeat" hint="Pushes that come round again and again." .pressed=${repeating} @click=${this.repeat}></ink-button>
      ${board ? html`<pattern-tools .round=${calmRepeat(s).round} @choose=${({ detail: name }: CustomEvent<PatternName | undefined>) => this.tune({ surgePattern: name ? this.pattern(name) : '' })}></pattern-tools>` : nothing}
      <height-scale .value=${s.realHeight}></height-scale>
      <falls-names .falls=${namedFalls} .value=${likeWhich(s, this.asked())} @choose=${this.make}></falls-names>
      ${stop ? html`<div class="stop" data-no-tips><output role="status">${stop.text}</output>
        <ink-button data-setting="surgePattern" .label=${stop.label} .hint=${stop.text} @click=${() => this.tune(stop.patch)}></ink-button></div>` : nothing}
      <kind-list .value=${s.surgeKind} @choose=${({ detail: kind }: CustomEvent<Settings['surgeKind']>) => this.tune(kindPatch(s, kind, live))}></kind-list>
      <surge-word .value=${s.realSurges}></surge-word>
      <div class="bars">
        ${surgeKeys.map(key => key === 'surgeRate' ? html`<surge-bar .param=${key} .value=${this.asked()} .most=${kept.surgeRate}></surge-bar>`
          : html`<surge-bar .param=${key} .value=${key in kept ? kept[key as keyof typeof kept] : s[key]}></surge-bar>`)}
        <surge-bar .param=${'realPace'} .value=${s.realPace} .span=${this.span(s)}></surge-bar>
      </div>
      <div class="deeds">
        <ink-button label="Surprise me" hint="Another kind, with another height and shape. Undo brings the last one back." @click=${() => this.widen(lip => surprisePatch(s, live, lip))}></ink-button>
        <ink-button label="Start over" hint="Bring back the scene as it was before this window changed it." @click=${this.startOver}></ink-button>
        <company-seal></company-seal>
      </div>
      <div class="folds">
        <ink-button label="Shape" hint="Every slider that bends the surges." .expanded=${fold === 'shape'} @click=${() => this.open('shape')}></ink-button>
        <ink-button label="Falls" hint="Real falls to be like, by name." .expanded=${fold === 'falls'} @click=${() => this.open('falls')}></ink-button>
      </div>
    </article>`
  }
}
customElements.define('stacks-studio', StacksStudio)
