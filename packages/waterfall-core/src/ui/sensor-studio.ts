import { appBanks, extraBanks } from '@waterfallsim/studio/ui/app-banks'
import { html, nothing, type PropertyValues } from 'lit'
import { keyed } from 'lit/directives/keyed.js'
import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { drumLanes } from '@waterfallsim/studio/scene/break-score'
import { toneAmount } from '@waterfallsim/studio/scene/water-response'
import { sensors } from '@waterfallsim/studio/scene/environmental-water'
import { isPictureLane, isTrigger, pictureSensors, sceneMask, sensorIndex, type SceneLane } from '@waterfallsim/studio/scene/scene-signals'
import type { Parameter, Settings } from '@waterfallsim/studio/scene/settings'
import { advice } from '@waterfallsim/studio/ui/advice'
import { emit } from '@waterfallsim/studio/ui/events'
import type { Field } from '@waterfallsim/studio/ui/fields'
import { consumers, signalName, simulationSources } from '@waterfallsim/studio/ui/input-routing'
import { RouteEditor } from '@waterfallsim/studio/ui/route-editor'
import { contactKeys, sensorKeys } from '@waterfallsim/studio/ui/sensor-layout'
import type { InputProcessing, ProcessView } from '@waterfallsim/studio/ui/input-processing'
import { revealEffect } from '@waterfallsim/studio/ui/reveal-effect'
import { revealSetting } from '@waterfallsim/studio/ui/reveal'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import '@waterfallsim/studio/ui/environmental'
import '@waterfallsim/studio/ui/sensor-screen'
import '@waterfallsim/studio/ui/picture-sampler'
import '@waterfallsim/studio/ui/studio-tabs'
import tools from './styles/input-tools.css'
import styles from './styles/sensor-studio.css'

const tabs = [
  { id: 'Signals', help: 'Choose a scene reading. Follow its strength or get a pulse per event.' },
  { id: 'Matrix', help: 'Choose what to map and edit all connections, including picture readings.' },
  { id: 'Synesthesia', help: 'Use light, chroma, warmth, color changes or hue as sidechain sources.' },
  { id: 'Water pickup', help: 'Set water volume and tone response to a mapped signal. Adjust the six pickup levels.' },
  { id: 'Contacts', help: 'Scale individual impacts and place the pickup within the scene.' },
] as const
type View = (typeof tabs)[number]['id']
const processingTabs = [
  { id: 'Matrix', help: 'Choose sources and edit connections.' },
  { id: 'Detector', help: 'Shape the input level and envelope.' },
  { id: 'Input EQ', help: 'Adjust the detector signal.' },
  { id: 'Compressor', help: 'Review the saved external input compressor.' },
] as const
export class SensorStudio extends RouteEditor {
  static override properties = {
    authored: { attribute: false }, preview: { type: Boolean }, lane: { state: true },
    view: { state: true }, processing: { type: Boolean }, process: { state: true },
  }
  static override styles = [...super.styles, tools, styles]
  declare authored?: Settings
  declare preview: boolean
  /** Music hosts the Input processor here alongside its internal matrix. */
  declare processing: boolean
  declare private process: ProcessView | 'Matrix'
  declare private lane: SceneLane
  declare private view: View
  private readonly simulation = simulationSources(this)
  private unwatch: (() => void) | undefined
  private watchesPictures = false
  private pictureLane: SceneLane = pictureSensors[0].level
  private signalLane: SceneLane = 4

