import { html, nothing } from 'lit'

interface SelectField {
  label: string
  hint?: string | undefined
  id?: string
  setting?: string
  themes?: boolean
  swatches?: boolean
}

/** Native selects stay beside their labels in the owner's shadow root.
 * Rich choices (such as grouped themes) supply their own option templates. */
export function selectField(field: SelectField, options: unknown, choose: (value: string, index: number) => void) {
  return html`<select id=${field.id ?? nothing} data-setting=${field.setting ?? nothing}
    aria-label=${field.label} aria-description=${field.hint ?? nothing}
    ?data-swatches=${field.swatches} ?data-themes=${field.themes}
    @change=${(event: Event) => {
      const select = event.currentTarget as HTMLSelectElement
      if (select.selectedIndex >= 0) choose(select.value, select.selectedIndex)
    }}
    >${options}</select>`
}

/** The option's position is the stored parameter, even when its label changes. */
export function indexedSelect(field: SelectField, labels: readonly string[], selected: number, choose: (index: number) => void) {
  const options = labels.map((label, i) => html`<option value=${i} .selected=${i === selected}>${label}</option>`)
  return selectField(field, options, value => choose(Number(value)))
}
