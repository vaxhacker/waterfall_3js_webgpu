import { html, nothing, type PropertyValues } from 'lit'
import { keyed } from 'lit/directives/keyed.js'
import type { Sidechain } from '../sim/sidechain'
import type { Parameter, Settings } from '../sim/settings'
import { emit, SettingsPanel, type Field } from './fields'
import { settingLabel } from './catalog'
import { PinController } from './pins'
import { InputHistory } from './input-history'
import { consumers } from './input-routing'
import { ProcessState, type InputProcessing, type ProcessView } from './input-processing'
import { SourceSelection, type InputSourcePicker } from './input-source'
import { ResponseState } from './music-response'
import type { InputTargets } from './input-targets'
import type { Equalizer } from './equalizer'
import { revealSetting } from './reveal'
import './input-meter'
import './input-targets'
import './studio-tabs'
import tools from './styles/input-tools.css'
import styles from './styles/sidechain.css'

const tabs = [
  { id: 'Source', help: 'Connect and test one local input. Add or edit individual targets.' },
  { id: 'Response', help: 'Review detector presets, grouped targets and optional picture changes.' },
  { id: 'Detector', help: 'Shape sensitivity, detector cuts, threshold and the ADSR envelope.' },
  { id: 'Input EQ', help: 'Equalize the detector signal independently of playback.' },
  { id: 'Compressor', help: 'Tame external input peaks before the detector filters.' },
  { id: 'Scene', help: 'Edit independent followers, water pickup and contact sensitivity.' },
] as const
type View = ProcessView | 'Source' | 'Response'
export type InputDestination = Field | { target: Parameter } | null
type Edit = { name: string; patch: Partial<Settings> }

function editorState() {
  return { history: new InputHistory(), processing: new ProcessState(), response: new ResponseState() }
}

