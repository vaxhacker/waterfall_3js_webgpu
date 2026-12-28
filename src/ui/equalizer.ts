import { inputDispatcher } from '../controls/input-dispatcher'
import { indexedSelect } from './select-field'
import { editButtons } from './edit-buttons'
import { html, nothing, type PropertyValues } from 'lit'
import { live } from 'lit/directives/live.js'
import {
  bandFields,
  bandID,
  bands,
  eqCurve,
  eqKey,
  eqModes,
  eqPoints,
  filterChoices,
  hasGain,
  hasQ,
  outputEQDefaults,
  type EQBus,
  type EQField,
  type EQLane,
  type EQScope,
  type EQSolo,
} from '../sim/equalizer'
import { EditLinks } from '../sim/edit-links'
import type { Settings } from '../sim/settings'
import type { Sidechain } from '../sim/sidechain'
import { RackConnection } from './rack-audio'
import { VisibleMeter } from './visible-meter'
import { SettingsPanel, emit } from './fields'
import { equalizerAddress, eqScope } from './eq-address'
import { trackName, type TrackId } from '../sim/insert-design'
import { effectPower } from './device-power'
import './face-picker'
import './preset-picker'
import { plotFrequencies, type PointEdit } from './eq-plot'
import { matchesRecipe } from './preset-picker'
import eqStyle from './styles/equalizer.css'
import faceStyle from './styles/eq-face.css'

const modeHelp = [
  'Use the first curve for both channels. Keep the second curve for later.',
  'Shape the center and stereo difference independently. Select Mid or Side to edit its curve.',
  'Shape the left and right channels independently. The second curve is shared with Side.',
]
// Draw each miniature with the same coefficients and cascaded poles as the
// editor. A fixed example keeps the shapes legible even when the EQ is flat.
const exampleHz = Array.from({ length: 65 }, (_, i) => 1000 * 2 ** ((i - 32) * 3 / 32))
const filters = filterChoices.map(([label, type], index) => {
  const curve = eqCurve('audio', {
    ...outputEQDefaults, audioEqAType: index, audioEqAHz: 1000, audioEqAGain: 12, audioEqAQ: Math.SQRT1_2,
  }, exampleHz)
  const boost = hasGain(type)
  const points = curve.map((db, x) => {
    const y = boost ? 29 - db * 2 : 5 - db * 1.25
    return (x + 4) + ',' + Math.max(4, Math.min(32, y)).toFixed(1)
  }).join(' ')
  const icon = html`<svg aria-hidden="true" viewBox="0 0 72 36">
    <rect width="72" height="36" rx="4" fill="#091920"/>
    <path d="M4 18H68M20 4V32M36 4V32M52 4V32" stroke="#31525b" stroke-width="1"/>
    <polygon points=${'4,32 ' + points + ' 68,32'} fill="#77f2dd22"/>
    <polyline points=${points} fill="none" stroke="#89f9df" stroke-linejoin="round" stroke-width="2.8"/>
  </svg>`
  return { id: String(index), label, thumbnail: icon, diagram: icon }
})

// Preserve the same plot inputs across unrelated camera, meter and LFO
// updates. A modulation frame can be reused with new values.
function preview(bus: EQBus, book:ReturnType<typeof equalizerAddress>, settings: Settings, rate:number,lane:EQLane, monitor?:EQSolo) {
  const {data:s, matches} = book.snapshot(settings)
  const split = Math.round(s[eqKey(bus, 'Mode')]) !== 0
  const points = eqPoints(bus, s, lane)
  const partner = eqPoints(bus, s, lane ? 0 : 1)
  // Include exact centers, even when a narrow notch falls between samples.
  // At 48 kHz a fully wet 1007 Hz notch with Q = 16 reached only −16.7 dB on the
  // 721-point grid alone. Adding 1007 Hz took the computed response to its −120 dB
  // floor. Both lanes need those samples on the shared axis.
  const frequencies = plotFrequencies.concat([...points, ...partner].map((p) => p.hz)).sort((a, b) => a - b)
  // A pin or a search result may select the saved secondary curve while
  // linked. Preview that curve without changing the audible mode.
  const dormant = lane && !split
  const data = dormant ? { ...s, [eqKey(bus, 'Mode')]: 2 } : s
  const response = (channel: EQLane) => eqCurve(bus, data, frequencies, rate, channel, monitor)
  return {
    points,
    frequencies,
    curve: response(lane),
    other: (split || dormant) && !monitor ? response(lane ? 0 : 1) : undefined,
    matches(next: Settings, hz: number, index: EQLane, solo?: EQSolo) {
      return (
        rate === hz && lane === index && solo === monitor && matches(next)
      )
    },
  }
}