  constructor() {
    super()
    this.lane = 4
    this.view = 'Signals'
    this.process = 'Matrix'
    this.compactSliders = true
    new VisibleMeter(this, 100, () => this.simulation() && !!this.chain && !this.paused && !this.preview,
      () => {
        const pictures = isPictureLane(this.lane)
        if (this.unwatch && this.watchesPictures === pictures) return
        this.unwatch?.()
        this.watchesPictures = pictures
        this.unwatch = this.chain?.watchScene(pictures)
      },
      () => { this.unwatch?.(); this.unwatch = undefined })
  }
  protected override get base() { return this.authored ?? super.base }
  protected override get editName() {
    return this.view === 'Contacts' ? 'Impact preset' : this.view === 'Water pickup' ? 'Water pickup preset' : appTitles.sensor
  }
  protected override get previewOnly() { return this.preview }
  protected override willUpdate(changes: PropertyValues<this>) {
    super.willUpdate(changes)
    if (!this.simulation()) {
      this.view = 'Matrix'
      return
    }
    if (changes.has('owner') || !this.hasUpdated) {
      const { targets: links, glue } = consumers(this.base, true)
      // Open a saved color connection on its own page. Preserve the lead
      // detector of existing scenes when none of the connections use color.
      const color = links.find(key => isPictureLane(this.base.chainLanes[key] ?? 0))
      const picture = color ? this.base.chainLanes[color] : glue.find(g => isPictureLane(g.lane))?.lane
      const physical = links.filter(key => !isPictureLane(this.base.chainLanes[key] ?? 0))
      const sound = physical.filter(key => key.startsWith('audio'))
      const routed = sound.find(key => isTrigger(this.base.chainLanes[key] ?? 0)) ?? sound[0] ?? physical[0]
      this.signalLane = (routed && this.base.chainLanes[routed] || 4) as SceneLane
      this.pictureLane = (picture ?? pictureSensors[0].level) as SceneLane
      this.lane = picture ? this.pictureLane : this.signalLane
      if (isPictureLane(this.lane)) this.view = 'Synesthesia'
      else if (this.view === 'Synesthesia') this.view = 'Signals'
    }
  }

  private selectView(view: View) {
    if (isPictureLane(this.lane)) this.pictureLane = this.lane
    else this.signalLane = this.lane
    this.view = view
    if (view === 'Matrix') return
    this.lane = view === 'Synesthesia' ? this.pictureLane : this.signalLane
  }
  async reveal(field: Field) {
    if (this.processing && !this.simulation() && field.startsWith('chain')) {
      this.process = field.startsWith('chainEq') ? 'Input EQ' : field.startsWith('chainComp') ? 'Compressor' : 'Detector'
      await this.updateComplete
      const view = this.renderRoot.querySelector<InputProcessing>('input-processing')
      await view?.updateComplete
      return view ? revealEffect(view, field) : false
    }
    if (!this.simulation() || !(sensorKeys as readonly string[]).includes(field)) return false
    await this.updateComplete
    this.selectView(field.startsWith('picture') ? 'Synesthesia' : field.startsWith('scene') ? 'Signals'
      : (contactKeys as readonly string[]).includes(field) ? 'Contacts' : 'Water pickup')
    await this.updateComplete
    return revealSetting(this, field)
  }
  async openPicture(lane: number | null) {
    await this.updateComplete
    if (!this.simulation()) return this.openTarget()
    this.selectView('Synesthesia')
    if (lane !== null && isPictureLane(lane)) this.lane = lane as SceneLane
    await this.updateComplete
    this.scrollIntoView({ block: 'start' })
    this.renderRoot.querySelector<HTMLElement>('studio-tabs')?.focus({ preventScroll: true })
  }
  async openTarget(target?: Parameter) {
    await this.updateComplete
    this.selectView('Matrix')
    this.process = 'Matrix'
    await this.updateComplete
    if (target) await this.targets?.open(target)
    else {
      await this.targets?.back()
      this.renderRoot.querySelector<HTMLElement>('studio-tabs, .matrix')?.focus({ preventScroll: true })
    }
  }
  private choose(lane: SceneLane) {
    this.lane = lane
    this.view = isPictureLane(lane) ? 'Synesthesia' : 'Signals'
    emit(this,'select-signal',lane)
  }

