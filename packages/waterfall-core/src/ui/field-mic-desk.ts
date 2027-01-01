import { HeldSettings } from '@waterfallsim/studio/ui/held-value'
import { toggleButton } from '@waterfallsim/sdk/controls/toggle'
import { indexedSelect, selectField } from '@waterfallsim/sdk/controls/select'
import { html, nothing, type PropertyDeclarations, type PropertyValues } from 'lit'
import { EditLinks } from '@waterfallsim/studio/scene/edit-links'
import { fieldRecordings } from '@waterfallsim/studio/scene/field-design'
import { arrange, capsules, fieldMics, fitMic, focusInput, layouts, micKey, micKeys, playRail, railSound, railSounds, rooms, stands, standMic,
  type FieldMix, type Stand } from '@waterfallsim/studio/scene/field-mic-design'
import type { FieldReader, FieldSource } from '@waterfallsim/studio/scene/field-monitor'
import type { RoomState } from '@waterfallsim/studio/scene/field-room'
import { controls, defaults, type Settings } from '@waterfallsim/studio/scene/settings'
import { emit } from '@waterfallsim/studio/ui/events'
import { InstrumentPanel } from '@waterfallsim/studio/ui/instrument-panel'
import { micDrawing, micInks } from '@waterfallsim/studio/ui/field-mic-drawings'
import { peakDb, VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import '@waterfallsim/studio/ui/field-stand-map'
import type { FieldStandMap } from '@waterfallsim/studio/ui/field-stand-map'
import { micRange, pattern } from '@waterfallsim/studio/ui/field-stand-controls'
import { pickupWeights } from '@waterfallsim/studio/audio/field/pickup'
import '@waterfallsim/studio/ui/field-pickup'
import type { FieldPickup } from '@waterfallsim/studio/ui/field-pickup'
import inputs from './styles/field-mic-inputs.css'
import styles from './styles/field-mic-desk.css'

const setups = layouts.map((label, i) => ({ label, mix: arrange(i) }))
const groups = ['Vintage', 'Modern', 'Spatial', 'Special']
const pick = (s: FieldMix, n: Stand) => Math.round(s[micKey(n, 'Model')])
const mode = (s: FieldMix) => s.audioFieldRigEnable >= .5 && s.audioFieldRigMix > 0 ? 1 : 0

// One restore point across successive sounds and moves, scoped to the
// saved scene. A change from another editor must win over a late Restore.
class MicTrial {
  readonly links = new EditLinks()
  readonly before: Partial<Settings> = {}
  readonly after: Partial<Settings> = {}
  guide: object | undefined

  constructor(readonly scene: object | undefined, readonly selected: Stand) {}

  record(base: Settings, patch: Partial<Settings>) {
    this.links.record(base, patch)
    for (const key of Object.keys(patch) as (keyof Settings)[]) {
      if (!Object.hasOwn(this.before, key)) Object.assign(this.before, { [key]: base[key] })
    }
    Object.assign(this.after, patch)
  }

  current(scene: object | undefined, base: Settings) {
    return scene === this.scene && this.links.current(base, this.after)
  }
}

class FieldMicDesk extends InstrumentPanel {
  static override styles = [...super.styles, inputs, styles]
  static override properties: PropertyDeclarations = {
    active: { type: Boolean }, readField: { attribute: false }, selected: { state: true },
    listening: { state: true }, cabinet: { state: true }, source: { attribute: false }, room: { state: true }, impulse: { state: true }, routeKey: { state: true },
    unavailable: { state: true }, page: { state: true }, trial: { state: true },
  }
  declare active: boolean
  declare readField?: FieldReader
  private readonly ranges = new HeldSettings(this, this.gestures)
  private take?: number
  private declare trial: MicTrial | undefined
  private declare listening?: object
  private declare selected: Stand
  private declare cabinet: boolean
  private declare source: FieldSource | undefined
  // Rendering a covered desk must not renew the worklet subscription.
  private readonly peaks = new Float32Array(stands.length)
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

  protected override willUpdate(changes: PropertyValues<this>) {
    const take = Math.round(this.own.audioFieldTake)
    if (!this.active || take !== this.take) this.gestures.retire()
    this.take = take
    // Selecting a setup schedules a local render before the parent sends
    // the accepted settings back. Only validate on the return trip.
    if (this.trial && (changes.has('scene') || changes.has('base') || changes.has('settings')) &&
      !this.trial.current(this.scene, this.own)) this.trial = undefined
  }

  private resetLevels() {
    this.peaks.fill(0)
    this.impulse = false
    this.showLevel(0)
    for (const node of this.renderRoot.querySelectorAll<HTMLElement>('[data-meter]')) node.style.setProperty('--fill', '0%')
  }

  private showLevel(level: number) {
    const display = this.renderRoot.querySelector<FieldPickup>('field-pickup')
    if (!display) return
    display.level = level
    const map = this.renderRoot.querySelector<FieldStandMap>('field-stand-map')
    // The stand's waves span 60 dB, so −30 dB gives half signal here.
    map?.showSignal(display.state ? 0 : Math.min(1, (peakDb(level) + 60) / 60))
  }

  private refresh() {
    const reading = this.readField?.()
    this.source = reading?.source
    this.impulse = reading?.state === 'loop' && !reading.unavailable && !!this.source?.impulse
    this.room = this.source?.room ?? 'off'
    this.unavailable = reading?.state === 'fallback' ? 'Recording unavailable · playing the substitute'
      : reading?.state === 'loop' && reading.unavailable ? 'Recording unavailable · previous take playing'
        : reading?.state === 'loading' ? 'Loading recording…' : ''
    const levels = this.room === 'active' ? this.source?.levels : undefined
    if (levels) this.peaks.set(levels)
    else this.peaks.fill(0)
    this.showLevel(this.unavailable ? 0 : this.peaks[this.selected - 1] ?? 0)
    this.renderRoot.querySelectorAll<HTMLElement>('[data-meter]').forEach((node, i) => {
      const level = this.peaks[i] ?? 0
      // The small bars span 50 dB. With dB = 20 log₁₀(amplitude), fill = 100 + 2 ×
      // dB gives 40% at −30 dB. At −50 dB the bar is empty while the map still has
      // 1/6 of its range.
      const value = Math.max(0, Math.min(100, 100 + 40 * Math.log10(level || .0001)))
      node.style.setProperty('--fill', `${Math.round(value)}%`)
    })
  }

  openSetting(key: string) {
    if (!Object.hasOwn(fieldMics.controls, key)) return
    this.routeKey = key as keyof FieldMix
    const match = key.match(/^audioFieldMic([1-8])(.+)$/)
    if (key === 'audioFieldRigListen') this.page = 'Channel'
    if (match) {
      this.selected = Number(match[1]) as Stand
      this.page = /Pan|Width|Send|Level|Mute/.test(match[2] ?? '') ? 'Channel' : 'Position'
    }
    this.cabinet = false
  }

  private routeFocus(e: FocusEvent) {
    const key = e.composedPath().map(item => item instanceof HTMLElement ? item.dataset.setting : undefined)
      .find(k => k && Object.hasOwn(fieldMics.controls, k))
    if (key) this.routeKey = key as keyof FieldMix
  }

  private write(patch: Partial<Settings>) {
    if (!this.trial) return this.editOwn(patch)
    const changes = Object.fromEntries(Object.entries(patch).filter(([key, value]) => this.own[key as keyof Settings] !== value))
    if (!Object.keys(changes).length) return
    this.trial.record(this.own, changes)
    this.tune(changes)
  }

  private get trims() {
    return fieldRecordings[Math.round(this.own.audioFieldTake)]?.railTrim ?? []
  }

  private changeTake(index: number) {
    const patch: Partial<Settings> = { audioFieldTake: index }
    if (this.trial?.guide) {
      const rail = Math.round(this.own.audioFieldMic1Rail)
      patch.audioFieldMic1Level = fieldRecordings[index]?.railTrim[rail] ?? 0
    }
    this.write(patch)
  }

  private play(patch: Partial<Settings>) {
    this.listening = {}
    if (!this.own.audioField && !this.settings.audioField) patch.audioField = defaults.audioField
    this.write(patch)
    if (!this.running) emit(this, 'wake-voice', undefined)
  }

  private trySetup(mix: FieldMix, follow: boolean) {
    // A fresh token retires an in-flight drag even when both setups have
    // the same capsule. Keep the first restore point across comparisons.
    this.trial ??= new MicTrial(this.scene, this.selected)
    this.trial.guide = follow ? {} : undefined
    // Keep the selected response while comparing positions and arrangements.
    const audition = { ...mix, audioFieldRigResponse: this.own.audioFieldRigResponse }
    Object.assign(this.trial.after, audition, { audioFieldTake: this.own.audioFieldTake })
    this.choose(1)
    this.cabinet = false
    this.page = 'Position'
    this.play(audition)
  }

  private finish(restore: boolean) {
    const trial = this.trial
    this.trial = undefined
    if (!restore || !trial?.current(this.scene, this.own)) return
    this.tune(trial.links.include(trial.before))
    this.selected = trial.selected
    this.routeKey = micKey(this.selected, 'Model')
    this.cabinet = false
  }

  private hear(i: number) {
    const empty = !stands.some(n => pick(this.own, n))
    this.play({
      audioFieldRigEnable: i,
      ...(i && !this.own.audioFieldRigMix ? { audioFieldRigMix: 100 } : {}),
      ...(i && empty ? fitMic(this.own, this.selected, 5) : {}),
    })
  }

  private edit(patch: Partial<Settings>) {
    // Audition an edit only if a mic will be present. After the last one
    // comes off, preparing the next space must leave the original audible.
    const occupied = stands.some(n => {
      const key = micKey(n, 'Model')
      return Math.round(patch[key] ?? this.own[key])
    })
    if (this.trial?.guide) {
      const rail = patch.audioFieldMic1Rail
      if (rail !== undefined && rail !== this.own.audioFieldMic1Rail) {
        patch = { ...railSound(rail, this.trims), ...patch }
      } else if (patch.audioFieldMic1Height !== undefined || patch.audioFieldMic1Level !== undefined ||
        patch.audioFieldRigSpace !== undefined || patch.audioFieldRigWet !== undefined) {
        // Manual sound design takes over from the guided moves.
        this.trial.guide = undefined
      }
    }
    this.write({ audioFieldRigEnable: occupied ? 1 : 0, ...patch })
  }

  private apply(e: CustomEvent<Partial<Settings>>) {
    e.stopPropagation()
    this.edit(e.detail)
  }

  private choose(n: Stand) {
    this.selected = n
    this.routeKey = micKey(n, 'Model')
    this.cabinet = !pick(this.own, n)
  }

  private fit(n: Stand, model: number) {
    this.selected = n
    this.routeKey = micKey(n, 'Model')
    this.cabinet = false
    if (this.trial) this.trial.guide = undefined
    const patch = fitMic(this.own, n, model)
    if (model) this.edit(patch)
    else this.write(patch)
  }

  private arrange(e: Event) {
    const picker = e.currentTarget as HTMLSelectElement
    if (picker.selectedIndex < 1) return
    this.trial = undefined
    this.editOwn({ ...arrange(picker.selectedIndex - 1), audioFieldRigResponse: this.own.audioFieldRigResponse })
    this.choose(1)
    this.cabinet = false
    this.page = 'Position'
  }

  private toolbar() {
    const s = this.settings
    const current = mode(s)
    const base = this.own
    const matches = (mix: FieldMix) => micKeys.every(key =>
      key === 'audioFieldRigEnable' || key === 'audioFieldRigResponse' || base[key] === mix[key])
    const setup = setups.findIndex(({ mix }) => matches(mix))
    const custom = this.trial?.guide ? railSounds[Math.round(base.audioFieldMic1Rail)]?.label
      : matches(fieldMics.defaults) ? 'Studio condenser' : 'Custom setup'
    const take = Math.round(base.audioFieldTake)
    return html`<div class="sources">
      <label class="take">
        <span>${fieldRecordings[take]?.channels === 4 ? 'Quad' : 'Stereo'}</span>
        ${indexedSelect({
          label: 'Nature recording', setting: 'audioFieldTake', hint: 'Choose a stereo or quad recording. Mics can pick out each of the four quad directions.',
        }, fieldRecordings.map(r => r.name), take, index => this.changeTake(index))}
      </label>
      ${micRange(s, base, this.ranges, 'audioField', 'Field', patch => this.write(patch))}
      <div class="buttons" role="group" aria-label="Audition recording">
        ${['Original', 'Mics'].map((text, i) => toggleButton({
          text, pressed: current === i, setting: i === 1 ? 'audioFieldRigEnable' : undefined,
          hint: fieldMics.advice.audioFieldRigEnable,
        }, () => this.hear(i)))}
        ${toggleButton({
          text: 'Solo recording', pressed: base.audioMixFieldSolo >= .5,
          hint: 'Solo the Recording strip in Mixer. Other solos stay on. Press again to return to the mix.',
        }, () => this.tune({ audioMixFieldSolo: base.audioMixFieldSolo >= .5 ? 0 : 1 }))}
      </div>
    </div>
    <div class="tools">
      <label class="take"><span>Setup</span>
        <select aria-label="Mic arrangement" @change=${this.arrange}>
          <option value="" disabled .selected=${setup < 0}>${custom}</option>
          ${setups.map(({ label }, i) => html`<option .selected=${setup === i}>${label}</option>`)}
        </select>
      </label>
      <label class="take"><span>Space</span>
        ${selectField({
          label: 'Recording space', setting: 'audioFieldRigSpace', hint: fieldMics.advice.audioFieldRigSpace,
        }, rooms.map((label, i) => html`<option .selected=${Math.round(base.audioFieldRigSpace) === i}>${label}</option>`),
        (_, index) => this.edit({ audioFieldRigSpace: index }))}
      </label>
      <span role="status">${this.info()}</span>
    </div>`
  }

  private info() {
    if (!this.running) return 'Press Mics to start audio'
    if (!this.settings.audioField) return 'Field at zero · press Mics to listen'
    if (this.unavailable) return this.unavailable
    if (this.room === 'unavailable') return 'Mic processing unavailable · playing original'
    if (this.room === 'loading') return 'Starting microphones…'
    if (!this.settings.audioFieldRigMix) return 'Blend at zero · press Mics to listen'
    if (mode(this.settings) === 0) return 'Original recording · mics bypassed'
    const s = this.settings
    const solo = stands.find(n => n === Math.round(s.audioFieldRigListen) && pick(s, n))
    const open = stands.filter(n => pick(s, n) && (solo ? n === solo : s[micKey(n, 'Mute')] < .5) && s[micKey(n, 'Level')] > -60)
    if (!open.length) return 'No open microphones · check Channel'
    if (s.audioFieldRigWet === 100 && open.every(n => !s[micKey(n, 'Send')])) return 'No room sends · lower Room'
    if (solo && solo !== this.selected) return `Solo on mic 0${solo} · check Channel`
    if (this.trial?.guide) return 'Drag between rails to change sound'
    if (this.trial && s.audioFieldMic1Model === 6) return 'Long shotgun · tap a direction below'
    if (this.impulse && this.room === 'active') return 'Scene IR · modeled reflections'
    if (this.room === 'active') return this.source?.channels === 4 ? 'Four discrete channels → stereo' : 'Stereo · modeled perspective'
    return 'Waiting for the recording'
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

  private strip(n: Stand) {
    const s = this.settings, id = pick(s, n)
    const muted = s[micKey(n, 'Mute')] >= .5, solo = Math.round(s.audioFieldRigListen) === n
    // As in the inspector, edits target the saved stand even during modulation.
    const saved = pick(this.own, n)
    const selected = this.selected === n
    const remove = selected && !!saved
    const action = remove ? 'Remove' : 'Select'
    const label = saved ? `${action} mic ${n}, ${capsules[saved]?.name}${solo ? ', solo' : muted ? ', muted' : ''}` : `Add mic ${n}`
    return html`<div class="strip" ?data-selected=${selected} ?data-muted=${!!id && muted && !solo} ?data-solo=${!!id && solo}>
      <button type="button" class="pick" aria-label=${label} data-tip=${label}
        aria-pressed=${selected} @click=${() => remove ? this.fit(n, 0) : this.choose(n)}>
        <strong>0${n}</strong>${id ? html`<svg viewBox="0 0 44 84" aria-hidden="true">${micDrawing(id)}</svg>` : html`<span>+</span>`}
      </button>
      <div class="meter" aria-hidden="true"><i data-meter=${n}></i></div>
      ${id && (solo || muted) ? html`<span>${solo ? 'Solo' : 'Mute'}</span>` : nothing}
    </div>`
  }

  private quickSetups() {
    return html`<div class="quick">
      <div class="buttons" role="group" aria-label="Try a one-mic setup">
        ${([2, 1, 0] as const).map(rail => toggleButton({
          text: railSounds[rail].label, hint: 'Try one mic and a space. Drag between rails to switch sounds, or restore your setup.',
          pressed: !!this.trial?.guide && this.own.audioFieldMic1Rail === rail && !!mode(this.settings),
        }, () => this.trySetup(playRail(rail, this.trims), true)))}
      </div>
      ${this.trial ? html`<div class="buttons decision">
        <button type="button" @click=${() => this.finish(false)}>Keep</button>
        <button type="button" @click=${() => this.finish(true)}>Restore</button>
      </div>` : nothing}
    </div>`
  }

  private pickup() {
    const n = this.selected, s = this.settings
    const mic = standMic(s, n)
    const listen = Math.round(s.audioFieldRigListen)
    const solo = stands.find(id => id === listen && pick(s, id))
    const state = !mic ? 'Empty' : !this.running ? 'Off' : !mode(s) ? 'Bypass'
      : this.unavailable || this.room !== 'active' ? 'Idle'
      : solo && solo !== n ? `Solo ${solo}`
      : (solo !== n && s[micKey(n, 'Mute')] >= .5) || mic.level <= -60 ? 'Muted' : ''
    const channels = fieldRecordings[Math.round(s.audioFieldTake)]?.channels === 4 ? 4 : 2
    return html`<field-pickup interactive .stand=${n} .weights=${pickupWeights(mic, channels)}
      @focus-input=${(e: CustomEvent<number>) => this.trySetup(focusInput(e.detail, channels), false)}
      .state=${state} .level=${state ? 0 : this.peaks[n - 1] ?? 0}></field-pickup>`
  }

  protected override render() {
    if (!this.active) return nothing
    return html`<div class="desk" @focusin=${this.routeFocus}>
      <svg class="inks" aria-hidden="true" width="0" height="0">${micInks}</svg>
      ${this.toolbar()}
      <div class="console">
        ${this.cabinet ? this.locker() : html`<div class="listening">
          ${this.quickSetups()}
          <field-stand-map .scene=${this.scene} .guide=${this.trial?.guide} .listening=${this.listening} .take=${Math.round(this.own.audioFieldTake)}
          .impulse=${this.running && this.impulse && this.room === 'active' && !!mode(this.settings)} .mix=${this.settings} .saved=${this.own} .selected=${this.selected}
          @choose-mic=${(e: CustomEvent<Stand>) => this.choose(e.detail)}
          @remove-mic=${(e: CustomEvent<Stand>) => this.fit(e.detail, 0)}
          @tune=${this.apply}></field-stand-map>
          ${this.pickup()}</div>`}
        <field-stand-controls .scene=${this.scene} .take=${this.take} .mix=${this.settings} .saved=${this.own} .selected=${this.selected}
          .page=${this.page} .cabinet=${this.cabinet} .routeKey=${this.routeKey}
          @toggle-cabinet=${(e: CustomEvent<boolean>) => { this.cabinet = e.detail }}
          @stand-page=${(e: CustomEvent<'Position' | 'Channel'>) => { this.page = e.detail }}
          @tune=${this.apply}></field-stand-controls>
      </div>
      <section class="strips" aria-label="Microphone stands">${stands.map(n => this.strip(n))}</section>
      <section class="blend" aria-label="Perspective">
        ${micRange(this.settings, this.own, this.ranges, 'audioFieldRigWet', 'Room', patch => this.edit(patch))}
        ${micRange(this.settings, this.own, this.ranges, 'audioFieldRigMix', 'Blend', patch => this.edit(patch))}
        ${toggleButton({
          text: 'Studio response', setting: 'audioFieldRigResponse', pressed: this.own.audioFieldRigResponse >= .5,
          hint: fieldMics.advice.audioFieldRigResponse,
        }, () => this.edit({ audioFieldRigResponse: this.own.audioFieldRigResponse >= .5 ? 0 : 1 }))}
      </section>
      ${this.pins ? html`<div class="routes">
        <span>Map · ${controls[this.routeKey][0]}</span>
        ${this.routing(this.routeKey)}
      </div>` : nothing}
    </div>`
  }
}
customElements.define('field-mic-desk', FieldMicDesk)
