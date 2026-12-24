import { html, nothing, type PropertyValues } from 'lit'
import { themeColors } from '../gpu/christmas/baubles'
import type { VideoFeed } from '../gpu/video-monitor'
import { treeHeight, treeHeights, treeLimit, writeTrees } from '../sim/placed-trees'
import type { Parameter, Settings } from '../sim/settings'
import type { Terrain } from '../sim/terrain'
import { advice } from './advice'
import type { Place } from './chosen'
import { ChosenTree } from './chosen-tree'
import type { Field } from './fields'
import { pageColor } from './page-color'
import { InstrumentPanel } from './instrument-panel'
import './look-pill'
import './maker-mark'
import './picture-choice'
import type { PictureOption } from './picture-choice'
import { plantingOf, type Planting } from './planting'
import './step-slider'
import styles from './styles/tinsel.css'
import { colorOptions, garlandOptions, kindOptions, showOptions, themeOptions, topperOptions, word } from './tinsel-marks'
import { baubleDials, firstPlace, firstHeight, footDials, garlandDials, lightDials, lookLike, looksAround, nextHeight, tinselIdle, tinselKeys, topperDials, treeDials } from './tinsel-settings'
import './tree-glass'
import './tree-map'
import { treesInView } from './trees-in-view'
import { VisibleMeter } from './visible-meter'

const [least, most] = treeHeights
/** Every height that a saved scene can hold. */
const heights = [...new Set(Array.from({ length: 400 }, (_, i) => treeHeight(least * (most / least) ** (i / 399))))]

/** Up to seven Christmas trees, put on the banks by hand and dressed. The big
 * picture is an example of the chosen one, and the map below it holds all of them. */
export class TinselStudio extends InstrumentPanel {
  static override styles = [...super.styles, styles]
  static override properties = {
    live: { attribute: false }, watchVideo: { attribute: false }, readTerrain: { attribute: false }, readLand: { attribute: false }, preview: { type: Boolean },
    terrain: { state: true }, land: { state: true }, height: { state: true }, refused: { state: true },
  }
  declare live?: Settings
  declare watchVideo?: VideoFeed | undefined
  /** The ground with placed boulders, and the ground trees stand on. */
  declare readTerrain?: () => Terrain | undefined
  declare readLand?: () => Terrain | undefined
  declare preview?: boolean
  declare private terrain: Terrain | undefined
  declare private land: Terrain | undefined
  /** Of the next tree, while there is none to choose. */
  declare private height: number
  /** The trees that got no other one, because no ground carries it. Any
   * change to them or their land makes a new list, and then this is over. */
  declare private refused: Planting | undefined
  private readonly ring = new ChosenTree(this)
  private readonly reduced = matchMedia('(prefers-reduced-motion: reduce)')
  /** The trees as this window put them up. Once somebody moves one, a look leaves them all where they are. */
  private arranged = ''

  constructor() {
    super()
    this.height = firstHeight
    new VisibleMeter(this, 400, () => true, () => this.look())
  }
  /** Another scene brings other land. */
  private look() {
    this.terrain = this.readTerrain?.()
    this.land = this.readLand?.()
  }

  protected override shouldUpdate(changes: PropertyValues<this>) {
    const previous = changes.get('live'), { live } = this
    if (changes.size !== 1 || !previous || !live) return super.shouldUpdate(changes)
    return tinselKeys.some(key => previous[key] !== live[key])
  }
  protected override willUpdate(changes: PropertyValues<this>) {
    super.willUpdate(changes)
    this.look()
  }

  private get planting() { return this.land && plantingOf(this.settings, this.land) }
  private write(xmasTrees: string | undefined) {
    if (xmasTrees !== undefined && xmasTrees !== this.settings.xmasTrees) this.tune({ xmasTrees })
  }
  private arrange(patch: Partial<Settings>) {
    if (!this.land) return
    this.arranged = treesInView({ ...this.settings, ...patch }, this.land)
    this.ring.slot = 0
    this.tune({ ...patch, xmasTrees: this.arranged })
  }
  /** The first tree goes where the picture shows it. */
  private begin() { this.arrange({ xmasTrees: writeTrees([{ ...firstPlace, height: this.height, turn: 0 }]) }) }
  private add(place?: Place) {
    const { planting } = this, slot = planting?.chosen(this.ring.slot) ?? -1
    if (slot < 0 && !place) return this.begin()
    const added = planting?.add(slot < 0 ? this.height : nextHeight, slot, place)
    this.refused = added || planting?.full ? undefined : planting
    if (!added) return
    this.ring.slot = added.slot
    this.write(added.trees)
  }
  /** The trees of a look come to where the picture shows them. */
  private dress(e: CustomEvent<Partial<Settings>>) {
    const { xmasTrees } = this.settings
    if (!this.land || xmasTrees && xmasTrees !== this.arranged) return
    e.stopPropagation()
    this.arrange(lookLike(e.detail))
  }