  private get setup() { return this.view === 'Water pickup' || this.view === 'Contacts' }
  private connectionBar() {
    const picture = this.view === 'Synesthesia'
    const pickup = this.setup
    const c = this.chain
    const mode = c?.mode
    const identity = c?.identity
    const shared = consumers(this.base).names.length
    const count = shared + (shared === 1 ? ' target' : ' targets')
    const water = mode === 'Water'
    const busy = !!c?.pending || !!c?.test
    const connected = c?.mode && !water
    const label = water ? (this.settings.senseFalls ? 'Waterfall' : 'Water impacts') : c?.label || 'No input connected'
    const button = water ? 'Disconnect Water' : connected ? `Replace ${c.mode} with Water` : 'Connect Water'
    const warning = connected ? `Switching to Water disconnects ${mode} input${shared ? ' and redirects ' + count : ''}. Scene sensors stay live.` : ''
    const tip = busy ? 'Finish the test or request in Input first.' : water
      ? 'Release Water. Scene sensors and saved routes stay in place.'
      : warning || 'Use Water on the four shared input lanes. Scene sensors work separately, even while Input is disconnected.'
    return html`<header class="plate">
      <div class="brand" aria-hidden="true"><svg viewBox="0 0 52 28">
        <path d="M1 24h6l7-20 8 20 5-13 5 13 8-20 7 20h4"></path>
        <path d="M1 16h6m40 0h4M1 8h4m42 0h4"></path>
      </svg>Sens<b>0</b>R</div>
      <div class="field-name">${picture ? 'Color sidechain' : this.view === 'Matrix' ? 'Routing matrix' : pickup ? 'Water input' : 'Field monitor'}</div>
      ${picture ? html`<div class="connection"><span class="spectrum"></span>
        <strong>Scene picture</strong></div>` : html`
      <div class="connection">
        ${pickup || mode ? html`<strong role="status" data-tip=${label}>${label}</strong>` : nothing}
        ${shared && pickup ? html`<small>${mode ? count : shared + ' waiting'}</small>` : nothing}
      </div>
      ${pickup ? html`<button class="connect" ?disabled=${busy || !c} data-tip=${tip} aria-description=${tip}
        @click=${() => {
          if (!c || c.test || c.pending || identity !== c.identity || mode !== c.mode) return
          if (water) c.disconnect()
          else void c.connect('Water')
        }}>${button}</button>` : nothing}`}
    </header>
    ${pickup && (busy || connected) ? html`<div class="warning">${tip}</div>` : nothing}`
  }
  private signals() {
    return html`<h3>Level <span>Shared by scene and picture readings</span></h3>
    <div class="follow">
      ${this.dial('sceneGain', 'Scene trim')}${this.dial('sceneDepth', 'Scene depth')}
      ${this.dial('sceneAttack', 'Follower attack')}${this.dial('sceneRelease', 'Follower release')}
    </div>
    <h3 class="trigger-heading">Trigger <span>Shared by scene and picture events</span></h3>
    <div class="pulse">
      ${this.dial('sceneThreshold', 'Scene threshold')}${this.dial('sceneCooldown', 'Retrigger delay')}${this.dial('sceneDecay', 'Trigger decay')}
    </div>`
  }
  private synesthesia() {
    const { pictureHue, pictureBand } = this.settings
    return html`<h3>Sample area</h3>
      <picture-sampler .base=${this.base} .settings=${this.settings} .chain=${this.chain} .paused=${this.paused}
        @sample-hue=${(event: CustomEvent<number>) => {
          const hue = pictureSensors.find(row => row.name === 'Hue')!
          this.choose(isTrigger(this.lane) ? hue.trigger : hue.level)
          this.tune({ pictureHue: event.detail })
        }}></picture-sampler>
      ${this.slider('pictureSize')}
      <details>
        <summary>Position and hue <i class="swatch" aria-hidden="true" style="--hue:${pictureHue}deg;--band:${pictureBand}deg"></i></summary>
        <div class="sample-dials">
          ${this.sliders('pictureX','pictureY')}
          ${this.slider('pictureHue','Hue to follow')}${this.slider('pictureBand')}
        </div>
      </details>`
  }
  private waterRoute(tone: boolean) {
    const amount = tone ? 'audioWaterTone' : 'audioResponse'
    const mute = tone ? 'audioWaterMuteTone' : 'audioWaterMuteLevel'
    const label = tone ? 'Water tone' : 'Water volume'
    const value = tone ? toneAmount(this.base) : this.base.audioResponse
    const bypass = this.base[mute] >= .5
    const linked = this.base.audioWaterTone < 0
    return html`<div class="water-route">
      <div class="water-enable">
        <button type="button" data-setting=${mute} aria-label=${label + ' response'} aria-pressed=${!bypass}
          aria-description=${advice[mute]} @click=${() => this.tune({ [mute]: +!bypass })}>
          ${label} · ${bypass ? 'Off' : 'On'}
        </button>
        ${this.routing(mute)}
      </div>
      <label>Amount
        <input type="range" data-setting=${amount} min="0" max="100" step="1" .value=${String(value)}
          aria-label=${label + ' response amount'} aria-description=${advice[amount]} aria-valuetext=${value+'%'}
          @input=${(e: Event) => this.tune({
            ...(!tone && linked ? { audioWaterTone: value } : {}),
            [amount]: (e.target as HTMLInputElement).valueAsNumber,
          })}/></label>
      <output>${value}%</output>${this.routing(amount)}
    </div>`
  }
  private pickup() {
    const state = this.editor.processing
    const saved = this.base.senseFalls
    const s = this.settings
    const water = this.chain?.mode === 'Water'
    return html`<h3>Water → sound</h3>
    ${this.slider('audioWaterInput')}
    ${this.waterRoute(false)}
    <small>Map Flow level to Water signal to follow discharge. Only Falls and Field respond.</small>
    ${this.waterRoute(true)}
    ${this.slider('audioDiveInput')}
    <div class="pairs">${this.sliders('diveMuffle', 'diveCutoff')}</div>
    <small>Map Dive level to Immersion signal to use the underwater filter.</small>
    <h3>Water pickup</h3>
    <div class="line">
      <preset-picker instant compact subject="Water pickup" .bank=${appBanks.sensor} .settings=${this.base}></preset-picker>
      <button aria-label="Continuous waterfall" aria-pressed=${!!saved}
        data-tip="Switch between the saved continuous mix and impacts only. Keeps Input connected to its current source."
        @click=${() => {
          if (saved) state.water = saved
          this.tune({ senseFalls: saved ? 0 : state.water })
        }}>Continuous · ${saved ? 'On' : 'Off'}</button>
    </div>
    <small>${water ? s.senseFalls ? 'Water mix follows flow and impacts.' : 'Only impacts drive Water mix. Turn on Continuous to include flowing water.'
      : 'Connect Water to use this mix as Input. The individual scene readings already use these trims.'}</small>
    <div class="pairs">${this.sliders('senseFalls', 'senseContacts', 'senseReflections', ...sensors)}</div>
    ${s.senseRiver && !s.riverEnabled ? html`<small>Upper river off</small>` : nothing}
    <small>Reflection paths follow Area acoustics in Mixer.</small>`
  }
  private contacts() {
    const s = this.settings
    const scope = consumers(this.base).names
    return html`<small>Set which impacts the pickup hears and where it listens.</small>
      <preset-picker instant compact subject="Impact" .bank=${extraBanks.sensor[0]} .settings=${this.base}></preset-picker>
      <small data-tip=${scope.length ? scope.join(', ') : nothing}>Presets also set Input timing, ADSR and depth${scope.length ? ' for ' + scope.length + (scope.length === 1 ? ' target' : ' targets') : ''}.</small>
      <div class="pairs">${this.sliders(...contactKeys)}</div>
      ${!s.senseRadius ? html`<small>Whole scene · X and Z idle at zero radius.</small>` : nothing}`
  }

