import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { appBanks } from '@waterfallsim/studio/ui/app-banks'
import { html } from 'lit'
import { basinLimit, works } from '@waterfallsim/studio/scene/headworks-design'
import { worksFrame } from '@waterfallsim/studio/scene/headworks'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { advice } from '@waterfallsim/studio/ui/advice'
import { SettingsPanel } from '@waterfallsim/studio/ui/fields'
import styles from './styles/headworks.css'
import '@waterfallsim/studio/ui/headworks-display'
import '@waterfallsim/studio/ui/choice-keys'
import '@waterfallsim/studio/ui/preset-picker'

const gateTypes = [{ id: 'Flow divider' }, { id: 'Sluice gate' }]

const observed: (keyof Settings)[] = [
  'worksEnabled', 'worksDivider', 'hardFloor', 'fallDirection', 'gravity', 'flow', 'riverEnabled', 'riverLinked',
  'riverWidth', 'riverDepth', 'riverSpeed', ...Object.keys(works.controls) as (keyof Settings)[],
]
function changed(a?: Settings, b?: Settings) {
  return a !== b && (!a || !b || worksFrame(a) !== worksFrame(b) || observed.some(key => a[key] !== b[key]))
}

/** Keep the shared supply on its existing Waterfall Designer parameter.
 * The gate actuator, both pools and the recorder belong to the simulation. */
export class HeadworksStudio extends SettingsPanel {
  static override styles = [...super.styles, styles]
  static override properties = {
    live: { attribute: false, hasChanged: changed },
    running: { type: Boolean },
    preview: { type: Boolean },
  }
  declare live?: Settings
  declare running?: boolean
  declare preview?: boolean

  constructor() {
    super()
    this.compactSliders = true
  }

  // A deliberate movement of a hydraulic control engages the circuit
  // with that same edit. Loading a scene, browsing, pinning, sampling a
  // modulation route or changing the common supply leaves power alone.
  private engage(event: CustomEvent<Partial<Settings>>) {
    const patch = event.detail
    if (this.preview || this.settings.worksEnabled || patch.worksEnabled !== undefined ||
        !Object.keys(patch).some(key => Object.hasOwn(works.controls, key))) return
    event.stopPropagation()
    this.tune({ ...patch, worksEnabled: true })
  }

  private power() {
    const enabled = this.settings.worksEnabled
    return html`<div class="power">
      <button type="button" data-setting="worksEnabled" aria-label="Headworks power"
        aria-pressed=${enabled} aria-description=${advice.worksEnabled} data-tip=${advice.worksEnabled}
        @click=${() => this.tune({ worksEnabled: !enabled })}>
        <svg aria-hidden="true" viewBox="0 0 20 20" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round">
          <path d="M10 2v8 M5.3 4.8a7.2 7.2 0 1 0 9.4 0"/>
        </svg>${enabled ? 'On' : 'Off'}
      </button>
      ${this.pin('worksEnabled', 'Headworks power')}
    </div>`
  }

  protected override render() {
    const s = this.live ?? this.settings
    const stored = s.hardFloor ? 'Hard floor drains arrivals directly. Switch back to the pool to use this setting.' : undefined
    return html`<section class="works" aria-label="Headworks" @tune=${this.engage}>
      <header>
        <h1>
          <svg width="42" height="40" viewBox="0 0 42 40" aria-hidden="true">
            <path fill="#ff7419" d="M0 2H42V8H0ZM5 10H11V30H5ZM31 10H37V30H31Z"/>
            <path fill="#fff" d="M14 10H28V18H14ZM14 21H18V29L14 37H7L14 28ZM20 21H23V31L25 37H17L20 31ZM25 21H28V28L35 37H28L25 30Z"/>
          </svg>${appTitles.headworks}
        </h1>
        <preset-picker instant compact subject="Gate" .bank=${appBanks.headworks} .settings=${this.settings}></preset-picker>
        ${this.power()}
      </header>
      <div class="gate-kind">
        <choice-keys stretch name="Gate type" data-setting="worksDivider" data-tip=${advice.worksDivider}
          .keys=${gateTypes} .chosen=${s.worksDivider ? 'Flow divider' : 'Sluice gate'}
          @choice=${(event: CustomEvent<string>) => {
            const worksDivider = event.detail === 'Flow divider'
            if (worksDivider !== s.worksDivider) this.tune({ worksDivider, worksEnabled: true })
          }}></choice-keys>
        ${this.pin('worksDivider', 'Flow divider')}
        <span>${s.worksEnabled ? 'Drag the orange target. The blade follows.' : 'Changing mode turns the gate on.'}</span>
      </div>
      <headworks-display .settings=${s} .opening=${this.settings.worksGate}
        .running=${this.running} .preview=${this.preview}></headworks-display>
      <div class="controls">
        <section aria-label="Reservoir">
          <h2>Reservoir</h2>
          ${this.slider('flow', 'Supply')}
          ${this.slider('worksArea', 'Reservoir area')}
          ${this.slider('worksSpill', 'Spillway width')}
          ${this.slider('worksCrest', 'Spill crest', undefined, false, s.worksSpill || this.settings.routes.worksSpill
            ? undefined : 'Spillway closed. Raise Spillway width to set its crest.')}
        </section>
        <section aria-label="Gate controls">
          <h2>Gate</h2>
          ${this.slider('worksGate', 'Gate opening')}
          ${this.slider('worksSpeed', 'Gate travel')}
          ${this.slider('worksWidth', 'Clear width')}
          ${this.slider('worksCd', 'Discharge Cd')}
        </section>
        <section aria-label="Receiving pool" ?data-stored=${s.hardFloor}>
          <h2>Receiving pool</h2>
          ${this.slider('worksBasin', 'Basin area', undefined, false, stored)}
          ${this.slider('worksSill', 'Outlet sill', undefined, false, stored)}
          ${this.slider('worksOutlet', 'Outlet width', undefined, false, stored)}
          <div class="capacity">
            ${s.hardFloor ? 'Hard floor · direct drain' : html`<span>Pool capacity</span>
              <b>${(s.worksBasin * basinLimit).toFixed(1)} m³</b>`}
          </div>
        </section>
      </div>
    </section>`
  }
}
customElements.define('headworks-studio', HeadworksStudio)
