import { amplitudeDb } from '@waterfallsim/sdk/audio/decibels'
import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, nothing, svg, type PropertyValues } from 'lit'
import { sceneSensors, sensorIndex, isPictureLane, isTrigger, type SceneLane } from '@waterfallsim/studio/scene/scene-detectors'
import { quietReason } from '@waterfallsim/studio/ui/sensor-layout'
import { sensorMarks } from '@waterfallsim/studio/ui/sensor-marks'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Sidechain } from '@waterfallsim/studio/scene/sidechain'
import { emit } from '@waterfallsim/studio/ui/events'
import { HeldSettings } from '@waterfallsim/studio/ui/held-value'
import { ScenePart } from '@waterfallsim/studio/ui/scene-part'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import { signalPercent as percent } from '@waterfallsim/studio/ui/signal-meter'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import styles from './styles/sensor-screen.css'


const db = (v: number) => v > 0 ? Math.max(-72, amplitudeDb(v)) : -72
const reading = (v: number) => v > 0 ? (db(v) === -72 ? '≤−72' : db(v).toFixed(1)) : '−∞'
const points = 72
const y = (v: number) => Math.round(-db(v) * 10) / 10
type Readout = { input: number; trigger: number; level: number; count: number; age: number }

/** Screen refresh is separate from the editable surface. Each sample is
 * a real detector reading before signed route depth. Never synthesize peaks
 * on a pause, when browsing Apps or when the source has no energy. */
class SensorScreen extends ScenePart {
  static override properties = {
    settings: { attribute: false }, base: { attribute: false }, chain: { attribute: false }, paused: { type: Boolean },
    editor: { attribute: false }, lane: { type: Number }, mask: { type: Number },
  }
  static override styles = [...foundation, styles]
  declare settings: Settings
  declare base?: Settings
  declare chain?: Sidechain
  declare editor?: object
  declare paused: boolean
  declare lane: SceneLane
  declare mask: number
  private readonly held = new HeldSettings(this, this.gestures)
  private readonly traces: Readout[][] = sceneSensors.map(() => [])
  private readonly motion = matchMedia('(prefers-reduced-motion: reduce)')
  private readonly refresh = () => this.requestUpdate()

  constructor() {
    super()
    new VisibleMeter(this, 80, () => !!this.chain && !this.paused, () => this.sample(), () => {
      if (!this.paused) this.clear()
    })
  }
  override connectedCallback() {
    super.connectedCallback()
    this.motion.addEventListener('change', this.refresh)
  }
  override disconnectedCallback() {
    this.motion.removeEventListener('change', this.refresh)
    super.disconnectedCallback()
  }
  private clear() {
    for (const path of this.traces) path.length = 0
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    // A standalone studio without a ControlScene follows its routing editor.
    // A paused trace belongs to its original visit, just like the hand.
    if (changed.has('scene') || changed.has('chain') || (!this.scene && changed.has('editor'))) {
      this.gestures.retire()
      this.clear()
    }
  }
  private sample() {
    for (const [i, row] of this.traces.entries()) {
      const sensor = this.chain?.sensorReading(i)
      if (!sensor) { row.length = 0; continue }
      const { input, level, trigger, count, age } = sensor
      row.push({ input, level, trigger, count, age })
      if (row.length > points) row.shift()
    }
    this.requestUpdate()
  }
  protected override shouldUpdate(changed: PropertyValues<this>) {
    // A live meter samples at 12.5 Hz. A paused snapshot or menu preview
    // has no meter ticks, so it needs the incoming settings to redraw.
    return !this.chain || this.paused || changed.size !== 1 || !changed.has('settings')
  }

