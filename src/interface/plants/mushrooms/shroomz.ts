import { html, nothing, type PropertyValues } from 'lit'
import type { VideoFeed } from '../../../renderer/windows/video-monitor'
import type { Parameter, Settings } from '../../../simulation/settings/settings'
import type { FaceChoice } from '../../controls/face-picker'
import { InstrumentPanel } from '../../instruments/instrument-panel'
import { LastLook } from '../../settings/last-look'
import { matchesRecipe } from '../../settings/preset-picker'
import type { MushroomKind } from './shroom-shapes'
import { shroomzMark } from './shroomz-mark'
import { type ShroomGroup, shroomGroups, shroomLooks, shroomsPlanted, shroomzIdle, shroomzKeys } from './shroomz-settings'
import '../../shell/maker-mark'
import '../../settings/program-bar'
import './shroom-glass'
import './shroom-row'
import styles from './shroomz.css'

const looks: readonly FaceChoice<string>[] = Object.keys(shroomLooks).map((id) => ({ id, label: id }))

/** The window of the mushrooms: a few of its own as the settings grow them, by
 * day or under a black light, the kinds in a row, and every mushroom setting.
 * It never shows the scene, and its black light never changes the scene. */
export class ShroomzStudio extends InstrumentPanel {
  static override styles = [...super.styles, styles]
  static override properties = {
    live: { attribute: false }, watchVideo: { attribute: false }, scene: { attribute: false }, origin: { attribute: false },
    dark: { state: true },
  }
  declare live?: Settings
  declare watchVideo?: VideoFeed | undefined
  /** Stands for the scene on screen. Another one is another object. */
  declare scene?: object | undefined
  /** That scene as it was loaded. */
  declare origin?: Settings | undefined
  declare private dark: boolean
  private readonly last = new LastLook()

  constructor() {
    super()
    this.dark = false
  }
  protected override willUpdate(changes: PropertyValues<this>) {
    super.willUpdate(changes)
    if (changes.has('settings') || changes.has('scene')) this.last.follow(this.settings, changes.has('scene'))
  }
  protected override shouldUpdate(changes: PropertyValues<this>) {
    const previous = changes.get('live'), { live } = this
    if (changes.size !== 1 || !previous || !live) return super.shouldUpdate(changes)
    return shroomzKeys.some((key) => previous[key] !== live[key])
  }

  private group(name: ShroomGroup) {
    return html`<section aria-label=${name}><h3>${name}</h3>${Object.entries(shroomGroups[name]).map(([key, label]) =>
      this.liveLevel(key as Parameter, { name: label, live: this.live, idle: shroomzIdle(key as Parameter, this.settings), inPlace: true }))}</section>`
  }
  private apply(name: string) {
    const look = shroomLooks[name] ?? {}
    this.last.apply(name, look, this.settings, this.origin)
    this.tune({ ...look })
  }
  /** The button goes away, so the number of mushrooms takes over its focus. */
  private async plant() {
    this.tune({ fungi: 32 })
    await this.updateComplete
    this.renderRoot.querySelector('[data-param=fungi] flow-slider')?.shadowRoot?.querySelector('input')?.focus({ preventScroll: true })
  }

  protected override render() {
    const s = this.settings, matching = looks.find(({ id }) => matchesRecipe(s, shroomLooks[id] ?? {}))?.id
    return html`<article aria-label="SHROOMZ">
      <div class="picture">
        <shroom-glass ?dark=${this.dark} .watchVideo=${this.watchVideo} label="An example of the mushrooms"></shroom-glass>
        <header>
          <h2 aria-label="SHROOMZ">${shroomzMark}</h2>
          <program-bar label="Look" placeholder="Choose a look" .options=${looks} .value=${matching ?? this.last.name}
            .note=${matching || !this.last.name ? undefined : 'edited'} @choose=${(event: CustomEvent<string>) => this.apply(event.detail)}></program-bar>
        </header>
        ${shroomsPlanted(s) ? nothing : html`<button class="plant" @click=${this.plant}>Plant mushrooms</button>`}
        <button class="lamp" aria-pressed=${this.dark} title="Darkens this picture only, so you can judge the glow"
          @click=${() => { this.dark = !this.dark }}>Black light</button>
      </div>
      <div class="kinds">
        <shroom-row data-setting="mushroom" .kind=${s.mushroom as MushroomKind}
          @choose=${(event: CustomEvent<MushroomKind>) => this.tune({ mushroom: event.detail })}></shroom-row>
        <div class="mark">${this.pin('mushroom', 'Kind of mushroom')}</div>
      </div>
      <div class="groups">
        ${this.group('Patch')}
        ${this.group('Cap')}
        <div>${this.group('Stem')}${this.group('Glow')}</div>
      </div>
      <maker-mark></maker-mark>
    </article>`
  }
}
customElements.define('shroomz-studio', ShroomzStudio)
