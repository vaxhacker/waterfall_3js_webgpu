import { html, nothing, type PropertyValues } from 'lit'
import type { VideoFeed } from '../gpu/video-monitor'
import type { CameraRig } from '../sim/camera'
import { palmKinds, palmPlaces, type PalmKind, type PalmPlace } from '../sim/palms'
import { fitCrop, inPicture, pictureAspect, wholeScene } from '../sim/scene-crop'
import type { Parameter, Settings } from '../sim/settings'
import { advice } from './advice'
import type { FaceChoice } from './face-picker'
import { frondzMark } from './frondz-mark'
import { frondzIdle, frondzKeys, palmGroups, palmLooks, palmsPlanted, type PalmGroup } from './frondz-settings'
import { InstrumentPanel } from './instrument-panel'
import { matchesRecipe } from './preset-picker'
import './face-picker'
import './maker-mark'
import './palm-horizon'
import './program-bar'
import './scene-look'
import './wind-fronds'
import styles from './styles/frondz.css'

const none = 'None'
type Second = PalmKind | typeof none
const named = <T extends string>(names: readonly T[]): readonly FaceChoice<T>[] => names.map(id => ({ id, label: id }))
const looks = named(Object.keys(palmLooks)), places = named(palmPlaces)

/** The window of the palms: the grove as the scene shows it, the six kinds on
 * one horizon with a frond in rising wind beside them, and every palm setting. */
export class FrondzStudio extends InstrumentPanel {
  static override styles = [...super.styles, styles]
  static override properties = { live: { attribute: false }, watchVideo: { attribute: false }, rig: { attribute: false }, chosen: { state: true } }
  declare live?: Settings
  declare watchVideo?: VideoFeed | undefined
  declare rig?: CameraRig | undefined
  /** The look applied last. */
  declare private chosen: string | undefined

  protected override shouldUpdate(changes: PropertyValues<this>) {
    const previous = changes.get('live'), { live } = this
    if (changes.size !== 1 || !previous || !live) return super.shouldUpdate(changes)
    return frondzKeys.some(key => previous[key] !== live[key])
  }

  /** The widest piece of the picture at the height of the crowns. */
  private readonly crowns = (shape: number) => {
    const camera = this.rig?.camera
    if (!camera) return wholeScene
    const crown = inPicture(camera, -.5, 3.2, 1)
    return fitCrop(pictureAspect(camera), shape, .5, crown && crown.y > 0 && crown.y < 1 ? crown.y : .45)
  }

  private level(key: Parameter, name: string) {
    return this.liveLevel(key, { name, live: this.live, idle: frondzIdle(key, this.settings) })
  }
  private levels(group: PalmGroup) {
    return Object.entries(palmGroups[group]).map(([key, name]) => this.level(key as Parameter, name))
  }
  private pick<T extends string>(key: 'palmPlace' | 'palmOther', name: string, value: T, options: readonly FaceChoice<T>[], choose: (id: T) => void) {
    return html`<div class="pick"><span>${name}</span>${this.pin(key, name)}
      <face-picker setting=${key} .label=${name} .hint=${advice[key]} .value=${value} .options=${options}
        @choose=${(event: CustomEvent<T>) => choose(event.detail)}></face-picker></div>`
  }
  /** Choosing the kind that is mixed in makes the two change places. */
  private choose(kind: PalmKind) {
    const { palmKind, palmOther } = this.settings
    if (kind !== palmKind) this.tune({ palmKind: kind, ...(kind === palmOther && { palmOther: palmKind }) })
  }
  /** Mixing in another palm starts with a third of them. None also takes off whatever moves that share. */
  private mix(kind: Second) {
    const { palmShare, routes: { palmShare: moved, ...routes } } = this.settings
    if (kind === none) this.tune({ palmShare: 0, ...(moved && { routes }) })
    else this.tune({ palmOther: kind, ...(!palmShare && { palmShare: 30 }) })
  }
  private apply(name: string) {
    this.chosen = name
    this.tune({ ...palmLooks[name] })
  }
  /** The button goes away, so the number of palms takes over its focus. */
  private async plant() {
    this.tune({ palms: 12 })
    await this.updateComplete
    this.renderRoot.querySelector('[data-param=palms] flow-slider')?.shadowRoot?.querySelector('input')?.focus({ preventScroll: true })
  }

  protected override render() {
    const s = this.settings, mixed = s.palmShare > 0 || !!s.routes.palmShare
    const matching = looks.find(({ id }) => matchesRecipe(s, palmLooks[id] ?? {}))?.id
    const others: readonly FaceChoice<Second>[] = named([none, ...palmKinds.filter(kind => kind !== s.palmKind)])
    return html`<article aria-label="FRONDZ">
      <div class="picture">
        <scene-look .watchVideo=${this.watchVideo} .rig=${this.rig} .cut=${this.crowns} label="The palms at the falls, live"></scene-look>
        <header>
          <h2 aria-label="FRONDZ">${frondzMark}</h2>
          <program-bar label="Look" placeholder="Choose a look" .options=${looks} .value=${matching ?? this.chosen}
            .note=${matching || !this.chosen ? undefined : 'edited'} @choose=${(event: CustomEvent<string>) => this.apply(event.detail)}></program-bar>
        </header>
        ${palmsPlanted(s) ? nothing : html`<button class="plant" @click=${this.plant}>Plant palms</button>`}
      </div>
      <div class="strip">
        <palm-horizon data-setting="palmKind" .kind=${s.palmKind} .other=${mixed ? s.palmOther : undefined}
          @choose=${(event: CustomEvent<PalmKind>) => this.choose(event.detail)}></palm-horizon>
        <div class="mark">${this.pin('palmKind', 'Kind of palm')}</div>
        <wind-fronds .wind=${(this.live ?? s).palmWind} .set=${s.palmWind}></wind-fronds>
      </div>
      <div class="groups">
        <section aria-label="Grove"><h3>Grove</h3>
          ${this.level('palms', 'Palms')}
          ${this.pick<PalmPlace>('palmPlace', 'Where they stand', s.palmPlace, places, id => this.tune({ palmPlace: id }))}
          ${this.levels('Grove')}
          ${this.pick<Second>('palmOther', 'Mixed with', mixed ? s.palmOther : none, others, id => this.mix(id))}
          ${this.levels('Mix')}
        </section>
        <section aria-label="Trunk"><h3>Trunk</h3>${this.levels('Trunk')}</section>
        <section aria-label="Crown"><h3>Crown</h3>${this.levels('Crown')}</section>
        <div><section aria-label="Leaf"><h3>Leaf</h3>${this.levels('Leaf')}</section>
          <section aria-label="Wind"><h3>Wind</h3>${this.levels('Wind')}</section></div>
      </div>
      <maker-mark></maker-mark>
    </article>`
  }
}
customElements.define('frondz-studio', FrondzStudio)
