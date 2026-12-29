import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { placementCounter } from '@waterfallsim/studio/ui/placement-counter'
import { html, nothing, svg, type PropertyValues } from 'lit'
import type { VideoFeed } from '@waterfallsim/studio/graphics/video-monitor'
import type { DeerKind } from '@waterfallsim/studio/scene/deer'
import { deerLimit, deerStances, deerRoles, roleNames, type DeerRole, type DeerStance } from '@waterfallsim/studio/scene/placed-deer'
import { controls, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'
import type { Terrain } from '@waterfallsim/studio/scene/terrain'
import { advice } from '@waterfallsim/studio/ui/advice'
import { ChosenDeer } from '@waterfallsim/studio/ui/chosen-deer'
import '@waterfallsim/studio/ui/deer-map'
import '@waterfallsim/studio/ui/deer-portrait'
import { deerKey, deerPlaces, deerSpace, firstPlaces } from '@waterfallsim/studio/ui/deer-places'
import { deerGroups, deerHead, deerPose } from '@waterfallsim/studio/ui/deer-samples'
import { screenOf, type Standing } from '@waterfallsim/studio/ui/herd-view'
import { herdingOf, type DeerWish, type Herding } from '@waterfallsim/studio/ui/herding'
import { antlers, coat, deerKinds, hushHerds, hushIdle, hushKeys, hushLooks, kindNames, watching } from '@waterfallsim/studio/ui/hush-settings'
import { InstrumentPanel } from '@waterfallsim/studio/ui/instrument-panel'
import '@waterfallsim/studio/ui/look-pill'
import '@waterfallsim/studio/ui/maker-mark'
import { displayValue } from '@waterfallsim/studio/ui/parameter-help'
import '@waterfallsim/studio/ui/picture-choice'
import { pendingGroup, placesKey, Survey, type Coming, type Offer, type Site } from '@waterfallsim/studio/ui/sites'
import styles from './styles/hush.css'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'

const word = svg`<svg class="word" viewBox="0 0 501.4 100" aria-hidden="true"><path d="M11.8 0V100M102.3 0V100M11.8 50H102.3M139.8 0V43A45.3 45.3 0 0 0 230.3 43V0M361.6 31.3C361.6 17.5 351.1 11.8 316.4 11.8S271.1 20.4 271.1 30.9C271.1 42.7 289.4 46.6 316.4 50S361.6 57.3 361.6 69.1C361.6 79.6 351.1 88.3 316.4 88.3S271.1 82.5 271.1 68.7M399.1 0V100M489.6 0V100M399.1 50H489.6"/></svg>`
const first: DeerWish = { role: 'male', stance: 'Standing' }, next: DeerWish = { role: 'female', stance: 'Grazing' }
/** Why a deer does not do what it was asked to. */
const cannot: Record<DeerStance, string> = {
  Standing: 'It is too steep here.', Grazing: 'It is too steep to graze here.', Drinking: 'There is no water in reach here.',
  'Lying down': 'There is no level bed here.', Walking: 'There is no room to walk here.',
}

/** Up to nine deer on the good places of a scene. The big picture is an example
 * of the chosen one, and the map below it holds all of them. */
export class HushStudio extends InstrumentPanel {
  static override styles = [...super.styles, styles]
  static override properties = {
    live: { attribute: false }, watchVideo: { attribute: false }, readTerrain: { attribute: false }, readLand: { attribute: false }, preview: { type: Boolean },
    terrain: { state: true }, land: { state: true }, offer: { state: true }, wish: { state: true }, refused: { state: true },
  }
  declare live?: Settings
  declare watchVideo?: VideoFeed | undefined
  /** The ground with placed boulders, and the ground deer stand on. */
  declare readTerrain?: () => Terrain | undefined
  declare readLand?: () => Terrain | undefined
  declare preview?: boolean
  declare private terrain: Terrain | undefined
  declare private land: Terrain | undefined
  /** What the next deer will be, while there is none to choose. */
  declare private wish: DeerWish
  /** The good places here, once they are found. */
  declare private offer: Offer<Standing> | undefined
  /** What could not be done, and to which herd. Any change to the herd or its
   * land makes a new one, and then this is over. */
  declare private refused: { herding: Herding, why: string } | undefined
  /** The arrangement that a look brings as soon as there are places. */
  private coming: Coming | undefined
  private readonly ring = new ChosenDeer(this)
  private initial: { key: string, land: Terrain, offer: Offer<Standing> } | undefined
  private readonly survey = new Survey<Offer<Standing>>(() => this.look(), () => !!this.renderRoot.querySelector('deer-map')?.hasAttribute('held'))

  constructor() {
    super()
    this.wish = first
    new VisibleMeter(this, 400, () => true, () => this.look())
  }
  override disconnectedCallback() {
    this.survey.stop()
    super.disconnectedCallback()
  }
  /** Another scene brings other land and other places. */
  private look() {
    this.terrain = this.readTerrain?.()
    this.land = this.readLand?.()
    const { settings: s, land } = this
    if (!s || !land || this.preview) {
      this.survey.stop()
      this.offer = undefined
      this.initial = undefined
      return
    }
    const screen = screenOf(innerWidth, innerHeight)
    const key = deerKey(s, land, screen)
    const ready = this.survey.read(key, land, () => deerPlaces(s, land, screen))
    if (ready) {
      this.initial = undefined
      this.offer = ready
      return
    }
    if (this.initial?.land !== land || this.initial.key !== key) {
      this.initial = { key, land, offer: firstPlaces(s, land, screen) }
    }
    this.offer = this.initial.offer
  }
  /** The scene as the places know it. */
  private get here() { return this.land ? placesKey(this.settings, this.land, screenOf(innerWidth, innerHeight)) : '' }

  protected override shouldUpdate(changes: PropertyValues<this>) {
    const previous = changes.get('live'), { live } = this
    if (changes.size !== 1 || !previous || !live) return super.shouldUpdate(changes)
    return hushKeys.some(key => previous[key] !== live[key])
  }
  protected override willUpdate(changes: PropertyValues<this>) {
    super.willUpdate(changes)
    this.look()
  }
  protected override updated(changes: PropertyValues<this>) {
    super.updated(changes)
    const { coming, offer, settings: s } = this
    if (!coming) return
    const choice = pendingGroup(coming, s, this.here, this.pins, s.deer, offer, screenOf(innerWidth, innerHeight))
    if (choice === 'wait') return
    this.coming = undefined
    if (choice === 'empty') this.refuse('There is no good place for a deer here.')
    else if (choice !== 'cancel') this.write(choice.text)
  }

  private get herding() { return this.land && herdingOf(this.settings, this.land) }
  private write(deer: string | undefined) {
    if (deer !== undefined && deer !== this.settings.deer) this.tune({ deer })
  }
  private refuse(why: string) { this.refused = this.herding && { herding: this.herding, why } }
  private add(site?: Site) {
    const { herding, offer } = this, wish = herding?.count ? next : this.wish
    if (!herding || !offer || herding.full) return
    const added = herding.add({ ...wish, x: 0, z: 0, heading: 0 }, offer, site)
    if (!added && wish.stance === 'Walking' && offer.sites.length) return this.refuse(cannot.Walking)
    if (!added) return this.refuse(herding.count ? 'There is no other good place here.' : 'There is no good place for a deer here.')
    this.ring.slot = added.slot
    this.wish = first
    this.write(added.text)
  }
  /** Changes the chosen deer, or what the first one will be. */
  private become(patch: Partial<DeerWish>) {
    const { herding, land } = this, slot = herding?.chosen(this.ring.slot) ?? -1
    if (!herding || !land || slot < 0) {
      this.wish = { ...this.wish, ...patch }
      return
    }
    const deer = herding.change(slot, patch, this.offer ?? { sites: [], flaw: deerSpace(this.settings, land) })
    if (deer === undefined || patch.stance === 'Walking' && !herdingOf({ ...this.settings, deer }, land).at(slot)?.route.length) return this.refuse(cannot[patch.stance ?? 'Standing'])
    this.write(deer)
  }
  /** All of them go to the places of an arrangement. */
  private arrange({ detail }: CustomEvent<string>) {
    const group = this.offer?.groups.find(({ id }) => id === detail)
    this.ring.slot = 0
    this.write(group?.text)
  }
  /** A look changes how deer look and leaves them where they are. The first one also brings some. */
  private dressed({ detail }: CustomEvent<string>) {
    const name = detail as keyof typeof hushLooks
    this.coming = this.settings.deer ? undefined : { ids: hushHerds[name], look: hushLooks[name], scene: this.here }
  }

  private level(key: Parameter, help?: string) {
    const [name, , , step] = controls[key], idle = hushIdle(key, this.settings), value = this.live?.[key] ?? this.settings[key]
    const moving = !idle && value !== this.settings[key]
    const reading = displayValue(key, Number(value.toFixed(String(step).split('.')[1]?.length ?? 0)))
    return html`<div class="level" data-param=${key} ?data-idle=${!!idle}>${this.slider(key, name, moving
      ? html`<output aria-live="off" aria-label=${`Live ${name}`}>→ ${reading}</output>` : undefined, false, idle)}
      ${help ? html`<p>${help}</p>` : nothing}</div>`
  }

  protected override render() {
    const s = this.settings, { herding } = this, slot = herding?.chosen(this.ring.slot) ?? -1
    const { role, stance } = herding?.slots[slot] ?? this.wish, names = roleNames[s.deerKind], count = herding?.count ?? 0, refused = herding && this.refused?.herding === herding ? this.refused.why : undefined, { offer } = this
    const herds = deerGroups.filter(({ id }) => offer?.groups.some((group) => group.id === id)).slice(0, 6)
    return html`<article aria-label=${appTitles.hush} ?inert=${this.preview}>
      <div class="air" aria-hidden="true"></div>${word}
      <deer-portrait .watchVideo=${this.watchVideo} .kind=${s.deerKind} .role=${role} .number=${Math.max(0, slot)}></deer-portrait>
      <look-pill label="Ready-made look" .looks=${hushLooks} .settings=${s} @recipe-applied=${this.dressed}></look-pill>
      ${placementCounter({
        setting: 'deer', label: 'Add a deer', help: advice.deer, count, limit: deerLimit,
        message: refused, aside: offer?.aside, disabled: !herding || !offer || (!offer.done && !offer.sites.length) || herding.full,
        add: () => this.add(), clear: () => this.write(''),
      })}
      <section class="watching" aria-label="Movement">${watching.map(key => this.level(key, key === 'deerAlert' ? advice[key] : undefined))}</section>
      <section class="antlers" aria-label="Antlers">${antlers.map(key => this.level(key))}</section>
      <deer-map .settings=${s} .terrain=${this.terrain} .land=${this.land} .offer=${offer} .watchVideo=${this.watchVideo} @place-add=${(e: CustomEvent<Site>) => this.add(e.detail)}></deer-map>
      <picture-choice class="herds" label="Where they stand" style="--columns:${Math.max(1, herds.length)}" .value=${offer?.groups.find(({ text }) => text === s.deer)?.id} .options=${herds} @choose=${this.arrange}></picture-choice>
      <section class="this" aria-label=${slot < 0 ? 'First deer' : 'This deer'}>
        <h3>${slot < 0 ? 'First deer' : 'This deer'} ${this.pin('deer', 'Deer')}</h3>
        <picture-choice class="heads" label="Buck, doe or fawn" .value=${role} .options=${deerRoles.map(id => ({ id, label: names[id], picture: deerHead(s.deerKind, id) }))}
          @choose=${(e: CustomEvent<DeerRole>) => this.become({ role: e.detail })}></picture-choice>
        <picture-choice class="poses" label="Pose" .value=${stance} .options=${deerStances.map(id => ({ id, label: id, picture: deerPose(role, id) }))}
          @choose=${(e: CustomEvent<DeerStance>) => this.become({ stance: e.detail })}></picture-choice>
      </section>
      <section class="all" aria-label="All deer">
        <h3>All deer ${this.pin('deerKind', 'Kind of deer')}</h3>
        <picture-choice class="heads" label="Kind of deer" setting="deerKind" .hint=${advice.deerKind} .value=${s.deerKind} .options=${deerKinds.map(id => ({ id, label: kindNames[id], picture: deerHead(id, 'male') }))}
          @choose=${(e: CustomEvent<DeerKind>) => this.tune({ deerKind: e.detail })}></picture-choice>
        ${coat.map(key => this.level(key))}
      </section>
      <maker-mark></maker-mark>
    </article>`
  }
}
customElements.define('hush-studio', HushStudio)