type Patch = Partial<Settings>
type History = { before: Patch; after: Patch; links: EditLinks }
const modeNames = [['Stereo'], ['Mid', 'Side'], ['Left', 'Right']] as const
const auditions = new WeakMap<EQScope, Equalizer>()

export class Equalizer extends SettingsPanel {
  static override properties = {
    authored: { attribute: false },
    scene: { attribute: false },
    linked: { type: Boolean },
    bus: {},
    track: {},
    selected: { state: true },
    lane: { state: true },
    floating: { type: Boolean, reflect: true },
    running: { type: Boolean },
    sampleRate: { type: Number },
    display: { state: true },
    pre: { state: true },
    frozen: { state: true },
    expanded: { type: Boolean, reflect: true },
  }
  declare authored?: Settings
  declare readAuthored?: (visit: object | undefined) => Settings | undefined
  declare scene?: object
  declare linked?: boolean
  declare bus: EQBus
  declare track:TrackId
  declare selected: number
  declare lane: EQLane
  declare floating?: boolean
  declare running?: boolean
  declare sampleRate?: number
  declare private display: string
  declare private pre: boolean
  declare private frozen: boolean
  declare private expanded: boolean
  static override styles = [...super.styles, faceStyle, eqStyle]
  private chain?: Sidechain
  private readonly port = new RackConnection(this)
  private view: EQScope | undefined
  private monitor: EQSolo | undefined
  private lastMode = -1
  private lastPlayingMode = -1
  private observer: IntersectionObserver | undefined
  private plot: ReturnType<typeof preview> | undefined
  private history: History[] = []
  private cursor = 0
  private changing = false
  private gesture: History | undefined
  private pointer: number | undefined

  constructor() {
    super()
    this.bus = 'audio'
    this.track = 'Master'
    this.selected = 0
    this.lane = 0
    this.display = 'waterfall'
    this.pre = this.frozen = this.expanded = false
    this.compactSliders = true
    // A crossfade can create or retire this deck's processor without
    // changing any saved dials or the rack's visit.
    new VisibleMeter(this, 120, () => this.bus === 'audio' && this.running !== false, () => {
      if (this.view !== this.currentScope()) this.requestUpdate()
    })
    this.addEventListener('tune', this.remember)
    this.addEventListener(
      'pointerdown',
      event => {
        if (this.pointer === undefined && event.isPrimary && !event.button && !event.ctrlKey) this.pointer = event.pointerId
      },
      { capture: true },
    )
    this.addEventListener('lostpointercapture', this.release)
    this.addEventListener('keydown', inputDispatcher.focused(this.keys))
  }
  override connectedCallback() {
    super.connectedCallback()
    emit(this, 'get-chain', (c: Sidechain) => {
      this.chain = c
    })
    this.chain?.addEventListener('status', this.refresh)
    window.addEventListener('pointerup', this.release, true)
    window.addEventListener('pointercancel', this.release, true)
    window.addEventListener('blur', this.stop)
    document.addEventListener('visibilitychange', this.stop)
    this.observer ??= new IntersectionObserver((entries) => {
      if (!entries.at(-1)?.isIntersecting) this.stop()
    })
    this.observer.observe(this)
  }
  override disconnectedCallback() {
    this.stop()
    this.observer?.disconnect()
    this.chain?.removeEventListener('status', this.refresh)
    window.removeEventListener('pointerup', this.release, true)
    window.removeEventListener('pointercancel', this.release, true)
    window.removeEventListener('blur', this.stop)
    document.removeEventListener('visibilitychange', this.stop)
    super.disconnectedCallback()
  }
  private refresh = () => this.requestUpdate()
  private get base() {
    // Input EQ follows the detector. A rack can be editing a different
    // bank from the picture, including while a route masks its saved gain.
    return this.authored ?? (this.bus === 'chain' ? this.chain?.base?.() : undefined) ?? this.writtenFor(this.settings)
  }
  protected override get writtenDials() { return this.base }
  protected override get sliderVisit() { return this.scene ?? this.editVisit }

