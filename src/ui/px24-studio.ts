import type { TargetMapping } from '@waterfallsim/studio/ui/click-mapping'
import { routeSockets } from '@waterfallsim/studio/ui/parameter-routes'
import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { html, LitElement, nothing, type PropertyValues } from 'lit'
import { controls, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'
import { divisions, initialPattern, position, stepSwing, steps, target, valueAt, type Lane, type Pattern } from '@waterfallsim/studio/scene/px24'
import { loadProgram, matchesProgram, px24Presets, type Program } from '@waterfallsim/studio/scene/px24-presets'
import { bank, printPattern } from '@waterfallsim/studio/ui/px24-bank'
import '@waterfallsim/studio/ui/preset-strip'
import { searchSettings, sliderLabel } from '@waterfallsim/studio/ui/catalog'
import { emit } from '@waterfallsim/studio/ui/events'
import { dialField } from '@waterfallsim/studio/ui/panel-dial'
import { beatScale } from '@waterfallsim/studio/ui/beat-scale'
import '@waterfallsim/studio/ui/beat-strip'
import '@waterfallsim/studio/ui/search-field'
import '@waterfallsim/studio/ui/choice-keys'
import '@waterfallsim/studio/ui/step-values'
import type { StepEdit, StepValues } from '@waterfallsim/studio/ui/step-values'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import landscape from './samples/mono-lake.inline.webp'
import styles from './styles/px24.css'
import column from './styles/column-face.css'

export const plateStyle = `--landscape:url("${landscape}")`
const labels = ['A', 'B']
const rates = beatScale(divisions.map(n => 1 / n))
const quick: Parameter[] = ['audioRoar', 'audioSpray', 'audioToneFallsHigh', 'audioMixFallsTapeA', 'audioRoom', 'audioWidth',
  'mist', 'bloom', 'flow', 'spray', 'tintWaterHue', 'exposure',
  'vtHue', 'vtChroma', 'vtMosaic', 'vtFeedback', 'vtPaint', 'vtVideo']
const pad = (n: number) => String(n).padStart(2, '0')
const glideHelp = '0% jumps immediately. 100% moves for the whole step, including the loop back to step one.'
const transitions = [{ id: 'Smooth' }, { id: 'Cut' }]
const kinds = [{ id: 'All' }, { id: 'Audio', tint: '#ffb643' }, { id: 'Visual', tint: '#6edacf' }]
const audio = (key: Parameter) => key.startsWith('audio')
const starter = initialPattern()

// Music can replace the panel when a track moves between rack and window.
// Keep the tools with the track's visit, without putting them in the song.
type LaneTools = { selected: number; step: number; clipboard: readonly number[] | undefined }
const trackTools = new WeakMap<object, LaneTools>()
const trackOriginals = new WeakMap<object, Program>()

class PX24Studio extends LitElement {
  static override styles = [styles, column]
  static override properties = {
    model: { type: String }, subtitle: { type: String }, externalTransport: { type: Boolean },
    editVisit: { attribute: false }, compact: { type: Boolean, attribute: 'data-compact' },
    settings: { attribute: false }, readTime: { attribute: false }, running: { type: Boolean }, readTick: { attribute: false },
    kind: { state: true }, selected: { state: true }, query: { state: true }, step: { state: true },
  }
  // The same editor can stay open through a bank cut. A pointer held
  // over Rate and a partly turned wheel belong to the outgoing pattern.
  declare model?: string
  declare subtitle?: string
  declare externalTransport?: boolean
  declare editVisit?: object
  /** The Music chain puts the notes first. The lanes and their clock follow them. */
  declare compact?: boolean
  declare settings: Settings
  declare readTime?: () => number
  declare readTick?: () => number | undefined
  declare running?: boolean
  declare private selected: number
  declare private step: number
  declare private query: string | undefined
  declare private kind: string
  private readonly localOriginals = new WeakMap<object, Program>()
  private get originals() { return this.externalTransport ? trackOriginals : this.localOriginals }
  private clipboard: readonly number[] | undefined
  private mapping?: { index: number; cancel: () => void; visit: object | undefined }

  constructor() {
    super()
    this.kind = 'All'
    this.selected = 0
    this.step = 0
    new VisibleMeter(this, 32, () => !!this.running && this.pattern.on, () => this.meters())
  }

  private get pattern() { return this.settings.px24 ?? starter }
  private get time() { return this.readTime?.() ?? this.settings.lfoClock.time }
  private patch(changes: Partial<Pattern>) {
    emit(this, 'tune', { px24: { ...this.pattern, ...changes } })
  }
  private laneEdit(i: number, patch: Partial<Lane>) {
    const lanes: [Lane, Lane] = [...this.pattern.lanes]
    const lane = lanes[i]
    if (!lane) return
    const next = { ...lane, ...patch }
    if (patch.key) delete next.unassigned
    if (!next.layered) delete next.layered
    lanes[i] = next
    this.patch({ lanes })
  }

  protected override willUpdate(changed: PropertyValues<this>) {
    if (this.externalTransport && changed.has('editVisit')) {
      const tools = this.editVisit && trackTools.get(this.editVisit)
      this.selected = tools?.selected ?? 0
      this.step = tools?.step ?? 0
      this.clipboard = tools?.clipboard
      this.query = undefined
    }
  }

  // The moving readouts never replace a step under the pointer or a focused field.
  protected override updated() {
    if (this.mapping && this.mapping.visit !== this.editVisit) this.mapping.cancel()
    if (this.externalTransport && this.editVisit)
      trackTools.set(this.editVisit, { selected: this.selected, step: this.step, clipboard: this.clipboard })
    this.meters()
  }

  override disconnectedCallback() {
    this.mapping?.cancel()
    super.disconnectedCallback()
  }
  private meters() {
    const p = this.pattern
    const phase = position(p, this.settings.audioTempo, this.time, p.sync ? this.readTick?.() : undefined, this.settings.audioSwing)
    this.renderRoot.querySelectorAll<HTMLElement>('.lane').forEach((row, i) => {
      const lane = p.lanes[i]
      const bars = row.querySelector<StepValues>('step-values')
      const meter = row.querySelector('.routing output')
      if (!lane || !bars || !meter) return
      const playing = p.on && !lane.muted
      bars.playhead = playing ? Math.floor(phase) % lane.length : -1
      const [, , , increment, unit] = controls[lane.key]
      const digits = String(increment).split('.')[1]?.length ?? 0
      const value = playing ? valueAt(lane, phase) : this.settings[lane.key]
      const text = lane.unassigned ? '—' : value.toFixed(digits) + unit
      if (meter.textContent !== text) meter.textContent = text
    })
  }

  private presets() {
    const p = this.pattern
    const visit = this.editVisit ?? this
    const original = this.originals.get(visit)
    const current = px24Presets.find(program => matchesProgram(p, program))
    return html`<section class="bank" aria-label="Pattern presets">
      <div><strong>Presets</strong>
        <span class="face-note">${current?.description ?? 'Custom pattern · Save the scene to keep your edits.'}</span>
        <button ?disabled=${!original} title="Bring back the pattern from before you started trying presets."
          @click=${() => {
            if (!original || visit !== (this.editVisit ?? this)) return
            this.mapping?.cancel()
            this.originals.delete(visit)
            this.patch(loadProgram(p, original))
          }}>Restore pattern</button>
      </div>
      <preset-strip rail label="PX-24 presets" .presets=${bank} .settings=${this.settings} .paint=${printPattern}
        @tune=${(e: CustomEvent<Partial<Settings>>) => {
          e.stopPropagation()
          const program = e.detail.px24
          if (!program || visit !== (this.editVisit ?? this) || matchesProgram(p, program)) return
          this.mapping?.cancel()
          if (!original || !current) this.originals.set(visit, p)
          this.query = undefined
          this.step = 0
          this.patch(loadProgram(p, program))
        }}></preset-strip>
    </section>`
  }

  private assign(i: number, key: Parameter) {
    const lane = this.pattern.lanes[i]!
    if (lane.key !== key || lane.unassigned) {
      const [, low, high] = controls[key]
      this.laneEdit(i, { key, low, high, glide: audio(key) ? lane.glide : 100 })
    }
    this.query = undefined
  }

  private learn(i: number, button: HTMLButtonElement) {
    if (this.mapping?.index === i) return this.mapping.cancel()
    this.selectLane(i)
    const visit = this.editVisit
    const name = 'lane ' + labels[i]
    emit<TargetMapping>(this, 'map-target', {
      name: (this.model ?? appTitles.px24) + ' ' + name, button,
      valid: () => this.isConnected && this.editVisit === visit && this.selected === i,
      blocked: key => !target(key) ? 'Choose a visual control, texture or mix effect.'
        : this.pattern.lanes[1 - i]?.key === key ? 'Already used by lane ' + labels[1 - i] + '.' : undefined,
      connect: key => this.assign(i, key),
      feedback: cancel => {
        if (cancel) this.mapping = { index: i, cancel, visit }
        else delete this.mapping
        this.requestUpdate()
      },
    })
    // Embedded editors without a desktop still offer the local search.
    if (!this.mapping) void this.map(i)
  }

  /** Select the lane and step for inspection, including stored steps beyond
   * a shortened loop. Neither the parameter values nor the clock change. */
  async inspectLane(index: number, step?: number) {
    if (index !== 0 && index !== 1) return
    this.selectLane(index)
    if (step !== undefined && Number.isInteger(step) && step >= 0 && step < steps) this.step = step
    await this.updateComplete
  }
  private selectLane(i: number) {
    if (this.mapping && this.mapping.index !== i) this.mapping.cancel()
    this.selected = i
    this.query = undefined
  }
  private async map(i: number) {
    this.mapping?.cancel()
    this.selected = i
    this.kind = 'All'
    this.query = ''
    await this.updateComplete
    this.renderRoot.querySelector<HTMLElement>('search-field')?.focus()
  }
  private picker() {
    const query = this.query ?? ''
    const options = query.trim() ? searchSettings(query) : quick
    const matches = options.filter(target)
      .filter(key => this.kind === 'All' || this.kind === (audio(key) ? 'Audio' : 'Visual')).slice(0, 36)
    return html`<section class="picker">
      <div><strong>Map ${labels[this.selected]}</strong>
        <search-field label="Search controls" .value=${query}
          @search-change=${(e: CustomEvent<string>) => { this.query = e.detail }}
          @keydown=${inputDispatcher.focused((e: KeyboardEvent) => {
            if (e.key === 'Escape') {
              e.stopPropagation()
              if (!e.defaultPrevented) this.query = undefined
            }
          })}></search-field>
        <choice-keys name="Destination type" .keys=${kinds} .chosen=${this.kind}
          @choice=${(e: CustomEvent<string>) => { this.kind = e.detail }}></choice-keys>
        <button @click=${() => { this.query = undefined }}>Cancel</button>
      </div>
      <div class="matches">${matches.length ? matches.map(key => {
        const used = this.pattern.lanes.findIndex(l => l.key === key)
        return html`<button ?disabled=${used >= 0 && used !== this.selected} @click=${() => {
          this.assign(this.selected, key)
        }}><b>${audio(key) ? 'AUD' : 'VIS'}</b> ${sliderLabel(key)} ${used >= 0 ? '· ' + labels[used] : ''}
        <small>${key}</small></button>`
      }) : 'No assignable controls found.'}</div>
    </section>`
  }

  private changeStep(i: number, step: number, amount: number) {
    const lane = this.pattern.lanes[i]
    if (!lane) return
    const values = [...lane.values]
    values[step] = amount
    this.laneEdit(i, { values })
  }
  private row(lane: Lane, i: number) {
    const id = labels[i], selected = this.selected === i, label = lane.unassigned ? 'Choose destination' : sliderLabel(lane.key)
    return html`<section class="lane" aria-label=${'Lane ' + id} ?data-selected=${selected}
        ?data-audio=${audio(lane.key)} ?data-muted=${lane.muted}>
      <div class="routing">
        <button class="id" aria-pressed=${selected} aria-label=${'Edit lane ' + id}
          @click=${() => this.selectLane(i)}>${id}</button>
        <button class="map" aria-label=${'Find lane ' + id + ' · ' + label}
          title=${lane.unassigned ? 'The old control was removed. Choose a destination.' : 'Choose destination · ' + lane.key} @click=${() => this.map(i)}><span>${label}</span></button>
        <button class="mute" ?disabled=${lane.unassigned} aria-label=${'Mute lane ' + id} aria-pressed=${lane.muted}
          @click=${() => this.laneEdit(i, { muted: !lane.muted })} title="Mute this lane">M</button>
        <small>${audio(lane.key) ? 'AUD' : 'VIS'} · ${pad(lane.length)}</small><output aria-live="off" title="Step value before LFO and SC"></output>
      </div>
      <step-values .label=${id} .values=${lane.values} .length=${lane.length} .selected=${selected ? this.step : -1}
        @step-select=${(e: CustomEvent<number>) => { this.selectLane(i); this.step = e.detail }}
        @step-edit=${({ detail }: CustomEvent<StepEdit>) => {
          this.selectLane(i)
          this.step = detail.index
          this.laneEdit(i, { values: detail.values })
        }}></step-values>
      <div class="glide" role="group" aria-label=${'Lane ' + id + ' glide'}>
        ${dialField('Glide %', lane.glide, 0, 100, glideHelp, glide => {
          this.selectLane(i)
          this.laneEdit(i, { glide })
        })}
        <span>${this.glideTime(lane)}</span>
      </div>
      <div class="patch-row">
        <button aria-label=${(this.mapping?.index === i ? 'Cancel mapping lane ' : 'Map lane ') + id}
          aria-pressed=${this.mapping?.index === i}
          @click=${(e: MouseEvent) => this.learn(i, e.currentTarget as HTMLButtonElement)}>
          ${this.mapping?.index === i ? 'Cancel' : 'Map ' + id}</button>
        ${lane.unassigned ? '' : html`
          ${routeSockets(this.settings, lane.key, label, this.editVisit)}
          <label class="layer" title="Apply the destination’s LFO and SC connections to each step. Leave off for the original pattern.">
            <input type="checkbox" .checked=${!!lane.layered} aria-label=${'Layer LFO and SC on lane ' + id}
              @change=${(e: Event) => this.laneEdit(i, { layered: (e.currentTarget as HTMLInputElement).checked })}><span>Layer</span>
          </label>`}
        ${lane.unassigned || audio(lane.key) ? '' : this.motion(lane, i)}
      </div>
    </section>`
  }

  private glideTime(lane: Lane) {
    if (!lane.glide) return 'Instant'
    const { division } = this.pattern
    const swing = stepSwing(division, this.settings.audioSwing)
    const ms = 60_000 / this.settings.audioTempo / division * lane.glide / 100
    const short = Math.round(ms * (1 - swing / 100)), long = Math.round(ms * (1 + swing / 100))
    return (short === long ? String(long) : `${short}–${long}`) + ' ms'
  }

  private motion(lane: Lane, i: number) {
    const choice = lane.glide === 100 ? 'Smooth' : lane.glide === 0 ? 'Cut' : ''
    return html`<choice-keys class="motion" .name=${'Lane ' + labels[i] + ' visual motion'}
      title=${glideHelp} .keys=${transitions} .chosen=${choice}
      @choice=${(e: CustomEvent<string>) => {
        this.selectLane(i)
        this.laneEdit(i, { glide: e.detail === 'Smooth' ? 100 : 0 })
      }}></choice-keys>`
  }

  private tools() {
    const i = this.selected, lane = this.pattern.lanes[i]
    if (!lane) return
    const clipboard = this.clipboard
    const [, min, max, increment, unit] = controls[lane.key]
    const transform = (fn: (v: number, j: number) => number) =>
      this.laneEdit(i, { values: lane.values.map((v, j) => j < lane.length ? fn(v, j) : v) })
    const rotate = (by: number) => transform((_, j) => lane.values[(j + by + lane.length) % lane.length]!)
    return html`<section class="tools">
      <div class="fields">
        <strong>Lane ${labels[i]}<small>${lane.unassigned ? 'Unassigned' : sliderLabel(lane.key)}</small></strong>
        ${dialField('Length', lane.length, 1, steps, 'Loop this many steps. Shortening keeps the remaining values.', length => this.laneEdit(i, { length }))}
        ${dialField('From ' + unit, lane.low, min, max, 'Destination at zero percent.', low => this.laneEdit(i, { low }), increment)}
        ${dialField('To ' + unit, lane.high, min, max, 'Destination at full scale. Set below From to reverse the range.', high => this.laneEdit(i, { high }), increment)}
        ${dialField('Step', this.step + 1, 1, steps, 'Select a step to edit.', n => { this.step = n - 1 })}
        ${dialField('Value %', lane.values[this.step]!, 0, 100, 'Height of the selected step.', n => this.changeStep(i, this.step, n))}
      </div>
      <div class="commands">
        <button aria-label="Rotate left" @click=${() => rotate(1)}>◀</button>
        <button aria-label="Rotate right" @click=${() => rotate(-1)}>▶</button>
        <button @click=${() => transform(v => 100 - v)}>Invert</button>
        <button @click=${() => transform(() => Math.round(100 * Math.random()))}>Random</button>
        <button @click=${() => transform(() => 0)}>Clear</button>
        <button @click=${() => { this.clipboard = lane.values; this.requestUpdate() }}>Copy</button>
        <button ?disabled=${!clipboard} @click=${() => clipboard && this.laneEdit(i, { values: clipboard })}>Paste</button>
      </div>
    </section>`
  }

  protected override render() {
    const p = this.pattern
    const status = this.externalTransport
      ? p.on ? this.running ? 'Lanes on' : 'Lanes idle' : 'Lanes off'
      : p.on ? this.running ? 'Running' : 'Paused' : 'Stopped'
    const header = html`<header>
        <div class="model"><h2>${this.model ?? appTitles.px24}</h2><span>${this.subtitle ?? 'Parameter Sequencer'}</span></div>
        <div class="clock">
          <button class="run" aria-label=${this.externalTransport ? 'Enable automation lanes' : nothing} aria-pressed=${p.on} @click=${() => this.patch({ on: !p.on, start: this.time, offset: 0 })}>
            ${this.externalTransport ? 'Lanes' : p.on ? 'Stop' : 'Run'}</button>
          <button aria-label=${this.externalTransport ? 'Reset automation lanes' : 'Restart at step one'} ?disabled=${!p.on || p.sync}
            @click=${() => this.patch({ start: this.time, offset: 0 })}>Reset</button>
          <button aria-pressed=${p.sync} title=${this.externalTransport ? 'Sync automation lanes to the song' : 'Follow the audio transport. With sound off, follow scene time.'}
            @click=${() => this.patch({ sync: !p.sync, start: this.time, offset: 0 })}>Sync</button>
        </div>
        <beat-strip class="rate" label="Rate" .scene=${this.editVisit} .scale=${rates} .value=${divisions.findIndex(n => n === p.division)}
          .ms=${60000 / this.settings.audioTempo / p.division} hint="Base step duration before swing."
          @beat-input=${(e: CustomEvent<number>) => this.patch({ division: divisions[e.detail]! })}></beat-strip>
      </header>`
    return html`<article style=${plateStyle}>
      ${this.compact ? nothing : header}
      <slot name="performance"></slot>
      ${this.compact ? header : nothing}
      ${this.presets()}
      <div class="matrix" ?data-rest=${!p.on && !this.mapping && this.query === undefined}>
        <div class="ruler"><strong ?data-on=${p.on && this.running}>${status}</strong>
          <div>${Array.from({ length: steps }, (_, i) => html`<span>${pad(i + 1)}</span>`)}</div>
        </div>
        ${p.lanes.map((lane, i) => this.row(lane, i))}
      </div>
      ${this.query === undefined ? this.tools() : this.picker()}
      <footer>
        <b class="brand"><svg viewBox="0 0 36 26" aria-hidden="true" width="36" height="26">
          <path fill="currentColor" d="M1 2h13v13l-4 4V6H1zm16 0h4v16l-4 4zm7 0h11v4h-7v5l-4 4z"/>
          <path fill="currentColor" d="M1 24v-3h10l3-3v4l-2 2zm17 0 4-4h13v4z"/>
        </svg>WATERFALL</b>
        <span class="face-note">Map a control or select a destination to search. Layer combines steps with LFO and SC.</span>
      </footer>
    </article>`
  }
}
customElements.define('px24-studio', PX24Studio)
