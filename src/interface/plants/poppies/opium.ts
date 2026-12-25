import { html, type PropertyValues } from 'lit'
import type { VideoFeed } from '../../../renderer/windows/video-monitor'
import type { Parameter, Settings } from '../../../simulation/settings/settings'
import type { PoppyKind } from '../../../simulation/plants/poppies/poppies'
import { advice } from '../../settings/advice'
import type { FaceChoice } from '../../controls/face-picker'
import { InstrumentPanel } from '../../instruments/instrument-panel'
import { opiumMark } from './opium-mark'
import { field, opiumIdle, opiumKeys, petals, pods, stems } from './opium-settings'
import { poppySamples } from './poppy-samples'
import '../../controls/face-picker'
import './opium-picture'
import './poppy-glass'
import './poppy-life'
import styles from './opium.css'

const none = 'None'
const second: readonly FaceChoice<PoppyKind | typeof none>[] = [{ id: none, label: none }, ...poppySamples.options]

export class OpiumStudio extends InstrumentPanel {
  static override styles = [...super.styles, styles]
  static override properties = { live: { attribute: false }, watchVideo: { attribute: false } }
  declare live?: Settings
  declare watchVideo?: VideoFeed | undefined

  protected override shouldUpdate(changes: PropertyValues<this>) {
    const previous = changes.get('live'), { live } = this
    if (changes.size !== 1 || !previous || !live) return super.shouldUpdate(changes)
    return opiumKeys.some(key => previous[key] !== live[key])
  }

  private level(key: Parameter) {
    return this.liveLevel(key, { live: this.live, idle: opiumIdle(key, this.settings), inPlace: true })
  }
  private group(name: string, keys: readonly Parameter[]) {
    return html`<section aria-label=${name} data-group=${name}><h3>${name}</h3>${keys.map(key => this.level(key))}</section>`
  }
  /** Mixing in another poppy starts with a third of the stems. None also takes off whatever moves that share. */
  private mix(kind: PoppyKind | typeof none) {
    const { poppyShare, routes: { poppyShare: moved, ...routes } } = this.settings
    if (kind === none) this.tune({ poppyShare: 0, ...(moved ? { routes } : {}) })
    else this.tune({ poppyOther: kind, ...(poppyShare ? {} : { poppyShare: 30 }) })
  }
  /** The button that plants goes away, so the strip takes over its focus. */
  private async plant() {
    this.tune({ poppies: 60 })
    await this.updateComplete
    this.renderRoot.querySelector('[data-param=poppyStage] flow-slider')?.shadowRoot?.querySelector('input')?.focus({ preventScroll: true })
  }
  /** The slider of Bloom stage draws nothing, so the strip shows its focus. */
  private readonly showFocus = (event: FocusEvent) => {
    const track = event.composedPath()[0] as Element, level = event.target as Element
    this.renderRoot.querySelector('poppy-life')?.toggleAttribute('data-focus',
      event.type === 'focusin' && track.matches('input:focus-visible') && !!level.closest('[data-param=poppyStage]'))
  }

  protected override render() {
    const s = this.settings, live = this.live ?? s
    return html`<article aria-label="OPIUM">
      <header>
        <h2>${opiumMark}OPIUM</h2>
        <face-picker frames setting="poppyKind" label="Kind of poppy" .hint=${advice.poppyKind} .value=${s.poppyKind} .options=${poppySamples.options}
          @choose=${(e: CustomEvent<PoppyKind>) => this.tune({ poppyKind: e.detail })}></face-picker>
        ${this.pin('poppyKind', 'Kind of poppy')}
      </header>
      <opium-picture .watchVideo=${this.watchVideo} .planted=${!!s.poppies || !!s.routes.poppies}
        @plant=${this.plant}></opium-picture>
      <section class="life" aria-label="Life of the poppy" @focusin=${this.showFocus} @focusout=${this.showFocus}>
        ${this.level('poppyStage')}${this.level('poppyAges')}
        <poppy-life .stage=${live.poppyStage} .mixed=${live.poppyAges} .set=${s.poppyAges}>
          <poppy-glass shot="ages" inset="12" .watchVideo=${this.watchVideo} label="A poppy from bud to dry pod"></poppy-glass>
        </poppy-life>
      </section>
      <div class="groups">
        <section aria-label="Field"><h3>Field</h3>
          ${this.level('poppies')}
          <div class="second"><span>Second poppy</span>${this.pin('poppyOther', 'Second poppy')}
            <face-picker frames setting="poppyOther" label="Second poppy" .hint=${advice.poppyOther} .value=${s.poppyShare || s.routes.poppyShare ? s.poppyOther : none}
              .options=${second} @choose=${(e: CustomEvent<PoppyKind | typeof none>) => this.mix(e.detail)}></face-picker></div>
          ${field.map(key => this.level(key))}
        </section>
        ${this.group('Petals', petals)}
        ${this.group('Pods', pods)}
        ${this.group('Stems', stems)}
      </div>
    </article>`
  }
}
customElements.define('opium-studio', OpiumStudio)
