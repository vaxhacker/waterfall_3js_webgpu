import { html, nothing, type PropertyDeclarations } from 'lit'
import { fieldRecordings } from '../sim/field-design'
import { arrange, capsules, fieldMics, fitMic, layouts, micKey, micKeys, roomDials, rooms, stands, tracks,
  type FieldMix, type Stand } from '../sim/field-mic-design'
import type { FieldReader, FieldSource } from '../sim/field-monitor'
import type { RoomState } from '../sim/field-room'
import { controls, defaults, type Settings } from '../sim/settings'
import { emit } from './events'
import { InstrumentPanel } from './instrument-panel'
import { micDrawing, micInks } from './field-mic-drawings'
import { VisibleMeter } from './visible-meter'
import './field-stand-map'
import './field-quad-picker'
import styles from './styles/field-mic-desk.css'

const pattern = {
  off: 'Select a capsule', eight: 'Figure eight', heart: 'Cardioid', dynamic: 'Dynamic', beam: 'Shotgun', dish: 'Narrow focus',
  omni: 'Omnidirectional', pair: 'Stereo', sphere: 'Rotating stereo', water: 'Submerged', rock: 'Contact',
}
const groups = ['Vintage', 'Modern', 'Spatial', 'Special']
const pick = (s: FieldMix, n: Stand) => Math.round(s[micKey(n, 'Model')])
const mode = (s: FieldMix) => s.audioFieldRigEnable < .5 || (s.audioFieldRigMix === 0 && s.audioFieldRigReturn < .5)
  ? 0 : s.audioFieldRigReturn >= .5 ? 2 : 1
const copy = (s: FieldMix) => Object.fromEntries(micKeys.map(k => [k, s[k]])) as FieldMix

class FieldMicDesk extends InstrumentPanel {
  static override styles = [...super.styles, styles]
  static override properties: PropertyDeclarations = {
    active: { type: Boolean }, readField: { attribute: false }, selected: { state: true },
    cabinet: { state: true }, source: { attribute: false }, local: { state: true }, room: { state: true }, routeKey: { state: true },
    saved: { state: true }, alternate: { state: true }, unavailable: { state: true }, page: { state: true },
  }
  declare active: boolean
  declare readField?: FieldReader
  private declare selected: Stand
  private declare cabinet: boolean
  private declare source: FieldSource | undefined
  private declare local: string
  private declare room: RoomState
  private declare saved: FieldMix | undefined
  private declare alternate: boolean
  private declare unavailable: string
  private declare page: 'Position' | 'Channel'
  private declare routeKey: keyof FieldMix
  private knobState?: Settings

  constructor() {
    super()
    this.selected = 1
    this.page = 'Position'
    this.local = ''
    this.unavailable = ''
    this.room = 'off'
    this.routeKey = 'audioFieldMic1Aim'
    new VisibleMeter(this, 65, () => this.active && this.running, () => this.refresh(), () => this.resetLevels())
  }

  protected override get directEdits() { return true }

  protected override get dialValues() { return this.knobState ?? this.settings }

  private resetLevels() {
    for (const node of this.renderRoot.querySelectorAll<HTMLElement>('[data-meter]')) node.style.setProperty('--fill', '0%')
  }

  private refresh() {
    const reading = this.readField?.()
    this.source = reading?.source
    this.local = this.source?.name ?? ''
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
    if (match) {
      this.selected = Number(match[1]) as Stand
      this.page = /Pan|Width|Send|Level/.test(match[2]!) ? 'Channel' : 'Position'
    }
    this.cabinet = false
  }

  private routeFocus(e: FocusEvent) {
    const key = e.composedPath().map(item => item instanceof HTMLElement
      ? item.localName === 'flow-slider' ? (item as HTMLElement & { param: string }).param : item.dataset.setting
      : undefined).find(k => k && Object.hasOwn(fieldMics.controls, k))
    if (key) this.routeKey = key as keyof FieldMix
  }

  private play() {
    if (!this.own.audioField && !this.settings.audioField) this.tune({ audioField: defaults.audioField })
    if (!this.running) emit(this, 'wake-voice', undefined)
  }

