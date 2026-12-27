import { keyed } from 'lit/directives/keyed.js'
import { HeldSettings } from './held-value'
import { toggleButton } from './toggle-button'
import { indexedSelect, selectField } from './select-field'
import { html, nothing, type PropertyDeclarations } from 'lit'
import { fieldRecordings } from '../sim/field-design'
import { arrange, capsules, fieldMics, fitMic, layouts, micKey, micKeys, rooms, stands, tracks,
  type FieldMix, type Stand } from '../sim/field-mic-design'
import type { FieldReader, FieldSource } from '../sim/field-monitor'
import type { RoomState } from '../sim/field-room'
import { controls, defaults, type Settings } from '../sim/settings'
import { emit } from './events'
import { InstrumentPanel } from './instrument-panel'
import { micDrawing, micInks } from './field-mic-drawings'
import { VisibleMeter } from './visible-meter'
import './field-stand-map'
import styles from './styles/field-mic-desk.css'

const setups = layouts.map((label, i) => ({ label, mix: arrange(i) }))
const pattern = {
  off: 'Select a capsule', eight: 'Figure eight', heart: 'Cardioid', dynamic: 'Dynamic', beam: 'Shotgun', dish: 'Narrow focus',
  omni: 'Omnidirectional', pair: 'Stereo', sphere: 'Rotating stereo', water: 'Submerged', rock: 'Contact',
}
const groups = ['Vintage', 'Modern', 'Spatial', 'Special']
const pick = (s: FieldMix, n: Stand) => Math.round(s[micKey(n, 'Model')])
const mode = (s: FieldMix) => s.audioFieldRigEnable >= .5 && s.audioFieldRigMix > 0 ? 1 : 0

class FieldMicDesk extends InstrumentPanel {
  static override styles = [...super.styles, styles]
  static override properties: PropertyDeclarations = {
    active: { type: Boolean }, readField: { attribute: false }, selected: { state: true },
    listening: { state: true }, cabinet: { state: true }, source: { attribute: false }, room: { state: true }, impulse: { state: true }, routeKey: { state: true },
    unavailable: { state: true }, page: { state: true },
  }
  declare active: boolean
  declare readField?: FieldReader
  private readonly ranges = new HeldSettings(this, this.gestures)
  private take?: number
  private declare listening?: object
  private declare selected: Stand
  private declare cabinet: boolean
  private declare source: FieldSource | undefined
  private declare impulse: boolean
  private declare room: RoomState
  private declare unavailable: string
  private declare page: 'Position' | 'Channel'
  private declare routeKey: keyof FieldMix

  constructor() {
    super()
    this.selected = 1
    this.page = 'Position'
    this.unavailable = ''
    this.room = 'off'
    this.routeKey = 'audioFieldMic1Aim'
    new VisibleMeter(this, 65, () => this.active && this.running, () => this.refresh(), () => this.resetLevels())
  }

  protected override get directEdits() { return true }

  protected override willUpdate() {
    const take = Math.round(this.own.audioFieldTake)
    if (!this.active || take !== this.take) this.gestures.retire()
    this.take = take
  }

  private resetLevels() {
    this.impulse = false
    for (const node of this.renderRoot.querySelectorAll<HTMLElement>('[data-meter]')) node.style.setProperty('--fill', '0%')
  }

  private refresh() {
    const reading = this.readField?.()
    this.source = reading?.source
    this.impulse = reading?.state === 'loop' && !reading.unavailable && !!this.source?.impulse
    this.room = this.source?.room ?? 'off'
    this.unavailable = reading?.state === 'fallback' ? 'Recording unavailable · playing the substitute'
      : reading?.state === 'loop' && reading.unavailable ? 'Recording unavailable · previous take playing'
        : reading?.state === 'loading' ? 'Loading recording…' : ''
    const peaks = this.source?.levels
    this.renderRoot.querySelectorAll<HTMLElement>('[data-meter]').forEach((node, i) => {
      const level = this.room === 'active' ? peaks?.[i] ?? 0 : 0
      const value = Math.max(0, Math.min(100, 100 + 40 * Math.log10(level || .0001)))
      node.style.setProperty('--fill', Math.round(value) + '%')
    })
  }