  private readonly editPoints = () => eqPoints(this.bus, this.book.snapshot(this.base).data, this.lane)
  private get book(){return equalizerAddress(this.bus,this.track)}
  // Automation changes the audible split, never which curve is being edited.
  private get mode() {
    return Math.round(this.base[this.book.at('Mode')])
  }
  private get playingMode() {
    return Math.round(this.settings[this.book.at('Mode')])
  }
  private get bypass() {
    return this.settings[this.book.at('Bypass')] >= 0.5 || !this.settings[this.book.at('Mix')]
  }
  private release = (event?: PointerEvent) => {
    if (event && event.pointerId !== this.pointer) return
    this.pointer = undefined
    this.gesture = undefined
  }
  private stop = () => {
    this.release()
    this.stopMonitoring()
  }
  private stopMonitoring() {
    if (this.monitor) {
      this.monitor = undefined
      if (this.view && auditions.get(this.view) === this) {
        auditions.delete(this.view)
        this.view.monitor()
      }
      this.requestUpdate()
    }
  }
  private currentScope() {
    if (this.bus === 'chain') return this.chain?.eqScope
    return this.running === false ? undefined : eqScope(this.port.current, this.track)
  }
  private solo(band: boolean) {
    if (!this.isConnected || this.view !== this.currentScope()) {
      this.stopMonitoring()
      this.requestUpdate()
      return
    }
    const active = this.monitor && (this.monitor.band !== undefined) === band
    if (active) return this.stop()
    if (!this.view || this.bypass) return
    // The Mixer and instrument window may share this processor. Hand
    // over before retiring the previous editor so Solo never drops out.
    const previous = auditions.get(this.view)
    auditions.set(this.view, this)
    if (previous && previous !== this) previous.stopMonitoring()
    this.monitor = band ? { lane: this.lane, band: this.selected } : { lane: this.lane }
    this.view.monitor(this.monitor)
    this.requestUpdate()
  }
  protected override willUpdate(changes: PropertyValues<this>) {
    // A different scene can replace the active curve from outside this
    // editor. Do not undo the old scene into the new one.
    if (changes.has('bus') || changes.has('track') || changes.has('scene')) {
      this.stop()
      this.frozen = false
      this.lane=0
      this.history.length=0
      this.cursor=0
      this.plot=undefined
    }
    if (this.history.length && (changes.has('settings') || changes.has('authored'))) this.reconcile(true)
    const view = this.currentScope()
    const modeChanged = this.lastMode !== this.mode
    if (modeChanged) {
      this.release()
      if (this.mode === 0 && this.lastMode > 0) this.lane = 0
      this.lastMode = this.mode
    }
    if (modeChanged || this.lastPlayingMode !== this.playingMode || this.view !== view || (this.monitor && this.bypass)) {
      this.stopMonitoring()
      this.lastPlayingMode = this.playingMode
      this.view = view
      this.frozen = false
    }
    if (this.monitor?.band !== undefined && this.monitor.band !== this.selected) {
      this.monitor = { lane: this.lane, band: this.selected }
      this.view?.monitor(this.monitor)
    }
  }

  // A rack can already be on the next visit before Lit commits this face.
  private get historyBase() {
    return this.readAuthored ? this.readAuthored(this.scene) : this.base
  }

  // An edit outside this EQ may have touched an older arm. Check both
  // edges of the cursor as they surface, keeping the other direction usable.
  private reconcile(accept = false) {
    const base = this.historyBase
    if (!base) {
      this.history.length = this.cursor = 0
      this.release()
      return
    }
    const undo = this.history[this.cursor - 1]
    const redo = this.history[this.cursor]
    const matches = (entry: History, side: 'before' | 'after') =>
      entry.links.matches(base, side) && matchesRecipe(base, entry.links.include(entry[side], side))
    if (undo && !(accept ? undo.links.current(base, undo.after) : matches(undo, 'after'))) {
      this.history.splice(0, this.cursor)
      this.cursor = 0
      this.gesture = undefined
    }
    if (redo && !matches(redo, 'before')) this.history.length = this.cursor
  }

