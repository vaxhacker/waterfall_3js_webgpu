import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { html, nothing, type PropertyValues } from 'lit'
import type { VideoFeed } from '@waterfallsim/studio/graphics/video-monitor'
import type { Parameter, Settings } from '@waterfallsim/studio/scene/settings'
import type { FaceChoice } from '@waterfallsim/studio/ui/face-picker'
import { fathomzIdle, fathomzKeys, release, type SeaAnimal, seaAnimals, type SeaGroup, seaGroups, seaLooks, seaReleased } from '@waterfallsim/studio/ui/fathomz-settings'
import { InstrumentPanel } from '@waterfallsim/studio/ui/instrument-panel'
import { LastLook } from '@waterfallsim/studio/ui/last-look'
import { matchesRecipe } from '@waterfallsim/studio/ui/preset-picker'
import '@waterfallsim/studio/ui/maker-mark'
import '@waterfallsim/studio/ui/program-bar'
import '@waterfallsim/studio/ui/sea-stamp'
import '@waterfallsim/studio/ui/tank-glass'
import styles from './fathomz.css'

const looks: readonly FaceChoice<string>[] = Object.keys(seaLooks).map((id) => ({ id, label: id }))

/** The window of the sea creatures: the animals of the pool in a tank of their
 * own, a stamp with the number of each kind, and every setting they have. It
 * never shows the scene. */
export class FathomzStudio extends InstrumentPanel {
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
    return fathomzKeys.some((key) => previous[key] !== live[key])
  }

  private level(key: Parameter, name: string) {
    return this.liveLevel(key, { name, live: this.live, idle: fathomzIdle(key, this.settings), inPlace: true })
  }
  private group(name: SeaGroup) {
    return html`<section aria-label=${name}><h3>${name}</h3>${Object.entries(seaGroups[name]).map(([key, label]) => this.level(key as Parameter, label))}</section>`
  }
  private apply(name: string) {
    const look = seaLooks[name] ?? {}
    this.last.apply(name, look, this.settings, this.origin)
    this.tune({ ...look })
  }
  /** The button goes away, so the number of fish takes over its focus. */
  private async release() {
    this.tune(release(this.settings))
    await this.updateComplete
    this.renderRoot.querySelector('[data-param=fish] flow-slider')?.shadowRoot?.querySelector('input')?.focus({ preventScroll: true })
  }

  protected override render() {
    const s = this.settings, matching = looks.find(({ id }) => matchesRecipe(s, seaLooks[id] ?? {}))?.id
    const start = seaReleased(s) ? undefined : release(s)
    const species = Object.keys(seaAnimals) as SeaAnimal[]
    const count = start && species.reduce((total, key) => total + (start[key] ?? 0), 0)
    return html`<article aria-label=${appTitles.fathomz}>
      <header>
        <h2>${appTitles.fathomz}</h2>
        <program-bar label="Look" placeholder="Choose a look" .options=${looks} .value=${matching ?? this.last.name}
          .note=${matching || !this.last.name ? undefined : 'edited'} @choose=${(event: CustomEvent<string>) => this.apply(event.detail)}></program-bar>
      </header>
      <div class="picture">
        <tank-glass .watchVideo=${this.watchVideo} label="The sea creatures in a tank"></tank-glass>
        ${start ? html`<button type="button" class="release" aria-label="Release animals"
          aria-description=${`Release ${count} animals into the water.`} @click=${this.release}>Release animals · ${count}</button>` : nothing}
      </div>
      <div class="stamps">${species.map((key) => html`<div class="stamp">
        <sea-stamp .animal=${key} .count=${Math.round((this.live ?? s)[key])}></sea-stamp>${this.level(key, seaAnimals[key])}</div>`)}</div>
      <div class="groups">${this.group('Water')}${this.group('Swimming')}${this.group('Colors')}</div>
      <maker-mark></maker-mark>
    </article>`
  }
}
customElements.define('fathomz-studio', FathomzStudio)
