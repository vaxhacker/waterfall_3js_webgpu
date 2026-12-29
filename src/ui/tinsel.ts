import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { placementCounter } from '@waterfallsim/studio/ui/placement-counter'
import { html, type PropertyValues } from 'lit'
import { themeColors } from '@waterfallsim/studio/graphics/christmas/baubles'
import type { ChristmasTree } from '@waterfallsim/studio/graphics/christmas/shape'
import type { VideoFeed } from '@waterfallsim/studio/graphics/video-monitor'
import { treeHeight, treeHeights, treeLimit } from '@waterfallsim/studio/scene/placed-trees'
import type { Parameter, Settings } from '@waterfallsim/studio/scene/settings'
import type { Terrain } from '@waterfallsim/studio/scene/terrain'
import { advice } from '@waterfallsim/studio/ui/advice'
import { ChosenTree } from '@waterfallsim/studio/ui/chosen-tree'
import type { Field } from '@waterfallsim/studio/ui/fields'
import { screenOf } from '@waterfallsim/studio/ui/herd-view'
import { pageColor } from '@waterfallsim/studio/ui/page-color'
import { InstrumentPanel } from '@waterfallsim/studio/ui/instrument-panel'
import '@waterfallsim/studio/ui/look-pill'
import '@waterfallsim/studio/ui/maker-mark'
import '@waterfallsim/studio/ui/picture-choice'
import type { PictureOption } from '@waterfallsim/studio/ui/picture-choice'
import { plantingOf, type Planting } from '@waterfallsim/studio/ui/planting'
import { pendingGroup, placesKey, Survey, type Coming, type Offer, type Site } from '@waterfallsim/studio/ui/sites'
import '@waterfallsim/studio/ui/step-slider'
import styles from './styles/tinsel.css'
import { colorOptions, garlandOptions, kindOptions, showOptions, themeOptions, topperOptions, treeGroups, word } from '@waterfallsim/studio/ui/tinsel-marks'
import { baubleDials, firstHeight, footDials, garlandDials, lightDials, nextHeight, tinselIdle, tinselKeys, tinselLooks, tinselTrees, topperDials, treeDials } from '@waterfallsim/studio/ui/tinsel-settings'
import '@waterfallsim/studio/ui/tree-glass'
import '@waterfallsim/studio/ui/tree-map'
import { TrainGround } from '@waterfallsim/studio/ui/train-ground'
import { treePlaces, treesKey, treeSpace } from '@waterfallsim/studio/ui/tree-places'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'

const [least, most] = treeHeights
/** Every height that a saved scene can hold. */
const heights = [...new Set(Array.from({ length: 400 }, (_, i) => treeHeight(least * (most / least) ** (i / 399))))]

/** Up to seven Christmas trees on the good places of a scene, dressed by hand. The big
 * picture is an example of the chosen one, and the map below it holds all of them. */
