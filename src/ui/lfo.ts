import { html, svg, nothing, type PropertyValues } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { keyed } from 'lit/directives/keyed.js'
import { channels, firstChannels, laterChannels } from '@waterfallsim/studio/scene/lfo-sources'
import { controls, lfoDials, waveDials, type Channel, type LfoKey, type Settings } from '@waterfallsim/studio/scene/settings'
import { advice } from '@waterfallsim/studio/ui/advice'
import { type Field, lfoColors, SettingsPanel } from '@waterfallsim/studio/ui/fields'
import { waveformChoices } from '@waterfallsim/studio/ui/waveform-choices'
import '@waterfallsim/studio/ui/face-picker'
import { clockRatio, dialNumber } from '@waterfallsim/studio/ui/setting-step'
import { scope, envelopeScreen, thumbnail } from '@waterfallsim/studio/ui/lfo-scope'
import '@waterfallsim/studio/ui/lfo-patch'
import { revealSetting } from '@waterfallsim/studio/ui/reveal'
import { TitledFace } from '@waterfallsim/studio/ui/titled-face'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import styles from './styles/lfo.css'
import screens from './styles/lfo-scope.css'

const dials = Object.keys(lfoDials) as (keyof typeof lfoDials)[]
const stages = ['attack', 'decay', 'sustain', 'hold', 'release'] as const

/** What a letter sets FM to when it was off. A quarter of a cycle each way is
 * easy to see and hear, and the wave stays recognizable. */
const firstFm = 25

/** All eight oscillators share the simulation's signal clock. The view never
 * ticks that clock, starts audio or samples the feedback network itself.
 *
 * Four strips fit side by side, so the window shows the four that the chosen
 * LFO belongs to. The other four are small screens above them. */
export class LfoRack extends SettingsPanel {
  static override properties = {
    time: { type: Number },
    running: { type: Boolean },
    readTime: { attribute: false },
    live: { attribute: false },
    channel: { state: true },
  }
  static override styles = [...super.styles, screens, styles]
  declare time?: number
  declare running?: boolean
  declare readTime?: () => number
  declare live?: Settings
  private readonly titled = new TitledFace(this)
  declare channel: Channel
  private readonly motion = matchMedia('(prefers-reduced-motion: reduce)')
  private readonly updateMotion = () => this.requestUpdate()
  private readonly pollsClock = () =>
    !!this.readTime && !!this.running && !this.motion.matches && !Object.keys(this.settings.routes).length
  private readonly meter = VisibleMeter.shared(this, 40, this.pollsClock)
  private lastFrame = 0
  private pendingReadout: number | undefined
  private shownChance?: Field | undefined

