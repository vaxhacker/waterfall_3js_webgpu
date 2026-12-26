import './placement/pad'
import './placement/dial'
import { html, nothing, type PropertyValues } from 'lit'
import type { VideoFeed } from '../gpu/video-monitor'
import { palmKinds, palmPlaces, type PalmKind, type PalmPlace } from '../sim/palms'
import type { Parameter, Settings } from '../sim/settings'
import { advice } from './advice'
import type { FaceChoice } from './face-picker'
import { frondzMark } from './frondz-mark'
import { frondzIdle, frondzKeys, palmGroups, palmLooks, palmsPlanted, type PalmGroup } from './frondz-settings'
import { InstrumentPanel } from './instrument-panel'
import { LastLook } from './last-look'
import { matchesRecipe } from './preset-picker'
import './face-picker'
import './maker-mark'
import './palm-glass'
import './palm-horizon'
import './program-bar'
import './wind-fronds'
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
  static override properties = { placing: { state: true }, live: { attribute: false }, watchVideo: { attribute: false }, scene: { attribute: false }, origin: { attribute: false } }
  private declare placing: boolean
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
    return html`<article aria-label="FRONDZ">
      <div class="picture">
        <palm-glass .watchVideo=${this.watchVideo} label="An example of the palms"></palm-glass>
        <header>
          <h2 aria-label="FRONDZ">${frondzMark}</h2>
          <program-bar label="Look" placeholder="Choose a look" .options=${looks} .value=${matching ?? this.last.name}
            .note=${matching || !this.last.name ? undefined : 'edited'} @choose=${(event: CustomEvent<string>) => this.apply(event.detail)}></program-bar>
        </header>
        ${palmsPlanted(s) ? html`
          <button type="button" class="position" aria-pressed=${!!this.placing}
            @click=${() => { this.placing = !this.placing }}>${this.placing ? 'View' : 'Place'}</button>
          ${this.placing ? html`<section class="shore">
            <placement-pad label="Palm side and distance" step=".05" .owner=${this.scene} .x=${s.palmSide} .y=${s.palmDistance}
              .put=${(palmSide: number, palmDistance: number) => this.tune({ palmSide, palmDistance })}>
              <svg aria-hidden="true" viewBox="0 0 32 32"><path fill="currentColor" d="M10 28q8-7 6-17L6 19q1-7 7-9L4 9q4-5 10-2Q9 2 7 3q6-3 10 4 5-7 10-2L20 9q6-1 8 5l-9-2q5 3 4 9l-5-8q2 7-3 15Z"/></svg>
            </placement-pad>
            <placement-dial label="Seed" .value=${s.palmSeed} .owner=${this.scene} min="0" max="15" step="1" notch="1"
              .turn=${(palmSeed: number) => this.tune({ palmSeed })}></placement-dial></section>` : nothing}` : html`<button class="plant" @click=${this.plant}>Plant palms</button>`}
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