  private select(lane: SceneLane) { emit(this, 'sense', lane) }
  private strip(d: (typeof sceneSensors)[number], index: number) {
    const trail = this.traces[index] ?? []
    const row = trail.at(-1)
    const level = row?.level ?? 0
    const pulse = row?.trigger ?? 0
    const active = !!(this.mask & (1 << index))
    const blocked = level < .001 && !pulse && !row?.input && quietReason(d.level, this.settings)
    const tip = d.tip + (blocked ? ' ' + blocked + '.' : '') + (active ? ' Linked.' : '')
    const recent = !!row && row.age < .38
    const history = this.motion.matches ? '' : trail.map((v, i) =>
      (i ? 'L' : 'M') + (points - trail.length + i) + ' ' + Math.round(y(v.level))).join('')
    return html`<button type="button" class="channel" ?data-hit=${recent} ?data-linked=${active} ?data-quiet=${!!blocked}
      aria-label=${d.name} aria-description=${`${tip} Level ${percent(level)}. Trigger ${percent(pulse)}.`} data-tip=${tip} aria-pressed=${sensorIndex(this.lane) === index}
      @click=${() => this.select(isTrigger(this.lane) ? d.trigger : d.level)}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d=${sensorMarks[index]}></path></svg>
      <span>${d.name}</span>
      <svg class="trail" viewBox="0 0 72 72" preserveAspectRatio="none" aria-hidden="true">
        <path d=${history}></path>
      </svg>
      <i role="meter" aria-label=${d.name + ' level'} aria-valuemin="0" aria-valuemax="1"
        aria-valuenow=${level} aria-valuetext=${percent(level)} style=${'--fill:' + percent((72 + db(level)) / 72)}></i>
      <em role="meter" aria-label=${d.name + ' trigger'} aria-valuemin="0" aria-valuemax="1"
        aria-valuenow=${pulse} aria-valuetext=${percent(pulse)} style=${'--pulse:' + pulse}></em>
    </button>`
  }
  private graph(trace: Readout[]) {
    const saved = (this.base ?? this.settings).sceneThreshold
    const threshold = -this.held.value('sceneThreshold', this.settings.sceneThreshold)
    const data = (key: 'input' | 'level' | 'trigger') => this.motion.matches ? `M0 ${y(trace.at(-1)?.[key] ?? 0)}H355` : trace.map((d, i) =>
      (i ? 'L' : 'M') + (i + points - trace.length) * 5 + ' ' + y(d[key])).join('')
    const area = data('level')
    // Even the shortest decay can fall between two display refreshes.
    // Mark changes in the detector's actual hit counter independently.
    const hits = this.motion.matches ? '' : trace.map(({ count }, i) =>
      i && count !== trace[i-1]?.count ? `M${(i + points - trace.length) * 5} 0v4` : '').join('')
    return html`<div class="trace">
      <div class="ticks"><span>0</span><span>−24</span><span>−48</span><span>−72</span></div>
      <svg class="grid" aria-hidden="true" viewBox="0 0 355 72" preserveAspectRatio="none">
        <defs>
          <linearGradient id="wash" x1="0" y1="0" x2="0" y2="1">
            <stop stop-color="var(--scope)" stop-opacity=".38" />
            <stop offset="100%" stop-color="var(--scope)" stop-opacity=".03" />
          </linearGradient>
        </defs>
        ${trace.length && area ? svg`<g>
          <path fill="url(#wash)" d=${area+'L355 72H'+(this.motion.matches ? 0 : (points-trace.length)*5)+'Z'}></path>
          <path class="in" d=${data('input')}></path>
          <path class="out" d=${area}></path>
          <path class="peak" d=${data('trigger')}></path>
          <path class="peak" d=${hits}></path>
        </g>` : nothing}
        <path class="limit" d=${'M0 '+threshold+'H355'}></path>
      </svg>
      <input type="range" aria-label="Graph trigger threshold" min="-72" max="0" step=".1"
        aria-valuetext=${`${-threshold} dB`} .value=${String(-threshold)}
        data-tip="Drag the dashed line to set the trigger threshold for every scene sensor. Lower it to catch weaker hits."
        @pointerdown=${(e: PointerEvent) => this.held.press(e, 'sceneThreshold', saved)}
        @keydown=${inputDispatcher.focused((e: KeyboardEvent) => {
          if (!this.held.key(e, 'sceneThreshold', saved)) return
          const input = e.currentTarget as HTMLInputElement
          input.valueAsNumber = this.held.value('sceneThreshold', saved)
        })}
        @input=${(e: Event) => {
          const sceneThreshold = (e.currentTarget as HTMLInputElement).valueAsNumber
          this.held.move('sceneThreshold', sceneThreshold)
          emit(this, 'tune', { sceneThreshold })
        }}>
      <output style=${'top:' + Math.max(10, Math.min(90, threshold / 72 * 100)) + '%'}>${(-threshold).toFixed(1)}</output>
    </div>`
  }

  // Age is measured on the simulation clock. Counting rendered frames
  // here would lose hits at short decay settings and while paused.
  private events() {
    let source = '', age = Infinity, live = 0
    for (const [i, row] of this.traces.entries()) {
      if (isPictureLane(sceneSensors[i]!.level) !== isPictureLane(this.lane)) continue
      const v = row.at(-1)
      if (!v) continue
      if (v.level > .001 || v.trigger > .001) live++
      if (v.age < age) {
        age = v.age
        source = sceneSensors[i]?.name ?? ''
      }
    }
    const recent = source ? `${source} · ${age.toFixed(age < 10 ? 1 : 0)} s ago` : 'None yet'
    return html`<div class="events">
      <b>${live} active</b><span>Last trigger</span><strong ?data-new=${age < .38}>${recent}</strong>
    </div>`
  }

  protected override render() {
    const i = sensorIndex(this.lane)
    const selected = sceneSensors[i]
    const trace = this.traces[i]
    if (!selected || !trace || !this.settings) return nothing
    const last = trace.at(-1)
    const idle = this.paused ? 'Held' : !this.chain ? 'Preview'
      : !last?.input ? quietReason(this.lane, this.settings) || (last ? 'Quiet' : 'Waiting') : ''
    const hits = last?.count ?? 0
    const mode = (trigger: boolean) => {
      const lane = trigger ? selected.trigger : selected.level
      const label = trigger ? 'Trigger' : 'Level'
      const hint = (trigger ? 'Pulse on a fresh event.' : 'Follow continuous strength.') + ' Sets the source for new mappings.'
      return html`<button type="button" aria-label=${label} aria-pressed=${lane === this.lane}
        aria-description=${percent((trigger ? last?.trigger : last?.level) ?? 0) + '. ' + hint} data-tip=${hint} @click=${() => this.select(lane)}>
        <i></i>${label} <strong>${percent((trigger ? last?.trigger : last?.level) ?? 0)}</strong>
        <small>${trigger ? 'Pulse per event' : 'Follow strength'}</small></button>`
    }
    return html`<div class="matrix" role="group" aria-label="Scene sensors">
        ${sceneSensors.map((sensor, k) => isPictureLane(this.lane) === isPictureLane(sensor.level) ? this.strip(sensor, k) : nothing)}
        ${this.events()}
      </div>
      <div class="scope">
        <header data-tip=${selected.tip}><b>${selected.name}</b>
          <span>${idle || hits + (hits === 1 ? ' hit' : ' hits')}</span>
          <strong>${reading(last?.input ?? 0)} dB</strong>
        </header>
        <p class="measures">${selected.tip.split('.')[0]}.</p>
        ${this.graph(trace)}
        <div class="mode" role="group" aria-label="Signal for new targets">${mode(false)}${mode(true)}</div>
      </div>`
  }
}
customElements.define('sensor-screen', SensorScreen)
