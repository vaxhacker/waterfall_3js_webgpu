import { html, svg, nothing, type PropertyValues } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { keyed } from 'lit/directives/keyed.js'
import { envelopeDials, envelopeLength, type EnvelopeShape } from '@waterfallsim/studio/scene/envelope-shape'
import { channels } from '@waterfallsim/studio/scene/lfo-sources'
import { envelopeOf, envelopePosition } from '@waterfallsim/studio/scene/modulation'
import { controls, envelopeTargets, lfoDials, waveDials, type Channel, type LfoKey, type Settings } from '@waterfallsim/studio/scene/settings'
import { advice } from '@waterfallsim/studio/ui/advice'
import { type Field, lfoColors, SettingsPanel } from '@waterfallsim/studio/ui/fields'
import { waveformChoices } from '@waterfallsim/studio/ui/waveform-choices'
import '@waterfallsim/studio/ui/face-picker'
import { clockRatio, dialNumber } from '@waterfallsim/studio/ui/setting-step'
import { scope, thumbnail } from '@waterfallsim/studio/ui/lfo-scope'
import '@waterfallsim/studio/ui/envelope-pad'
import type { EnvelopeKeys } from '@waterfallsim/studio/ui/envelope-pad'
import '@waterfallsim/studio/ui/lfo-patch'
import { revealSetting } from '@waterfallsim/studio/ui/reveal'
import { TitledFace } from '@waterfallsim/studio/ui/titled-face'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import styles from './styles/lfo.css'
import screens from './styles/lfo-scope.css'

const dials = Object.keys(lfoDials) as (keyof typeof lfoDials)[]
/** The settings of each envelope. One object per LFO, so the graph can tell
 * whether it still has the same one. */
const envelopeKeys = Object.fromEntries(channels.map(id => [id,
  Object.fromEntries(envelopeDials.map(dial => [dial, dial + id])),
])) as unknown as Record<Channel, EnvelopeKeys & Record<keyof EnvelopeShape, LfoKey>>
/** The dial behind each thing that an envelope can open. */
const aims = { Depth: 'depth', FM: 'fm', Fold: 'fold', Squish: 'squish' } as const

/** What a letter sets FM to when it was off. A quarter of a cycle each way is
 * easy to see and hear, and the wave stays recognizable. */
const firstFm = 25
/** The same for Fold and Squish, when the envelope is to move one that is off. */
const firstBend = 50

