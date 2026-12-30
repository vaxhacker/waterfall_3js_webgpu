import { html, nothing, type TemplateResult } from 'lit'
import type { FaceChoice } from '@waterfallsim/studio/ui/face-picker'

/** The same FacePicker used by Studio. Keep the illustration visible on
 * the trigger. Rows may also have a second, independent sample or trace. */
export function illustratedChoice(
  id: string | number,
  label: string,
  picture: TemplateResult,
  sample: TemplateResult,
  group?: string,
  thumbnail = picture,
): FaceChoice {
  return { id: String(id), label, diagram: picture, thumbnail, sample, ...(group ? { group } : {}) }
}

type Menu = {
  label: string
  value: string | number | undefined
  options: readonly FaceChoice[]
  setting?: string
  hint?: string
  placeholder?: string
}

/** A controlled Lit template. Browsing, focus, typeahead, placement and
 * dismissal belong to FacePicker. Only a committed choice leaves this field. */
export function illustratedMenu(field: Menu, commit: (id: string) => void) {
  const { label, value, options, setting, hint, placeholder } = field
  // The workstation registers Studio's picker. Embedders without a
  // custom element registry can still use the same controlled component.
  if (!globalThis.customElements?.get('face-picker')) {
    return html`<select aria-label=${label} title=${hint ?? nothing}
      data-setting=${setting ?? nothing}
      @change=${(event: Event) => {
        const id = (event.currentTarget as HTMLSelectElement).value
        if (options.some(option => option.id === id)) commit(id)
      }}>
      ${value === undefined ? html`<option disabled selected>${placeholder ?? 'Select'}</option>` : nothing}
      ${options.map(option => html`<option value=${option.id} .selected=${option.id === String(value)}>${option.label}</option>`)}
    </select>`
  }
  return html`<face-picker
   data-setting=${setting ?? nothing} .setting=${setting} .label=${label}
   .hint=${hint} .placeholder=${placeholder}
   .options=${options} .value=${value === undefined ? undefined : String(value)}
   @choose=${(event: CustomEvent<string>) => {
     event.stopPropagation()
     if (options.some(option => option.id === event.detail)) commit(event.detail)
   }}></face-picker>`
}
