import { html, nothing, svg, type PropertyValues } from 'lit'
import {
  bandFields,
  bandID,
  bands,
  eqCurve,
  eqKey,
  eqModes,
  eqPoints,
  eqPresets,
  filterChoices,
  hasGain,
  hasQ,
  type EQBus,
  type EQField,
  type EQLane,
  type EQScope,
  type EQSolo,
  type Tuning,
} from '../sim/equalizer'
import type { Settings } from '../sim/settings'
import type { Sidechain } from '../sim/sidechain'
import type { FallsAudio } from '../sim/sound'
import { SettingsPanel, emit } from './fields'
import { icon } from './icons'
import { plotFrequencies, type PointEdit } from './eq-plot'
import { matchesRecipe } from './recipes'
import eqStyle from './styles/equalizer.css'

const recipes = { audio: eqPresets('audio'), chain: eqPresets('chain') }
const modeHelp = [
  'Use the first curve for both channels. Keep the second curve for later.',
  'Shape the center and stereo difference independently. Select Mid or Side to edit its curve.',
  'Shape the left and right channels independently. The second curve is shared with Side.',
]
const glyphs = [
  'M1 10C8 10 6 2 10 2S12 10 19 10',
  'M1 3H6C10 3 10 10 14 10H19',
  'M1 10H6C10 10 10 3 14 3H19',
  'M1 2C10 2 7 11 10 11S10 2 19 2',
  'M1 11C8 11 3 2 10 2S12 11 19 11',
  'M1 11Q7 2 11 2H19',
  'M1 2H9Q13 2 19 11',
  'M1 11H7L9 2H19',
  'M1 2H11L13 11H19',
]
const shapeIcon = (type: number) => svg`<svg aria-hidden="true" width="20" height="13" viewBox="0 0 20 13">
  <path d=${glyphs[type]} fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.6"/>
</svg>`

// Preserve the same plot inputs across unrelated camera, meter and LFO
// updates. A modulation frame can be reused with new values.
function preview(bus: EQBus, s: Settings, rate: number, lane: EQLane, monitor?: EQSolo) {
  const keys = Object.keys(recipes[bus][0]!.patch) as (keyof Tuning<EQBus>)[]
  const values = keys.map((key) => s[key])
  const split = Math.round(s[eqKey(bus, 'Mode')]) !== 0
  const points = eqPoints(bus, s, lane)
  const partner = eqPoints(bus, s, lane ? 0 : 1)
  // Include exact centers, even when a narrow notch falls between samples.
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
        rate === hz && lane === index && solo === monitor && keys.every((key, i) => next[key] === values[i])
      )
    },
  }
}

type Patch = Partial<Settings>
type History = { before: Patch; after: Patch }
const modeNames = [['Stereo'], ['Mid', 'Side'], ['Left', 'Right']] as const

export class Equalizer extends SettingsPanel {
  static override properties = {
    bus: {},
    selected: { state: true },
    lane: { state: true },
    floating: { type: Boolean, reflect: true },
    running: { type: Boolean },
    sampleRate: { type: Number },
    fft: { state: true },
    wave: { state: true },
    pre: { state: true },
    frozen: { state: true },
    expanded: { state: true },
  }
  declare bus: EQBus
  declare selected: number
  declare lane: EQLane
  declare floating?: boolean
  declare running?: boolean
  declare sampleRate?: number
  declare private fft: boolean
  declare private wave: boolean
  declare private pre: boolean
  declare private frozen: boolean
  declare private expanded: boolean
  static override styles = [...super.styles, eqStyle]
  private chain?: Sidechain
  private audio?: FallsAudio
  private view: EQScope | undefined
  private monitor: EQSolo | undefined
  private lastMode = -1
  private observer: IntersectionObserver | undefined
  private plot: ReturnType<typeof preview> | undefined
  private history: History[] = []
  private cursor = 0
  private changing = false
  private gesture: History | undefined
  private pressed = false

