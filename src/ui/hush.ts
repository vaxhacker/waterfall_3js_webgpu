import { html, nothing, svg, type PropertyValues } from 'lit'
import type { VideoFeed } from '../gpu/video-monitor'
import type { DeerKind } from '../sim/deer'
import { deerLimit, deerStances, deerRoles, roleNames, type DeerRole, type DeerStance } from '../sim/placed-deer'
import { controls, type Parameter, type Settings } from '../sim/settings'
import type { Terrain } from '../sim/terrain'
import { advice } from './advice'
import type { Place } from './chosen'
import { ChosenDeer } from './chosen-deer'
import './deer-map'
import './deer-portrait'
import { deerHead, deerPose } from './deer-samples'
import { herdInView, looksOf, screenBeside } from './herd-view'
import { herdingOf, type DeerWish, type Herding } from './herding'
import { antlers, coat, deerKinds, hushIdle, hushKeys, hushLooks, kindNames, watching } from './hush-settings'
import { InstrumentPanel } from './instrument-panel'
import './look-pill'
import './maker-mark'
import { displayValue } from './parameter-help'
import './picture-choice'
import styles from './styles/hush.css'
import { VisibleMeter } from './visible-meter'

const word = svg`<svg class="word" viewBox="0 0 501.4 100" aria-hidden="true"><path d="M11.8 0V100M102.3 0V100M11.8 50H102.3M139.8 0V43A45.3 45.3 0 0 0 230.3 43V0M361.6 31.3C361.6 17.5 351.1 11.8 316.4 11.8S271.1 20.4 271.1 30.9C271.1 42.7 289.4 46.6 316.4 50S361.6 57.3 361.6 69.1C361.6 79.6 351.1 88.3 316.4 88.3S271.1 82.5 271.1 68.7M399.1 0V100M489.6 0V100M399.1 50H489.6"/></svg>`
const first: DeerWish = { role: 'male', stance: 'Standing' }, next: DeerWish = { role: 'female', stance: 'Grazing' }

/** Up to nine deer, put on the banks by hand. The big picture is an example
 * of the chosen one, and the map below it holds all of them. */
export class HushStudio extends InstrumentPanel {
  static override styles = [...super.styles, styles]
  static override properties = {
    live: { attribute: false }, watchVideo: { attribute: false }, readTerrain: { attribute: false }, readLand: { attribute: false }, preview: { type: Boolean },
    terrain: { state: true }, land: { state: true }, wish: { state: true }, refused: { state: true },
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
  /** The herd that got no other deer, because no ground carries one. Any
   * change to the herd or its land makes a new one, and then this is over. */
  declare private refused: Herding | undefined
  private readonly ring = new ChosenDeer(this)

  constructor() {
    super()
    this.wish = first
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
    return hushKeys.some(key => previous[key] !== live[key])
  }
  protected override willUpdate(changes: PropertyValues<this>) {
    super.willUpdate(changes)
    this.look()
  }

  private get herding() { return this.land && herdingOf(this.settings, this.land) }
  private write(deer: string | undefined) {
    if (deer !== undefined && deer !== this.settings.deer) this.tune({ deer })
  }
  private add(place?: Place) {
    const { herding } = this, slot = herding?.chosen(this.ring.slot) ?? -1
    const added = herding?.add(slot < 0 ? this.wish : next, slot, place)
    this.refused = added || herding?.full ? undefined : herding
    if (!added) return
    this.ring.slot = added.slot
    this.wish = first
    this.write(added.deer)
  }
  /** Changes the chosen deer, or what the first one will be. */
  private become(patch: Partial<DeerWish>) {
    const { herding } = this, slot = herding?.chosen(this.ring.slot) ?? -1
    if (slot < 0) this.wish = { ...this.wish, ...patch }
    else this.write(herding?.change(slot, patch))
  }

  /** The herd of a look comes to where the picture shows it. */
  private arrange(e: CustomEvent<Partial<Settings>>) {
    if (!this.land || !e.detail.deer) return
    e.stopPropagation()
    const screen = screenBeside(this.getBoundingClientRect(), innerWidth, innerHeight)
    this.tune({ ...e.detail, deer: herdInView({ ...this.settings, ...e.detail }, this.land, screen) })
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
    const s = this.settings, live = this.live ?? s, { herding } = this, slot = herding?.chosen(this.ring.slot) ?? -1
    const { role, stance } = herding?.slots[slot] ?? this.wish, names = roleNames[s.deerKind], count = herding?.count ?? 0, refused = !!herding && this.refused === herding
    return html`<article aria-label="HUSH" ?inert=${this.preview}>
      <div class="air" aria-hidden="true"></div>${word}
      <deer-portrait .watchVideo=${this.watchVideo} .kind=${s.deerKind} .role=${role} .number=${Math.max(0, slot)}
        .age=${s.deerAntlers} .drawnAge=${live.deerAntlers}></deer-portrait>
      <look-pill label="Ready-made look" .looks=${looksOf(hushLooks, s)} .settings=${s} @tune=${this.arrange}></look-pill>
      <section class="watching" aria-label="Movement">${watching.map(key => this.level(key, key === 'deerAlert' ? advice[key] : undefined))}</section>
      <section class="antlers" aria-label="Antlers">${antlers.map(key => this.level(key))}</section>
      <deer-map .settings=${s} .terrain=${this.terrain} .land=${this.land} .watchVideo=${this.watchVideo} @place-add=${(e: CustomEvent<Place>) => this.add(e.detail)}></deer-map>
      <section class="this" aria-label=${slot < 0 ? 'First deer' : 'This deer'}>
        <h3>${slot < 0 ? 'First deer' : 'This deer'} ${this.pin('deer', 'Deer')}</h3>
        <picture-choice class="heads" label="Buck, doe or fawn" .value=${role} .options=${deerRoles.map(id => ({ id, label: names[id], picture: deerHead(s.deerKind, id) }))}
          @choose=${(e: CustomEvent<DeerRole>) => this.become({ role: e.detail })}></picture-choice>
        <picture-choice class="poses" label="Pose" .value=${stance} .options=${deerStances.map(id => ({ id, label: id, picture: deerPose(role, id) }))}
          @choose=${(e: CustomEvent<DeerStance>) => this.become({ stance: e.detail })}></picture-choice>
      </section>
      <div class="count">
        <button type="button" class="plain" data-setting="deer" aria-label="Add a deer" aria-description=${advice.deer} data-tip=${advice.deer} ?disabled=${!herding || herding.full} @click=${() => this.add()}>Add a deer</button>
        <output class=${refused ? 'refused' : nothing} aria-live="polite">${refused ? 'There is no ground for a deer here.' : `${count} of ${deerLimit}`}</output>
        <button type="button" class="plain" ?disabled=${!count} @click=${() => this.write('')}>Clear</button>
      </div>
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
