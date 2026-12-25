import { html, nothing, type PropertyValues } from 'lit'
import type { VideoFeed } from '../../../renderer/windows/video-monitor'
import type { Parameter, Settings } from '../../../simulation/settings/settings'
import type { FaceChoice } from '../../controls/face-picker'
import { InstrumentPanel } from '../../instruments/instrument-panel'
import { LastLook } from '../../settings/last-look'
import { openWideMark } from './open-wide-mark'
import { faceCarved, type FaceGroup, faceGroups, faceLooks, firstFace, openWideIdle, openWideKeys } from './open-wide-settings'
import { matchesRecipe } from '../../settings/preset-picker'
import type { Shade } from './shade-guide'
import './bone-film'
import './gaze-lamps'
import '../../shell/maker-mark'
import './patient-view'
import '../../settings/program-bar'
import './shade-guide'
import './tooth-chart'
import styles from './open-wide.css'

const looks: readonly FaceChoice<string>[] = Object.keys(faceLooks).map((id) => ({ id, label: id }))

/** The window of the carved face: the face itself in a dentist's chair, with
 * handles on its parts, and a chart, a film, a pair of lamps and a fan of
 * shades for the rest. Every setting also has a slider. */
export class OpenWideStudio extends InstrumentPanel {
  static override styles = [...super.styles, styles]
  static override properties = { live: { attribute: false }, watchVideo: { attribute: false }, scene: { attribute: false }, origin: { attribute: false }, preview: { type: Boolean } }
  declare live?: Settings
  declare watchVideo?: VideoFeed | undefined
  /** Stands for the scene on screen. Another one is another object. */
  declare scene?: object | undefined
  /** That scene as it was loaded. */
  declare origin?: Settings | undefined
  /** A small picture of the window, as in the Apps menu. No face is drawn there. */
  declare preview?: boolean
  private readonly last = new LastLook()

  protected override willUpdate(changes: PropertyValues<this>) {
    super.willUpdate(changes)
    if (changes.has('settings') || changes.has('scene')) this.last.follow(this.settings, changes.has('scene'))
    if (changes.has('scene') || !faceCarved(this.settings)) this.letGo()
  }
  /** A drag starts from the values of its scene, and those don't belong in another one. */
  private letGo() {
    const parts = 'patient-view, tooth-chart, bone-film, gaze-lamps, shade-guide'
    for (const part of this.renderRoot.querySelectorAll<HTMLElement & { drop(): void }>(parts)) part.drop()
  }
  protected override shouldUpdate(changes: PropertyValues<this>) {
    const previous = changes.get('live'), { live } = this
    if (changes.size !== 1 || !previous || !live) return super.shouldUpdate(changes)
    return openWideKeys.some((key) => previous[key] !== live[key])
  }

  private levels(name: FaceGroup) {
    return Object.entries(faceGroups[name]).map(([key, label]) =>
      this.liveLevel(key as Parameter, { name: label, live: this.live, idle: openWideIdle(key as Parameter, this.settings), inPlace: true }))
  }
  private apply(name: string) {
    const look = faceLooks[name] ?? {}
    this.last.apply(name, look, this.settings, this.origin)
    this.tune({ ...look })
  }
  /** The button goes away, so the size of the face takes over its focus. */
  private async carve() {
    this.tune({ ...firstFace })
    await this.updateComplete
    this.renderRoot.querySelector('[data-param=maskScale] flow-slider')?.shadowRoot?.querySelector('input')?.focus({ preventScroll: true })
  }
  private readonly shade = ({ detail: { hue, saturation } }: CustomEvent<Shade>) => this.editOwn({ maskHue: hue, maskTint: saturation })

  protected override render() {
    const s = this.settings, now = this.live ?? s, resting = !faceCarved(s)
    const matching = looks.find(({ id }) => matchesRecipe(s, faceLooks[id] ?? {}))?.id
    return html`<article aria-label="OPEN WIDE">
      <h2 aria-label="OPEN WIDE">${openWideMark}</h2>
      <program-bar label="Look" placeholder="Choose a look" .options=${looks} .value=${resting ? undefined : matching ?? this.last.name}
        .note=${resting || matching || !this.last.name ? undefined : 'edited'} @choose=${(event: CustomEvent<string>) => this.apply(event.detail)}></program-bar>
      <div class="patient">
        <patient-view .watchVideo=${this.watchVideo} .settings=${s} .live=${now} ?resting=${resting} ?vacant=${this.preview}></patient-view>
        ${resting ? html`<button class="carve" @click=${this.carve}>Carve a face</button>` : nothing}
      </div>
      <div class="cabinet mouth">
        <section aria-label="Head"><h3>Head</h3>${this.levels('Head')}</section>
        <section aria-label="Jaw and teeth"><h3>Jaw and teeth</h3><tooth-chart .settings=${s} ?resting=${resting}></tooth-chart>${this.levels('Jaw and teeth')}</section>
      </div>
      <div class="cabinet sight">
        <section aria-label="Ribs"><h3>Ribs</h3><bone-film .watchVideo=${this.watchVideo} .settings=${s} ?resting=${resting}></bone-film>${this.levels('Ribs')}</section>
        <section aria-label="Eyes"><h3>Eyes</h3><gaze-lamps .settings=${s} ?resting=${resting}></gaze-lamps>${this.levels('Eyes')}</section>
      </div>
      <div class="tray">
        <shade-guide .hue=${s.maskHue} .saturation=${s.maskTint} ?resting=${resting} @shade=${this.shade}></shade-guide>
        ${(['Shade', 'Age', 'Glow', 'Place'] as const).map((name) => html`<section aria-label=${name}><h3>${name}</h3>${this.levels(name)}</section>`)}
        <maker-mark></maker-mark>
      </div>
    </article>`
  }
}
customElements.define('open-wide-studio', OpenWideStudio)