  openSetting(key: string) {
    if (!Object.hasOwn(fieldMics.controls, key)) return
    this.routeKey = key as keyof FieldMix
    const match = key.match(/^audioFieldMic([1-8])(.+)$/)
    if (key === 'audioFieldRigListen') this.page = 'Channel'
    if (match) {
      this.selected = Number(match[1]) as Stand
      this.page = /Pan|Width|Send|Level|Mute/.test(match[2]!) ? 'Channel' : 'Position'
    }
    this.cabinet = false
  }

  private routeFocus(e: FocusEvent) {
    const key = e.composedPath().map(item => item instanceof HTMLElement ? item.dataset.setting : undefined)
      .find(k => k && Object.hasOwn(fieldMics.controls, k))
    if (key) this.routeKey = key as keyof FieldMix
  }

  private play() {
    if (!this.own.audioField && !this.settings.audioField) this.tune({ audioField: defaults.audioField })
    if (!this.running) emit(this, 'wake-voice', undefined)
  }

  private hear(i: number) {
    // Even clicking the mode already being previewed is a choice to keep it.
    this.listening = {}
    const empty = !stands.some(n => pick(this.own, n))
    this.editOwn({
      audioFieldRigEnable: i,
      ...(i && !this.own.audioFieldRigMix ? { audioFieldRigMix: 100 } : {}),
      ...(i && empty ? fitMic(this.own, this.selected, 5) : {}),
    })
    this.play()
  }

  private edit(patch: Partial<Settings>) {
    // Audition an edit only if a mic will be present. After the last one
    // comes off, preparing the next space must leave the original audible.
    const occupied = stands.some(n => {
      const key = micKey(n, 'Model')
      return Math.round(patch[key] ?? this.own[key])
    })
    this.editOwn({ audioFieldRigEnable: occupied ? 1 : 0, ...patch })
  }

  private apply(e: CustomEvent<Partial<Settings>>) {
    e.stopPropagation()
    this.edit(e.detail)
  }

  private choose(n: Stand) {
    this.selected = n
    this.routeKey = micKey(n, 'Model')
    this.cabinet = !pick(this.settings, n)
  }

  private fit(n: Stand, model: number) {
    this.selected = n
    this.routeKey = micKey(n, 'Model')
    this.cabinet = false
    const patch = fitMic(this.own, n, model)
    if (model) this.edit(patch)
    else this.editOwn(patch)
  }

  private arrange(e: Event) {
    const picker = e.currentTarget as HTMLSelectElement
    if (picker.selectedIndex < 1) return
    this.editOwn(arrange(picker.selectedIndex - 1))
    this.choose(1)
    this.cabinet = false
    this.page = 'Position'
  }

  private toolbar() {
    const s = this.settings
    const current = mode(s)
    const base = this.own
    const setup = setups.findIndex(({ mix }) => micKeys.every(key =>
      key === 'audioFieldRigEnable' || base[key] === mix[key]))
    const take = Math.round(s.audioFieldTake)
    return html`<div class="sources">
      <label class="take">
        <span>${fieldRecordings[take]?.channels === 4 ? 'Quad' : 'Stereo'}</span>
        ${indexedSelect({
          label: 'Nature recording', setting: 'audioFieldTake', hint: 'Choose a stereo take or Glass rain in four channels.',
        }, fieldRecordings.map(r => r.name), take, index => this.tune({ audioFieldTake: index }))}
      </label>
      <div class="buttons" role="group" aria-label="Audition recording">
        ${['Original', 'Mics'].map((text, i) => toggleButton({
          text, pressed: current === i, setting: i === 1 ? 'audioFieldRigEnable' : undefined,
          hint: fieldMics.advice.audioFieldRigEnable,
        }, () => this.hear(i)))}
      </div>
    </div>
    <div class="tools">
      <label class="take"><span>Setup</span>
        <select aria-label="Mic arrangement" @change=${this.arrange}>
          <option value="" disabled .selected=${setup < 0}>Choose a setup…</option>
          ${setups.map(({ label }, i) => html`<option .selected=${setup === i}>${label}</option>`)}
        </select>
      </label>
      <label class="take"><span>Space</span>
        ${selectField({
          label: 'Recording space', setting: 'audioFieldRigSpace', hint: fieldMics.advice.audioFieldRigSpace,
        }, rooms.map((label, i) => html`<option .selected=${Math.round(s.audioFieldRigSpace) === i}>${label}</option>`),
        (_, index) => this.edit({ audioFieldRigSpace: index }))}
      </label>
      <span role="status">${this.info()}</span>
    </div>`
  }

