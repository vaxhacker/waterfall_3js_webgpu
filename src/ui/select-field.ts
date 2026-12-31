import { html, nothing, type HTMLTemplateResult } from 'lit'
import { live } from 'lit/directives/live.js'

interface SelectField {
  label: string
  hint?: string | undefined
  id?: string
  setting?: string
  themes?: boolean
  swatches?: boolean
  /** The choice stays readable while nothing uses it. */
  disabled?: boolean
}

/** Native selects stay beside their labels in the owner's shadow root.
 * Rich choices (such as grouped themes) supply their own option templates. */
export function selectField(field: SelectField, options: unknown, choose: (value: string, index: number) => void): HTMLTemplateResult {
  return html`<select id=${field.id ?? nothing} data-setting=${field.setting ?? nothing}
    aria-label=${field.label} aria-description=${field.hint ?? nothing} ?disabled=${field.disabled}
    ?data-swatches=${field.swatches} ?data-themes=${field.themes}
    @change=${(event: Event) => {
      const select = event.currentTarget as HTMLSelectElement
      if (select.selectedIndex >= 0) choose(select.value, select.selectedIndex)
    }}
    >${options}</select>`
}

/** A scene stores the position starting at the parameter's minimum.
 * Some catalogs, such as Bird phrase, start at one. */
export function indexedSelect(field: SelectField, labels: readonly string[], selected: number, choose: (index: number) => void, first = 0): HTMLTemplateResult {
  // A command can replace its menu and keep the same selected index. Compare
  // against the native selection, which changed before the event was handled.
  const options = labels.map((label, i) => html`<option value=${first + i} .selected=${live(first + i === selected)}>${label}</option>`)
  return selectField(field, options, value => choose(Number(value)))
}
