import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { html, type PropertyValues } from 'lit'
import type { OutfallLiquid } from '@waterfallsim/studio/graphics/outfall-monitor'
import { type OutfallView, outfallView } from '@waterfallsim/studio/graphics/outfall-view'
import type { VideoFeed } from '@waterfallsim/studio/graphics/video-monitor'
import { defaults, type Settings } from '@waterfallsim/studio/scene/settings'
import { advice } from '@waterfallsim/studio/ui/advice'
import type { FaceChoice } from '@waterfallsim/studio/ui/face-picker'
import { InstrumentPanel } from '@waterfallsim/studio/ui/instrument-panel'
import { LastLook } from '@waterfallsim/studio/ui/last-look'
import { clumpMarks, pipeShown, travelMarks, type OutfallMark } from '@waterfallsim/studio/ui/outfall-glass'
import { matchesRecipe } from '@waterfallsim/studio/ui/preset-picker'
import { toxicMark } from '@waterfallsim/studio/ui/toxic-mark'
import { outfallOf, pour, pours, type ToxicKey, toxicIdle, toxicKeys, toxicLooks, type Waste } from '@waterfallsim/studio/ui/toxic-settings'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import '@waterfallsim/studio/ui/maker-mark'
import '@waterfallsim/studio/ui/outfall-glass'
import '@waterfallsim/studio/ui/panel-meter'
import '@waterfallsim/studio/ui/program-bar'
import '@waterfallsim/studio/ui/pulse-strip'
import '@waterfallsim/studio/ui/sight-tube'
import styles from './styles/toxic.css'

const looks: readonly FaceChoice<string>[] = Object.keys(toxicLooks).map((id) => ({ id, label: id }))
const glowMarks = [0, 1, 2, 3, 4, 5, 6], fleckMarks = [0, 0.5, 1, 1.5, 2]
const percent = (share: number) => `${(100 * share).toFixed(2)}%`

/** The window for effluent, laid out as the board of a waste water station:
 * two feeds pour into a basin of its own, a tube holds a sample, and two meters
 * and a strip of chart paper follow the glow. It never shows the scene. */
export class ToxicStudio extends InstrumentPanel {
  static override styles = [...super.styles, styles]
  static override properties = {
    live: { attribute: false }, watchVideo: { attribute: false }, scene: { attribute: false }, origin: { attribute: false }, readWasteTurn: { attribute: false },
    sees: { state: true }, light: { state: true },
  }
  declare live?: Settings
  declare watchVideo?: VideoFeed | undefined
  /** Stands for the scene on screen. Another one is another object. */
  declare scene?: object | undefined
  /** That scene as it was loaded. */
  declare origin?: Settings | undefined
  /** How far the waste of the scene is in its pulse, from 0 to 1. */
  declare readWasteTurn?: (() => number) | undefined
  declare private sees: OutfallView
  /** How bright the waste is in its pulse, from 0 to 1. */
  declare private light: number
  private readonly last = new LastLook()
  /** What the picture shows. A pulse redraws the window often, and this stays the same meanwhile. */
  private liquid: OutfallLiquid = outfallOf(defaults)

  constructor() {
    super()
    this.sees = outfallView(1.8)
    this.light = 1
    new VisibleMeter(this, 40, () => this.pulsing, () => { this.light = this.lit() })
  }
  private get now() { return this.live ?? this.settings }
  private get pulsing() { return !!this.running && !!this.readWasteTurn && this.now.wastePulse > 0 && !toxicIdle('wastePulse', this.settings) }
  /** With the depth that is set: an LFO on it may be too fast for the faces of the meters. */
  private lit() {
    const turn = this.readWasteTurn?.() ?? 0
    return Math.round(200 * (1 - this.settings.wastePulse * (0.5 - 0.5 * Math.cos(2 * Math.PI * turn)))) / 200
  }

  protected override willUpdate(changes: PropertyValues<this>) {
    super.willUpdate(changes)
    if (changes.has('settings') || changes.has('scene')) this.last.follow(this.settings, changes.has('scene'))
    if (changes.has('scene') || toxicIdle('scum', this.settings)) this.letGo()
    if (!changes.has('live') && !changes.has('settings')) return
    this.light = this.lit()
    this.liquid = outfallOf(this.now)
  }
  /** A drag starts from the values of its scene, and those don't belong in another one. */
  private letGo() {
    for (const part of this.renderRoot?.querySelectorAll<HTMLElement & { drop(): void }>('outfall-glass, sight-tube, panel-meter, pulse-strip') ?? []) part.drop()
  }
  protected override shouldUpdate(changes: PropertyValues<this>) {
    const previous = changes.get('live'), { live } = this
    if (changes.size !== 1 || !previous || !live) return super.shouldUpdate(changes)
    return toxicKeys.some((key) => previous[key] !== live[key]) || mixKeys.some((key) => previous[key] !== live[key])
  }