  constructor() {
    super()
    this.channel = 'A'
  }
  override connectedCallback() {
    super.connectedCallback()
    this.motion.addEventListener('change', this.updateMotion)
  }
  override disconnectedCallback() {
    this.cancelReadout()
    this.motion.removeEventListener('change', this.updateMotion)
    super.disconnectedCallback()
  }
  private cancelReadout() {
    if (this.pendingReadout === undefined) return
    clearTimeout(this.pendingReadout)
    this.pendingReadout = undefined
  }
  private get now() {
    return this.readTime?.() ?? this.time ?? this.settings.lfoClock.time
  }
  protected override shouldUpdate(changed: PropertyValues<this>) {
    // With mappings, Lab is already providing a live frame. A folded window
    // has no display work, even when the rest of the scene is moving.
    if (this.hasUpdated && changed.has('live') && this.running) {
      if (!this.meter.shown && [...changed.keys()].every(k => k === 'live' || k === 'settings'))
        return this.meter.deferUntilShown()
      if (changed.size === 1) {
        // The desk also sends live frames to an unpatched rack. Its meter
        // will draw the latest one at the cadence set by window coverage.
        if (this.pollsClock()) return false
        if (this.motion.matches) {
          // An edit can be followed by just one live reading. Retain its
          // final value even when the unchanged desk stops sending frames.
          const wait = this.lastFrame + 500 - performance.now()
          if (wait > 0) {
            this.pendingReadout ??= window.setTimeout(() => {
              this.pendingReadout = undefined
              if (this.meter.shown) this.requestUpdate()
              else this.meter.deferUntilShown()
            }, wait)
            return false
          }
        }
      }
    }
    this.cancelReadout()
    this.lastFrame = performance.now()
    return true
  }
  async reveal(field: Field) {
    const id = channels.find(letter => field.endsWith(letter))
    if (id) this.channel = id
    this.shownChance = field
    this.requestUpdate()
    return revealSetting(this, field)
  }
  private switch(field: `sync${Channel}` | `envelope${Channel}` | `loop${Channel}`, label: string, short: string) {
    const on = this.settings[field]
    const id = field.slice(-1) as Channel
    const name = 'LFO ' + id + ' · ' + label
    return html`<div class="lever">
      <button data-setting=${field} aria-label=${name} aria-description=${advice[field]} aria-pressed=${on}
        @click=${() => {
          if (field === 'envelope' + id) this.channel = id
          this.tune({ [field]: !on })
        }}>
        ${short}<i></i>
      </button>${this.pin(field, name)}
    </div>`
  }
  private knob(key: LfoKey | 'tempo', short: string = controls[key][0]) {
    const live = this.live ?? this.settings
    const [, min, max, , unit] = controls[key]
    const mapped = this.settings.routes[key] || this.settings[key] !== live[key]
    const division = controls[key] === lfoDials.division
    const angle = 270 * (division ? Math.log(live[key] / min) / Math.log(max / min) : (live[key] - min) / (max - min))
    return html`<div class="knob" ?data-clock=${division} ?data-bipolar=${min < 0} style=${mapped ? `--live-turn:${angle}deg` : nothing}>
      ${this.guardControls([key, short], () => keyed(key, this.dial(key, short)))}
      ${mapped ? html`<span class="live" aria-label=${'Live ' + short}>${division ? clockRatio(live[key]) : dialNumber(key, live[key]) + unit}</span>` : nothing}
    </div>`
  }
  private head(id: Channel) {
    const key = `shape${id}` as const
    const name = 'LFO ' + id + ' · Waveform'
    return html`<header>
      <b aria-hidden="true">${id}</b>
      <face-picker oscillator .setting=${key} .label=${name} .hint=${advice[key]}
        .value=${this.settings[key]} .options=${waveformChoices(id)}
        @choose=${(event: CustomEvent<Settings['shapeA']>) => this.tune({ [key]: event.detail })}></face-picker>
      ${this.pin(key, name)}
    </header>`
  }
  /** The four strips on show, and the four that wait above them. */
  private get banks(): readonly (readonly Channel[])[] {
    return channels.indexOf(this.channel) < 4 ? [firstChannels, laterChannels] : [laterChannels, firstChannels]
  }
  private print(id: Channel) {
    // Screen-printed linework follows the aperture around each shaft.
    const lines = Array.from({ length: 9 }, (_, i) => {
      const j = i * 4
      switch (channels.indexOf(id) % 4) {
        case 0: return `M0 ${12+j}Q28 ${-11+j} 50 ${31+j}T100 ${18+j}`
        case 1: return `M0 ${8+j}L26 ${26+j}L64 ${6+j}L100 ${34+j}`
        case 2: return `M0 ${63-j} H${12+j} V${8+i*2} H${60-j/3} L100 ${62-j}`
        default: return `M0 ${6+j} A${50+i*2} ${60+i*4} 0 0 1 78 ${10+j*1.5} L100 80`
      }
    }).join('')
    return svg`<svg class="print" viewBox="0 0 200 83" preserveAspectRatio="none" aria-hidden="true">
      <path d=${lines}/><path d=${lines} transform="translate(200,0) scale(-1,1)"/>
    </svg>`
  }
  /** Everything that one LFO's own wave depends on, apart from the time. */
  private signal(id: Channel) {
    const s = this.live ?? this.settings
    const i = channels.indexOf(id)
    return [s.lfoClock.cycles[i], s.lfoClock.triggers[i],
      s[`shape${id}`], s[`sync${id}`], s[`envelope${id}`], s[`loop${id}`],
      ...dials.map(dial => s[`${dial}${id}`])]
  }
  private screen(id: Channel, time: number, small = false) {
    // A mixer edit can replace both frames, including the clock arrays.
    // Only resample a scope when its own signal or display has changed.
    const s = this.live ?? this.settings
    const still = this.motion.matches
    const from = s[`fmFrom${id}`]
    return guard([
      id, time, still, s.lfoClock.time, s.tempo, ...this.signal(id),
      ...(s[`fm${id}`] ? [from, ...this.signal(from)] : []),
    ], () => small ? thumbnail(s, id, time) : scope(s, id, time, still))
  }
  /** An LFO of the other four. Choosing it brings all four of them up. */
  private other(id: Channel, time: number) {
    return html`<button style=${'--signal:' + lfoColors[id]} aria-label=${'Edit LFO ' + id}
      @click=${() => { this.channel = id }}>
      <b>${id}</b><span>${this.settings[`shape${id}`]}</span>${this.screen(id, time, true)}
    </button>`
  }
  private voice(id: Channel, time: number) {
    const sync = this.settings[`sync${id}`]
    const shape = this.settings[`shape${id}`]
    const chance = `chance${id}` as const
    const gate = shape === 'Probability gate' || this.shownChance === chance
    return html`<section class="voice" aria-label=${'LFO ' + id} data-voice=${id} ?data-selected=${this.channel === id} style=${'--signal:' + lfoColors[id]}>
      ${this.guardControls([id], () => this.head(id))}
      <div class="monitor">
        <button class="choose" aria-label=${'Edit LFO ' + id} aria-pressed=${this.channel === id}
          aria-description="Select this oscillator and its envelope for editing."
          @click=${() => { this.channel = id }}>
          <b>${id}</b><span>${this.settings[`shape${id}`]}</span>
        </button>
        ${this.screen(id, time)}
      </div>
      <div class="rate">
        ${guard([], () => this.print(id))}
        ${this.switch(`sync${id}`, 'Sync to tempo', 'Sync')}
        ${this.knob(sync ? `division${id}` : `rate${id}`, sync ? 'Beats per cycle' : 'Rate')}
        ${this.switch(`envelope${id}`, 'ADSR envelope', 'ADSR')}
      </div>
      <div class="pair" ?data-gate=${gate}>
        ${this.knob(`depth${id}`)}${this.knob(`phase${id}`)}
        ${gate ? this.knob(chance, 'Gate chance') : nothing}
      </div>
    </section>`
  }
  /** One key for each strip on show, to choose the LFO that a section edits. */
  private letters(section: 'envelope' | 'wave', help: string) {
    return this.banks[0]!.map(letter => html`<button
      style=${'--signal:' + lfoColors[letter]} aria-pressed=${letter === this.channel}
      aria-label=${'Edit LFO ' + letter + ' ' + section}
      aria-description=${help}
      @click=${() => { this.channel = letter }}>${letter}</button>`)
  }
  /** What bends the wave: another LFO on its speed, folds and a lean. */
  private wave() {
    const id = this.channel
    const { settings } = this
    const fm = `fm${id}` as const, source = `fmFrom${id}` as const
    const name = 'LFO ' + id + ' · FM from'
    const on = !!settings[fm] || !!settings.routes[fm]
    return html`<section class="wave" aria-label=${'LFO ' + id + ' wave'} style=${'--signal:' + lfoColors[id]}>
      <div class="bank"><strong>Wave</strong>${this.letters('wave', 'Select this oscillator to bend its wave.')}</div>
      <div class="from" role="group" aria-label=${name}>
        <strong>FM from${this.pin(source, name)}</strong>
        ${channels.filter(letter => letter !== id).map(letter => {
          const chosen = letter === settings[source]
          return html`<button style=${'--signal:' + lfoColors[letter]}
            data-setting=${chosen ? source : nothing} data-tip=${advice[source]}
            aria-label=${name + ' ' + letter} aria-pressed=${on && chosen}
            @click=${() => this.tune(on && chosen ? { [fm]: 0 } : { [source]: letter, [fm]: settings[fm] || firstFm })}>${letter}</button>`
        })}
      </div>
      ${waveDials.map(dial => this.knob(`${dial}${id}`))}
    </section>`
  }
  private trigger() {
    const clock = this.settings.lfoClock
    const triggers = [...clock.triggers]
    triggers[channels.indexOf(this.channel)] = this.now
    this.tune({ lfoClock: { ...clock, triggers } })
  }
  private envelope(time: number) {
    const id = this.channel
    return html`<section class="env" aria-label=${'LFO ' + id + ' envelope'} style=${'--signal:' + lfoColors[id]}>
      <div class="env-head">
        <div class="bank">
          <strong>Envelope</strong>
          ${this.letters('envelope', 'Select this envelope for editing. The oscillator keeps its current settings.')}
        </div>
        ${envelopeScreen(this.live ?? this.settings, id, time, this.motion.matches)}
        <div class="gates">${this.switch(`loop${id}`, 'Loop envelope', 'Loop')}
          <button class="trigger" aria-label=${'Retrigger LFO ' + id}
            ?disabled=${!this.settings[`envelope${id}`]}
            aria-description="Restart this envelope from the beginning. Enable ADSR on the oscillator first."
            @click=${this.trigger}>Retrigger</button>
        </div>
      </div>
      <div class="stages">${stages.map(stage => this.knob(`${stage}${id}`, stage === 'hold' ? 'Hold' : controls[`${stage}${id}`][0]))}</div>
    </section>`
  }
  protected override render() {
    const time = this.now
    return html`<div class="chassis">
      <div class="others" role="group" aria-label="Other LFOs">
        ${this.banks[1]!.map(id => this.other(id, time))}
      </div>
      <div class="bank-row">${this.banks[0]!.map(id => keyed(id, this.voice(id, time)))}</div>
      ${this.wave()}
      <lfo-patch .settings=${this.settings}>
        <section class="clock" aria-label="LFO clock">${this.titled.on ? this.settings.tempo + ' BPM' : this.knob('tempo')}</section>
        ${this.envelope(time)}
      </lfo-patch>
    </div>`
  }
}
customElements.define('lfo-rack', LfoRack)
