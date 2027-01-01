import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, nothing, type PropertyValues } from 'lit'
import { keyed } from 'lit/directives/keyed.js'
import { ScenePart } from '@waterfallsim/studio/ui/scene-part'
import { HeldSettings } from '@waterfallsim/studio/ui/held-value'
import { controls, defaults } from '@waterfallsim/studio/scene/settings'
import { advice } from '@waterfallsim/studio/ui/advice'
import { capsules, fieldMics, micKey, tracks, type FieldMix, type Stand } from '@waterfallsim/studio/scene/field-mic-design'
import { emit } from '@waterfallsim/studio/ui/events'
import { toggleButton } from '@waterfallsim/sdk/controls/toggle'
import { micDrawing, micInks } from '@waterfallsim/studio/ui/field-mic-drawings'
import inputs from './styles/field-mic-inputs.css'
import styles from './styles/field-stand-controls.css'

export const pattern = {
  off: 'Select a capsule', eight: 'Figure eight', heart: 'Cardioid', dynamic: 'Dynamic', beam: 'Shotgun', dish: 'Narrow focus',
  omni: 'Omnidirectional', pair: 'Stereo', sphere: 'Rotating stereo', water: 'Submerged', rock: 'Contact',
}

export function micRange<K extends keyof FieldMix | 'audioField'>(mix: Record<K, number>, saved: Record<K, number>,
  ranges: HeldSettings, key: K, label: string, edit: (patch: Partial<FieldMix & { audioField: number }>) => void) {
  const [name, min, max, step, unit] = controls[key]
  const v = ranges.value(key, saved[key])
  const format = (value: number) => key.endsWith('Level') && value <= -60 ? '−∞' : Math.round(value) + unit
  const read = format(v), live = format(mix[key])
  return keyed(key, html`<label class="adjust" data-tip=${advice[key]}>
    <span>${label}</span>
    <input type="range" data-setting=${key} aria-label=${key === 'audioField' ? 'Field level' : name} aria-description=${advice[key]}
      aria-valuetext=${read === live ? read : `${read} · Live ${live}`} min=${min} max=${max}
      step=${step} .value=${String(v)} style=${`--value:${(v - min) / (max - min) * 100}%`}
      @dblclick=${() => edit({ [key]: defaults[key] })}
      @pointerdown=${(e: PointerEvent) => ranges.press(e, key, v)}
      @keydown=${inputDispatcher.focused((e: KeyboardEvent) => ranges.key(e, key, v))}
      @input=${(e: Event) => {
        const value = (e.currentTarget as HTMLInputElement).valueAsNumber
        ranges.move(key, value)
        edit({ [key]: value })
      }}>
    <output>${live}</output>
  </label>`)
}

/** The host owns the selected stand, editing history and the capsule picker. */
class FieldStandControls extends ScenePart {
  static override styles = [inputs, styles]
  static override properties = {
    take: { type: Number }, mix: { attribute: false }, saved: { attribute: false }, selected: { type: Number }, cabinet: { type: Boolean },
    page: { type: String }, routeKey: { attribute: false },
  }
  declare mix: FieldMix
  declare take?: number
  declare saved?: FieldMix
  private readonly ranges = new HeldSettings(this, this.gestures)
  declare selected: Stand
  declare cabinet: boolean
  declare page: 'Position' | 'Channel'
  declare routeKey?: keyof FieldMix

  constructor() {
    super()
    this.page = 'Position'
    this.selected = 1
    this.mix = fieldMics.defaults
  }

  protected override willUpdate(changes: PropertyValues<this>) {
    if (changes.has('take') || changes.has('selected') || changes.has('page')) this.gestures.retire()
  }

  private edit = (patch: Partial<FieldMix>) => emit(this, 'tune', patch)

  private range(key: keyof FieldMix, label: string) {
    return micRange(this.mix, this.saved ?? this.mix, this.ranges, key, label, this.edit)
  }

  protected override render() {
    // The strip reports what is audible. The inspector edits the saved stand.
    const s = this.saved ?? this.mix, n = this.selected
    const id = Math.round(s[micKey(n, 'Model')])
    const m = capsules[id] ?? capsules[0]
    const rail = micKey(n, 'Rail')
    const orient = m.pattern === 'sphere' ? 'Rotate' : 'Aim'
    const mute = micKey(n, 'Mute'), solo = Math.round(s.audioFieldRigListen) === n
    return html`<svg class="inks" aria-hidden="true" width="0" height="0">${micInks}</svg>
    <section class="inspector" aria-label=${`Mic ${n} controls`}>
      <button type="button" class="capsule" data-setting=${micKey(n, 'Model')} aria-expanded=${!!this.cabinet}
        aria-label=${`Choose mic ${n} · ${m.name}`} aria-description=${fieldMics.advice[micKey(n, 'Model')]}
        @click=${() => { emit(this, 'toggle-cabinet', !this.cabinet) }}>
        <svg viewBox="0 0 44 84" aria-hidden="true">${micDrawing(id)}</svg>
        <span><small>0${n} · ${m.group}</small><b>${id ? m.name : 'Choose a mic'}</b>${pattern[m.pattern]}</span>
        <strong>${this.cabinet ? '×' : '⌄'}</strong>
      </button>
      <div class="buttons">
        ${(['Position', 'Channel'] as const).map(text =>
          toggleButton({ text, pressed: this.page === text }, () => emit(this, 'stand-page', text)))}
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
}
customElements.define('field-stand-controls', FieldStandControls)