/** All eight oscillators share the simulation's signal clock. The view never
 * ticks that clock, starts audio or samples the feedback network itself.
 *
 * All eight are on show in one row. The one that is chosen has every control
 * below it: its pace, what bends its wave and an envelope of its own. */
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
        @click=${() => this.tune({ [field]: !on })}>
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
      s[`shape${id}`], s[`sync${id}`], s[`envelope${id}`], s[`envelopeTo${id}`], s[`loop${id}`],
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
  /** One of the eight. Choosing it brings its controls up. */
  private tile(id: Channel, time: number) {
    const shape = this.settings[`shape${id}`]
    return html`<button data-voice=${id} style=${'--signal:' + lfoColors[id]} aria-label=${'Edit LFO ' + id}
      aria-description=${shape} aria-pressed=${this.channel === id}
      @click=${() => { this.channel = id }}>
      <b>${id}</b><span>${shape}</span>${this.screen(id, time, true)}
    </button>`
  }
  private voice(id: Channel, time: number) {
    const sync = this.settings[`sync${id}`]
    const chance = `chance${id}` as const
    const gate = this.settings[`shape${id}`] === 'Probability gate' || this.shownChance === chance
    return html`<section class="voice" aria-label=${'LFO ' + id} ?data-dark=${channels.indexOf(id) % 2 === 1} style=${'--signal:' + lfoColors[id]}>
      <div class="face">${this.guardControls([id], () => this.head(id))}${this.screen(id, time)}</div>
      <div class="pace" ?data-gate=${gate}>
        <div class="rate">
          ${guard([id], () => this.print(id))}
          ${this.switch(`sync${id}`, 'Sync to tempo', 'Sync')}
          ${this.knob(sync ? `division${id}` : `rate${id}`, sync ? 'Beats per cycle' : 'Rate')}
        </div>
        ${this.knob(`depth${id}`)}${this.knob(`phase${id}`)}
        ${gate ? this.knob(chance, 'Gate chance') : nothing}
        <section class="clock" aria-label="LFO clock">${this.titled.on ? this.settings.tempo + ' BPM' : this.knob('tempo')}</section>
      </div>
      ${this.wave(id)}
    </section>`
  }
  /** What bends the wave: another LFO on its speed, folds and a lean. */
  private wave(id: Channel) {
    const { settings } = this
    const fm = `fm${id}` as const, source = `fmFrom${id}` as const
    const name = 'LFO ' + id + ' · FM from'
    const on = !!settings[fm] || !!settings.routes[fm]
    return html`<section class="wave" aria-label=${'LFO ' + id + ' wave'}>
      <div class="from" role="group" aria-label=${name}>
        <strong>FM from${this.pin(source, name)}</strong>
        ${channels.map(letter => {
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
  /** Points the envelope at the depth or at one of the bends. That should
   * show at once, so this also turns on whatever was off. */
  private aim(id: Channel, target: Settings['envelopeToA']) {
    const s = this.settings, dial = `${aims[target]}${id}` as const
    const off = !s[dial] && !s.routes[dial]
    this.tune({ [`envelopeTo${id}`]: target, [`envelope${id}`]: true, ...(off ? { [dial]: target === 'FM' ? firstFm : firstBend } : {}) })
  }
  private envelope(id: Channel, time: number) {
    const s = this.settings, live = this.live ?? s
    const power = `envelope${id}` as const, moves = `envelopeTo${id}` as const
    const name = 'LFO ' + id + ' · Envelope moves'
    const at = s[power] && !this.motion.matches ? envelopePosition(live, id, time, envelopeLength(envelopeOf(live, id))) : undefined
    return html`<section class="env" aria-label=${'LFO ' + id + ' envelope'} style=${'--signal:' + lfoColors[id]}>
      <div class="env-head">
        ${this.switch(power, 'ADSR envelope', 'Envelope')}
        <div class="aims" role="group" aria-label=${name}>
          <strong>Moves${this.pin(moves, name)}</strong>
          ${envelopeTargets.map(target => {
            const chosen = s[moves] === target
            return html`<button data-setting=${chosen ? moves : nothing} data-tip=${advice[moves]}
              aria-label=${name + ' ' + target} aria-pressed=${s[power] && chosen}
              @click=${() => this.aim(id, target)}>${target}</button>`
          })}
        </div>
        ${this.switch(`loop${id}`, 'Loop envelope', 'Loop')}
        <button class="trigger" aria-label=${'Retrigger LFO ' + id} ?disabled=${!s[power]}
          aria-description="Restart this envelope from the beginning."
          @click=${this.trigger}>Retrigger</button>
      </div>
      <envelope-pad .scene=${this.sliderVisit} .settings=${s} .live=${live} .keys=${envelopeKeys[id]} .power=${power}
        .at=${at} .label=${'LFO ' + id + ' envelope graph'}></envelope-pad>
      <div class="stages">${envelopeDials.map(dial => this.knob(`${dial}${id}`, dial === 'hold' ? 'Hold' : controls[`${dial}${id}`][0]))}</div>
    </section>`
  }
  protected override render() {
    const time = this.now, id = this.channel
    return html`<div class="chassis">
      <div class="voices" role="group" aria-label="LFOs">${channels.map(letter => this.tile(letter, time))}</div>
      ${keyed(id, html`${this.voice(id, time)}${this.envelope(id, time)}`)}
      <lfo-patch .settings=${this.settings}></lfo-patch>
    </div>`
  }
}
customElements.define('lfo-rack', LfoRack)
