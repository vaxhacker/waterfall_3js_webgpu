import { html, LitElement, nothing } from 'lit'
import { capsules, fieldMics, micKey, tracks, type FieldMix, type Stand } from '../sim/field-mic-design'
import { emit } from './events'
import { micDrawing, micInks } from './field-mic-drawings'
import inputs from './styles/field-mic-inputs.css'
import styles from './styles/field-stand-controls.css'

export const pattern = {
  off: 'Select a capsule', eight: 'Figure eight', heart: 'Cardioid', dynamic: 'Dynamic', beam: 'Shotgun', dish: 'Narrow focus',
  omni: 'Omnidirectional', pair: 'Stereo', sphere: 'Rotating stereo', water: 'Submerged', rock: 'Contact',
}

export function micRange(mix: FieldMix, key: keyof FieldMix, label: string, edit: (patch: Partial<FieldMix>) => void) {
  const [name, min, max, step, unit] = fieldMics.controls[key]
  const v = mix[key]
  const read = key.endsWith('Level') && v <= -60 ? '−∞' : Math.round(v) + unit
  return html`<label class="adjust" data-tip=${fieldMics.advice[key]}>
    <span>${label}</span>
    <input type="range" data-setting=${key} aria-label=${name} aria-description=${fieldMics.advice[key]}
      aria-valuetext=${read} min=${min} max=${max}
      step=${step} .value=${String(v)} style=${`--value:${(v - min) / (max - min) * 100}%`}
      @dblclick=${() => edit({ [key]: fieldMics.defaults[key] })}
      @input=${(e: Event) => edit({ [key]: (e.target as HTMLInputElement).valueAsNumber })}>
    <output>${read}</output>
  </label>`
}

/** The host owns the selected stand, editing history and the capsule picker. */
class FieldStandControls extends LitElement {
  static override styles = [inputs, styles]
  static override properties = {
    mix: { attribute: false }, selected: { type: Number }, cabinet: { type: Boolean },
    page: { type: String }, routeKey: { attribute: false },
  }
  declare mix: FieldMix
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

  private edit = (patch: Partial<FieldMix>) => emit(this, 'tune', patch)

  private range(key: keyof FieldMix, label: string) {
    return micRange(this.mix, key, label, this.edit)
  }

  protected override render() {
    const s = this.mix, n = this.selected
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
        ${(['Position','Channel'] as const).map(label => html`<button type="button" aria-pressed=${this.page === label}
          @click=${() => { emit(this, 'stand-page', label) }}>${label}</button>`)}
        <button type="button" ?disabled=${!id} aria-label=${`Remove mic ${n}`} @click=${() => emit(this, 'remove-mic', n)}>Remove</button>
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
          <div class="buttons">
            <button type="button" ?disabled=${!id} data-setting=${mute} aria-label=${`Mute mic ${n}`} aria-pressed=${s[mute] >= .5}
              aria-description=${fieldMics.advice[mute]}
              @click=${() => this.edit({ [mute]: s[mute] >= .5 ? 0 : 1, ...(solo ? { audioFieldRigListen: 0 } : {}) })}>Mute</button>
            <button type="button" ?disabled=${!id} data-setting="audioFieldRigListen" aria-label=${`Solo mic ${n}`} aria-pressed=${solo}
              aria-description=${fieldMics.advice.audioFieldRigListen}
              @click=${() => this.edit({ audioFieldRigListen: solo ? 0 : n })}>Solo</button>
          </div>`}
    </section>`
  }
}
customElements.define('field-stand-controls', FieldStandControls)