  private hear(i: number) {
    const empty = !stands.some(n => pick(this.own, n))
    this.editOwn({
      audioFieldRigEnable: i ? 1 : 0, audioFieldRigReturn: i === 2 ? 1 : 0,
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
    const patch = e.detail
    const keys = Object.keys(patch)
    const custom = Math.round(this.settings.audioFieldRigSpace) !== 4 &&
      keys.some(k => /^audioFieldRig(Decay|Damp|Pre|Diffuse)$/.test(k))
    this.edit(custom ? { ...roomDials(this.settings, this.source?.area), audioFieldRigSpace: 4, ...patch } : patch)
  }

  private compare() {
    const snapshot = this.saved
    this.saved = copy(this.own)
    if (snapshot) this.editOwn(snapshot)
    this.alternate = !this.alternate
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

  private selectTake(event: Event) {
    const select = event.currentTarget as HTMLSelectElement
    const index = Number(select.value)
    if (index < 0) return
    if (this.source?.name) this.source.restore()
    this.tune({ audioFieldTake: index })
  }

  private arrange(e: Event) {
    const picker = e.currentTarget as HTMLSelectElement
    if (picker.selectedIndex < 1) return
    this.editOwn(arrange(picker.selectedIndex - 1))
    this.selected = 1
    this.cabinet = false
    picker.selectedIndex = 0
  }

  private toolbar() {
    const s = this.settings
    const current = mode(s)
    const take = Math.round(s.audioFieldTake)
    return html`<div class="sources" ?data-local=${!!this.local}>
      <label class="take">
        <span>${this.local ? 'Quad' : 'Stereo'}</span>
        <select aria-label="Nature recording" aria-description="Choose one of the five stereo takes." data-setting="audioFieldTake" @change=${this.selectTake}>
          ${this.local ? html`<option value="-1" selected>${this.local}</option>` : nothing}
          ${fieldRecordings.map((r, i) => html`<option value=${i} .selected=${!this.local && take === i}>${r.name}</option>`)}
        </select>
      </label>
      <field-quad-picker .name=${this.local} .source=${this.source} .running=${this.running}
        @play-field=${this.play}></field-quad-picker>
      <div class="buttons" role="group" aria-label="Audition recording">
        ${['Original', 'Mics', 'Reverb only'].map((name, i) => html`<button type="button"
          data-setting=${i === 2 ? 'audioFieldRigReturn' : i === 1 ? 'audioFieldRigEnable' : nothing}
          aria-pressed=${current === i} aria-label=${name} aria-description=${i === 2 ? fieldMics.advice.audioFieldRigReturn : fieldMics.advice.audioFieldRigEnable}
          @click=${() => this.hear(i)}>${name}</button>`)}
      </div>
    </div>
    <div class="tools">
      <select aria-label="Mic arrangement" @change=${this.arrange}>
        <option value="" disabled selected>Load setup…</option>
        ${layouts.map(label => html`<option>${label}</option>`)}
      </select>
      <button type="button" class="ab" @click=${this.compare} title="Keep two mic setups for comparison on this take">
        ${this.saved ? this.alternate ? 'B → A' : 'A → B' : 'Copy A to B'}</button>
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
    if (this.room === 'active') return this.local ? 'Four discrete channels → stereo' : 'Stereo · modeled perspective'
    return 'Waiting for the recording'
  }

  private range(key: keyof FieldMix, label: string, disabled = false) {
    const [name, min, max, step, unit] = controls[key]
    const v = this.settings[key]
    const read = key.endsWith('Level') && v <= -60 ? '−∞' : Math.round(v) + unit
    return html`<label class="adjust" data-tip=${fieldMics.advice[key]}>
      <span>${label}</span>
      <input type="range" ?disabled=${disabled} data-setting=${key} aria-label=${name} aria-description=${fieldMics.advice[key]}
        aria-valuetext=${read} min=${min} max=${max}
        step=${step} .value=${String(v)} style=${`--value:${(v - min) / (max - min) * 100}%`}
        @dblclick=${() => this.edit({ [key]: fieldMics.defaults[key] })}
        @input=${(e: Event) => this.edit({ [key]: (e.target as HTMLInputElement).valueAsNumber })}>
      <output>${read}</output>
    </label>`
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
    return html`<section class="inspector" aria-label=${`Mic ${n} controls`}>
      <button type="button" class="capsule" data-setting=${micKey(n, 'Model')} aria-expanded=${!!this.cabinet}
        aria-label=${`Choose mic ${n} · ${m.name}`} aria-description=${fieldMics.advice[micKey(n, 'Model')]}
        @click=${() => { this.cabinet = !this.cabinet }}>
        <svg viewBox="0 0 44 84" aria-hidden="true">${micDrawing(id)}</svg>
        <span><small>0${n} · ${m.group}</small><b>${id ? m.name : 'Choose a mic'}</b>${pattern[m.pattern]}</span>
        <strong>${this.cabinet ? '×' : '⌄'}</strong>
      </button>
      <div class="buttons">
        ${(['Position','Channel'] as const).map(label => html`<button type="button" aria-pressed=${this.page === label}
          @click=${() => { this.page = label }}>${label}</button>`)}
        <button type="button" ?disabled=${!id} aria-label=${`Remove mic ${n}`} @click=${() => this.fit(n, 0)}>Remove</button>
      </div>
      ${this.page === 'Position' ? html`<div class="buttons rails" role="group" aria-label="Placement rail">
          ${tracks.map((track, i) => html`<button type="button" aria-pressed=${Math.round(s[rail]) === i}
            aria-label=${track} aria-description=${fieldMics.advice[rail]}
            data-setting=${rail} @click=${() => this.edit({ [rail]: i, [micKey(n, 'Depth')]: 0 })}>${track}</button>`)}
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
          <p>Send feeds the shared reverb. Trim sets this mic’s level.</p>`}
    </section>`
  }

  private strip(n: Stand) {
    const s = this.settings, id = pick(s, n)
    const key = micKey(n, 'Mute'), solo = Math.round(s.audioFieldRigListen) === n
    const name = capsules[id]?.name ?? ''
    return html`<div class="strip" ?data-selected=${this.selected === n} ?data-occupied=${!!id}>
      <button type="button" class="pick" aria-label=${id ? `Select mic ${n}, ${name}` : `Add mic ${n}`}
        aria-pressed=${this.selected === n} @click=${() => this.choose(n)}>
        <strong>0${n}</strong>${id ? html`<svg viewBox="0 0 44 84" aria-hidden="true">${micDrawing(id)}</svg>` : html`<span>+</span>`}
      </button>
      <div class="meter" aria-hidden="true"><i data-meter=${n}></i></div>
      ${this.range(micKey(n, 'Level'), 'Level', !id)}
      <div class="buttons">
        <button type="button" ?disabled=${!id} data-setting=${key} aria-label=${`Mute mic ${n}`} class="mute" aria-pressed=${s[key] >= .5}
          aria-description=${fieldMics.advice[key]}
          @click=${() => this.edit({ [key]: s[key] >= .5 ? 0 : 1, ...(solo ? { audioFieldRigListen: 0 } : {}) })}>M</button>
        <button type="button" ?disabled=${!id} data-setting="audioFieldRigListen" aria-label=${`Solo mic ${n}`} class="solo" aria-pressed=${solo}
          aria-description=${fieldMics.advice.audioFieldRigListen}
          @click=${() => this.edit({ audioFieldRigListen: solo ? 0 : n })}>S</button>
      </div>
    </div>`
  }

  private reverb() {
    const s = this.settings
    return html`<section class="room" aria-label="Field reverb">
      <div class="space">
        <label for="room">Reverb</label>
        <select id="room" aria-label="Recording space" data-setting="audioFieldRigSpace" aria-description=${fieldMics.advice.audioFieldRigSpace}
          @change=${(e: Event) => this.edit({ audioFieldRigSpace: (e.target as HTMLSelectElement).selectedIndex })}>
          ${rooms.map((label, i) => html`<option .selected=${Math.round(s.audioFieldRigSpace) === i}>${label}</option>`)}
        </select>
        <small>${Math.round(s.audioFieldRigSpace) === 0 && !this.source?.area ? 'Default space' : 'Field return'}</small>
      </div>
      <div class="knobs" @tune=${this.apply}>
        ${this.dial('audioFieldRigPre', 'Pre-delay')}
        ${this.dial('audioFieldRigDecay', 'Decay')}
        ${this.dial('audioFieldRigDamp', 'Damping')}
        ${this.dial('audioFieldRigDiffuse', 'Diffusion')}
        ${this.dial('audioFieldRigWet', 'Room mix')}
        ${this.dial('audioFieldRigMix', 'Mic blend')}
      </div>
    </section>`
  }

  protected override render() {
    if (!this.active) return nothing
    const s = this.settings
    this.knobState = Math.round(s.audioFieldRigSpace) === 4 ? s : Object.assign(Object.create(s), roomDials(s, this.source?.area))
    return html`<div class="desk" @focusin=${this.routeFocus}>
      <svg class="inks" aria-hidden="true" width="0" height="0">${micInks}</svg>
      ${this.toolbar()}
      <div class="console">
        ${this.cabinet ? this.locker() : html`<field-stand-map .mix=${this.settings} .selected=${this.selected}
          @choose-mic=${(e: CustomEvent<Stand>) => this.choose(e.detail)}
          @remove-mic=${(e: CustomEvent<Stand>) => this.fit(e.detail, 0)}
          @tune=${this.apply}></field-stand-map>`}
        ${this.inspector()}
      </div>
      <section class="strips" aria-label="Microphone mixer">${stands.map(n => this.strip(n))}</section>
      ${this.reverb()}
      ${this.pins ? html`<div class="routes">
        <span>Map · ${controls[this.routeKey][0]}</span>
        ${this.routing(this.routeKey)}
      </div>` : nothing}
    </div>`
  }
}
customElements.define('field-mic-desk', FieldMicDesk)