  constructor() {
    super()
    this.bus = 'audio'
    this.selected = 0
    this.lane = 0
    this.fft = this.wave = true
    this.pre = this.frozen = this.expanded = false
    this.compactSliders = true
    this.addEventListener('tune', this.remember)
    this.addEventListener(
      'pointerdown',
      () => {
        this.pressed = true
      },
      { capture: true },
    )
    this.addEventListener('keydown', this.keys)
  }
  override connectedCallback() {
    super.connectedCallback()
    emit(this, 'get-audio', (a: FallsAudio) => {
      this.audio = a
    })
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
    return this.chain?.base?.() ?? this.settings
  }
  private get mode() {
    return Math.round(this.settings[eqKey(this.bus, 'Mode')])
  }
  private get bypass() {
    return this.settings[eqKey(this.bus, 'Bypass')] >= 0.5 || !this.settings[eqKey(this.bus, 'Mix')]
  }
  private release = () => {
    this.pressed = false
    this.gesture = undefined
  }
  private stop = () => {
    this.release()
    if (this.monitor) {
      this.monitor = undefined
      this.view?.monitor()
      this.requestUpdate()
    }
  }
  private solo(band: boolean) {
    const active = this.monitor && (this.monitor.band !== undefined) === band
    if (active) return this.stop()
    if (!this.view || this.bypass) return
    this.monitor = band ? { lane: this.lane, band: this.selected } : { lane: this.lane }
    this.view.monitor(this.monitor)
    this.requestUpdate()
  }
  protected override willUpdate(changes: PropertyValues<this>) {
    // A different scene can replace the active curve from outside this
    // editor. Do not undo the old scene into the new one.
    const expected = this.cursor ? this.history[this.cursor - 1]?.after : this.history[0]?.before
    if (changes.has('settings') && expected && !matchesRecipe(this.base, expected)) {
      this.history.length = 0
      this.cursor = 0
      this.release()
    }
    const view =
      this.bus === 'chain' ? this.chain?.eqScope : this.running === false ? undefined : this.audio?.eqScope
    if (this.lastMode !== this.mode || this.view !== view || (this.monitor && this.bypass)) {
      this.stop()
      if (this.mode === 0 && this.lastMode > 0) this.lane = 0
      this.lastMode = this.mode
      this.view = view
      this.frozen = false
    }
    if (this.monitor?.band !== undefined && this.monitor.band !== this.selected) {
      this.monitor = { lane: this.lane, band: this.selected }
      this.view?.monitor(this.monitor)
    }
  }