  private info() {
    if (!this.running) return 'Press Mics to start audio'
    if (this.unavailable) return this.unavailable
    if (this.room === 'unavailable') return 'Mic processing unavailable · playing original'
    if (this.room === 'loading') return 'Starting microphones…'
    if (mode(this.settings) === 0) return 'Original recording · mics bypassed'
    if (!this.settings.audioFieldRigListen && !stands.some(n => pick(this.settings, n) &&
      this.settings[micKey(n, 'Mute')] < .5 && this.settings[micKey(n, 'Level')] > -60)) return 'No open microphones'
    if (this.impulse && this.room === 'active') return 'Scene IR · modeled reflections'
    if (this.room === 'active') return this.source?.channels === 4 ? 'Four discrete channels → stereo' : 'Stereo · modeled perspective'
    return 'Waiting for the recording'
  }

  private range(key: keyof FieldMix, label: string) {
    const [name, min, max, step, unit] = controls[key]
    const v = this.ranges.value(key, this.own[key])
    const format = (value: number) => key.endsWith('Level') && value <= -60 ? '−∞' : Math.round(value) + unit
    const read = format(v), live = format(this.settings[key])
    return keyed(key, html`<label class="adjust" data-tip=${fieldMics.advice[key]}>
      <span>${label}</span>
      <input type="range" data-setting=${key} aria-label=${name} aria-description=${fieldMics.advice[key]}
        aria-valuetext=${read === live ? read : `${read} · Live ${live}`} min=${min} max=${max}
        step=${step} .value=${String(v)} style=${`--value:${(v - min) / (max - min) * 100}%`}
        @dblclick=${() => this.edit({ [key]: fieldMics.defaults[key] })}
        @pointerdown=${(e: PointerEvent) => this.ranges.press(e, key, v)}
        @keydown=${(e: KeyboardEvent) => this.ranges.key(e, key, v)}
        @input=${(e: Event) => {
          const value = (e.currentTarget as HTMLInputElement).valueAsNumber
          this.ranges.move(key, value)
          this.edit({ [key]: value })
        }}>
      <output>${live}</output>
    </label>`)
  }

  private locker() {
    return html`<section class="locker" aria-label="Microphone cabinet">
      <div><strong>Choose mic · 0${this.selected}</strong>
        <button type="button" @click=${() => { this.cabinet = false }}>Close</button>
      </div>
      ${groups.map(group => html`<section><h4>${group}</h4>
        ${capsules.map((model, id) => model.group !== group ? nothing : html`<button type="button"
          @click=${() => this.fit(this.selected, id)} aria-pressed=${pick(this.settings, this.selected) === id}>
          <svg viewBox="0 0 44 84" aria-hidden="true">${micDrawing(id)}</svg>
          <span>${model.name}<small>${pattern[model.pattern]}</small></span></button>`)}
      </section>`)}
    </section>`
  }

