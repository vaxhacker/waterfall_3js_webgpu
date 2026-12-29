import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { html, nothing, type PropertyValues } from 'lit'
import { keyed } from 'lit/directives/keyed.js'
import type { Sidechain } from '@waterfallsim/studio/scene/sidechain'
import type { Parameter } from '@waterfallsim/studio/scene/settings'
import { appLinks, emit } from '@waterfallsim/studio/ui/events'
import type { Field } from '@waterfallsim/studio/ui/fields'
import { RouteEditor } from '@waterfallsim/studio/ui/route-editor'
import { PinController } from '@waterfallsim/studio/ui/pins'
import { consumers, simulationSources } from '@waterfallsim/studio/ui/input-routing'
import type { InputProcessing, ProcessView } from '@waterfallsim/studio/ui/input-processing'
import { SourceSelection, type InputSourcePicker } from '@waterfallsim/studio/ui/input-source'
import type { Equalizer } from '@waterfallsim/studio/ui/equalizer'
import { overtaken } from '@waterfallsim/studio/ui/jump-line'
import { revealSetting } from '@waterfallsim/studio/ui/reveal'
import '@waterfallsim/studio/ui/input-meter'
import '@waterfallsim/studio/ui/studio-tabs'
import tools from './styles/input-tools.css'
import styles from './styles/sidechain.css'

const tabs = [
  { id: 'Source', help: 'Connect and test one local input. Map it to a dial in any app.' },
  { id: 'Response', help: 'Review detector presets, grouped targets and optional picture changes.' },
  { id: 'Detector', help: 'Shape sensitivity, detector cuts, threshold and the ADSR envelope.' },
  { id: 'Input EQ', help: 'Equalize the detector signal independently of playback.' },
  { id: 'Compressor', help: 'Tame external input peaks before the detector filters.' },
] as const
const audioTabs = tabs.map(tab => tab.id === 'Response'
  ? { ...tab, help: 'Review and apply detector presets. Existing connections stay in place.' } : tab)
type View = ProcessView | 'Source' | 'Response'
export type InputDestination = Field | { target: Parameter } | null
export class SideChain extends RouteEditor {
  private readonly allowAppLinks = appLinks(this)
  private readonly simulation = simulationSources(this)
  static override properties = { view: { state: true }, preview: { attribute: false } }
  static override styles = [...super.styles, tools, styles]
  declare view: View
  /** The Apps menu observes an input. Only the editor owns the test or request. */
  declare preview?: Sidechain
  protected override get previewOnly() { return !!this.preview }
  private readonly selection = new SourceSelection()
  protected override get editName() { return this.view }
  private readonly folded = new MutationObserver(() => {
    if (this.parentElement?.hasAttribute('folded')) this.stopPreview()
    this.requestUpdate()
  })
  private returnFocus: HTMLElement | undefined
  private trackScroll = 0
  private focusSession: unknown

