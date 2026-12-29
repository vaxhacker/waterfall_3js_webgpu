import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { html, nothing, type PropertyValues } from 'lit'
import type { VideoFeed } from '@waterfallsim/studio/graphics/video-monitor'
import { palmKinds, palmPlaces, type PalmKind, type PalmPlace } from '@waterfallsim/studio/scene/palms'
import type { Parameter, Settings } from '@waterfallsim/studio/scene/settings'
import { advice } from '@waterfallsim/studio/ui/advice'
import type { FaceChoice } from '@waterfallsim/studio/ui/face-picker'
import { frondzMark } from '@waterfallsim/studio/ui/frondz-mark'
import { frondzIdle, frondzKeys, palmGroups, palmLooks, palmsPlanted, type PalmGroup } from '@waterfallsim/studio/ui/frondz-settings'
import { InstrumentPanel } from '@waterfallsim/studio/ui/instrument-panel'
import { LastLook } from '@waterfallsim/studio/ui/last-look'
import { matchesRecipe } from '@waterfallsim/studio/ui/preset-picker'
import '@waterfallsim/studio/ui/face-picker'
import '@waterfallsim/studio/ui/maker-mark'
import '@waterfallsim/studio/ui/palm-glass'
import '@waterfallsim/studio/ui/palm-horizon'
import '@waterfallsim/studio/ui/program-bar'
import '@waterfallsim/studio/ui/wind-fronds'
import styles from './styles/frondz.css'

const none = 'None'
type Second = PalmKind | typeof none
const named = <T extends string>(names: readonly T[]): readonly FaceChoice<T>[] => names.map(id => ({ id, label: id }))
const looks = named(Object.keys(palmLooks)), places = named(palmPlaces)

/** The window of the palms: a few palms of its own as the settings grow them, the
 * six kinds on one horizon with a frond in rising wind beside them, and every
 * palm setting. It never shows the scene. */
export class FrondzStudio extends InstrumentPanel {
  static override styles = [...super.styles, styles]
  static override properties = { live: { attribute: false }, watchVideo: { attribute: false }, scene: { attribute: false }, origin: { attribute: false } }
  declare live?: Settings
  declare watchVideo?: VideoFeed | undefined
  /** Stands for the scene on screen. Another one is another object. */
  declare scene?: object | undefined
  /** That scene as it was loaded. */
  declare origin?: Settings | undefined
  private readonly last = new LastLook()

  protected override willUpdate(changes: PropertyValues<this>) {
    super.willUpdate(changes)
    if (changes.has('settings') || changes.has('scene')) this.last.follow(this.settings, changes.has('scene'))
  }
  protected override shouldUpdate(changes: PropertyValues<this>) {
    const previous = changes.get('live'), { live } = this
    if (changes.size !== 1 || !previous || !live) return super.shouldUpdate(changes)
    return frondzKeys.some(key => previous[key] !== live[key])
  }

  private level(key: Parameter, name: string) {
    return this.liveLevel(key, { name, live: this.live, idle: frondzIdle(key, this.settings), inPlace: true })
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
    const look = palmLooks[name] ?? {}
    this.last.apply(name, look, this.settings, this.origin)
    this.tune({ ...look })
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
    return html`<article aria-label=${appTitles.frondz}>
      <div class="picture">
        <palm-glass .watchVideo=${this.watchVideo} label="An example of the palms"></palm-glass>
        <header>
          <h2 aria-label=${appTitles.frondz}>${frondzMark}</h2>
          <program-bar label="Look" placeholder="Choose a look" .options=${looks} .value=${matching ?? this.last.name}
            .note=${matching || !this.last.name ? undefined : 'edited'} @choose=${(event: CustomEvent<string>) => this.apply(event.detail)}></program-bar>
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
          ${this.pick<Second>('palmOther', 'Second palm', mixed ? s.palmOther : none, others, id => this.mix(id))}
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