  /** A slider at rest says what it is for as well as why it rests. */
  private level(key: ToxicKey) {
    const why = toxicIdle(key, this.settings)
    return this.liveLevel(key, { live: this.live, inPlace: true, idle: why && `${advice[key]} ${why}` })
  }
  private apply(name: string) {
    const look = toxicLooks[name] ?? {}
    this.last.apply(name, look, this.settings, this.origin)
    this.tune({ ...look })
  }
  /** One of the two feeds. Its line lights up while the scene has that kind of waste. */
  private feed(waste: Waste, side: -1 | 1) {
    const poured = pours(this.settings, waste)
    return html`<div class="feed" data-waste=${waste} ?data-on=${poured} style=${`left:${percent(pipeShown(this.sees, side))}`}>
      <button type="button" aria-pressed=${poured} aria-label=${poured ? `${waste} is in this scene` : `Pour ${waste.toLowerCase()}`}
        @click=${() => { if (!poured) this.tune(pour(this.settings, waste)) }}>${poured ? waste : `Pour ${waste.toLowerCase()}`}</button></div>`
  }
  private numbers(marks: readonly OutfallMark[], edge: 'left' | 'top') {
    return marks.map(({ at, label }) => html`<span style=${`${edge}:${percent(at)}`}>${label}</span>`)
  }

  protected override render() {
    const { settings: s, now, liquid, sees, light } = this, { sewage, toxic } = liquid
    const matching = looks.find(({ id }) => matchesRecipe(s, toxicLooks[id] ?? {}))?.id
    const idle = (key: ToxicKey) => toxicIdle(key, s), glowing = !idle('wasteGlow')
    const lit = glowing ? Math.min(1, (0.25 + s.wasteGlow / 3) * light) * Math.min(1, s.wasteGlow * 4) : 0
    return html`<article aria-label=${appTitles.toxic} ?data-toxic=${glowing}>
      <header><h2 aria-label=${appTitles.toxic}>${toxicMark}</h2>
        <program-bar label="Look" placeholder="Choose a look" .options=${looks} .value=${matching ?? this.last.name}
          .note=${matching || !this.last.name ? undefined : 'edited'} @choose=${(event: CustomEvent<string>) => this.apply(event.detail)}></program-bar></header>
      <div class="basin">
        <div class="feeds">${this.feed('Sewage', -1)}${this.feed('Toxic waste', 1)}</div>
        <outfall-glass .watchVideo=${this.watchVideo} .liquid=${liquid} .clump=${s.flocSize} .travel=${s.flocTravel} .idle=${idle('flocSize')}
          @outfall-view=${(event: CustomEvent<OutfallView>) => { this.sees = event.detail }}></outfall-glass>
        <div class="side" aria-hidden="true">${this.numbers(travelMarks(sees), 'top')}</div>
        <div class="foot" aria-hidden="true">${this.numbers(clumpMarks, 'left')}</div>
        <div class="names">${this.level('flocSize')}${this.level('flocTravel')}</div>
      </div>
      <div class="sample">
        ${this.level('scum')}
        <sight-tube .scum=${s.scum} .sludge=${s.sludge} .live=${now} .clump=${now.flocSize} .green=${toxic / (toxic + sewage)}
          .scumIdle=${idle('scum')} .sludgeIdle=${idle('sludge')}></sight-tube>
        ${this.level('sludge')}
      </div>
      <div class="glow" style=${`--meter-lit:${lit.toFixed(3)}`}>
        <section aria-label="Effluent glow">
          <panel-meter caption="Glow" max="6" .step=${0.01} between="4" .marks=${glowMarks} .value=${s.wasteGlow} .live=${now.wasteGlow * (glowing ? light : 1)} .idle=${idle('wasteGlow')}
            @meter-input=${(event: CustomEvent<number>) => this.tune({ wasteGlow: event.detail })}></panel-meter>${this.level('wasteGlow')}</section>
        <section aria-label="Luminous flecks">
          <panel-meter caption="Flecks" max="2" .step=${0.01} .marks=${fleckMarks} .value=${s.wasteFlecks} .live=${now.wasteFlecks} .idle=${idle('wasteFlecks')}
            @meter-input=${(event: CustomEvent<number>) => this.tune({ wasteFlecks: event.detail })}></panel-meter>${this.level('wasteFlecks')}</section>
        <section aria-label="Pulse" class="pulse">
          <pulse-strip .depth=${s.wastePulse} .rate=${s.wasteRate} .light=${light} .idle=${idle('wastePulse')}></pulse-strip>
          <div class="names">${this.level('wastePulse')}${this.level('wasteRate')}</div></section>
      </div>
      <maker-mark></maker-mark>
    </article>`
  }
}
/** What decides how much each pipe pours. */
const mixKeys = ['liquid', 'liquidB', 'liquidC', 'liquidD', 'liquidMix', 'mixBias', 'mixDoseC', 'mixDoseD'] as const satisfies readonly (keyof Settings)[]
customElements.define('toxic-studio', ToxicStudio)
