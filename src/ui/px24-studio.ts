import { html, LitElement, svg } from 'lit'
import { controls, type Parameter, type Settings } from '../sim/settings'
import { divisions, initialPattern, position, stepSwing, steps, target, valueAt, type Lane, type Pattern } from '../sim/px24'
import { loadProgram, matchesProgram, px24Presets, type Program } from '../sim/px24-presets'
import { bank, printPattern } from './px24-bank'
import './preset-strip'
import { sliderLabel } from './catalog'
import { emit, sidechainBankReady } from './events'
import { px24App } from './px24-app'
import { clockLink } from './clock-link'
import { mapButtons } from './map-buttons'
import { destinationList, unavailable } from './mapping-destinations'
import { RoutePicker } from './route-picker'
import type { TargetMapping } from './click-mapping'
import { ControlScene } from './control-scene'
import { dialField } from './panel-dial'
import { rangeField } from './range-field'
import './step-values'
import type { StepEdit, StepValues } from './step-values'
import { VisibleMeter } from './visible-meter'
import styles from './styles/px24.css'

const labels = ['A', 'B']
const rates = ['1/4', '1/8', '1/8 T', '1/16', '1/16 T', '1/32']
const quick: Parameter[] = ['audioRoar', 'mist', 'audioCutoff', 'bloom', 'exposure']

// A widening curtain and a longer plume mark each faster subdivision.
const falls = divisions.map((_, i) => svg`<svg viewBox="0 0 36 28" aria-hidden="true">
  <path d="M1 5h8q4 0 4 5v11H1z" fill="currentColor" />
  <path d="M1 2h9q6 0 6 8v10M2 24h30m-26 3h20" />
  ${Array.from({ length: i + 1 }, (_, n) => svg`<path d=${'M' + (13+n*2) + ' 2q5 2 ' + (6+n*.35) + ' 10l1 6'} />`)}
  <path d=${'M12 22q-4-7 2-4q1-3 4 1q3-4 ' + (5+i*1.6) + ' 0q5-3 4 2'} />
</svg>`)
const pad = (n: number) => String(n).padStart(2, '0')
const glideHelp = '0% jumps immediately. 100% moves for the whole step, including the loop back to step one.'
const audio = (key: Parameter) => key.startsWith('audio')
const starter = initialPattern()

class PX24Studio extends LitElement {
  static override styles = styles
  static override properties = {
    settings: { attribute: false }, readTime: { attribute: false }, running: { type: Boolean }, readTick: { attribute: false },
    selected: { state: true }, step: { state: true },
  }
  declare settings: Settings
  declare readTime?: () => number
  declare readTick?: () => number | undefined
  declare running?: boolean
  declare private selected: number
  declare private step: number
  private mapping?: { index: number; cancel: () => void }
  private original: Program | undefined

  constructor() {
    super()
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
    lanes[i] = { ...lane, ...patch }
    this.patch({ lanes })
  }