  // Record only changed base values. A moving LFO must never become a saved
  // gain after Undo. Keep one history entry for the whole pointer gesture.
  private remember = (event: Event) => {
    if (this.changing) return
    const base = this.base
    const patch = (event as CustomEvent<Patch>).detail
    const entry = this.gesture ?? { before: {}, after: {} }
    let edited = false
    for (const field of Object.keys(patch) as (keyof Settings)[]) {
      if (!field.startsWith(this.bus + 'Eq') || patch[field] === base[field]) continue
      if (!(field in entry.before)) Object.assign(entry.before, { [field]: base[field] })
      Object.assign(entry.after, { [field]: patch[field] })
      edited = true
    }
    if (!edited || this.gesture) return
    this.history.splice(this.cursor)
    this.history.push(entry)
    if (this.history.length > 32) this.history.shift()
    this.cursor = this.history.length
    if (this.pressed) this.gesture = entry
    this.requestUpdate()
  }
  private restore(redo: boolean) {
    const entry = this.history[this.cursor - (redo ? 0 : 1)]
    if (!entry) return
    this.stop()
    this.cursor += redo ? 1 : -1
    this.changing = true
    this.tune({ ...(redo ? entry.after : entry.before) })
    this.changing = false
    this.requestUpdate()
  }
  private keys = (event: KeyboardEvent) => {
    if (event.key === 'Escape' && this.monitor) this.stop()
    else {
      if (!event.ctrlKey && !event.metaKey) return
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
        bandFields.some((suffix) => field === eqKey(this.bus, `${bandID(lane, id)}${suffix}`)),
      )
      if (index < 0) continue
      this.stop()
      this.selected = index
      this.lane = lane
      return
    }
  }
  private exchange(swap: boolean) {
    const patch: Patch = {}
    const base = this.base
    for (const { id } of bands) {
      for (const field of bandFields) {
        const a = eqKey(this.bus, `${bandID(this.lane, id)}${field}`)
        const b = eqKey(this.bus, `${bandID(this.lane ? 0 : 1, id)}${field}`)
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
    const patch: Patch = { [eqKey(this.bus, `${id}On`)]: 1 }
    const frequency = eqKey(this.bus, `${id}Hz`)
    const level = eqKey(this.bus, `${id}Gain`)
    if (hz !== Math.round(this.settings[frequency])) patch[frequency] = hz
    if (q !== undefined) patch[eqKey(this.bus, `${id}Q`)] = q
    else if (gain !== Math.round(this.settings[level] * 10) / 10) patch[level] = gain
    this.tune(patch)
  }
  private change(field: EQField, value: number) {
    this.tune({ [eqKey(this.bus, field)]: value })
  }
  private async expand() {
    this.expanded = !this.expanded
    await this.updateComplete
    if (this.isConnected) this.renderRoot.querySelector('header')?.scrollIntoView({ block: 'start' })
  }
  private chooseLane(index: EQLane) {
    this.stop()
    this.lane = index
  }
  private get name() {
    return this.bus === 'chain' ? 'Input EQ' : 'Output EQ'
  }
  private get laneName() {
    return modeNames[this.mode]![this.lane] ?? 'Side / Right'
  }
  private toolbar() {
    const bank = recipes[this.bus]
    const active = bank.findIndex(({ patch }) => matchesRecipe(this.base, patch))
    const before = active < 0 ? bank.length - 1 : (active + bank.length - 1) % bank.length
    const next = (active + 1) % bank.length
    const apply = (index: number) => {
      this.stop()
      this.lane = 0
      this.tune({ ...bank[index]!.patch })
    }
    const off = this.settings[eqKey(this.bus, 'Bypass')] >= 0.5
    return html`<header>
      <div class="presets row">
        <button type="button" aria-label="Previous EQ preset"
          aria-description=${'Apply ' + bank[before]!.name + '. ' + bank[before]!.description}
          @click=${() => apply(before)}>${icon('left', 16)}</button>
        <select aria-label=${this.name + ' preset'} aria-description=${bank[active]?.description ?? 'Select a complete EQ curve. Undo restores your previous settings.'}
          @change=${(e: Event) => apply(Number((e.target as HTMLSelectElement).value))}>
          <option value="-1" disabled ?selected=${active < 0}>Custom</option>
          ${bank.map(({ name }, i) => html`<option value=${i} ?selected=${active === i}>${name}</option>`)}
        </select>
        <button type="button" aria-label="Next EQ preset"
          aria-description=${'Apply ' + bank[next]!.name + '. ' + bank[next]!.description}
          @click=${() => apply(next)}>${icon('right', 16)}</button>
      </div>
      <div class="row modes" role="group" aria-label=${this.name + ' mode'}>
        ${eqModes.map(
          (name, i) => html`<button type="button"
          aria-pressed=${this.mode === i} aria-description=${modeHelp[i]}
          @click=${() => {
            this.chooseLane(0)
            this.change('Mode', i)
          }}>${name}</button>`,
        )}
      </div>
      <div class="row actions">
        <button type="button" aria-label="Undo EQ edit" ?disabled=${!this.cursor}
          aria-description="Undo the last EQ change, including a drag or preset. Shortcut Ctrl or Command Z."
          @click=${() => this.restore(false)}>Undo</button>
        <button type="button" aria-label="Redo EQ edit" ?disabled=${this.cursor === this.history.length}
          aria-description="Repeat the last undone EQ change. Shortcut Ctrl or Command Shift Z."
          @click=${() => this.restore(true)}>Redo</button>
        <button type="button" aria-label=${'Reset ' + this.name} aria-description="Return both curves and all EQ controls to Flat. Keep automation."
          @click=${() => apply(0)}>Reset</button>
        <button type="button" aria-label=${'Bypass ' + this.name} class="compare"
          aria-description="Compare with the untouched signal. Keep the EQ settings and mix."
          aria-pressed=${off} @click=${() => this.change('Bypass', off ? 0 : 1)}>Bypass</button>
      </div>
    </header>`
  }
  private displayTools() {
    const label = this.laneName
    const laneReady = this.mode || this.lane
    const solo = this.monitor?.band === undefined && !!this.monitor
    const toggles = [
      ['Spectrum', 'fft', 'Show the stronger ear in each frequency interval from −90 to 0 dB.'],
      ['Wave', 'wave', 'Show the last 43 ms of both channels at double size.'],
      [this.pre ? 'Pre' : 'Post', 'pre', 'Compare the signal entering the EQ with the signal leaving it.'],
      ['Hold', 'frozen', 'Freeze both traces without stopping the sound or the detector.'],
    ] as const
    return html`<div class="scope row">
      ${
        laneReady
          ? html`<div class="lanes row" role="group" aria-label="Edit curve">
        ${(this.mode ? modeNames[this.mode]! : ['Stereo', 'Side / Right']).map(
          (name, index) =>
            html`<button type="button" aria-pressed=${this.lane === index}
            aria-description=${'Edit ' + name + '. The dashed curve shows the other channel.'}
            @click=${() => this.chooseLane(index as EQLane)}>${name}</button>`,
        )}
        <button type="button" class="solo" aria-label=${'Solo ' + label}
          aria-pressed=${solo} ?disabled=${!this.view || this.bypass || !this.mode}
          aria-description=${'Isolate the filtered ' + label + ' signal. Press Escape or click again to stop.'}
          @click=${() => this.solo(false)}>Solo ${label}</button>
      </div>`
          : html`<strong>${this.name}</strong>`
      }
      <div class="traces row">
        ${toggles.map(
          ([label, key, tip]) => html`<button type="button"
          aria-pressed=${this[key]} aria-description=${tip}
          ?disabled=${key === 'frozen' && (!this.view || !(this.wave || this.fft))}
          @click=${() => {
            this[key] = !this[key]
            if (key !== 'frozen') this.frozen = false
          }}>${label}</button>`,
        )}
        ${
          this.floating
            ? html`<button type="button" class="expand"
          aria-label=${this.expanded ? 'Compact EQ graph' : 'Expand EQ graph'}
          aria-description="Switch between the compact mixer and a full-width EQ graph."
          aria-pressed=${this.expanded} @click=${this.expand}>
          ${icon(this.expanded ? 'collapse' : 'expand', 15)}</button>`
            : nothing
        }
      </div>
    </div>`
  }
  private response() {
    const s = this.settings
    const lane = this.lane
    const rate = this.view?.sampleRate ?? this.sampleRate ?? 48000
    if (!this.plot?.matches(s, rate, lane, this.monitor))
      this.plot = preview(this.bus, s, rate, lane, this.monitor)
    const { points, frequencies, curve, other } = this.plot
    return html`<div class="plot">
      ${this.displayTools()}
      <eq-plot studio ?secondary=${lane === 1} .points=${points} .selected=${this.selected}
        .frequencies=${frequencies} .curve=${curve} .other=${other} .sampleRate=${rate}
        .scope=${this.view} .wave=${this.wave} .fft=${this.fft} .pre=${this.pre} .frozen=${this.frozen}
        .bypass=${this.bypass} .label=${this.name}
        @edit-point=${this.edit}
        @select-point=${(e: CustomEvent<number>) => {
          this.selected = e.detail
        }}></eq-plot>
      <div class="bands" role="group" aria-label=${this.name + ' bands'}>
        ${bands.map(({ name: label, id }, i) => {
          const type = Math.round(s[eqKey(this.bus, `${bandID(lane, id)}Type`)])
          const point = points[i]!
          const state = point.active ? '' : 'Off · '
          const tip = state + filterChoices[type]![0] + ' · ' + point.hz + ' Hz. Select to edit this band.'
          return html`<button type="button" aria-label=${this.name + ' · ' + id + ' · ' + label}
            aria-description=${tip} class=${state ? 'off' : ''}
            aria-pressed=${this.selected === i} @click=${() => {
              this.selected = i
            }}>
            ${id}${shapeIcon(type)}</button>`
        })}
      </div>
    </div>`
  }
  protected override render() {
    const bus = this.bus
    const s = this.settings
    const band = bands[this.selected]!
    const id = bandID(this.lane, band.id)
    const enabled = s[eqKey(bus, `${id}On`)] >= 0.5
    const shape = Math.round(s[eqKey(bus, `${id}Type`)])
    const [filter, type] = filterChoices[shape]!
    const dormant = this.lane && !this.mode
    const solo = this.monitor?.band !== undefined
    const gain = this.slider(eqKey(bus, `${id}Gain`), band.name + ' gain')
    const q = this.slider(eqKey(bus, `${id}Q`), band.name + ' Q')
    const width = this.slider(eqKey(bus, 'Width'), 'Mid/Side width')
    const partner = modeNames[this.mode]![this.lane ? 0 : 1]
    const limit = Math.round((this.view?.sampleRate ?? this.sampleRate ?? 48000) * 0.49)
    const clipped = s[eqKey(bus, `${id}Hz`)] > limit
    const status = dormant
      ? 'Second curve stored. Choose Mid/Side or Left/Right to use it.'
      : this.bypass
        ? 'Dry signal · ' + (s[eqKey(bus, 'Mix')] ? 'EQ bypassed' : 'EQ mix at zero')
        : this.monitor
          ? (bus === 'chain' ? 'Detector' : 'Monitor') +
            ' solo · ' +
            this.laneName +
            (solo ? ' · ' + band.name : '') +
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
    const preset = recipes[bus].find(({ patch }) => matchesRecipe(this.base, patch))
    return html`
      ${!this.floating ? html`<small>Shape the signal driving the detector. Monitoring stays private to the input.</small>` : nothing}
      ${this.toolbar()}
      <section class=${this.expanded ? 'expanded' : ''}>
        ${this.response()}
        <div class="controls selected">
          <div class="row tools">
            <strong>${band.id} · ${band.name}</strong>
            <button type="button" aria-label=${'Enable band ' + band.id} aria-pressed=${enabled}
              aria-description="Compare this band with the other bands still active. Keep its shape, frequency, gain and Q."
              @click=${() => this.change(`${id}On`, enabled ? 0 : 1)}>${enabled ? 'On' : 'Off'}</button>
            <button type="button" class="solo" aria-pressed=${solo} aria-label=${'Solo band ' + band.id}
              ?disabled=${!this.view || this.bypass || !!dormant}
              aria-description=${(bus === 'chain' ? 'Send only this region to detection.' : 'Hear the unboosted source around this band.') + ' Select another band to move solo. Press Escape to stop.'}
              @click=${() => this.solo(true)}>Solo</button>
          </div>
          <div class="row shape">
            ${shapeIcon(shape)}
            <select aria-label=${'Band ' + band.id + ' filter'} aria-description="Choose a bell, shelf, notch, band-pass or a gentle or steep cut."
              @change=${(e: Event) => this.change(`${id}Type`, Number((e.target as HTMLSelectElement).value))}>
              ${filterChoices.map(([label], i) => html`<option value=${i} ?selected=${i === shape}>${label}</option>`)}
            </select>
          </div>
          ${this.slider(eqKey(bus, `${id}Hz`), band.name + ' frequency')}
          ${hasGain(type) ? gain : nothing}
          ${hasQ(type) ? q : nothing}
          ${
            !hasQ(type)
              ? html`<small>Shelves have a fixed slope.</small>`
              : !hasGain(type)
                ? html`<small>Drag vertically to adjust Q.</small>`
                : nothing
          }
        </div>
        <div class="controls master">
          ${this.slider(eqKey(bus, 'Trim'), 'EQ trim')}
          ${this.slider(eqKey(bus, 'Mix'), 'EQ mix')}
          ${this.mode === 1 ? width : nothing}
          ${this.slider(eqKey(bus, 'LowCut'), 'EQ low cut')}
          ${this.slider(eqKey(bus, 'HighCut'), 'EQ high cut')}
        </div>
      </section>
      <div class="readout row">
        <small role="status" class=${this.monitor || this.bypass ? 'monitoring' : ''}>${status}</small>
        <small>Drag or use arrows. Shift for fine edits. Alt adjusts Q.</small>
      </div>
      <div class="drawers">
        <details ?open=${!this.floating}>
          <summary aria-description="Choose a complete curve for both lanes. Other instruments, routes and levels stay unchanged.">${this.name + ' presets'}</summary>
          <small>${preset?.description ?? 'Custom curve. Use Undo to return to your previous settings.'}</small>
          <recipe-buttons ?grid=${!this.floating} subject=${this.name + ' presets'} .recipes=${recipes[bus]} .settings=${this.base}
            @recipe-applied=${() => {
              this.stop()
              this.lane = 0
            }}></recipe-buttons>
        </details>
        <details>
          <summary aria-description="Scale or invert the gains, make Q adaptive and automate the switches.">Scale, adaptive Q &amp; routing</summary>
          ${
            this.mode
              ? html`<div class="row actions">
            <button type="button" aria-description="Copy all eight selected-channel filters and their settings to the other curve."
              @click=${() => this.exchange(false)}>Copy ${this.laneName} to ${partner}</button>
            <button type="button" aria-description="Exchange the two curves while leaving their automation routes in place."
              @click=${() => this.exchange(true)}>${icon('swap', 15)} Swap curves</button>
          </div>`
              : nothing
          }
          <div class="extra controls">
            ${this.slider(eqKey(bus, 'Scale'), 'Gain scale')}
            ${this.slider(eqKey(bus, 'Adaptive'), 'Adaptive Q')}
            ${this.mode !== 1 ? width : nothing}
            ${this.slider(eqKey(bus, 'Mode'), 'Mode · ' + eqModes[this.mode])}
            ${this.slider(eqKey(bus, 'Bypass'), 'EQ bypass')}
            ${this.slider(eqKey(bus, `${id}On`), band.name + ' enabled')}
            ${this.slider(eqKey(bus, `${id}Type`), 'Shape · ' + filter)}
            ${hasGain(type) ? nothing : gain}
            ${hasQ(type) ? nothing : q}
          </div>
          <small>Width applies in Mid/Side. Shelves keep Q stored. Cuts, band-pass and notch keep gain stored.</small>
        </details>
      </div>
    `
  }
}
customElements.define('eq-studio', Equalizer)