export class SideChain extends SettingsPanel {
  static override properties = {
    paused: { type: Boolean }, playing: { type: Boolean }, owner: { attribute: false },
    view: { state: true }, detail: { state: true }, version: { state: true },
  }
  static override styles = [...super.styles, tools, styles]
  declare paused: boolean
  declare playing: boolean
  declare owner?: object
  declare view: View
  declare private detail: boolean
  declare private version: number
  private chain?: Sidechain
  private readonly selection = new SourceSelection()
  private readonly editors = new WeakMap<object, ReturnType<typeof editorState>>()
  private editor = editorState()
  private applying = false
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
    this.version = 0
    new PinController(this)
    this.addEventListener('keydown', this.keys)
    this.addEventListener('pointerdown', () => this.editor.history.begin(), true)
    this.addEventListener('input-edit', event => {
      const { name, patch } = (event as CustomEvent<Edit>).detail
      this.editor.history.remember(name, this.base, patch)
      this.write(patch)
    })
    this.addEventListener('tune', event => {
      if (this.applying || !this.chain) return
      const patch = (event as CustomEvent<Partial<Settings>>).detail
      const keys = Object.keys(patch)
      const label = keys.length === 1 ? settingLabel(keys[0] as Field) : this.view
      this.editor.history.remember(label, this.base, patch)
      this.requestUpdate()
    })
  }
  private get base() { return this.chain?.base?.() ?? this.settings }
  private get picker() { return this.renderRoot.querySelector<InputSourcePicker>('input-source') }
  private get targets() { return this.renderRoot.querySelector<InputTargets>('input-targets') }
  private get scroller() { return this.renderRoot.querySelector('studio-tabs')?.shadowRoot?.querySelector('#view') }
  private release = () => this.editor.history.end()
  private refresh = () => {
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
  private connection = () => {
    if (this.chain?.mode) this.selection.mode = this.chain.mode
    this.selection.device = this.chain?.device ?? ''
    this.refresh()
  }
  override connectedCallback() {
    super.connectedCallback()
    emit(this, 'get-chain', (c: Sidechain) => { this.chain = c })
    this.chain?.addEventListener('devices', this.refresh)
    this.chain?.addEventListener('status', this.connection)
    this.chain?.addEventListener('request', this.refresh)
    window.addEventListener('pointerup', this.release, true)
    window.addEventListener('pointercancel', this.release, true)
    window.addEventListener('blur', this.release)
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
    this.chain?.removeEventListener('status', this.connection)
    this.chain?.removeEventListener('request', this.refresh)
    this.stopPreview()
    this.release()
    window.removeEventListener('pointerup', this.release, true)
    window.removeEventListener('pointercancel', this.release, true)
    window.removeEventListener('blur', this.release)
    super.disconnectedCallback()
  }
  protected override willUpdate(changes: PropertyValues<this>) {
    if (changes.has('owner')) {
      const owner = this.owner ?? this
      this.editor = this.editors.get(owner) ?? editorState()
      this.editors.set(owner, this.editor)
      this.detail = false
      this.stopPreview()
    }
  }
  private write(patch: Partial<Settings>) {
    if (!Object.keys(patch).length) return
    this.applying = true
    try { this.tune(patch) } finally { this.applying = false }
    this.requestUpdate()
  }
  private restore(redo: boolean) {
    const patch = this.editor.history.restore(this.base, redo)
    if (patch) this.write(patch)
    this.requestUpdate()
  }
  private keys = (e: KeyboardEvent) => {
    const target = e.composedPath()[0]
    if (target instanceof HTMLInputElement && target.type !== 'range') return
    if (target instanceof HTMLSelectElement && target.matches(':open')) return
    if (e.key === 'Escape') {
      if (this.chain?.test || this.chain?.pending) this.cancel()
      else if (this.targets?.editing) void this.targets.back()
      else return
    } else if ((e.ctrlKey || e.metaKey) && /^(z|y)$/i.test(e.key)) this.restore(e.shiftKey || e.key.toLowerCase() === 'y')
    else if (e.key.startsWith('Arrow') || e.key === 'Home' || e.key === 'End') {
      e.stopPropagation()
      return
    } else return
    e.stopPropagation()
    e.preventDefault()
  }
  private navigate(view: View) {
    if (this.view === view) return
    this.view = view
    this.detail = false
    this.stopPreview()
  }
  async reveal(field: InputDestination) {
    if (!field || typeof field === 'object') {
      this.navigate('Source')
      if (this.detail && !field) await this.targets?.back()
      await this.updateComplete
      if (field) await this.targets?.open(field.target)
      else this.picker?.focusSource()
      return
    }
    const view: View = field.startsWith('chainEq') ? 'Input EQ' : field.startsWith('chainComp') ? 'Compressor'
      : field.startsWith('chain') ? 'Detector' : 'Scene'
    if (view === 'Scene') {
      this.editor.processing.sensor = field.startsWith('scene') ? 'Followers and triggers'
        : /sense(Drops|Stone|Splash|Objects|Rain|Radius|X|Z)/.test(field) ? 'Contacts' : 'Water pickup'
    }
    this.navigate(view)
    this.requestUpdate()
    await this.updateComplete
    const panel = this.renderRoot.querySelector<InputProcessing>('input-processing')
    if (!panel) return
    panel.requestUpdate()
    await panel.updateComplete
    const eq = panel.shadowRoot?.querySelector<Equalizer>('eq-studio')
    if (eq) { await eq.updateComplete; eq.selectBand(field) }
    if (!await revealSetting(panel, field)) this.renderRoot.querySelector('studio-tabs')?.shadowRoot?.querySelector<HTMLButtonElement>('[aria-selected=true]')?.focus()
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
          : c.mode === 'Water' ? 'Simulation energy' : test ? 'Test only · no live connection' : 'Use sound or scene activity to move controls.'}</small>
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
    ${this.paused && (c.mode || c.test) ? html`<small role="status" data-input-paused>Scene paused · live controls held. Resume or press Space from the scene.</small>` : nothing}`
  }
  private inputs(c: Sidechain) {
    const s = this.settings
    const mode = c.testing ?? c.mode
    const water = mode === 'Water'
    const { targets, glue } = consumers(this.base)
    return html`<section ?hidden=${this.detail}>
      <input-source ?hidden=${!!c.test} .chain=${c} .base=${this.base} .version=${this.version} .selection=${this.selection}
        .playing=${this.playing} @input-water=${() => this.reveal('senseFalls')}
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
      ${mode && !c.test ? html`<small>${water ? s.senseFalls ? 'Crest, Impact and Spray include continuous flow.' : 'Only Combined and Impact respond to contacts.'
        : 'Bass below 190 Hz · Midrange · Treble above 2.4 kHz. Detector settings affect all bands.'}</small>` : nothing}
    </section>
    <section id="targets">
      ${!this.detail && targets.length && !s.chainDepth ? html`<div class="line"><span>Depth zero · ${targets.length} input targets</span>
        <button class="link" @click=${() => this.reveal('chainDepth')}>Adjust shared depth ↗</button></div>` : nothing}
      <input-targets .version=${this.version} .base=${this.base} .settings=${s} .chain=${c} .paused=${this.paused} .playing=${this.playing}
        @target-page=${(e: CustomEvent<boolean>) => { this.detail = e.detail }}></input-targets>
      ${glue.map(g => html`<button class="link" @click=${() => emit(this, 'open-mixer', g.key)}>${g.name} · ${c.mode ? 'Input key' : 'Waiting for input'} ↗</button>`)}
    </section>
    ${!this.detail ? html`<section class="foot">
      <small>External audio stays out of speakers and recordings. Disconnect keeps saved routes.</small>
      <button class="link" aria-description="Open the generated audio mixer. External audio stays silent." @click=${() => emit(this, 'open-mixer', null)}>Mixer · ${this.playing ? 'Playback on' : 'Playback off'} ↗</button>
    </section>` : nothing}`
  }
  private content(c: Sidechain) {
    if (this.view === 'Source') return this.inputs(c)
    const scene = this.view === 'Scene'
    const { names } = consumers(this.base, scene)
    return html`<small class="reach">Shared ${scene ? 'scene' : 'input'} settings · ${names.length ? names.join(', ') : 'No linked targets or Glue keys'}</small>
      ${this.view === 'Response'
        ? html`<music-response .base=${this.base} .mode=${c.mode} .state=${this.editor.response}></music-response>`
        : html`<input-processing .version=${this.version} .view=${this.view} .chain=${c} .base=${this.base} .settings=${this.settings}
          .state=${this.editor.processing} .pins=${this.pins}
          @input-response=${(e: CustomEvent<string>) => {
            this.editor.response.choose(e.detail)
            this.navigate('Response')
          }}></input-processing>`}`
  }
  protected override render() {
    const c = this.chain
    if (!c) return nothing
    const h = this.editor.history
    return html`<div class="live">
      ${this.header(c)}
      <input-meter .folded=${this.parentElement?.hasAttribute('folded')} .chain=${c} .settings=${this.settings} .session=${c.identity} .paused=${this.paused}
        .bands=${this.view === 'Source' && !this.detail} .compression=${this.view === 'Compressor'}></input-meter>
    </div>
    <studio-tabs scrollable label="Input sections" .tabs=${tabs} .selected=${this.view}
      @change-view=${(e: CustomEvent<View>) => this.navigate(e.detail)}>
      <div class="stack">${keyed(this.editor, this.content(c))}</div>
    </studio-tabs>
    <div class="history">
      <button aria-description="Undo the last Input edit on this side. Keep the connection and later changes." aria-label=${'Undo' + (h.undo ? ' ' + h.undo : '')} ?disabled=${!h.undo} @click=${() => this.restore(false)}>Undo</button>
      <button aria-description="Restore an undone Input edit on this side." aria-label=${'Redo' + (h.redo ? ' ' + h.redo : '')} ?disabled=${!h.redo} @click=${() => this.restore(true)}>Redo</button>
      <small role="status">${h.notice || (h.undo ? 'Last edit · ' + h.undo : 'Source stays local · settings save with the scene')}</small>
    </div>`
  }
}
customElements.define('side-chain', SideChain)