  // The moving readouts never replace a step under the pointer or a focused field.
  protected override updated() { this.meters() }
  private meters() {
    const p = this.pattern
    const phase = position(p, this.settings, this.time, this.readTick?.())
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
      const text = value.toFixed(digits) + unit
      if (meter.textContent !== text) meter.textContent = text
    })
  }

  private presets() {
    const p = this.pattern
    const current = px24Presets.find(program => matchesProgram(p, program))
    return html`<section class="bank" aria-label="Pattern presets">
      <div><strong>${current ? 'Pattern ' + (px24Presets.indexOf(current) + 1) + ' · ' + current.name : 'Custom pattern'}</strong>
        <button ?disabled=${!this.original} title="Bring back the pattern from before you started trying presets."
          @click=${() => {
            if (!this.original) return
            this.patch(loadProgram(p, this.original))
            this.original = undefined
          }}>Restore pattern</button>
      </div>
      <preset-strip rail label=${px24App.title + ' presets'} .presets=${bank} .settings=${this.settings} .paint=${printPattern}
        @tune=${(e: CustomEvent<Partial<Settings>>) => {
          e.stopPropagation()
          const program = e.detail.px24
          if (!program || matchesProgram(p, program)) return
          if (!this.original || !current) this.original = p
          this.mapping?.cancel()
          this.step = 0
          this.patch(loadProgram(p, program))
        }}></preset-strip>
    </section>`
  }

  private selectLane(i: number) {
    if (this.mapping && this.mapping.index !== i) this.mapping.cancel()
    this.selected = i
  }
  override disconnectedCallback() {
    this.mapping?.cancel()
    super.disconnectedCallback()
  }
  private map(i: number, event: Event, browse: boolean) {
    if (!sidechainBankReady(this)) return
    this.selectLane(i)
    if (!browse && this.mapping) return this.mapping.cancel()
    const button = event.currentTarget as HTMLElement
    const scene = ControlScene.find(this), visit = scene?.current
    const name = px24App.title + ' ' + labels[i]
    const valid = () => this.isConnected && scene?.current === visit && this.selected === i
    const blocked = (key: Parameter) => {
      if (!target(key)) return 'Cannot sequence this setting'
      const other = this.pattern.lanes.findIndex((lane, j) => j !== i && lane.key === key)
      return other >= 0 ? 'Used by lane ' + labels[other] : unavailable(this.settings, key)
    }
    const select = (key: Parameter) => {
      if (!valid() || !sidechainBankReady(this) || blocked(key)) return false
      this.mapping?.cancel()
      const lane = this.pattern.lanes[i]!
      if (key !== lane.key) {
        const [, low, high] = controls[key]
        this.laneEdit(i, { key, low, high, glide: audio(key) ? lane.glide : 100 })
      }
      return true
    }
    if (browse) {
      RoutePicker.show(button, {
        title: name + ' → Destination', prompt: 'Search settings or apps', filter: true,
        ...destinationList(this.settings, { blocked, select, quick,
          source: key => this.pattern.lanes[i]?.key === key ? name : undefined }),
      })
      return
    }
    emit<TargetMapping>(this, 'map-target', {
      button, name, valid, blocked, connect: select,
      feedback: cancel => {
        if (cancel && this.mapping?.cancel === cancel) return
        if (cancel) this.mapping = { index: i, cancel }
        else delete this.mapping
        this.requestUpdate()
      },
    })
  }

  private changeStep(i: number, step: number, amount: number) {
    const lane = this.pattern.lanes[i]
    if (!lane) return
    const values = [...lane.values]
    values[step] = amount
    this.laneEdit(i, { values })
  }
  private row(lane: Lane, i: number) {
    const id = labels[i], selected = this.selected === i, label = sliderLabel(lane.key)
    return html`<section class="lane" aria-label=${'Lane ' + id} ?data-selected=${selected}
        ?data-audio=${audio(lane.key)} ?data-muted=${lane.muted}>
      <div class="routing">
        <button class="id" aria-pressed=${selected} aria-label=${'Edit lane ' + id}
          @click=${() => this.selectLane(i)}>${id}</button>
        <button class="destination" aria-label=${'Destination ' + id + ' · ' + label}
          aria-haspopup="listbox" aria-expanded="false" title=${'Choose destination · ' + lane.key}
          @click=${(e: Event) => this.map(i, e, true)}><i class="jack"></i><span>${label}</span></button>
        <button class="mute" aria-label=${'Mute lane ' + id} aria-pressed=${lane.muted}
          @click=${() => this.laneEdit(i, { muted: !lane.muted })} title="Mute lane"><i class="lever"></i>M</button>
        ${mapButtons('lane ' + id, this.mapping?.index === i,
          e => this.map(i, e, false), e => this.map(i, e, true), 'map-' + id)}
        <output aria-live="off"></output>
      </div>
      <step-values .label=${id} .values=${lane.values} .length=${lane.length} .selected=${selected ? this.step : -1}
        @step-select=${(e: CustomEvent<number>) => { this.selectLane(i); this.step = e.detail }}
        @step-edit=${({ detail }: CustomEvent<StepEdit>) => {
          this.selectLane(i)
          this.step = detail.index
          this.laneEdit(i, { values: detail.values })
        }}></step-values>
      <div class="glide">
        ${rangeField({
          label: 'Glide', name: 'Lane ' + id + ' Glide', value: lane.glide, min: 0, max: 100, step: 1,
          unit: '%', tip: glideHelp, change: glide => {
            this.selectLane(i)
            this.laneEdit(i, { glide })
          },
        })}
        <div class="ends"><span>Instant</span><span>Smooth</span></div>
        <span>${this.glideTime(lane)}</span>
      </div>
    </section>`
  }

  private glideTime(lane: Lane) {
    if (!lane.glide) return '0 ms'
    const { division } = this.pattern
    const swing = stepSwing(division, this.settings)
    const ms = 60_000 / this.settings.audioTempo / division * lane.glide / 100
    const short = Math.round(ms * (1 - swing / 100)), long = Math.round(ms * (1 + swing / 100))
    return (short === long ? String(long) : `${short}–${long}`) + ' ms'
  }

  private tools() {
    const i = this.selected, lane = this.pattern.lanes[i]
    if (!lane) return
    const [, min, max, increment, unit] = controls[lane.key]
    return html`<section class="tools">
      <div class="fields">
        <strong>Lane ${labels[i]}<small>${sliderLabel(lane.key)}</small></strong>
        ${dialField('Length', lane.length, 1, steps, 'Loop this many steps. Shortening keeps the remaining values.', length => this.laneEdit(i, { length }))}
        ${dialField('From ' + unit, lane.low, min, max, 'Destination at zero percent.', low => this.laneEdit(i, { low }), increment)}
        ${dialField('To ' + unit, lane.high, min, max, 'Destination at full scale. Set below From to reverse the range.', high => this.laneEdit(i, { high }), increment)}
        ${dialField('Step', this.step + 1, 1, steps, 'Select a step to edit.', n => { this.step = n - 1 })}
        ${dialField('Value %', lane.values[this.step]!, 0, 100, 'Height of the selected step.', n => this.changeStep(i, this.step, n))}
      </div>
    </section>`
  }

  protected override render() {
    const p = this.pattern
    const rate = divisions.findIndex(n => n === p.division)
    return html`<article>
      <header>
        <div class="model"><h2>${px24App.title}</h2><span>Parameter Sequencer</span></div>
        <div class="clock">
          <button class="run" aria-pressed=${p.on} @click=${() => this.patch({ on: !p.on })}>
            ${p.on ? 'Stop' : 'Run'}</button>
        </div>
        ${clockLink(this, this.settings)}
        <label class="rate" title=${'Step length · ' + rates[rate]}>
          <span>Rate</span>
          <div class="falls">${falls.map((icon, i) => html`<span ?data-rate=${p.division === divisions[i]}>${icon}</span>`)}</div>
          <input type="range" min="0" max=${divisions.length - 1} step="1" aria-label="Rate"
            .value=${String(rate)}
            aria-valuetext=${rates[rate]}
            @input=${(e: Event) => this.patch({ division: divisions[(e.target as HTMLInputElement).valueAsNumber]! })}>
        </label>
      </header>
      ${this.presets()}
      <div class="matrix">
        <div class="ruler"><strong ?data-on=${p.on && this.running}>${p.on ? this.running ? 'Running' : 'Paused' : 'Stopped'}</strong>
          <div>${Array.from({ length: steps }, (_, i) => html`<span>${pad(i + 1)}</span>`)}</div>
        </div>
        ${p.lanes.map((lane, i) => this.row(lane, i))}
      </div>
      ${this.tools()}
      <footer><b>WATERFALL</b><span>24 STEP  ·  DUAL CHANNEL</span></footer>
    </article>`
  }
}
customElements.define('px24-studio', PX24Studio)
