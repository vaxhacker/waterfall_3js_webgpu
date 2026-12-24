import { html, type PropertyValues } from 'lit'
import type { CameraRig } from '../sim/camera'
import type { VideoFeed } from '../gpu/video-monitor'
import { controls, type Parameter, type Settings } from '../sim/settings'
import type { PoppyKind } from '../sim/poppies'
import { advice } from './advice'
import type { FaceChoice } from './face-picker'
import { InstrumentPanel } from './instrument-panel'
import { opiumMark } from './opium-mark'
import { field, opiumIdle, opiumKeys, petals, pods, stems } from './opium-settings'
import { displayValue } from './parameter-help'
import { poppySamples } from './poppy-samples'
import './face-picker'
import './opium-picture'
import './poppy-glass'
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
    return html`<div class="level" data-param=${key} ?data-idle=${!!idle}>${this.slider(key, name, moving
      ? html`<output aria-live="off" aria-label=${`Live ${name}`}>→ ${reading}</output>` : undefined, false, idle)}</div>`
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
      <opium-picture .watchVideo=${this.watchVideo} .rig=${this.rig} .planted=${!!s.poppies || !!s.routes.poppies}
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