  private matrix() {
    const initial = this.simulation() ? this.lane : this.chain?.mode ? 0 : drumLanes[0].id
    return html`<section class="matrix" tabindex=${this.simulation() ? nothing : '-1'}>
      <input-targets matrix .initial=${initial} .version=${this.version}
        @select-signal=${(e:CustomEvent<number>) => {
          if (sensorIndex(e.detail) >= 0) this.lane = e.detail as SceneLane
        }}
        .base=${this.base} .settings=${this.settings} .chain=${this.chain} .paused=${this.paused} .playing=${this.playing}></input-targets>
    </section>`
  }
  private links() {
    const water = this.setup && this.chain?.mode === 'Water'
    const scene = consumers(this.base, true)
    const common = water ? consumers(this.base) : undefined
    const glue = [...scene.glue, ...common?.glue ?? []].filter(g => !isPictureLane(this.lane) || isPictureLane(g.lane))
    return html`<section class="links">
      ${this.view === 'Water pickup' ? html`<environmental-meter></environmental-meter>` : nothing}
      ${water ? html`<pickup-meter .chain=${this.chain} .adsr=${!!this.settings.chainAdsr} .paused=${this.paused}></pickup-meter>
        <small>Input depth · ${this.settings.chainDepth}%</small>` : nothing}
      ${scene.targets.length && !this.settings.sceneDepth ? html`<small>Scene depth zero · ${scene.targets.length} targets</small>` : nothing}
      <input-targets matrix .origin=${this.setup ? undefined : this.lane} .version=${this.version}
        .inputOnly=${this.setup} .savedOnly=${this.setup && !water}
        .base=${this.base} .settings=${this.settings} .chain=${this.chain} .paused=${this.paused} .playing=${this.playing}></input-targets>
      ${glue.map(g => html`<small>${g.name} · ${signalName(g.lane, this.chain?.mode)}</small>`)}
        ${this.view === 'Synesthesia' ? nothing : html`<music-response sensor .base=${this.base} .mode=${this.chain?.mode} .state=${this.editor.response}></music-response>`}
    </section>`
  }
  protected override render() {
    if (!this.simulation()) return html`<article>
      ${this.connectionBar()}
      ${!this.processing ? keyed(this.editor, this.matrix()) : html`
        <studio-tabs balanced label="Input sections" .tabs=${processingTabs} .selected=${this.process}
          @change-view=${(e: CustomEvent<ProcessView | 'Matrix'>) => this.process = e.detail}>
          ${keyed(this.editor, this.process === 'Matrix' ? this.matrix() : html`
            <input-processing .version=${this.version} .view=${this.process} .chain=${this.chain}
              .base=${this.base} .settings=${this.settings} .state=${this.editor.processing} .pins=${this.pins}></input-processing>`)}
        </studio-tabs>`}
      ${this.history(appTitles.sensor)}
    </article>`
    return html`<article>
      ${this.connectionBar()}
      <studio-tabs label="${appTitles.sensor} controls" .tabs=${tabs} .selected=${this.view}
        @change-view=${(e: CustomEvent<View>) => this.selectView(e.detail)}>
        ${this.view === 'Matrix' ? keyed(this.editor, this.matrix()) : html`
        ${this.setup ? nothing : html`<sensor-screen .editor=${this.editor} .base=${this.base} .chain=${this.chain} .settings=${this.settings}
          .mask=${sceneMask(this.base)} .lane=${this.lane} .paused=${this.paused}
          @sense=${(e: CustomEvent<SceneLane>) => this.choose(e.detail)}></sensor-screen>`}
        <div class="surface" ?data-setup=${this.setup} ?data-picture=${this.view === 'Synesthesia'}>
          ${this.view === 'Signals' ? nothing : html`<div class="deck">
            ${keyed(this.editor, this.view === 'Synesthesia' ? this.synesthesia()
              : this.view === 'Water pickup' ? this.pickup() : this.contacts())}</div>`}
          ${keyed(this.editor, this.links())}
          ${this.setup ? nothing : html`<div class="deck timing">
            <details><summary>Level and trigger settings</summary>
              <div class="timing-controls">${keyed(this.editor, this.signals())}</div>
            </details>
          </div>`}
        </div>`}
      </studio-tabs>
      ${this.history(appTitles.sensor)}
    </article>`
  }
}
customElements.define('sensor-studio', SensorStudio)