export class TinselStudio extends InstrumentPanel {
  static override styles = [...super.styles, styles]
  static override properties = {
    live: { attribute: false }, watchVideo: { attribute: false }, readTerrain: { attribute: false }, readLand: { attribute: false }, preview: { type: Boolean },
    terrain: { state: true }, land: { state: true }, height: { state: true }, offer: { state: true }, refused: { state: true },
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
  /** The good places here, once they are found. */
  declare private offer: Offer<ChristmasTree> | undefined
  /** What could not be done, and to which trees. Any change to them or
   * their land makes a new list, and then this is over. */
  declare private refused: { planting: Planting, why: string } | undefined
  /** The arrangement that a look brings as soon as there are places. */
  private coming: Coming | undefined
  private readonly ring = new ChosenTree(this)
  private readonly survey = new Survey<Offer<ChristmasTree>>(() => this.look(), () => !!this.renderRoot.querySelector('tree-map')?.hasAttribute('held'))
  private readonly train = new TrainGround()
  private readonly reduced = matchMedia('(prefers-reduced-motion: reduce)')

  constructor() {
    super()
    this.height = firstHeight
    new VisibleMeter(this, 400, () => true, () => {
      this.look()
      if (this.train.look(this.planting, Math.round(this.settings.xmasGifts))) this.requestUpdate()
    })
  }
  override disconnectedCallback() {
    this.survey.stop()
    super.disconnectedCallback()
  }
  openSetting(field: string) {
    if (field === 'xmasTrees' && !this.offer && !this.planting?.full) return this.survey.untilFirst()
  }
  /** Another scene brings other land and other places. */
  private look() {
    this.terrain = this.readTerrain?.()
    this.land = this.readLand?.()
    const { settings: s, land } = this
    if (!s || !land || this.preview) {
      this.survey.stop()
      this.offer = undefined
      return
    }
    const screen = screenOf(innerWidth, innerHeight)
    this.offer = this.survey.read(treesKey(s, land, screen), land, () => treePlaces(s, land, screen))
  }
  /** The scene as the places know it. */
  private get here() { return this.land ? placesKey(this.settings, this.land, screenOf(innerWidth, innerHeight)) : '' }

  protected override shouldUpdate(changes: PropertyValues<this>) {
    const previous = changes.get('live'), { live } = this
    if (changes.size !== 1 || !previous || !live) return super.shouldUpdate(changes)
    return tinselKeys.some(key => previous[key] !== live[key])
  }
  protected override willUpdate(changes: PropertyValues<this>) {
    super.willUpdate(changes)
    this.look()
  }
  protected override updated(changes: PropertyValues<this>) {
    super.updated(changes)
    const { coming, offer, settings: s } = this
    if (!coming) return
    const choice = pendingGroup(coming, s, this.here, this.pins, s.xmasTrees, offer)
    if (choice === 'wait') return
    this.coming = undefined
    if (choice === 'empty') this.refuse('There is no good place for a tree here.')
    else if (choice !== 'cancel') this.write(choice.text)
  }

  private get planting() { return this.land && plantingOf(this.settings, this.land) }
  private write(xmasTrees: string | undefined) {
    if (xmasTrees !== undefined && xmasTrees !== this.settings.xmasTrees) this.tune({ xmasTrees })
  }
  private refuse(why: string) { this.refused = this.planting && { planting: this.planting, why } }
  private add(site?: Site) {
    const { planting, offer } = this
    if (!planting || !offer) return
    const put = (height: number) => planting.add({ x: 0, z: 0, height, turn: 0 }, offer, site)
    // A shorter default may be hidden behind the bank. Try the surveyed
    // height at each free mark unless someone set a height themselves.
    const automatic = planting.count > 0 || this.height === firstHeight
    const added = put(planting.count ? nextHeight : this.height) ?? (automatic ? put(most) : undefined)
    if (!added) return this.refuse(planting.count ? 'There is no other good place here.' : 'There is no good place for a tree here.')
    this.ring.slot = added.slot
    this.write(added.text)
  }
  private grow(slot: number, height: number) {
    const text = this.land && this.planting?.change(slot, { height }, this.offer ?? { sites: [], flaw: treeSpace(this.settings, this.land) })
    if (text === undefined) this.refuse('There is no room for it to grow.')
    else this.write(text)
  }
  /** Keep an exact height edit. Let the user know if it costs the tree its place in the picture. */
  private get warning() {
    const { planting, offer } = this
    if (!planting || !offer || offer.aside) return undefined
    const tree = planting.at(planting.chosen(this.ring.slot))
    return tree && offer.flaw(tree)
  }
  /** All of them go to the places of an arrangement. */
  private arrange({ detail }: CustomEvent<string>) {
    const group = this.offer?.groups.find(({ id }) => id === detail)
    this.ring.slot = 0
    this.write(group?.text)
  }
  /** A look dresses the trees and leaves them where they are. The first one also brings some. */
  private dressed({ detail }: CustomEvent<string>) {
    const name = detail as keyof typeof tinselLooks
    this.coming = this.settings.xmasTrees ? undefined : { ids: tinselTrees[name], look: tinselLooks[name], scene: this.here }
  }

  private levels(dials: Partial<Record<Parameter, string>>) {
    const level = this.train.level || !this.planting?.count
    return (Object.entries(dials) as [Parameter, string][]).map(([key, name]) => this.liveLevel(key, { name, live: this.live, idle: tinselIdle(key, this.settings, level), inPlace: true }))
  }
  private choice<K extends Field>(key: K, label: string, options: readonly PictureOption[]) {
    return html`<div class="pick"><picture-choice class=${key} label=${label} setting=${key} .hint=${advice[key]} .value=${this.settings[key]} .options=${options}
      @choose=${(e: CustomEvent) => this.tune({ [key]: e.detail })}></picture-choice>${this.pin(key, label)}</div>`
  }

  protected override render() {
    const s = this.settings, { planting } = this, slot = planting?.chosen(this.ring.slot) ?? -1, tree = planting?.slots[slot], count = planting?.count ?? 0
    const height = tree?.height ?? this.height, refused = planting && this.refused?.planting === planting ? this.refused.why : this.warning, { offer } = this
    return html`<article aria-label=${appTitles.tinsel} ?inert=${this.preview} style="--ball:${pageColor(themeColors[s.xmasTheme][0], 1.15)}">
      <div class="picture">${word}
        <tree-glass .watchVideo=${this.watchVideo} .slotted=${Math.max(0, slot)} .height=${height} .crown=${52} .floor=${74} .side=${14} ?still=${this.reduced.matches} label="A Christmas tree as these settings make it"></tree-glass>
        <div class="frame" aria-hidden="true"></div>
        <look-pill label="Ready-made look" .looks=${tinselLooks} .settings=${s} @recipe-applied=${this.dressed}></look-pill>
      </div>
      <div class="land">
        <tree-map .settings=${s} .terrain=${this.terrain} .land=${this.land} .offer=${offer} .watchVideo=${this.watchVideo} @place-add=${(e: CustomEvent<Site>) => this.add(e.detail)}></tree-map>
        ${count ? '' : html`<button type="button" class="gold" ?disabled=${!planting || !offer} @click=${() => this.add()}>Put up this tree</button>`}
      </div>
      <section class="one" aria-label=${slot < 0 ? 'First tree' : 'This tree'}>
        <picture-choice class="places" label="Where they stand" .value=${offer?.groups.find(({ text }) => text === s.xmasTrees)?.id} .options=${treeGroups.filter(({ id }) => offer?.groups.some((group) => group.id === id)).slice(0, 5)}
          @choose=${this.arrange}></picture-choice>
        <step-slider label=${slot < 0 ? 'Height of the first tree' : 'Height of this tree'} .value=${height} .steps=${heights} unit="m" .digits=${2} hint="Meters from the ground to the tip, without the topper."
          @choose=${({ detail }: CustomEvent<number>) => { if (slot < 0) this.height = detail; else this.grow(slot, detail) }}></step-slider>
        ${placementCounter({
          setting: 'xmasTrees', label: 'Add a tree', help: advice.xmasTrees, count, limit: treeLimit,
          message: refused, aside: offer?.aside, disabled: !planting || !offer || planting.full,
          pin: this.pin('xmasTrees', 'Christmas trees'), add: () => this.add(), clear: () => this.write(''),
        })}
      </section>
      <div class="column">
        <section class="tree" aria-label="Tree"><h3>Tree</h3>
          ${this.choice('xmasKind', 'Kind of tree', kindOptions)}${this.levels(treeDials)}</section>
        <section class="top" aria-label="Garland and topper"><h3>Garland and topper</h3>
          ${this.choice('xmasGarland', 'Garland', garlandOptions)}${this.levels(garlandDials)}
          ${this.choice('xmasTopper', 'Topper', topperOptions)}${this.levels(topperDials)}</section>
        <section class="under" aria-label="Under the tree"><h3>Under the tree</h3>${this.levels(footDials)}</section>
      </div>
      <div class="column">
        <section class="lights" aria-label="Lights"><h3>Lights</h3>
          ${this.choice('xmasLightColor', 'Color of the lights', colorOptions)}${this.choice('xmasLightShow', 'Movement of the lights', showOptions)}${this.levels(lightDials)}</section>
        <section class="baubles" aria-label="Baubles"><h3>Baubles</h3>
          ${this.choice('xmasTheme', 'Colors of the decorations', themeOptions)}${this.levels(baubleDials)}</section>
        <maker-mark></maker-mark>
      </div>
    </article>`
  }
}
customElements.define('tinsel-studio', TinselStudio)