  // Record only changed base values. A moving LFO must never become a saved
  // gain after Undo. Keep one history entry for the whole pointer gesture.
  private remember = (event: Event) => {
    if (this.changing || this.linked) return
    const base = this.historyBase
    if (!base) return
    const patch = (event as CustomEvent<Patch>).detail
    const entry = this.gesture ?? { before: {}, after: {}, links: new EditLinks() }
    const changed: Patch = {}
    for (const field of Object.keys(patch) as (keyof Settings)[]) {
      if (!this.book.members.has(field) || patch[field] === base[field]) continue
      if (!(field in entry.before)) Object.assign(entry.before, { [field]: base[field] })
      Object.assign(changed, { [field]: patch[field] })
    }
    if (!Object.keys(changed).length) return
    Object.assign(entry.after, changed)
    entry.links.record(base, changed)
    if (this.gesture) return
    if (this.cursor) this.reconcile(true)
    this.history.splice(this.cursor)
    this.history.push(entry)
    if (this.history.length > 32) this.history.shift()
    this.cursor = this.history.length
    if (this.pointer !== undefined) this.gesture = entry
    this.requestUpdate()
  }
  private restore(redo: boolean) {
    if (!this.isConnected || this.linked) return
    this.reconcile()
    const entry = this.history[this.cursor - (redo ? 0 : 1)]
    if (!entry) return this.requestUpdate()
    this.stop()
    this.cursor += redo ? 1 : -1
    this.changing = true
    try {
      const side = redo ? 'after' : 'before'
      this.tune({ ...entry.links.include(entry[side], side) })
    } finally {
      this.changing = false
      this.requestUpdate()
    }
  }
  private keys = (event: KeyboardEvent) => {
    if (event.key === 'Escape' && this.monitor) this.stop()
    else {
      if (this.linked || (!event.ctrlKey && !event.metaKey)) return
      const key = event.key.toLowerCase()
      if (key !== 'z' && key !== 'y') return
      if (event.composedPath().some((node) => node instanceof HTMLInputElement && node.type !== 'range'))
        return
      this.restore(key === 'y' || event.shiftKey)
    }
    event.stopPropagation()
    event.preventDefault()
  }
  selectBand(field: string) {
    for (const lane of [0, 1] as const) {
      const index = bands.findIndex(({ id }) =>
        bandFields.some((suffix) => field === this.book.at(`${bandID(lane, id)}${suffix}`)),
      )
      if (index < 0) continue
      this.stop()
      this.selected = index
      this.lane = lane
      return
    }
  }
  /** The choice that brings back a control this shape or mode leaves out. */
  gate(field: string) {
    const { at } = this.book
    if (field === at('Width')) return { focus: at('Mode'), hint: 'Choose Mid/Side to set its width.' }
    const id = bandID(this.lane, bands[this.selected]!.id)
    if (field === at(`${id}Gain`)) return { focus: at(`${id}Type`), hint: 'This filter has no gain. Choose a bell or a shelf to set it.' }
    return field === at(`${id}Q`) ? { focus: at(`${id}Type`), hint: 'A shelf has no Q. Choose a bell, notch, band-pass or cut to set it.' } : undefined
  }
  private exchange(swap: boolean) {
    const patch: Patch = {}
    const base = this.base
    for (const { id } of bands) {
      for (const field of bandFields) {
        const a = this.book.at(`${bandID(this.lane, id)}${field}`)
        const b = this.book.at(`${bandID(this.lane ? 0 : 1, id)}${field}`)
        patch[b] = base[a]
        if (swap) patch[a] = base[b]
      }
    }
    this.stop()
    this.tune(patch)
  }
  private edit({ detail }: CustomEvent<PointEdit>) {
    const { hz, gain, q, index } = detail
    const id = bandID(this.lane, bands[index]!.id)
    const patch: Patch = { [this.book.at(`${id}On`)]: 1 }
    const frequency = this.book.at(`${id}Hz`)
    const level = this.book.at(`${id}Gain`)
    if (hz !== Math.round(this.base[frequency])) patch[frequency] = hz
    if (q !== undefined) patch[this.book.at(`${id}Q`)] = q
    else if (gain !== Math.round(this.base[level] * 10) / 10) patch[level] = gain
    this.tune(patch)
  }
  private change(field: EQField, value: number) {
    this.tune({ [this.book.at(field)]: value })
  }
  // The strip shortcut is a request for the analyzer. In a short rack
  // reveal as much of the face as fits without cutting off the spectrum.
  revealPlot() {
    const options: ScrollIntoViewOptions = { block: 'nearest', inline: 'nearest', behavior: 'instant' }
    this.renderRoot.querySelector('.analyzer')?.scrollIntoView(options)
    this.renderRoot.querySelector('eq-plot')?.scrollIntoView(options)
  }
  private async expand() {
    this.expanded = !this.expanded
    await this.updateComplete
    if (!this.isConnected) return
    this.renderRoot.querySelector('.case')?.scrollIntoView({ block: 'start' })
    this.revealPlot()
  }
  private chooseLane(index: EQLane) {
    this.stop()
    this.lane = index
  }
  private get name() {
    return this.bus==='chain'?'Input EQ':trackName(this.track)+' EQ'
  }
  private get laneName() {
    return modeNames[this.mode]![this.lane] ?? 'Side / Right'
  }
  private get playingLane() {
    return modeNames[this.playingMode]![this.lane] ?? 'Side / Right'
  }
  private toolbar() {
    const at = this.book.at
    const monitor = this.monitor?.band !== undefined ? 'band' : this.monitor ? 'lane' : 'mix'
    const presets = this.book.presets
    return html`<header>
      <div class="identity" aria-hidden="true">
        <svg viewBox="0 0 36 44" fill="none" stroke="currentColor" stroke-width="5.5">
          <path d="M17 4H24C35 4 34 21 22 21H14C4 21 5 4 17 4ZM14 21H22C35 21 30 40 19 40H11C0 40 2 21 14 21Z"/>
          <path d="M2 11H23M13 31H34" stroke-width="3"/>
        </svg>
        <div>Equalizer<span>Spectrum</span></div>
      </div>
      <div class="power">
        ${effectPower({
          settings: this.base, field: at('Bypass'), mix: at('Mix'), label: 'EQ', onBypass: () => this.stop(),
          hint: 'Compare the filtered signal with the dry signal. Turning on a zero blend restores a full blend.',
        })}
        ${this.routing(at('Bypass'),'EQ bypass')}
      </div>
      <preset-picker instant compact .scene=${this.sliderVisit} .subject=${this.name} .recipes=${presets} .settings=${this.base}
        @recipe-applied=${()=>this.chooseLane(0)}></preset-picker>
      <div class="field mode">
        <label for="mode">Mode</label>
        ${indexedSelect({ id: 'mode', setting: at('Mode'), label: 'EQ mode', hint: modeHelp[this.mode] },
          eqModes, this.mode, mode => {
            this.chooseLane(0)
            this.change('Mode', mode)
          })}
        ${this.routing(at('Mode'),'EQ mode')}
      </div>
      <div class="field listen" ?data-solo=${!!this.monitor}>
        ${this.playingMode ? html`<label><input type="checkbox" aria-label="Solo curve"
          aria-description="Isolate the edited stereo component. Escape restores the complete signal."
          .checked=${live(monitor==='lane')} ?disabled=${!this.view || this.bypass}
          @change=${()=>this.solo(false)}>Solo ${this.playingLane}</label>` : nothing}
      </div>
      ${this.linked ? nothing : html`<div class="field history">
        <div class="row">
          ${editButtons({
            subject: 'EQ edit',
            undo: this.cursor ? () => this.restore(false) : undefined,
            redo: this.cursor === this.history.length ? undefined : () => this.restore(true),
            undoHint: 'Undo the last EQ edit, drag or preset. Use Ctrl or Command Z.',
            redoHint: 'Restore an edit. Use Ctrl or Command Shift Z.',
          })}
        </div>
      </div>`}
    </header>`
  }