  constructor() {
    super()
    this.view = 'Source'
    new PinController(this)
  }
  protected override escape() {
    if (!this.chain?.test && !this.chain?.pending) return false
    this.cancel()
    return true
  }
  private get picker() { return this.renderRoot.querySelector<InputSourcePicker>('input-source') }
  private get scroller() { return this.renderRoot.querySelector('studio-tabs')?.shadowRoot?.querySelector('#view') }
  protected override refresh = () => {
    const c = this.chain
    if (this.selection.device && c && (c.inputs.length || c.deviceMessage) && !c.inputs.some(item => item.id === this.selection.device))
      this.selection.device = ''
    this.version++
    const session = c?.test ?? c?.pending
    if (session && session !== this.focusSession) void this.updateComplete.then(() => {
      if (this.focusSession === session) this.renderRoot.querySelector<HTMLButtonElement>('#stop')?.focus({ preventScroll: true })
    })
    this.focusSession = session
  }
  private syncSource(chain?: Sidechain) {
    if (chain?.mode && chain.mode !== 'Water') this.selection.mode = chain.mode
    if (chain?.mode === 'Mic') this.selection.device = chain.device ?? ''
  }
  protected override connection = () => {
    this.syncSource(this.chain)
    this.refresh()
  }
  override connectedCallback() {
    super.connectedCallback()
    if (this.preview) return this.syncSource(this.preview)
    this.chain?.addEventListener('devices', this.refresh)
    if (this.parentElement) this.folded.observe(this.parentElement, { attributes: true, attributeFilter: ['folded'] })
    this.connection()
    void this.updateComplete.then(() => this.scroller?.scrollTo(0, this.trackScroll))
  }
  private stopPreview() {
    const c = this.chain
    if (c?.test || c?.pending) c.cancel()
    c?.releaseMeter()
  }
  override disconnectedCallback() {
    this.trackScroll = this.scroller?.scrollTop ?? 0
    this.folded.disconnect()
    this.chain?.removeEventListener('devices', this.refresh)
    this.stopPreview()
    super.disconnectedCallback()
  }
  protected override willUpdate(changes: PropertyValues<this>) {
    super.willUpdate(changes)
    if (changes.has('owner')) this.stopPreview()
  }
  private navigate(view: View) {
    if (this.view === view) return
    this.view = view
    this.stopPreview()
  }
  async reveal(field: InputDestination) {
    if (!field || typeof field === 'object') {
      this.navigate('Source')
      await this.updateComplete
      if (field) emit(this, 'open-input', field)
      else this.picker?.focusSource()
      return true
    }
    const view: View = field.startsWith('chainEq') ? 'Input EQ' : field.startsWith('chainComp') ? 'Compressor'
      : 'Detector'
    this.navigate(view)
    this.requestUpdate()
    await this.updateComplete
    const panel = this.renderRoot.querySelector<InputProcessing>('input-processing')
    if (!panel) return false
    panel.requestUpdate()
    await panel.updateComplete
    const eq = panel.shadowRoot?.querySelector<Equalizer>('eq-studio')
    if (eq) { await eq.updateComplete; eq.selectBand(field) }
    const found = await revealSetting(panel, field)
    if (found) return found
    const gate = eq?.gate(field)
    if (gate && await revealSetting(panel, gate.focus)) return gate.hint
    if (!overtaken(this))
      this.renderRoot.querySelector('studio-tabs')?.shadowRoot?.querySelector<HTMLButtonElement>('[aria-selected=true]')?.focus()
    return false
  }
  private cancel() {
    this.chain?.cancel()
    void this.updateComplete.then(() => {
      if (this.returnFocus?.isConnected) this.returnFocus.focus()
      else if (this.chain?.mode) this.renderRoot.querySelector<HTMLButtonElement>('#test')?.focus()
      else this.picker?.focusSource()
      this.returnFocus = undefined
    })
  }
  private header(c: Sidechain) {
    const test = c.testing
    const title = c.mode === 'Water' ? (this.base.senseFalls ? 'Waterfall' : 'Water impacts') : c.label
    const testing = test === 'Example' ? 'Example signal' : 'Testing · ' + c.testLabel
    const status = c.pending ? c.pending === 'Tab' ? 'Choose a playing tab and Share tab audio.' : c.pending === 'Mic'
      ? 'Waiting for microphone permission.' : 'Opening input…'
      : test && c.mode ? testing : ''
    return html`<div class="toolbar">
      <div class="identity">
        <b role="status">${title || (test ? testing : 'No input connected')}</b>
        <small>${c.mode === 'File' ? 'Looping silently on this device' : c.mode === 'Tab' ? 'Playing in original tab · analysis here'
          : c.mode === 'Mic' ? 'Mic active · playback muted' : c.mode === 'Mix' ? 'Before Master Glue'
          : c.mode === 'Water' ? 'Simulation energy' : test ? 'Test only · no live connection' : 'File · Tab · Mic · Mixer output'}</small>
      </div>
      ${c.suspended ? html`<button @click=${() => c.resume()}>Resume input</button>` : nothing}
      ${c.pending || test ? html`<button id="stop" @click=${this.cancel}>${test ? 'Stop test' : 'Cancel request'}</button>`
        : c.mode ? html`<button id="test" @click=${(e: Event) => {
          this.returnFocus = e.currentTarget as HTMLElement
          c.testActive()
        }}>Test input</button>` : nothing}
      ${c.mode ? html`<button aria-label="Disconnect input" aria-description="Release the live source. Keep settings and routes. Resume playback separately in Mixer."
        @click=${() => { c.disconnect(); this.navigate('Source'); void this.updateComplete.then(() => this.picker?.focusSource()) }}>Disconnect</button>` : nothing}
    </div>
    <div role="status" class="status">${status || c.error}${c.error && c.mode ? ' Current source retained.' : ''}</div>
    ${this.paused && (c.mode || c.test) ? html`<small role="status" data-input-paused>${this.simulation()
      ? 'Scene paused · live controls held. Resume or press Space from the scene.'
      : 'Playback paused · live controls held.'}</small>` : nothing}`
  }
  private inputs(c: Sidechain) {
    const s = this.settings
    const mode = c.testing ?? c.mode
    const water = c.mode === 'Water'
    const { targets, glue } = consumers(this.base)
    return html`<section>
      <input-source ?hidden=${!!c.test} .chain=${c} .base=${this.base} .version=${this.version} .selection=${this.selection}
        .playing=${this.playing}
        @click=${(e: Event) => {
          const target = e.composedPath()[0]
          if (target instanceof HTMLButtonElement) this.returnFocus = target
        }}></input-source>
      ${c.test ? html`<div class="line">
        <button aria-pressed=${!!c.test.boost} @click=${() => {
          if (c.test) c.test.boost = c.test.boost ? 0 : 18
          this.requestUpdate()
        }}>Test boost +18 dB · ${c.test.boost ? 'On' : 'Off'}</button>
        ${c.candidate ? html`<button class="primary" @click=${() => {
          c.useCandidate()
          void this.updateComplete.then(() => this.renderRoot.querySelector<HTMLButtonElement>('#test')?.focus())
        }}>Use this source</button>` : nothing}
      </div>
      <small>Only the spray preview uses this test. Stop test or press Escape. ${c.candidate && c.mode ? 'Use this source replaces the live input.' : ''}</small>` : nothing}
      ${mode && !c.test ? html`<small>${water ? s.senseFalls ? 'Crest, Impact and Spray include continuous flow.' : 'Only Water mix and Impact respond to contacts.'
        : 'Bass below 190 Hz · Midrange · Treble above 2.4 kHz. Detector settings affect all bands.'}</small>` : nothing}
    </section>
    <section id="targets" ?hidden=${!c.mode && !targets.length && !glue.length}>
      ${!water && targets.length && !s.chainDepth ? html`<div class="line"><span>Depth zero · ${targets.length} input targets</span>
        <button class="link" @click=${() => this.reveal('chainDepth')}>Adjust shared depth ↗</button></div>` : nothing}
      ${this.preview ? nothing : html`<input-targets matrix input-only .version=${this.version}
        .base=${this.base} .settings=${this.settings} .chain=${c} .paused=${this.paused} .playing=${this.playing}></input-targets>`}
      ${water ? nothing : glue.map(g => !this.allowAppLinks() ? html`<span>${g.name} · ${c.mode ? 'Input key' : 'Waiting for input'}</span>` : html`<button class="link" @click=${() => emit(this, 'open-mixer', g.key)}>${g.name} · ${c.mode ? 'Input key' : 'Waiting for input'} ↗</button>`)}
    </section>
    <section class="foot">
      <small>External audio stays out of speakers and recordings. Disconnect keeps saved routes.</small>
      ${this.allowAppLinks() ? html`<button class="link" aria-description="Open the generated audio mixer. External audio stays silent." @click=${() => emit(this, 'open-mixer', null)}>Mixer · ${this.playing ? 'Playback on' : 'Playback off'} ↗</button>` : html`<span>Mixer · ${this.playing ? 'Playback on' : 'Playback off'}</span>`}
    </section>`
  }
  private content(c: Sidechain) {
    if (this.view === 'Source') return this.inputs(c)
    const { names } = consumers(this.base)
    return html`<small class="reach">Shared input settings · ${names.length ? names.join(', ') : 'No linked targets or Glue keys'}</small>
      ${this.view === 'Response'
        ? html`<music-response .detectorOnly=${!this.simulation()} .base=${this.base} .mode=${c.mode} .state=${this.editor.response}></music-response>`
        : html`<input-processing .version=${this.version} .view=${this.view} .chain=${c} .base=${this.base} .settings=${this.settings}
          .state=${this.editor.processing} .pins=${this.pins}></input-processing>`}`
  }
  protected override render() {
    const c = this.preview ?? this.chain
    if (!c) return nothing
    return html`<div class="live">
      ${this.header(c)}
      <input-meter .passive=${this.previewOnly} .folded=${this.parentElement?.hasAttribute('folded')}
        .chain=${c} .settings=${this.settings} .session=${c.identity} .paused=${this.paused}
        .bands=${this.view === 'Source'} .compression=${this.view === 'Compressor'}></input-meter>
    </div>
    <studio-tabs scrollable label="Input sections" .tabs=${this.simulation() ? tabs : audioTabs} .selected=${this.view}
      @change-view=${(e: CustomEvent<View>) => this.navigate(e.detail)}>
      <div class="stack">${keyed(this.editor, this.content(c))}</div>
    </studio-tabs>
    ${this.history(appTitles.input)}`
  }
}
customElements.define('side-chain', SideChain)
