import { html, nothing, type PropertyValues } from 'lit'
import type { CameraRig } from '../sim/camera'
import type { VideoFeed } from '../gpu/video-monitor'
import { controls, type Parameter, type Settings } from '../sim/settings'
import type { PoppyKind } from '../sim/poppies'
import type { FaceChoice } from './face-picker'
import { InstrumentPanel } from './instrument-panel'
import { opiumMark } from './opium-mark'
import { field, motion, opiumIdle, opiumKeys, petals, pods } from './opium-settings'
import { displayValue } from './parameter-help'
import { poppySamples } from './poppy-samples'
import './face-picker'
import './opium-picture'
import './poppy-life'
import styles from './styles/opium.css'

const none = 'None'
const second: readonly FaceChoice<PoppyKind | typeof none>[] = [{ id: none, label: none }, ...poppySamples.options]

export class OpiumStudio extends InstrumentPanel {
  static override styles = [...super.styles, styles]
  static override properties = { live: { attribute: false }, watchVideo: { attribute: false }, rig: { attribute: false } }
  declare live?: Settings
  declare watchVideo?: VideoFeed | undefined
  declare rig?: CameraRig | undefined

  protected override shouldUpdate(changes: PropertyValues<this>) {
    const previous = changes.get('live'), { live } = this
    if (changes.size !== 1 || !previous || !live) return super.shouldUpdate(changes)
    return opiumKeys.some(key => previous[key] !== live[key])
  }

  private level(key: Parameter) {
    const [name, , , step] = controls[key], idle = opiumIdle(key, this.settings)
    const value = this.live?.[key] ?? this.settings[key]
    const moving = !idle && value !== this.settings[key]
    const reading = displayValue(key, Number(value.toFixed(String(step).split('.')[1]?.length ?? 0)))
    return this.slider(key, name, moving ? html`<output aria-live="off" aria-label=${'Live ' + name}>→ ${reading}</output>` : undefined, false, idle)
  }
  private group(name: string, keys: readonly Parameter[], more: unknown = nothing) {
    return html`<section aria-label=${name} data-group=${name}><h3>${name}</h3>${more}${keys.map(key => this.level(key))}</section>`
  }
  /** Mixing in another poppy starts with a third of the stems. */
  private mix(kind: PoppyKind | typeof none) {
    if (kind === none) this.tune({ poppyShare: 0 })
    else this.tune({ poppyOther: kind, ...(this.settings.poppyShare ? {} : { poppyShare: 30 }) })
  }

  protected override render() {
    const s = this.settings, live = this.live ?? s
    return html`<article aria-label="OPIUM">
      <header>
        <h2>${opiumMark}OPIUM</h2>
        <face-picker frames setting="poppyKind" label="Poppy" .value=${s.poppyKind} .options=${poppySamples.options}
          @choose=${(e: CustomEvent<PoppyKind>) => this.tune({ poppyKind: e.detail })}></face-picker>
        ${this.pin('poppyKind', 'Poppy')}
      </header>
      <opium-picture .watchVideo=${this.watchVideo} .rig=${this.rig} .planted=${!!s.poppies || !!s.routes.poppies}
        @plant=${() => this.tune({ poppies: 60 })}></opium-picture>
      <section class="life" aria-label="Life of the poppy">
        <div class="stage">${this.level('poppyStage')}</div>
        <div class="ages">${this.level('poppyAges')}</div>
        <poppy-life .stage=${live.poppyStage} .mixed=${live.poppyAges} .set=${s.poppyAges}></poppy-life>
      </section>
      <div class="groups">
        ${this.group('Field', field)}
        ${this.group('Petals', petals)}
        ${this.group('Pods', pods)}
        <div>${this.group('Motion', motion)}
          <section aria-label="Second poppy"><h3>Second poppy ${this.pin('poppyOther', 'Second poppy')}</h3>
            <face-picker frames setting="poppyOther" label="Second poppy" .value=${s.poppyShare || s.routes.poppyShare ? s.poppyOther : none}
              .options=${second} @choose=${(e: CustomEvent<PoppyKind | typeof none>) => this.mix(e.detail)}></face-picker>
            ${this.level('poppyShare')}</section>
        </div>
      </div>
    </article>`
  }
}
customElements.define('opium-studio', OpiumStudio)