  private curveTools() {
    const stereo = !this.mode && !this.lane
    const other = modeNames[this.mode]![this.lane ? 0 : 1]
    const playingOther = modeNames[this.playingMode]![this.lane ? 0 : 1]
    return html`<div class="strip">
      <div class="legend">
        <span>${this.playingLane}</span>
        ${playingOther && !this.monitor ? html`<span class="other">${playingOther}</span>` : nothing}
      </div>
      ${stereo ? nothing : html`<label>Edit <span>curve</span>
        ${indexedSelect({
          label: 'Edit curve', hint: 'Edit this channel’s EQ response. The solid line follows your edits. The dashed line shows the other channel.',
        }, this.mode ? modeNames[this.mode]! : ['Stereo', 'Side / Right'], this.lane, i => this.chooseLane(i as EQLane))}
      </label>`}
      ${this.mode ? html`<label>
        <select aria-label="Curve action" aria-description="Copy or swap the two curves once. Each curve keeps its own automation."
          @change=${(e:Event)=>{
            const input=e.currentTarget as HTMLSelectElement
            if(input.value)this.exchange(input.value==='swap')
            input.value=''
          }}>
          <option value="" selected disabled>Copy or swap…</option>
          <option value="copy">Copy ${this.laneName} to ${other}</option><option value="swap">Swap curves</option>
        </select>
      </label>`:nothing}
    </div>`
  }

