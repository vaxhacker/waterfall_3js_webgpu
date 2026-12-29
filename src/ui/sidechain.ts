import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { html, nothing, type PropertyValues } from 'lit'
import { keyed } from 'lit/directives/keyed.js'
import type { Sidechain } from '@waterfallsim/studio/scene/sidechain'
import { inputDeviceKeys } from '@waterfallsim/studio/scene/sidechain-design'
import type { Field } from '@waterfallsim/studio/ui/fields'
import { RouteEditor } from '@waterfallsim/studio/ui/route-editor'
import { PinController } from '@waterfallsim/studio/ui/pins'
import type { InputProcessing } from '@waterfallsim/studio/ui/input-processing'
import { SourceSelection, type InputSourcePicker } from '@waterfallsim/studio/ui/input-source'
import type { Equalizer } from '@waterfallsim/studio/ui/equalizer'
import { overtaken } from '@waterfallsim/studio/ui/jump-line'
import { revealSetting } from '@waterfallsim/studio/ui/reveal'
import '@waterfallsim/studio/ui/input-meter'
import '@waterfallsim/studio/ui/input-processing'
import '@waterfallsim/studio/ui/studio-tabs'
import tools from './styles/input-tools.css'
import styles from './styles/sidechain.css'

const tabs = [
  { id: 'Source', help: 'Connect or silently test a local audio source.' },
  { id: 'Input chain', help: 'Equalize the input, then compress external audio peaks.' },
] as const
type View = (typeof tabs)[number]['id']
export class SideChain extends RouteEditor {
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
    // A silent test drives both the source meters and the EQ graph. The
    // stop button stays in the header while the user adjusts the chain.
    this.view = view
  }
  async reveal(field: Field | null) {
    if (!field) {
      this.navigate('Source')
      await this.updateComplete
      this.picker?.focusSource()
      return true
    }
    if (!inputDeviceKeys.includes(field)) return false
    this.navigate('Input chain')
    this.requestUpdate()
    await this.updateComplete
    const panel = this.renderRoot.querySelector<InputProcessing>('input-processing')
    if (!panel) return false
    panel.requestUpdate()
    await panel.updateComplete
    const eq = panel.shadowRoot?.querySelector<Equalizer>('eq-studio')
    if (eq && field.startsWith('chainEq')) { await eq.updateComplete; eq.selectBand(field) }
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
    const title = c.mode === 'Water' ? 'Water' : c.label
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
        : c.mode && c.mode !== 'Water' ? html`<button id="test" @click=${(e: Event) => {
          this.returnFocus = e.currentTarget as HTMLElement
          c.testActive()
        }}>Test input</button>` : nothing}
      ${c.mode ? html`<button aria-label="Disconnect input" aria-description="Release the live source. Keep settings and routes. Resume playback separately in Mixer."
        @click=${() => { c.disconnect(); this.navigate('Source'); void this.updateComplete.then(() => this.picker?.focusSource()) }}>Disconnect</button>` : nothing}
    </div>
    <div role="status" class="status">${status || c.error}${c.error && c.mode ? ' Current source retained.' : ''}</div>
    ${this.paused && (c.mode || c.test) ? html`<small role="status" data-input-paused>Scene paused · live controls held. Resume or press Space from the scene.</small>` : nothing}`
  }
  private inputs(c: Sidechain) {
    return html`<section>
      <input-source ?hidden=${!!c.test} .chain=${c} .base=${this.base} .version=${this.version} .selection=${this.selection}
        .playing=${this.playing}
        @click=${(e: Event) => {
          const target = e.composedPath()[0]
          if (target instanceof HTMLButtonElement) this.returnFocus = target
        }}></input-source>
      ${c.test ? html`<div class="line">
        ${c.candidate ? html`<button class="primary" @click=${() => {
          c.useCandidate()
          void this.updateComplete.then(() => this.renderRoot.querySelector<HTMLButtonElement>('#test')?.focus())
        }}>Use this source</button>` : nothing}
      </div>
      <small>Silent test. Press Escape to stop. ${c.candidate && c.mode ? 'Use this source replaces the live input.' : ''}</small>` : nothing}
    </section>
    <small>External audio stays out of speakers and recordings. Disconnect keeps saved settings.</small>`
  }
  private content(c: Sidechain) {
    if (this.view === 'Source') return this.inputs(c)
    return html`<input-processing .version=${this.version} .chain=${c} .base=${this.base}
      .settings=${this.settings} .pins=${this.pins}></input-processing>`
  }
  protected override render() {
    const c = this.preview ?? this.chain
    if (!c) return nothing
    return html`<div class="live">
      ${this.header(c)}
      <input-meter .passive=${this.previewOnly} .folded=${this.parentElement?.hasAttribute('folded')}
        .chain=${c} .settings=${this.settings} .session=${c.identity}></input-meter>
    </div>
    <studio-tabs scrollable label="Input sections" .tabs=${tabs} .selected=${this.view}
      @change-view=${(e: CustomEvent<View>) => this.navigate(e.detail)}>
      <div class="stack">${keyed(this.editor, this.content(c))}</div>
    </studio-tabs>
    ${this.history(appTitles.input)}`
  }
}
customElements.define('side-chain', SideChain)