  private levels(dials: Partial<Record<Parameter, string>>) {
    return (Object.entries(dials) as [Parameter, string][]).map(([key, name]) => this.liveLevel(key, { name, live: this.live, idle: tinselIdle(key, this.settings), inPlace: true }))
  }
  private choice<K extends Field>(key: K, label: string, options: readonly PictureOption[]) {
    return html`<picture-choice class=${key} label=${label} setting=${key} .hint=${advice[key]} .value=${this.settings[key]} .options=${options}
      @choose=${(e: CustomEvent) => this.tune({ [key]: e.detail })}></picture-choice>`
  }

  protected override render() {
    const s = this.settings, { planting } = this, slot = planting?.chosen(this.ring.slot) ?? -1, tree = planting?.slots[slot], count = planting?.count ?? 0
    const height = tree?.height ?? this.height, refused = !!planting && this.refused === planting
    return html`<article aria-label="TINSEL" ?inert=${this.preview} style="--ball:${pageColor(themeColors[s.xmasTheme][0], 1.15)}">
      <div class="picture">${word}
        <tree-glass .watchVideo=${this.watchVideo} .slotted=${Math.max(0, slot)} .height=${height} .crown=${52} .floor=${74} ?still=${this.reduced.matches} label="A Christmas tree as these settings make it"></tree-glass>
        <div class="frame" aria-hidden="true"></div>
        <look-pill label="Ready-made look" .looks=${looksAround(s)} .settings=${s} @tune=${this.dress}></look-pill>
      </div>
      <div class="land">
        <tree-map .settings=${s} .terrain=${this.terrain} .land=${this.land} .watchVideo=${this.watchVideo} @place-add=${(e: CustomEvent<Place>) => this.add(e.detail)}></tree-map>
        ${count ? '' : html`<button type="button" class="gold" ?disabled=${!planting} @click=${this.begin}>Put up this tree</button>`}
      </div>
      <section class="one" aria-label=${slot < 0 ? 'First tree' : 'This tree'}>
        <step-slider label=${slot < 0 ? 'Height of the first tree' : 'Height of this tree'} .value=${height} .steps=${heights} unit="m" .digits=${2} hint="Meters from the ground to the tip, without the topper."
          @choose=${({ detail }: CustomEvent<number>) => { if (slot < 0) this.height = detail; else this.write(planting?.change(slot, { height: detail })) }}></step-slider>
        <div class="count">
          <button type="button" class="plain" data-setting="xmasTrees" aria-description=${advice.xmasTrees} data-tip=${advice.xmasTrees} ?disabled=${!planting || planting.full} @click=${() => this.add()}>Add a tree</button>
          <output class=${refused ? 'refused' : nothing} aria-live="polite">${refused ? 'There is no ground for a tree here.' : `${count} of ${treeLimit}`}</output>
          ${this.pin('xmasTrees', 'Christmas trees')}
          <button type="button" class="plain" ?disabled=${!count} @click=${() => this.write('')}>Clear</button>
        </div>
      </section>
      <div class="column">
        <section class="tree" aria-label="Tree"><h3><span>Tree</span>${this.pin('xmasKind', 'Kind of tree')}</h3>
          ${this.choice('xmasKind', 'Kind of tree', kindOptions)}${this.levels(treeDials)}</section>
        <section class="top" aria-label="Garland and topper"><h3><span>Garland and topper</span>${this.pin('xmasGarland', 'Garland')}${this.pin('xmasTopper', 'Topper')}</h3>
          ${this.choice('xmasGarland', 'Garland', garlandOptions)}${this.levels(garlandDials)}
          ${this.choice('xmasTopper', 'Topper', topperOptions)}${this.levels(topperDials)}</section>
        <section class="under" aria-label="Under the tree"><h3><span>Under the tree</span></h3>${this.levels(footDials)}</section>
      </div>
      <div class="column">
        <section class="lights" aria-label="Lights"><h3><span>Lights</span>${this.pin('xmasLightColor', 'Color of the lights')}${this.pin('xmasLightShow', 'Movement of the lights')}</h3>
          ${this.choice('xmasLightColor', 'Color of the lights', colorOptions)}${this.choice('xmasLightShow', 'Movement of the lights', showOptions)}${this.levels(lightDials)}</section>
        <section class="baubles" aria-label="Baubles"><h3><span>Baubles</span>${this.pin('xmasTheme', 'Colors of the decorations')}</h3>
          ${this.choice('xmasTheme', 'Colors of the decorations', themeOptions)}${this.levels(baubleDials)}</section>
        <maker-mark></maker-mark>
      </div>
    </article>`
  }
}
customElements.define('tinsel-studio', TinselStudio)