  private displayTools() {
    const off = this.display === 'off'
    return html`<label><span>Meter</span>
      <select aria-label="EQ traces" aria-description="Waterfall shows four seconds of sound. Newest at the top, brighter where louder."
        .value=${live(this.display)}
        @change=${(e: Event) => {
          this.display = (e.currentTarget as HTMLSelectElement).value
          this.frozen = false
        }}>
        <option value="waterfall">Waterfall</option>
        <option value="fft">Spectrum</option>
        <option value="wave">Waveform</option>
        <option value="both">Spectrum + wave</option>
        <option value="off">Off</option>
      </select>
    </label>
    <select aria-label="EQ trace position" aria-description="Watch the signal before or after filtering. This only changes the meter."
      ?disabled=${off}
      @change=${(e:Event)=>{this.pre=(e.currentTarget as HTMLSelectElement).value==='pre'; this.frozen=false}}>
      <option value="pre" .selected=${this.pre}>Before EQ</option><option value="post" .selected=${!this.pre}>After EQ</option>
    </select>
    <label><input type="checkbox" aria-label="Hold traces" aria-description="Freeze the picture while audio continues."
      ?disabled=${!this.view || off}
      .checked=${this.frozen} @change=${(e:Event)=>{this.frozen=(e.currentTarget as HTMLInputElement).checked}}>Hold</label>
    ${this.floating?html`<button type="button" aria-label=${this.expanded?'Compact EQ graph':'Expand EQ graph'}
      aria-description="Resize the response graph in this editor." @click=${()=>this.expand()}>${this.expanded?'Compact':'Expand'}</button>`:nothing}`
  }
  private currentPlot() {
    const s = this.settings
    const lane = this.lane
    const rate = this.view?.sampleRate ?? this.sampleRate ?? 48000
    if (!this.plot?.matches(s, rate, lane, this.monitor))
      this.plot = preview(this.bus, this.book, s, rate, lane, this.monitor)
    return this.plot
  }