  private inspector() {
    const s = this.settings, n = this.selected
    const id = pick(s, n)
    const m = capsules[id] ?? capsules[0]
    const rail = micKey(n, 'Rail')
    const orient = m.pattern === 'sphere' ? 'Rotate' : 'Aim'
    const mute = micKey(n, 'Mute'), solo = Math.round(s.audioFieldRigListen) === n
    return html`<section class="inspector" aria-label=${`Mic ${n} controls`}>
      <button type="button" class="capsule" data-setting=${micKey(n, 'Model')} aria-expanded=${!!this.cabinet}
        aria-label=${`Choose mic ${n} · ${m.name}`} aria-description=${fieldMics.advice[micKey(n, 'Model')]}
        @click=${() => { this.cabinet = !this.cabinet }}>
        <svg viewBox="0 0 44 84" aria-hidden="true">${micDrawing(id)}</svg>
        <span><small>0${n} · ${m.group}</small><b>${id ? m.name : 'Choose a mic'}</b>${pattern[m.pattern]}</span>
        <strong>${this.cabinet ? '×' : '⌄'}</strong>
      </button>
      <div class="buttons">
        ${(['Position', 'Channel'] as const).map(text =>
          toggleButton({ text, pressed: this.page === text }, () => { this.page = text }))}
        <button type="button" ?disabled=${!id} aria-label=${`Remove mic ${n}`} @click=${() => this.fit(n, 0)}>Remove</button>
      </div>
      ${this.page === 'Position' ? html`<div class="buttons rails" role="group" aria-label="Placement rail">
          ${tracks.map((text, i) => toggleButton({
            text, pressed: Math.round(s[rail]) === i, setting: rail, hint: fieldMics.advice[rail],
          }, () => this.edit({ [rail]: i, [micKey(n, 'Depth')]: 0 })))}
        </div>
        ${this.range(micKey(n, 'Across'), 'Across')}
        ${this.range(micKey(n, 'Depth'), 'Reach')}
        ${this.range(micKey(n, 'Height'), 'Height')}
        ${m.focus || m.pattern === 'sphere' || !id || this.routeKey === micKey(n, 'Aim') ? this.range(micKey(n, 'Aim'), orient) : nothing}
        ${m.focus || !id || this.routeKey === micKey(n, 'Tilt') ? this.range(micKey(n, 'Tilt'), 'Tilt') : nothing}
        ${id && !m.focus ? html`<p>${m.pattern === 'sphere' ? 'Rotate the stereo view. Quad adds rear sound.' : 'This pickup hears every direction.'}</p>` : nothing}`
        : html`${this.range(micKey(n, 'Pan'), 'Pan')}
          ${this.range(micKey(n, 'Width'), 'Width')}
          ${this.range(micKey(n, 'Send'), 'Send')}
          ${this.range(micKey(n, 'Level'), 'Trim')}
          <div class="buttons">
            ${toggleButton({
              text: 'Mute', label: `Mute mic ${n}`, disabled: !id, setting: mute,
              pressed: s[mute] >= .5, hint: fieldMics.advice[mute],
            }, () => this.edit({ [mute]: s[mute] >= .5 ? 0 : 1, ...(solo ? { audioFieldRigListen: 0 } : {}) }))}
            ${toggleButton({
              text: 'Solo', label: `Solo mic ${n}`, disabled: !id, setting: 'audioFieldRigListen',
              pressed: solo, hint: fieldMics.advice.audioFieldRigListen,
            }, () => this.edit({ audioFieldRigListen: solo ? 0 : n }))}
          </div>`}
    </section>`
  }

  private strip(n: Stand) {
    const s = this.settings, id = pick(s, n)
    const muted = s[micKey(n, 'Mute')] >= .5, solo = Math.round(s.audioFieldRigListen) === n
    const name = capsules[id]?.name ?? ''
    return html`<div class="strip" ?data-selected=${this.selected === n} ?data-muted=${!!id && muted && !solo} ?data-solo=${!!id && solo}>
      <button type="button" class="pick" aria-label=${id ? `Select mic ${n}, ${name}${solo ? ', solo' : muted ? ', muted' : ''}` : `Add mic ${n}`}
        aria-pressed=${this.selected === n} @click=${() => this.choose(n)}>
        <strong>0${n}</strong>${id ? html`<svg viewBox="0 0 44 84" aria-hidden="true">${micDrawing(id)}</svg>` : html`<span>+</span>`}
      </button>
      <div class="meter" aria-hidden="true"><i data-meter=${n}></i></div>
      ${id && (solo || muted) ? html`<span>${solo ? 'Solo' : 'Mute'}</span>` : nothing}
    </div>`
  }

  protected override render() {
    if (!this.active) return nothing
    return html`<div class="desk" @focusin=${this.routeFocus}>
      <svg class="inks" aria-hidden="true" width="0" height="0">${micInks}</svg>
      ${this.toolbar()}
      <div class="console">
        ${this.cabinet ? this.locker() : html`<field-stand-map .scene=${this.scene} .listening=${this.listening} .take=${Math.round(this.own.audioFieldTake)}
          .impulse=${this.running && this.impulse && this.room === 'active' && !!mode(this.settings)} .mix=${this.settings} .saved=${this.own} .selected=${this.selected}
          @choose-mic=${(e: CustomEvent<Stand>) => this.choose(e.detail)}
          @remove-mic=${(e: CustomEvent<Stand>) => this.fit(e.detail, 0)}
          @tune=${this.apply}></field-stand-map>`}
        ${this.inspector()}
      </div>
      <section class="strips" aria-label="Microphone stands">${stands.map(n => this.strip(n))}</section>
      <section class="blend" aria-label="Perspective">
        ${this.range('audioFieldRigWet', 'Room')}
        ${this.range('audioFieldRigMix', 'Blend')}
      </section>
      ${this.pins ? html`<div class="routes">
        <span>Map · ${controls[this.routeKey][0]}</span>
        ${this.routing(this.routeKey)}
      </div>` : nothing}
    </div>`
  }
}
customElements.define('field-mic-desk', FieldMicDesk)