  private response(plot: ReturnType<typeof preview>) {
    const { points, frequencies, curve, other } = plot
    return html`<div class="plot">
      <eq-plot studio ?secondary=${this.lane === 1} .points=${points} .selected=${this.selected}
        .scene=${this.sliderVisit} .lane=${this.lane} .editPoints=${this.editPoints}
        .frequencies=${frequencies} .curve=${curve} .other=${other} .sampleRate=${this.view?.sampleRate ?? this.sampleRate ?? 48000}
        .scope=${this.view} .pre=${this.pre} .frozen=${this.frozen}
        .wave=${this.display === 'both' || this.display === 'wave'}
        .fft=${this.display !== 'off' && this.display !== 'wave'}
        .waterfall=${this.display === 'waterfall'}
        .bypass=${this.bypass} .label=${this.name}
        @edit-point=${this.edit}></eq-plot>
    </div>`
  }
  protected override render() {
    const at=this.book.at
    const bus = this.bus
    const s = this.settings
    const saved = this.base
    const band = bands[this.selected]!
    const id = bandID(this.lane, band.id)
    const enabled = saved[at(`${id}On`)] >= 0.5
    const shape = Math.round(saved[at(`${id}Type`)])
    const [, type] = filterChoices[shape]!
    const dormant = this.lane && !this.playingMode
    const solo = this.monitor?.band !== undefined
    // The graph and the audio nodes both stop at 0.49 × sample rate. A stored 20
    // kHz band therefore acts at 15680 Hz at 32 kHz, and can return to 20 kHz at
    // 48 kHz with no edit.
    const limit = Math.round((this.view?.sampleRate ?? this.sampleRate ?? 48000) * 0.49)
    const clipped = s[at(`${id}Hz`)] > limit
    const status = dormant
      ? 'Second curve stored. Stereo playback only uses the first curve.'
      : this.bypass
        ? 'Dry signal · ' + (s[at('Mix')] ? 'EQ bypassed' : 'EQ mix at zero')
        : this.monitor
          ? (bus === 'chain' ? 'Detector' : 'Monitor') +
            ' solo · ' +
            this.playingLane +
            (solo ? ' · Band ' + (this.selected+1) : '') +
            ' · Esc to end'
          : !this.view
            ? bus === 'chain'
              ? 'Connect an audio input for live traces.'
              : 'Enable audio and resume for live traces.'
            : clipped
              ? 'Filter limited to ' + limit + ' Hz at this sample rate'
              : this.frozen
                ? 'Traces held · Audio continues'
                : (this.pre ? 'Before EQ' : 'After EQ') + ' · ' + this.view.sampleRate / 1000 + ' kHz'
    const index = this.selected + 1
    const gain = hasGain(type)
    const vertical = gain ? 'Gain' : 'Q'
    const field = at(`${id}${vertical}`)
    const qDial = gain && hasQ(type)
    const plot = this.currentPlot()
    return html`<article class="case" aria-label=${this.name} ?data-side=${this.lane === 1} ?data-bypass=${this.bypass}
      @select-point=${(event: CustomEvent<number>) => { this.selected = event.detail }}>
      ${this.toolbar()}
      <section class=${this.expanded ? 'expanded' : ''}>
        <div class="analyzer">
          ${this.curveTools()}
          ${this.response(plot)}
          <div class="tools">${this.displayTools()}</div>
        </div>
        <div class="selected">
          <div class="bar">
            <label class="field band">Band · Hz
              ${indexedSelect({
                label: 'EQ band', hint: 'Select one of eight filters. Use the numbered points on the graph to drag frequency and gain.',
              }, bands.map(({ id }, i) => `${i + 1} · ${Math.round(s[at(`${bandID(this.lane, id)}Hz`)])}`),
              this.selected, i => { this.selected = i })}
            </label>
            <div class="field shape">
              <span>Filter</span>
              <face-picker frames .setting=${at(`${id}Type`)} .label=${'Band ' + index + ' filter'}
                .options=${filters} .value=${String(shape)}
                hint="Choose a bell, shelf, notch, band-pass or a gentle or steep cut."
                @choose=${(event: CustomEvent<string>) => this.change(`${id}Type`, Number(event.detail))}></face-picker>
              ${this.routing(at(`${id}Type`),'Band '+index+' shape')}
            </div>
            <div class="field active">
              <div class="audition">
                <label><input data-setting=${at(`${id}On`)} aria-description="Bypass this band's filter and keep its settings."
                  aria-label=${'Mute band '+index} type="checkbox" .checked=${live(!enabled)}
                  @change=${()=>{ this.stop(); this.change(`${id}On`,enabled?0:1) }}>Mute</label>
                <label><input type="checkbox" aria-label=${'Solo band '+index}
                  aria-description=${this.bus==='chain'?'Isolate this frequency range for the detector.':'Hear the selected frequencies on this channel. Escape restores the mix.'}
                  .checked=${live(solo)} ?disabled=${!this.view || this.bypass || !!dormant}
                  @change=${()=>this.solo(true)}>Solo</label>
              </div>
              ${this.routing(at(`${id}On`),'Band '+index+' enabled')}
            </div>
            <div class="field level">
              ${this.dial(field, vertical)}
            </div>
          </div>
        </div>
      </section>
      <div class="readout">
        <small role="status" class=${this.monitor || this.bypass ? 'monitoring' : ''}>${status}</small>
        <small>Shift for fine edits · Alt-drag for Q</small>
      </div>
      <div class="dials">
        <div class="band-dials">
          ${this.dial(at(`${id}Hz`), 'Frequency')}
          ${qDial ? this.dial(at(`${id}Q`), 'Q') : nothing}
        </div>
        <div class="global">
          ${this.dial(at('LowCut'), 'Low cut')}
          ${this.dial(at('HighCut'), 'High cut')}
          ${this.dial(at('Scale'), 'Gain scale')}
          ${this.dial(at('Adaptive'), 'Adaptive Q')}
          ${this.mode === 1 ? this.dial(at('Width'), 'M/S width') : nothing}
          ${this.dial(at('Trim'), 'Trim')}
          ${this.dial(at('Mix'), 'Mix')}
        </div>
      </div>
    </article>`
  }
}
customElements.define('eq-studio', Equalizer)
